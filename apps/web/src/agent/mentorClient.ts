import type { AssessmentAgentContext } from '../assessment/types';
import type { MentorLayerPreference, MentorRouteMetadata, MentorScenarioSelection } from './mentorCatalog';
import type { MentorResearchFigure, MentorResearchResult, MentorResearchStatus } from './mentorResearchTypes';
import type { AgentSource } from '../types';
import { isStaticDemo, staticDemoMessage } from '../utils/deployment';

export interface MentorTurn { role: 'user' | 'assistant'; content: string }
export interface MentorProfilePayload {
  major?: string; targetRole?: string; stage?: string; schoolTier?: string; scoreRange?: string; subjects?: string; strengths?: string; decisionGoal?: string; decisionScenario?: string; deadline?: string; workStyle?: string; budget?: string; preferences?: string[]; bottomLines?: string[]; weeklyHours?: number; assessment?: AssessmentAgentContext; scenario?: MentorScenarioSelection; layer?: MentorLayerPreference;
}
export interface ExperienceFeedbackPayload {
  careerId: string;
  output: string;
  energy: 'energized' | 'neutral' | 'drained';
  crossedBottomLine: boolean;
}
interface StreamCallbacks {
  onRoute?: (id: string, label: string, metadata?: MentorRouteMetadata) => void;
  onSources?: (sources: AgentSource[]) => void;
  onResearch?: (research: MentorResearchResult) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseRouteMetadata(raw: unknown): MentorRouteMetadata | undefined {
  if (!isRecord(raw) || typeof raw.scenario !== 'string' || typeof raw.scenarioLabel !== 'string' || !Array.isArray(raw.layers) || !Array.isArray(raw.mentors)) return undefined;
  const mentors = raw.mentors.filter((item): item is MentorRouteMetadata['mentors'][number] => isRecord(item) && typeof item.id === 'string' && typeof item.name === 'string' && (item.layer === 'practical' || item.layer === 'inner') && typeof item.expertise === 'string');
  if (!mentors.length) return undefined;
  return {
    scenario: raw.scenario as MentorRouteMetadata['scenario'],
    scenarioLabel: raw.scenarioLabel,
    layers: raw.layers.filter((item): item is MentorRouteMetadata['layers'][number] => item === 'practical' || item === 'inner'),
    mentors,
    innerTriggered: raw.innerTriggered === true,
    familyContext: raw.familyContext === true,
    failureConcern: raw.failureConcern === true,
  };
}

function parseResearchMetadata(raw: unknown): MentorResearchResult | undefined {
  if (!isRecord(raw) || !['completed', 'not-applicable', 'unavailable', 'failed'].includes(String(raw.status)) || !Array.isArray(raw.figures)) return undefined;
  const figures = raw.figures.filter((item): item is MentorResearchFigure => isRecord(item)
    && typeof item.id === 'string'
    && typeof item.name === 'string'
    && typeof item.role === 'string'
    && typeof item.perspective === 'string'
    && typeof item.evidence === 'string'
    && Array.isArray(item.sourceIds)
    && item.sourceIds.every(id => typeof id === 'string'));
  return {
    status: raw.status as MentorResearchStatus,
    query: typeof raw.query === 'string' ? raw.query : undefined,
    figures,
    notice: typeof raw.notice === 'string' ? raw.notice : undefined,
  };
}

function readDelta(raw: unknown): string {
  if (!isRecord(raw) || !Array.isArray(raw.choices) || !isRecord(raw.choices[0]) || !isRecord(raw.choices[0].delta)) return '';
  const content = raw.choices[0].delta.content;
  return typeof content === 'string' ? content : '';
}

async function* streamMentorRequest(path: string, body: unknown, signal?: AbortSignal, callbacks: StreamCallbacks = {}): AsyncGenerator<string> {
  if (isStaticDemo) throw new Error(staticDemoMessage);
  let response: Response;
  try {
    response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    throw new Error('连不上 AI 服务，请检查网络后重试。');
  }
  if (!response.ok) {
    const detail: unknown = await response.json().catch(() => null);
    throw new Error(isRecord(detail) && typeof detail.error === 'string' ? detail.error : `AI 服务返回 ${response.status}`);
  }
  const routeId = response.headers.get('X-PathMap-Agent-Skill');
  const encodedLabel = response.headers.get('X-PathMap-Agent-Skill-Label');
  let routeMetadata: MentorRouteMetadata | undefined;
  const encodedRoute = response.headers.get('X-PathMap-Mentor-Route');
  if (encodedRoute) {
    try { routeMetadata = parseRouteMetadata(JSON.parse(decodeURIComponent(encodedRoute))); } catch { routeMetadata = undefined; }
  }
  if (routeId && encodedLabel) {
    try { callbacks.onRoute?.(routeId, decodeURIComponent(encodedLabel), routeMetadata); } catch { callbacks.onRoute?.(routeId, encodedLabel, routeMetadata); }
  }
  const encodedSources = response.headers.get('X-PathMap-Mentor-Sources');
  if (encodedSources) {
    try {
      const parsed: unknown = JSON.parse(decodeURIComponent(encodedSources));
      if (Array.isArray(parsed)) callbacks.onSources?.(parsed as AgentSource[]);
    } catch { callbacks.onSources?.([]); }
  }
  const encodedResearch = response.headers.get('X-PathMap-Mentor-Research');
  if (encodedResearch) {
    try {
      const parsed = parseResearchMetadata(JSON.parse(decodeURIComponent(encodedResearch)));
      if (parsed) callbacks.onResearch?.(parsed);
    } catch { callbacks.onResearch?.({ status: 'failed', figures: [], notice: '领域人物研究结果解析失败。' }); }
  }
  if (!response.body) throw new Error('AI 服务没有返回内容。');
  const reader = response.body.getReader();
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
        try { parsed = JSON.parse(payload); } catch { continue; }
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

export async function* streamMentorReply(turns: MentorTurn[], profile: MentorProfilePayload, signal?: AbortSignal, onRoute?: (id: string, label: string, metadata?: MentorRouteMetadata) => void, onSources?: (sources: AgentSource[]) => void, onResearch?: (research: MentorResearchResult) => void): AsyncGenerator<string> {
  yield* streamMentorRequest('/api/mentor/chat', { messages: turns, profile, scenario: profile.scenario ?? 'auto', layer: profile.layer ?? 'auto' }, signal, { onRoute, onSources, onResearch });
}

export async function* streamExperienceFeedback(input: ExperienceFeedbackPayload, signal?: AbortSignal, onRoute?: (id: string, label: string) => void, onSources?: (sources: AgentSource[]) => void): AsyncGenerator<string> {
  yield* streamMentorRequest('/api/mentor/experience', input, signal, { onRoute, onSources });
}

export async function* streamAssessmentAnalysis(profile: MentorProfilePayload, signal?: AbortSignal, onSources?: (sources: AgentSource[]) => void): AsyncGenerator<string> {
  yield* streamMentorRequest('/api/mentor/assessment-analysis', { profile }, signal, { onSources });
}
