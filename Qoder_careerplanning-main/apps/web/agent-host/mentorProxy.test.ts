import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { once } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mentorProxy } from './mentorProxy';

const nativeFetch = globalThis.fetch;

afterEach(() => vi.unstubAllGlobals());

async function startProxy(options: Parameters<typeof mentorProxy>[0] = {}) {
  const routes: Array<{ path: string; handler: (req: IncomingMessage, res: ServerResponse) => void }> = [];
  const plugin = mentorProxy(options);
  const configureServer = plugin.configureServer;
  if (typeof configureServer !== 'function') throw new Error('Proxy server hook missing');
  configureServer({
    middlewares: { use: (path: string, handler: (req: IncomingMessage, res: ServerResponse) => void) => routes.push({ path, handler }) },
    config: { logger: { info: vi.fn() } },
  } as never);
  const server = createServer((req, res) => routes.find(route => route.path === req.url)?.handler(req, res));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Test server did not start');
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
}

async function stopProxy(server: ReturnType<typeof createServer>) {
  server.close();
  await once(server, 'close');
}

describe('assessment analysis proxy', () => {
  it('accepts a validated assessment and serves guarded SSE analysis', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: '## 整体解读\n- 先用小任务验证。' } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } })));
    const routes: Array<{ path: string; handler: (req: IncomingMessage, res: ServerResponse) => void }> = [];
    const plugin = mentorProxy({ apiKey: 'test-key', baseUrl: 'https://example.test', model: 'test-model' });
    const configureServer = plugin.configureServer;
    if (typeof configureServer !== 'function') throw new Error('Proxy server hook missing');
    configureServer( {
      middlewares: { use: (path: string, handler: (req: IncomingMessage, res: ServerResponse) => void) => routes.push({ path, handler }) },
      config: { logger: { info: vi.fn() } },
    } as never);
    const server = createServer((req, res) => routes.find(route => route.path === req.url)?.handler(req, res));
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Test server did not start');
    try {
      const response = await nativeFetch(`http://127.0.0.1:${address.port}/api/mentor/assessment-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: {
          major: '生物科学', stage: 'college', decisionScenario: 'direction-uncertainty', bottomLines: [], preferences: ['research'], weeklyHours: 5,
          assessment: {
            schemaVersion: 'pathmap-assessment-agent-v1', bankVersion: 'pathmap-original-v1', completedAt: '2026-11-28T00:00:00.000Z', profileSummary: '研究倾向较明显。', careerExploration: ['完成资料研究任务。'], disclaimer: '仅用于探索。',
            dimensions: [{ module: 'RIASEC', moduleName: '霍兰德兴趣探索', dimension: 'I', label: '研究型', score: 80, answered: 2 }],
          },
        } }),
      });
      const body = await response.text();
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('text/event-stream');
      expect(body).toContain('小任务验证');
      expect(body).toContain('data: [DONE]');
    } finally {
      server.close();
      await once(server, 'close');
    }
  });

  it('rejects missing assessment data before calling the model', async () => {
    const modelFetch = vi.fn();
    vi.stubGlobal('fetch', modelFetch);
    const routes: Array<{ path: string; handler: (req: IncomingMessage, res: ServerResponse) => void }> = [];
    const plugin = mentorProxy({ apiKey: 'test-key' });
    const configureServer = plugin.configureServer;
    if (typeof configureServer !== 'function') throw new Error('Proxy server hook missing');
    configureServer( { middlewares: { use: (path: string, handler: (req: IncomingMessage, res: ServerResponse) => void) => routes.push({ path, handler }) }, config: { logger: { info: vi.fn() } } } as never);
    const server = createServer((req, res) => routes.find(route => route.path === req.url)?.handler(req, res));
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Test server did not start');
    try {
      const response = await nativeFetch(`http://127.0.0.1:${address.port}/api/mentor/assessment-analysis`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profile: {} }) });
      expect(response.status).toBe(400);
      expect(modelFetch).not.toHaveBeenCalled();
    } finally {
      server.close();
      await once(server, 'close');
    }
  });
});

