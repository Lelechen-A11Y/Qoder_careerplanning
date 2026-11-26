/**
 * 「雪峰视角」生涯参谋的前端调用层。
 *
 * 安全边界：这里只请求同源的 /api/mentor/chat，浏览器里没有任何 API Key。
 * 密钥由 apps/web/agent-host 在 Node 侧读取并转发。
 */

export interface MentorTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface MentorProfilePayload {
  major?: string;
  stage?: string;
  schoolTier?: string;
  scoreRange?: string;
  subjects?: string;
  strengths?: string;
  decisionGoal?: string;
  budget?: string;
  preferences?: string[];
  bottomLines?: string[];
  weeklyHours?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readDelta(raw: unknown): string {
  if (!isRecord(raw)) return '';
  const choices = raw.choices;
  if (!Array.isArray(choices) || !choices.length) return '';
  const first = choices[0];
  if (!isRecord(first)) return '';
  const delta = first.delta;
  if (!isRecord(delta)) return '';
  return typeof delta.content === 'string' ? delta.content : '';
}

/**
 * 向服务端发起提问，逐段 yield 模型输出的文本。
 * 抛出的 Error 里是可直接展示给学生的中文说明。
 */
export async function* streamMentorReply(
  turns: MentorTurn[],
  profile: MentorProfilePayload,
  signal?: AbortSignal,
): AsyncGenerator<string> {
  let response: Response;
  try {
    response = await fetch('/api/mentor/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: turns, profile }),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    throw new Error('连不上本地回答服务。确认 dev 服务在运行，然后重试。');
  }

  if (!response.ok) {
    const detail: unknown = await response.json().catch(() => null);
    const message = isRecord(detail) && typeof detail.error === 'string' ? detail.error : `回答服务返回 ${response.status}`;
    throw new Error(message);
  }

  const body = response.body;
  if (!body) throw new Error('回答服务没有返回内容。');
  const contentType = response.headers.get('Content-Type') ?? '';
  if (contentType.includes('application/json')) {
    const detail: unknown = await response.json().catch(() => null);
    throw new Error(isRecord(detail) && typeof detail.error === 'string' ? detail.error : '回答服务返回了异常内容。');
  }

  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        let parsed: unknown;
        try {
          parsed = JSON.parse(payload);
        } catch {
          continue;
        }
        if (isRecord(parsed) && typeof parsed.error === 'string') throw new Error(parsed.error);
        const delta = readDelta(parsed);
        if (delta) yield delta;
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    throw error instanceof Error ? error : new Error('回答中断，请重试。');
  } finally {
    void reader.cancel().catch(() => undefined);
  }
}
