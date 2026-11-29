import { guardMentorOutput } from './mentorSafety';

export interface ModelMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface MentorModelOptions {
  apiKey: string;
  baseUrl: string;
  model: string;
  maxTokens?: number;
  signal?: AbortSignal;
  responseFormat?: { type: 'json_schema'; json_schema: { name: string; schema: Record<string, unknown>; strict?: boolean } };
}

export class MentorModelError extends Error {
  constructor(message: string, readonly status = 502) {
    super(message);
  }
}

export async function generateMentorText(messages: ModelMessage[], options: MentorModelOptions): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort('timeout'), 30_000);
  const abort = () => controller.abort(options.signal?.reason);
  if (options.signal?.aborted) abort();
  else options.signal?.addEventListener('abort', abort, { once: true });

  try {
    const response = await fetch(`${options.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${options.apiKey}` },
      body: JSON.stringify({ model: options.model, stream: false, temperature: 0.4, max_tokens: options.maxTokens ?? 1400, messages, ...(options.responseFormat ? { response_format: options.responseFormat } : {}) }),
      signal: controller.signal,
    });
    if (!response.ok) {
      await response.text().catch(() => '');
      const hint = response.status === 401 ? '模型服务密钥无效或已过期' : response.status === 402 ? '模型服务余额不足' : response.status === 429 ? '模型服务正在限流，请稍后再试' : '模型服务返回异常';
      throw new MentorModelError(`${hint}（${response.status}）`);
    }
    const data: unknown = await response.json();
    if (typeof data !== 'object' || data === null) throw new MentorModelError('模型服务没有返回有效内容。');
    const choices = (data as { choices?: unknown }).choices;
    if (!Array.isArray(choices) || typeof choices[0] !== 'object' || choices[0] === null) throw new MentorModelError('模型服务没有返回有效内容。');
    const message = (choices[0] as { message?: unknown }).message;
    const content = typeof message === 'object' && message !== null ? (message as { content?: unknown }).content : undefined;
    if (typeof content !== 'string') throw new MentorModelError('模型服务没有返回文本。');
    return guardMentorOutput(content);
  } catch (error) {
    if (options.signal?.aborted) throw error;
    if (error instanceof MentorModelError) throw error;
    if (controller.signal.aborted) throw new MentorModelError('模型思考超时，请缩短问题后重试。', 504);
    throw new MentorModelError('连不上模型服务，请检查网络后重试。');
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', abort);
  }
}
