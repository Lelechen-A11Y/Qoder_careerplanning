import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { once } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { careerProxy } from './careerProxy';

const nativeFetch = globalThis.fetch;
afterEach(() => vi.unstubAllGlobals());
const readJson = async <T,>(response: Response): Promise<T> => await response.json() as T;
interface MatchResponse { results: Array<Record<string, unknown> & { industryId: string }>; disclaimer: string }
const input = {
  assessment: null,
  profile: { major: '计算机', stage: 'college', bottomLines: [], preferences: [] },
  background: { education: 'bachelor', skills: { Python: 'familiar' }, projectExperience: '课程项目' },
  workStyle: { technical: 80, independence: 60 },
  industryId: 'computer', strategy: 'balanced',
};

async function withServer(run: (base: string) => Promise<void>, options: { apiKey?: string; maxRequestsPerWindow?: number } = {}) {
  let handler: ((req: IncomingMessage, res: ServerResponse) => void) | undefined;
  const plugin = careerProxy(options);
  const configureServer = plugin.configureServer;
  if (typeof configureServer !== 'function') throw new Error('Career API hook missing');
  configureServer({ middlewares: { use: (callback: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => { handler = (req, res) => callback(req, res, () => { res.statusCode = 418; res.end('next-middleware'); }); } } } as never);
  const server = createServer((req, res) => handler?.(req, res));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Test server did not start');
  try { await run(`http://127.0.0.1:${address.port}`); }
  finally { server.close(); await once(server, 'close'); }
}

describe('career API', () => {
  it('returns versioned industries and isolates the selected industry', async () => withServer(async base => {
    const industries = await readJson<{ industries: unknown[] }>(await nativeFetch(`${base}/api/industries`));
    expect(industries.industries).toHaveLength(2);
    const catalog = await readJson<{ careers: unknown[]; categories: Array<{ industryId: string }> }>(await nativeFetch(`${base}/api/industries/computer/careers`));
    expect(catalog.careers).toHaveLength(22);
    expect(catalog.categories).toHaveLength(7);
    expect(catalog.categories.every(item => item.industryId === 'computer')).toBe(true);
    expect((await nativeFetch(`${base}/api/industries/missing/careers`)).status).toBe(404);
    const response = await nativeFetch(`${base}/api/career-matching`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    const body = await readJson<MatchResponse>(response);
    expect(response.status).toBe(200);
    expect(body.results).toHaveLength(22);
    expect(body.results.every((item: { industryId: string }) => item.industryId === 'computer')).toBe(true);
    expect(JSON.stringify(body)).not.toContain('课程项目');
    expect(body.disclaimer).toContain('不是就业成功率');
    const mediaCatalog = await readJson<{ careers: unknown[]; categories: Array<{ industryId: string }> }>(await nativeFetch(`${base}/api/industries/media/careers`));
    expect(mediaCatalog.careers).toHaveLength(13);
    expect(mediaCatalog.categories).toHaveLength(4);
    expect(mediaCatalog.categories.every(item => item.industryId === 'media')).toBe(true);
    const mediaResponse = await nativeFetch(`${base}/api/career-matching`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, industryId: 'media', profile: { major: '新媒体技术', stage: 'job-seeking', bottomLines: [], preferences: [] }, background: { skills: {}, personalInterests: '喜欢追星和娱乐内容' } }) });
    const mediaBody = await readJson<MatchResponse>(mediaResponse);
    expect(mediaResponse.status).toBe(200);
    expect(mediaBody.results).toHaveLength(13);
    expect(mediaBody.results.every(item => item.industryId === 'media')).toBe(true);
  }));

  it('keeps different requests isolated and deterministic', async () => withServer(async base => {
    const request = async (payload: unknown) => readJson<MatchResponse>(await nativeFetch(`${base}/api/career-matching`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }));
    const first = await request(input);
    const other = await request({ ...input, workStyle: { technical: 0 }, background: { skills: { Python: 'none' } } });
    const repeated = await request(input);
    expect(first.results).toEqual(repeated.results);
    expect(first.results).not.toEqual(other.results);
  }));

  it('validates input and rejects cross-site requests', async () => withServer(async base => {
    const invalid = await nativeFetch(`${base}/api/career-matching`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    expect(invalid.status).toBe(400);
    const crossSite = await nativeFetch(`${base}/api/career-matching`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://untrusted.example' }, body: JSON.stringify(input) });
    expect(crossSite.status).toBe(403);
    const wrongProtocol = await nativeFetch(`${base}/api/career-matching`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base.replace('http:', 'https:') }, body: JSON.stringify(input) });
    expect(wrongProtocol.status).toBe(403);
    const oversized = await nativeFetch(`${base}/api/career-matching`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ padding: 'x'.repeat(130 * 1024) }) });
    expect(oversized.status).toBe(413);
  }));

  it('returns validated AI advice without forwarding unnecessary personal text', async () => withServer(async base => {
    const modelFetch = vi.fn(async (_input: string | URL | Request, _init?: RequestInit) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ careerId: 'frontend_engineer', explanation: '当前方向具有技术兴趣和项目基础，建议先用真实项目验证。', advantages: ['技术偏好较强'], priorities: ['补齐 TypeScript'], projects: ['完成响应式看板'], jobPreparation: ['整理作品集'], disclaimer: '仅用于职业规划，不代表就业保证。' }) } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', modelFetch);
    const sensitiveInput = { ...input, background: { ...input.background, projectExperience: 'SECRET_PROJECT_TEXT', region: 'SECRET_REGION', internshipExperience: 'SECRET_INTERNSHIP' } };
    const response = await nativeFetch(`${base}/api/agent/career-advice`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ careerId: 'frontend_engineer', input: sensitiveInput }) });
    const body = await readJson<{ advice: { source: string; careerId: string }; degraded: boolean }>(response);
    expect(response.status).toBe(200);
    expect(body.advice.source).toBe('ai');
    expect(body.advice.careerId).toBe('frontend_engineer');
    expect(body.degraded).toBe(false);
    const sent = String(modelFetch.mock.calls[0]?.[1]?.body);
    expect(sent).not.toContain('SECRET_PROJECT_TEXT');
    expect(sent).not.toContain('SECRET_REGION');
    expect(sent).not.toContain('SECRET_INTERNSHIP');
    expect(sent).toContain('response_format');
  }, { apiKey: 'test-key' }));

  it('falls back to rules when AI output is invalid or unconfigured', async () => withServer(async base => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: '{bad json' } }] }), { status: 200 })));
    const response = await nativeFetch(`${base}/api/agent/career-advice`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ careerId: 'frontend_engineer', input }) });
    const body = await readJson<{ advice: { source: string }; degraded: boolean }>(response);
    expect(response.status).toBe(200);
    expect(body.advice.source).toBe('rules');
    expect(body.degraded).toBe(true);
  }, { apiKey: 'test-key' }));

  it('keeps rule advice available without model credentials', async () => withServer(async base => {
    const response = await nativeFetch(`${base}/api/agent/career-advice`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ careerId: 'frontend_engineer', input, feedback: '每周五小时，先完成作品集' }) });
    const body = await readJson<{ advice: { source: string; priorities: string[] }; reason: string }>(response);
    expect(body.advice.source).toBe('rules');
    expect(body.reason).toBe('AI_NOT_CONFIGURED');
    expect(body.advice.priorities[0]).toContain('每周五小时');
    expect(body.advice.priorities.every(item => item.length <= 300)).toBe(true);
    const longFeedback = await nativeFetch(`${base}/api/agent/career-advice`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ careerId: 'frontend_engineer', input, feedback: '长'.repeat(500) }) });
    const longBody = await readJson<{ advice: { explanation: string; priorities: string[] } }>(longFeedback);
    expect(longFeedback.status).toBe(200);
    expect(longBody.advice.explanation.length).toBeLessThanOrEqual(1800);
    expect(longBody.advice.priorities.every(item => item.length <= 300)).toBe(true);
  }));

  it('passes unrelated APIs to the next middleware', async () => withServer(async base => {
    const mentor = await nativeFetch(`${base}/api/mentor/health`);
    expect(mentor.status).toBe(418);
    expect(await mentor.text()).toBe('next-middleware');
  }));

  it('rate limits repeated requests', async () => withServer(async base => {
    const first = await nativeFetch(`${base}/api/industries`);
    const second = await nativeFetch(`${base}/api/industries`);
    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
  }, { maxRequestsPerWindow: 1 }));

  it('serves details, gaps, plans, and comparison without a database', async () => withServer(async base => {
    expect((await nativeFetch(`${base}/api/careers/frontend_engineer`)).status).toBe(200);
    expect((await nativeFetch(`${base}/api/careers/missing`)).status).toBe(404);
    const gap = await nativeFetch(`${base}/api/gap-analysis`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ careerId: 'frontend_engineer', input }) });
    expect(gap.status).toBe(200);
    const plan = await nativeFetch(`${base}/api/growth-plan`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ careerId: 'frontend_engineer', input }) });
    const planBody = await readJson<{ plan: { source: string; stages: unknown[] } }>(plan);
    expect(planBody.plan.source).toBe('rules');
    expect(planBody.plan.stages).toHaveLength(4);
    const compare = await nativeFetch(`${base}/api/career-compare`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, careerIds: ['frontend_engineer', 'backend_engineer', 'ml_engineer'] }) });
    expect((await readJson<{ results: unknown[] }>(compare)).results).toHaveLength(3);
    const stored = await nativeFetch(`${base}/api/career-matching/not-stored`);
    expect(stored.status).toBe(409);
  }));
});
