import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin, ViteDevServer } from 'vite';
import { z } from 'zod';
import { CATALOG_VERSION, careerCategories, careerProfiles, industries } from '../src/career/data/catalog';
import { analyzeSkillGaps, CareerMatchingEngine, SCORE_VERSION, WEIGHTS_VERSION } from '../src/career/services/CareerMatchingEngine';
import { createGrowthPlan } from '../src/career/services/growthPlan';
import { buildUserCareerProfile } from '../src/career/services/profileBuilder';
import { careerMatchingInputSchema, compareRequestSchema, careerAdviceSchema, gapRequestSchema, matchRequestSchema, planRequestSchema } from '../src/career/services/validation';
import { buildCareerAdviceMessages, CAREER_ADVICE_DISCLAIMER, createRuleAdvice } from '../src/career/services/careerAdvice';
import { generateMentorText, MentorModelError } from './mentorModel';
import { guardMentorOutput } from './mentorSafety';

const MAX_BODY_BYTES = 128 * 1024;
const WINDOW_MS = 10 * 60 * 1000;

function json(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function readBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let size = 0;
    let settled = false;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        settled = true;
        chunks.length = 0;
        reject(new Error('请求体过大'));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new Error('请求体不是合法 JSON')); }
    });
    req.on('error', error => { if (!settled) { settled = true; reject(error); } });
  });
}

function sameOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const url = new URL(origin);
    const protocol = (req.socket as { encrypted?: boolean }).encrypted ? 'https:' : 'http:';
    return url.protocol === protocol && url.host === req.headers.host;
  } catch { return false; }
}

function createRateLimiter(limit: number) {
  const hits = new Map<string, number[]>();
  return (key: string) => {
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter(at => now - at < WINDOW_MS);
    if (recent.length >= limit) { hits.set(key, recent); return false; }
    recent.push(now); hits.set(key, recent); return true;
  };
}

