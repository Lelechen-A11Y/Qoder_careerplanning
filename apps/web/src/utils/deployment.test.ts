import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('静态演示模式', () => {
  it('导师接口直接提示不可用且不发送网络请求', async () => {
    vi.stubEnv('VITE_STATIC_DEMO', 'true');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { streamMentorReply } = await import('../agent/mentorClient');

    const consume = async () => {
      const chunks: string[] = [];
      for await (const chunk of streamMentorReply([], {})) chunks.push(chunk);
      return chunks;
    };

    await expect(consume()).rejects.toThrow('静态演示版');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
