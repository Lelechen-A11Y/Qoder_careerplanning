import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin, ViteDevServer } from 'vite';
import { careers } from '../src/data/mockData';
import { assessmentAgentContextSchema } from '../src/assessment/services/validation';
import { generateAssessmentInsights } from '../src/assessment/services/careerInsights';
import { careerDetails, normalizeUserProfile } from '../src/data/productData';
import { generateMentorText, MentorModelError, type ModelMessage } from './mentorModel';
import { containsMentorCrisis, guardMentorOutput, MENTOR_CRISIS_FALLBACK } from './mentorSafety';
import { retrieveMentorKnowledge, toMentorSources, type MentorKnowledgeEntry } from './mentorKnowledge';
import { buildAssessmentAnalysisMessages, buildExperienceMessages, buildMentorMessages, type MentorProfile, type MentorSourceContext } from './mentorPrompt';
import { mentorScenarios, routeMentorTeam, type MentorLayerPreference, type MentorRoute, type MentorRouteMetadata, type MentorScenarioSelection } from '../src/agent/mentorCatalog';
import type { MentorResearchResult } from '../src/agent/mentorResearchTypes';
import { researchMentorDirection } from './mentorResearch';

export interface MentorProxyOptions {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  searchApiKey?: string;
  maxRequestsPerWindow?: number;
}

const WINDOW_MS = 10 * 60 * 1000;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_QUESTION_CHARS = 500;

type ChatRole = 'user' | 'assistant';
interface ChatTurn { role: ChatRole; content: string }
interface ParsedChat { messages: ChatTurn[]; profile: MentorProfile; scenario: MentorScenarioSelection; layer: MentorLayerPreference }
interface ParsedExperience { careerId: string; output: string; energy: string; crossedBottomLine: boolean }
type RequestKind = 'chat' | 'experience' | 'assessment-analysis';

function sendJson(res: ServerResponse, status: number, error: string): void {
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
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new Error('请求体不是合法 JSON')); }
    });
    req.on('error', reject);
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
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
  const assessment = assessmentAgentContextSchema.safeParse(raw.assessment);
  return {
    major: text('major'), targetRole: text('targetRole'), stage: text('stage'), schoolTier: text('schoolTier'), scoreRange: text('scoreRange'), subjects: text('subjects'), strengths: text('strengths'), decisionGoal: text('decisionGoal'), decisionScenario: text('decisionScenario'), deadline: text('deadline'), workStyle: text('workStyle'), budget: text('budget'), preferences: list('preferences'), bottomLines: list('bottomLines'),
    weeklyHours: typeof hours === 'number' && Number.isFinite(hours) ? Math.max(0, Math.min(120, hours)) : undefined,
    assessment: assessment.success ? assessment.data : undefined,
  };
}

function parseChat(raw: unknown): ParsedChat {
  if (!isRecord(raw)) throw new Error('请求格式不正确');
  if (!Array.isArray(raw.messages) || !raw.messages.length || raw.messages.length > 16) throw new Error('对话内容格式不正确');
  const messages: ChatTurn[] = raw.messages.map((item, index) => {
    if (!isRecord(item)) throw new Error(`第 ${index + 1} 条消息格式不正确`);
    if (item.role !== 'user' && item.role !== 'assistant') throw new Error(`第 ${index + 1} 条消息角色不正确`);
    if (typeof item.content !== 'string' || !item.content.trim()) throw new Error(`第 ${index + 1} 条消息内容为空`);
    return { role: item.role, content: item.content.slice(0, MAX_QUESTION_CHARS) };
  });
  if (messages.at(-1)?.role !== 'user') throw new Error('最后一条消息必须是学生提问');
  const allowedScenarios = new Set<string>(['auto', ...mentorScenarios.map(item => item.id)]);
  const allowedLayers = new Set<string>(['auto', 'practical', 'inner']);
  if (raw.scenario !== undefined && (typeof raw.scenario !== 'string' || !allowedScenarios.has(raw.scenario))) throw new Error('场景选择不正确');
  if (raw.layer !== undefined && (typeof raw.layer !== 'string' || !allowedLayers.has(raw.layer))) throw new Error('分析层级不正确');
  const scenario = typeof raw.scenario === 'string' ? raw.scenario as MentorScenarioSelection : 'auto';
  const layer = typeof raw.layer === 'string' ? raw.layer as MentorLayerPreference : 'auto';
  return { messages, profile: normalizeProfile(raw.profile), scenario, layer };
}