describe('multi-mentor chat proxy', () => {
  it('returns structured team metadata and injects only the selected practical team', async () => {
    const modelFetch = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body));
      expect(body.messages[0].content).toContain('张雪峰方法');
      expect(body.messages[0].content).toContain('陆铭方法');
      expect(body.messages[0].content).not.toContain('尼采方法');
      expect(body.messages[0].content).toContain('2027-06-01');
      expect(body.messages[0].content).toContain('每周 5 小时');
      return new Response(JSON.stringify({ choices: [{ message: { content: '先比较三条路线。' } }] }), { status: 200 });
    });
    vi.stubGlobal('fetch', modelFetch);
    const proxy = await startProxy({ apiKey: 'test-key', baseUrl: 'https://example.test' });
    try {
      const response = await nativeFetch(`${proxy.baseUrl}/api/mentor/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: '高考志愿学校专业城市怎么选？' }], profile: { stage: 'high-school', decisionScenario: 'direction-uncertainty', deadline: '2027-06-01', workStyle: '每周 5 小时' }, scenario: 'auto', layer: 'auto' }),
      });
      expect(response.status).toBe(200);
      const route = JSON.parse(decodeURIComponent(response.headers.get('X-PathMap-Mentor-Route') ?? ''));
      expect(route.scenario).toBe('college-entrance');
      expect(route.layers).toEqual(['practical']);
      expect(route.mentors.map((mentor: { id: string }) => mentor.id)).toEqual(['zhang-xuefeng', 'lu-ming', 'wen-yifei']);
      expect(await response.text()).toContain('先比较三条路线');
    } finally { await stopProxy(proxy.server); }
  });

  it('adds family and inner mentors without calling another routing model', async () => {
    const modelFetch = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: '先把事实和感受分开。' } }] }), { status: 200 }));
    vi.stubGlobal('fetch', modelFetch);
    const proxy = await startProxy({ apiKey: 'test-key', baseUrl: 'https://example.test' });
    try {
      const response = await nativeFetch(`${proxy.baseUrl}/api/mentor/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: '父母让我回县城，但我不甘心，高考志愿怎么填？' }] }),
      });
      const route = JSON.parse(decodeURIComponent(response.headers.get('X-PathMap-Mentor-Route') ?? ''));
      expect(route.familyContext).toBe(true);
      expect(route.innerTriggered).toBe(true);
      expect(route.mentors.map((mentor: { id: string }) => mentor.id)).toEqual(['zhang-xuefeng', 'lu-ming', 'wen-yifei', 'fei-xiaotong', 'hu-shi']);
      expect(modelFetch).toHaveBeenCalledTimes(1);
    } finally { await stopProxy(proxy.server); }
  });

  it('researches the requested field and injects traceable figures into the final mentor prompt', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === 'https://api.tavily.com/search') {
        return new Response(JSON.stringify({ results: [{ title: '公开访谈', url: 'https://example.com/interview', content: '主张用作品证据验证岗位任务。' }] }), { status: 200 });
      }
      const body = JSON.parse(String(init?.body));
      if (body.response_format) {
        return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ figures: [{ name: '示例研究者', role: '领域研究者', perspective: '用作品证据验证岗位任务。', evidence: '公开访谈明确提到作品证据。', sourceIds: ['web-1'] }] }) } }] }), { status: 200 });
      }
      expect(body.messages[0].content).toContain('领域人物交叉验证');
      expect(body.messages[0].content).toContain('示例研究者');
      expect(body.messages[0].content).toContain('[来源:web-1]');
      expect(body.messages[0].content).toContain('崔催方法');
      return new Response(JSON.stringify({ choices: [{ message: { content: '先做作品验证，再比较岗位门槛。' } }] }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const proxy = await startProxy({ apiKey: 'test-key', searchApiKey: 'search-key', baseUrl: 'https://example.test' });
    try {
      const response = await nativeFetch(`${proxy.baseUrl}/api/mentor/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: '我不知道该投什么岗位。' }], profile: { major: '新媒体技术', targetRole: '新媒体运营' } }),
      });
      expect(response.status).toBe(200);
      const research = JSON.parse(decodeURIComponent(response.headers.get('X-PathMap-Mentor-Research') ?? ''));
      expect(research.status).toBe('completed');
      expect(research.figures[0].name).toBe('示例研究者');
      const sources = JSON.parse(decodeURIComponent(response.headers.get('X-PathMap-Mentor-Sources') ?? ''));
      expect(sources).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'web-1', url: 'https://example.com/interview' })]));
      expect(fetchMock).toHaveBeenCalledTimes(3);
    } finally { await stopProxy(proxy.server); }
  });

  it('caches successful field research for repeated questions in the same direction', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === 'https://api.tavily.com/search') return new Response(JSON.stringify({ results: [{ title: '公开访谈', url: 'https://example.com/interview', content: '公开方法' }] }), { status: 200 });
      const body = JSON.parse(String(init?.body));
      if (body.response_format) return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ figures: [{ name: '示例研究者', role: '领域研究者', perspective: '公开方法', evidence: '访谈支持', sourceIds: ['web-1'] }] }) } }] }), { status: 200 });
      return new Response(JSON.stringify({ choices: [{ message: { content: '综合分析' } }] }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
    const proxy = await startProxy({ apiKey: 'test-key', searchApiKey: 'search-key', baseUrl: 'https://example.test' });
    const request = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: '这个岗位怎么准备？' }], profile: { targetRole: '前端工程师' } }) };
    try {
      const first = await nativeFetch(`${proxy.baseUrl}/api/mentor/chat`, request);
      expect(first.status).toBe(200);
      await first.text();
      const second = await nativeFetch(`${proxy.baseUrl}/api/mentor/chat`, request);
      expect(second.status).toBe(200);
      await second.text();
      expect(fetchMock.mock.calls.filter(([url]) => url === 'https://api.tavily.com/search')).toHaveLength(1);
      expect(fetchMock).toHaveBeenCalledTimes(4);
    } finally { await stopProxy(proxy.server); }
  });

  it('reports unavailable research without pretending a search happened', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: '先按固定导师框架分析。' } }] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const proxy = await startProxy({ apiKey: 'test-key', baseUrl: 'https://example.test' });
    try {
      const response = await nativeFetch(`${proxy.baseUrl}/api/mentor/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: '这个专业适合什么岗位？' }], profile: { major: '新媒体技术' } }),
      });
      expect(response.status).toBe(200);
      const research = JSON.parse(decodeURIComponent(response.headers.get('X-PathMap-Mentor-Research') ?? ''));
      expect(research.status).toBe('unavailable');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    } finally { await stopProxy(proxy.server); }
  });

  it('keeps the fixed-mentor answer available when field search fails', async () => {
    const fetchMock = vi.fn(async (url: string) => url === 'https://api.tavily.com/search'
      ? new Response('{}', { status: 503 })
      : new Response(JSON.stringify({ choices: [{ message: { content: '没有可靠检索资料，先给出一般性行动框架。' } }] }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const proxy = await startProxy({ apiKey: 'test-key', searchApiKey: 'search-key', baseUrl: 'https://example.test' });
    try {
      const response = await nativeFetch(`${proxy.baseUrl}/api/mentor/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: '前端工程师怎么准备？' }], profile: { targetRole: '前端工程师' } }),
      });
      expect(response.status).toBe(200);
      const research = JSON.parse(decodeURIComponent(response.headers.get('X-PathMap-Mentor-Research') ?? ''));
      expect(research.status).toBe('failed');
      expect(await response.text()).toContain('一般性行动框架');
      expect(fetchMock).toHaveBeenCalledTimes(2);
    } finally { await stopProxy(proxy.server); }
  });

  it('rejects invalid scenario and layer values before calling the model', async () => {
    const modelFetch = vi.fn();
    vi.stubGlobal('fetch', modelFetch);
    const proxy = await startProxy({ apiKey: 'test-key' });
    try {
      const response = await nativeFetch(`${proxy.baseUrl}/api/mentor/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: '你好' }], scenario: 'unknown', layer: 'unknown' }),
      });
      expect(response.status).toBe(400);
      expect(modelFetch).not.toHaveBeenCalled();
    } finally { await stopProxy(proxy.server); }
  });

  it('serves a deterministic crisis response without requiring a model key', async () => {
    const modelFetch = vi.fn();
    vi.stubGlobal('fetch', modelFetch);
    const proxy = await startProxy({ searchApiKey: 'search-key' });
    try {
      const response = await nativeFetch(`${proxy.baseUrl}/api/mentor/chat`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: '我不想活了' }], profile: { major: '计算机科学', targetRole: '前端工程师' } }),
      });
      expect(response.status).toBe(200);
      expect(response.headers.get('X-PathMap-Agent-Skill')).toBe('safety');
      expect(response.headers.get('X-PathMap-Mentor-Route')).toBeNull();
      expect(await response.text()).toContain('你的安全比这次选择更重要');
      expect(modelFetch).not.toHaveBeenCalled();
    } finally { await stopProxy(proxy.server); }
  });
});