export function careerProxy(options: { maxRequestsPerWindow?: number; apiKey?: string; baseUrl?: string; model?: string } = {}): Plugin {
  const engine = new CareerMatchingEngine();
  const baseUrl = options.baseUrl ?? 'https://api.deepseek.com';
  const model = options.model ?? 'deepseek-chat';
  const allow = createRateLimiter(options.maxRequestsPerWindow ?? 120);
  const disclaimer = '匹配分数是探索性适配指标，不是就业成功率、岗位胜任保证或职业选择决定。所有初始职业画像均为产品估计，请以最新官方公告和招聘原文核验。';

  const middleware = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = new URL(req.url ?? '/', 'http://localhost').pathname.replace(/\/$/, '');
    const careerRoute = /^\/api\/(?:industries(?:\/|$)|careers(?:\/|$)|career-profile$|career-matching(?:\/|$)|career-compare$|gap-analysis$|growth-plan$|agent\/career-advice$)/;
    if (!careerRoute.test(path)) return next();
    const ip = String(req.socket.remoteAddress ?? 'unknown');
    if (!sameOrigin(req)) return json(res, 403, { error: '不允许跨站提交个人数据。' });
    if (!allow(`${req.method}:${ip}`)) return json(res, 429, { error: '请求过于频繁，请稍后重试。' });
    if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return; }

    try {
      if (req.method === 'GET' && path === '/api/industries') return json(res, 200, { industries, catalogVersion: CATALOG_VERSION });
      const industryMatch = path.match(/^\/api\/industries\/([^/]+)\/careers$/);
      if (req.method === 'GET' && industryMatch) {
        const industryId = industryMatch[1];
        if (!industries.some(item => item.id === industryId)) return json(res, 404, { error: '行业不存在。' });
        const careers = careerProfiles.filter(item => item.industryId === industryId);
        const categories = careerCategories.filter(item => item.industryId === industryId);
        return json(res, 200, { careers, categories, catalogVersion: CATALOG_VERSION });
      }
      const careerMatch = path.match(/^\/api\/careers\/([^/]+)$/);
      if (req.method === 'GET' && careerMatch) return json(res, 200, { career: engine.detail(careerMatch[1]) });
      if (req.method === 'GET' && path === '/api/career-profile') return json(res, 409, { error: '当前为本地优先版本，画像保存在当前浏览器，请从页面读取。' });
      if (req.method === 'GET' && path.startsWith('/api/career-matching/')) return json(res, 409, { error: '当前版本不保存服务端匹配报告，请从页面历史记录读取。' });
      if (req.method !== 'POST') return json(res, 405, { error: '该接口只接受 POST。' });

      if (path === '/api/career-profile') {
        const parsed = careerMatchingInputSchema.safeParse(await readBody(req));
        if (!parsed.success) return json(res, 400, { error: parsed.error.issues[0]?.message ?? '画像数据无效' });
        return json(res, 200, { profile: buildUserCareerProfile(parsed.data), catalogVersion: CATALOG_VERSION, disclaimer });
      }
      if (path === '/api/career-matching') {
        const parsed = matchRequestSchema.safeParse(await readBody(req));
        if (!parsed.success) return json(res, 400, { error: parsed.error.issues[0]?.message ?? '匹配请求无效' });
        return json(res, 200, { results: engine.match(parsed.data), weightsVersion: WEIGHTS_VERSION, scoreVersion: SCORE_VERSION, catalogVersion: CATALOG_VERSION, disclaimer });
      }
      if (path === '/api/career-compare') {
        const parsed = compareRequestSchema.safeParse(await readBody(req));
        if (!parsed.success) return json(res, 400, { error: parsed.error.issues[0]?.message ?? '对比请求无效' });
        const ids = new Set(parsed.data.careerIds);
        const results = engine.match(parsed.data).filter(item => ids.has(item.careerId));
        if (results.length !== ids.size) return json(res, 404, { error: '部分职业不存在或不在所选行业内。' });
        return json(res, 200, { results, weightsVersion: WEIGHTS_VERSION, catalogVersion: CATALOG_VERSION, disclaimer });
      }
      if (path === '/api/gap-analysis') {
        const parsed = gapRequestSchema.safeParse(await readBody(req));
        if (!parsed.success) return json(res, 400, { error: parsed.error.issues[0]?.message ?? '差距分析请求无效' });
        return json(res, 200, { analysis: analyzeSkillGaps(parsed.data.careerId, parsed.data.input), catalogVersion: CATALOG_VERSION, disclaimer });
      }
      if (path === '/api/growth-plan') {
        const parsed = planRequestSchema.safeParse(await readBody(req));
        if (!parsed.success) return json(res, 400, { error: parsed.error.issues[0]?.message ?? '成长计划请求无效' });
        return json(res, 200, { plan: createGrowthPlan(parsed.data.careerId, parsed.data.input) });
      }
      if (path === '/api/agent/career-advice') {
        const parsed = z.object({ careerId: z.string().min(1).max(60), input: careerMatchingInputSchema, feedback: z.string().max(500).optional() }).safeParse(await readBody(req));
        if (!parsed.success) return json(res, 400, { error: parsed.error.issues[0]?.message ?? 'AI 规划请求无效' });
        if (!options.apiKey) return json(res, 200, { advice: createRuleAdvice(parsed.data.careerId, parsed.data.input, parsed.data.feedback), degraded: true, reason: 'AI_NOT_CONFIGURED' });
        const startedAt = Date.now();
        const requestId = globalThis.crypto.randomUUID();
        try {
          const text = await generateMentorText(buildCareerAdviceMessages(parsed.data.careerId, parsed.data.input, parsed.data.feedback), {
            apiKey: options.apiKey, baseUrl, model, maxTokens: 1800,
            responseFormat: { type: 'json_schema', json_schema: { name: 'PathMapCareerAdvice', schema: z.toJSONSchema(careerAdviceSchema), strict: true } },
          });
          const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
          const advice = careerAdviceSchema.safeParse(JSON.parse(cleaned));
          const content = advice.success ? [advice.data.explanation, ...advice.data.advantages, ...advice.data.priorities, ...advice.data.projects, ...advice.data.jobPreparation].join('\n') : '';
          if (!advice.success || advice.data.careerId !== parsed.data.careerId || guardMentorOutput(content) !== content) throw new Error('INVALID_ADVICE');
          console.info('[career-agent] completed', { requestId, careerId: parsed.data.careerId, durationMs: Date.now() - startedAt, status: 'ok' });
          return json(res, 200, { advice: { ...advice.data, disclaimer: CAREER_ADVICE_DISCLAIMER, source: 'ai' }, degraded: false, requestId });
        } catch (error) {
          console.warn('[career-agent] fallback', { requestId, careerId: parsed.data.careerId, durationMs: Date.now() - startedAt, status: 'fallback', modelStatus: error instanceof MentorModelError ? error.status : 'invalid-output' });
          return json(res, 200, { advice: createRuleAdvice(parsed.data.careerId, parsed.data.input, parsed.data.feedback), degraded: true, reason: 'AI_UNAVAILABLE', requestId });
        }
      }
      return json(res, 404, { error: '接口不存在。' });
    } catch (error) {
      if (error instanceof Error && error.message === 'CAREER_NOT_FOUND') return json(res, 404, { error: '职业不存在。' });
      if (error instanceof Error && error.message === '请求体过大') return json(res, 413, { error: error.message });
      console.error('[career-api] request failed', { code: error instanceof Error ? error.name : 'UNKNOWN' });
      return json(res, 500, { error: '服务暂时不可用，请稍后重试。' });
    }
  };

  return {
    name: 'pathmap-career-api',
    configureServer(server: ViteDevServer) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}