function parseExperience(raw: unknown): ParsedExperience {
  if (!isRecord(raw)) throw new Error('请求格式不正确');
  if (typeof raw.careerId !== 'string' || !careers.some(career => career.id === raw.careerId)) throw new Error('职业方向不正确');
  if (typeof raw.output !== 'string' || raw.output.trim().length < 10) throw new Error('请先记录至少 10 个字的体验产出');
  if (!['energized', 'neutral', 'drained'].includes(String(raw.energy))) throw new Error('精力状态不正确');
  return { careerId: raw.careerId, output: raw.output.trim().slice(0, 2000), energy: String(raw.energy), crossedBottomLine: raw.crossedBottomLine === true };
}

function createRateLimiter(limit: number) {
  const hits = new Map<string, number[]>();
  return (key: string): boolean => {
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter(at => now - at < WINDOW_MS);
    if (recent.length >= limit) { hits.set(key, recent); return false; }
    recent.push(now);
    hits.set(key, recent);
    return true;
  };
}

function asPromptSources(sources: MentorKnowledgeEntry[]): MentorSourceContext[] {
  return sources.map(({ id, title, content, sourceName, asOf, scope }) => ({ id, title, content, sourceName, asOf, scope }));
}

function writeAnswer(res: ServerResponse, text: string, sources: MentorKnowledgeEntry[], skill: { id: string; label: string }, route?: MentorRoute, research?: MentorResearchResult): void {
  res.statusCode = 200;
  res.setHeader('X-PathMap-Agent-Skill', skill.id);
  res.setHeader('X-PathMap-Agent-Skill-Label', encodeURIComponent(skill.label));
  if (route) {
    const metadata: MentorRouteMetadata = {
      scenario: route.scenario.id,
      scenarioLabel: route.scenario.label,
      layers: route.layers,
      mentors: route.mentors.map(({ id, name, layer, expertise }) => ({ id, name, layer, expertise })),
      innerTriggered: route.innerTriggered,
      familyContext: route.familyContext,
      failureConcern: route.failureConcern,
    };
    res.setHeader('X-PathMap-Mentor-Route', encodeURIComponent(JSON.stringify(metadata)));
  }
  res.setHeader('X-PathMap-Mentor-Sources', encodeURIComponent(JSON.stringify(toMentorSources(sources))));
  if (research) res.setHeader('X-PathMap-Mentor-Research', encodeURIComponent(JSON.stringify(research)));
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  const chars = Array.from(text);
  for (let index = 0; index < chars.length; index += 28) {
    if (res.destroyed) return;
    res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: chars.slice(index, index + 28).join('') } }] })}\n\n`);
  }
  res.write('data: [DONE]\n\n');
  res.end();
}

export function mentorProxy(options: MentorProxyOptions = {}): Plugin {
  const baseUrl = options.baseUrl ?? 'https://api.deepseek.com';
  const model = options.model ?? 'deepseek-chat';
  const allow = createRateLimiter(options.maxRequestsPerWindow ?? 30);
  const researchCache = new Map<string, { at: number; result: MentorResearchResult; sources: MentorKnowledgeEntry[] }>();

  const handle = async (kind: RequestKind, req: IncomingMessage, res: ServerResponse): Promise<void> => {
    if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return; }
    if (req.method !== 'POST') { sendJson(res, 405, '只接受 POST'); return; }
    const ip = String(req.socket.remoteAddress ?? 'unknown');
    if (!allow(ip)) { sendJson(res, 429, '提问太频繁了，歇一会儿再来。'); return; }

    const controller = new AbortController();
    res.on('close', () => { if (!res.writableEnded) controller.abort(); });
    let messages: ModelMessage[];
    let sources: MentorKnowledgeEntry[];
    let skill: { id: string; label: string };
    let route: MentorRoute | undefined;
    let research: MentorResearchResult | undefined;
    try {
      const raw = await readBody(req);
      if (kind === 'chat') {
        const parsed = parseChat(raw);
        const question = parsed.messages.at(-1)?.content ?? '';
        route = routeMentorTeam({ message: question, history: parsed.messages, profile: parsed.profile, scenario: parsed.scenario, layer: parsed.layer });
        if (containsMentorCrisis(question)) {
          writeAnswer(res, MENTOR_CRISIS_FALLBACK, [], { id: 'safety', label: '安全支持' });
          return;
        }
        sources = retrieveMentorKnowledge(question);
        if (parsed.profile.major || parsed.profile.targetRole) {
          if (!options.apiKey || !options.searchApiKey) {
            research = { status: 'unavailable', figures: [], notice: '服务端尚未配置联网检索，本轮只使用固定导师与本地资料。' };
          } else {
            const cacheKey = `${parsed.profile.targetRole ?? ''}\n${parsed.profile.major ?? ''}`;
            const cached = researchCache.get(cacheKey);
            if (cached && Date.now() - cached.at < 6 * 60 * 60 * 1000) {
              research = cached.result;
              sources = [...sources, ...cached.sources];
            } else {
              const researched = await researchMentorDirection(parsed.profile, { apiKey: options.apiKey, baseUrl, model, searchApiKey: options.searchApiKey, signal: controller.signal });
              research = researched.result;
              sources = [...sources, ...researched.sources];
              if (researched.result.status === 'completed') {
                if (researchCache.size >= 40) researchCache.delete(researchCache.keys().next().value!);
                researchCache.set(cacheKey, { at: Date.now(), result: researched.result, sources: researched.sources });
              }
            }
          }
        } else {
          research = { status: 'not-applicable', figures: [], notice: '补充专业或目标岗位后，可联网补充该方向代表人物的公开观点。' };
        }
        messages = buildMentorMessages(parsed.messages, parsed.profile, route, asPromptSources(sources), research);
        skill = { id: route.scenario.id, label: route.scenario.label };
      } else if (kind === 'experience') {
        const parsed = parseExperience(raw);
        const career = careers.find(item => item.id === parsed.careerId)!;
        const task = careerDetails[career.id].microTask;
        sources = retrieveMentorKnowledge(`${task.brief} ${task.steps.join(' ')} ${parsed.output}`, career.id);
        messages = buildExperienceMessages({ careerTitle: career.title, task: `${task.brief}\n${task.material}\n${task.steps.join('\n')}`, output: parsed.output, energy: parsed.energy, crossedBottomLine: parsed.crossedBottomLine }, asPromptSources(sources));
        skill = { id: 'career', label: '微体验反馈' };
      } else {
        if (!isRecord(raw) || !isRecord(raw.profile)) throw new Error('测评画像格式不正确');
        const profile = normalizeProfile(raw.profile);
        if (!profile.assessment) throw new Error('测评画像已失效，请重新完成测评');
        const report = { ...profile.assessment, version: 1 as const, assessmentId: 'redacted', totalAnswered: profile.assessment.dimensions.reduce((sum, item) => sum + item.answered, 0), totalQuestions: profile.assessment.dimensions.reduce((sum, item) => sum + item.answered, 0), moduleHighlights: {} };
        const insights = generateAssessmentInsights(report, normalizeUserProfile(profile as unknown as Record<string, unknown>));
        sources = retrieveMentorKnowledge('职业探索 发展建议 微体验 可逆性');
        messages = buildAssessmentAnalysisMessages(profile, JSON.stringify(insights), asPromptSources(sources));
        skill = { id: 'assessment-analysis', label: '测评综合分析' };
      }
    } catch (error) {
      sendJson(res, 400, error instanceof Error ? error.message : '请求不正确');
      return;
    }

    if (!options.apiKey) { sendJson(res, 503, '服务端未配置模型密钥，AI 反馈暂不可用。'); return; }

    try {
      const answer = await generateMentorText(messages, { apiKey: options.apiKey, baseUrl, model, maxTokens: kind === 'chat' ? 1400 : kind === 'assessment-analysis' ? 1800 : 500, signal: controller.signal });
      if (!res.destroyed) writeAnswer(res, guardMentorOutput(answer), sources, skill, route, research);
    } catch (error) {
      if (res.destroyed || res.writableEnded) return;
      if (controller.signal.aborted) return;
      sendJson(res, error instanceof MentorModelError ? error.status : 502, error instanceof Error ? error.message : '回答生成失败，请重试。');
    }
  };

  return {
    name: 'pathmap-mentor-proxy',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      server.middlewares.use('/api/mentor/chat', (req, res) => { void handle('chat', req, res); });
      server.middlewares.use('/api/mentor/experience', (req, res) => { void handle('experience', req, res); });
      server.middlewares.use('/api/mentor/assessment-analysis', (req, res) => { void handle('assessment-analysis', req, res); });
      server.config.logger.info('[mentor] 已挂载聊天、微体验与测评综合分析接口 → ' + baseUrl + ' (' + model + ')');
    },
  };
}
