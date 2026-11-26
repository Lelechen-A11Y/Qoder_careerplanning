/**
 * 开发期服务端代理：/api/mentor/chat → DeepSeek。
 *
 * 存在意义：DEEPSEEK_API_KEY 只保存在 Node 进程里，绝不进入浏览器包。
 * 这是 docs/TECH_STACK.md 里「若接入 AI，应由服务端持有密钥」的开发期最小实现；
 * 上线时需要替换成真正的 BFF（见 docs/MENTOR_AGENT.md）。
 */
import type { IncomingMessage } from 'node:http';
import type { Plugin, ViteDevServer } from 'vite';
import { buildMentorMessages, type MentorProfile } from './mentorPrompt';

export interface MentorProxyOptions {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  /** 同一 IP 在窗口期内的最大请求数，防止被刷 */
  maxRequestsPerWindow?: number;
}

const WINDOW_MS = 10 * 60 * 1000;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_QUESTION_CHARS = 500;

type ChatRole = 'user' | 'assistant';
interface ChatTurn {
  role: ChatRole;
  content: string;
}

interface ParsedRequest {
  messages: ChatTurn[];
  profile: MentorProfile;
}

function sendJson(res: import('node:http').ServerResponse, status: number, error: string): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ error }));
}

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('请求体不是合法 JSON'));
      }
    });
    req.on('error', reject);
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseRequest(raw: unknown): ParsedRequest {
  if (!isRecord(raw)) throw new Error('请求格式不正确');
  const rawMessages = raw.messages;
  if (!Array.isArray(rawMessages) || !rawMessages.length) throw new Error('缺少对话内容');

  const messages: ChatTurn[] = rawMessages.map((item, index) => {
    if (!isRecord(item)) throw new Error(`第 ${index + 1} 条消息格式不正确`);
    const role = item.role;
    const content = item.content;
    if (role !== 'user' && role !== 'assistant') throw new Error(`第 ${index + 1} 条消息角色不正确`);
    if (typeof content !== 'string' || !content.trim()) throw new Error(`第 ${index + 1} 条消息内容为空`);
    return { role, content: content.slice(0, MAX_QUESTION_CHARS) };
  });

  if (messages[messages.length - 1].role !== 'user') throw new Error('最后一条消息必须是学生提问');

  const profile = normalizeProfile(raw.profile);
  return { messages, profile };
}

function normalizeProfile(raw: unknown): MentorProfile {
  if (!isRecord(raw)) return {};
  const text = (key: string): string | undefined => {
    const value = raw[key];
    return typeof value === 'string' && value.trim() ? value.trim().slice(0, 120) : undefined;
  };
  const list = (key: string): string[] | undefined => {
    const value = raw[key];
    if (!Array.isArray(value)) return undefined;
    const items = value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).map(item => item.slice(0, 40));
    return items.length ? items.slice(0, 8) : undefined;
  };
  const hours = raw.weeklyHours;
  return {
    major: text('major'),
    stage: text('stage'),
    schoolTier: text('schoolTier'),
    scoreRange: text('scoreRange'),
    subjects: text('subjects'),
    strengths: text('strengths'),
    decisionGoal: text('decisionGoal'),
    budget: text('budget'),
    preferences: list('preferences'),
    bottomLines: list('bottomLines'),
    weeklyHours: typeof hours === 'number' && Number.isFinite(hours) ? Math.max(0, Math.min(120, hours)) : undefined,
  };
}

function createRateLimiter(limit: number) {
  const hits = new Map<string, number[]>();
  return (key: string): boolean => {
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter(at => now - at < WINDOW_MS);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}

export function mentorProxy(options: MentorProxyOptions = {}): Plugin {
  const baseUrl = (options.baseUrl ?? 'https://api.deepseek.com').replace(/\/+$/, '');
  const model = options.model ?? 'deepseek-chat';
  const allow = createRateLimiter(options.maxRequestsPerWindow ?? 30);

  const handle = async (req: IncomingMessage, res: import('node:http').ServerResponse): Promise<void> => {
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }
    if (req.method !== 'POST') {
      sendJson(res, 405, '只接受 POST');
      return;
    }
    if (!options.apiKey) {
      sendJson(res, 503, '服务端未配置 DEEPSEEK_API_KEY。请在 apps/web/.env.local 里填写后重启 dev 服务。');
      return;
    }

    const ip = String(req.socket.remoteAddress ?? 'unknown');
    if (!allow(ip)) {
      sendJson(res, 429, '提问太频繁了，歇一会儿再来。');
      return;
    }

    let parsed: ParsedRequest;
    try {
      parsed = parseRequest(await readBody(req));
    } catch (error) {
      sendJson(res, 400, error instanceof Error ? error.message : '请求不正确');
      return;
    }

    const messages = buildMentorMessages(parsed.messages, parsed.profile);

    let upstream: Response;
    try {
      upstream = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${options.apiKey}` },
        body: JSON.stringify({
          model,
          stream: true,
          temperature: 0.75,
          max_tokens: 1600,
          messages,
        }),
      });
    } catch {
      sendJson(res, 502, '连不上模型服务，检查网络或 Base URL。');
      return;
    }

    if (!upstream.ok || !upstream.body) {
      await upstream.text().catch(() => ''); // 读完并丢弃，避免上游连接悬挂
      const hint = upstream.status === 401 ? 'API Key 无效或已过期' : upstream.status === 402 ? '账户余额不足' : upstream.status === 429 ? '模型服务限流了，稍后再试' : '模型服务返回异常';
      // 只回状态码和归类，不透传上游原文，避免把 key 片段或内部报错带到前端
      sendJson(res, 502, `${hint}（${upstream.status}）`);
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    const reader = upstream.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(value);
      }
      res.end();
    } catch {
      res.write(`data: ${JSON.stringify({ error: '回答生成中断，请重试。' })}\n\n`);
      res.end();
    }
  };

  return {
    name: 'pathmap-mentor-proxy',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      server.middlewares.use('/api/mentor/chat', (req, res) => {
        void handle(req, res);
      });
      server.config.logger.info('[mentor] 已挂载 /api/mentor/chat → ' + baseUrl + ' (' + model + ')');
    },
  };
}
