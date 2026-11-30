import type { CareerAdvice, CareerMatchResult, CareerMatchingInput, GapAnalysis, GrowthPlan } from './types';
import { createRuleAdvice } from './services/careerAdvice';
import { analyzeSkillGaps, CareerMatchingEngine } from './services/CareerMatchingEngine';
import { createGrowthPlan } from './services/growthPlan';
import { isStaticDemo } from '../utils/deployment';

const engine = new CareerMatchingEngine();

async function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  if (isStaticDemo) throw new Error('静态演示版未连接服务端，使用本地规则计算。');
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  const data = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(data.error ?? '请求失败，请稍后重试。');
  return data;
}

export async function requestCareerMatch(input: CareerMatchingInput, signal?: AbortSignal) {
  try {
    const data = await post<{ results: CareerMatchResult[]; disclaimer: string }>('/api/career-matching', input, signal);
    return { ...data, computation: 'api' as const };
  } catch (error) {
    if (signal?.aborted) throw error;
    return { results: engine.match(input), disclaimer: '服务接口暂不可用，已使用同一版本算法在本机计算。匹配分数不是就业成功率。', computation: 'local' as const };
  }
}

export async function requestGapAnalysis(careerId: string, input: CareerMatchingInput): Promise<{ analysis: GapAnalysis; source: 'api' | 'local' }> {
  try {
    const data = await post<{ analysis: GapAnalysis }>('/api/gap-analysis', { careerId, input });
    return { analysis: data.analysis, source: 'api' };
  } catch { return { analysis: analyzeSkillGaps(careerId, input), source: 'local' }; }
}

export async function requestGrowthPlan(careerId: string, input: CareerMatchingInput): Promise<{ plan: GrowthPlan; source: 'api' | 'local' }> {
  try {
    const data = await post<{ plan: GrowthPlan }>('/api/growth-plan', { careerId, input });
    return { plan: data.plan, source: 'api' };
  } catch { return { plan: createGrowthPlan(careerId, input), source: 'local' }; }
}

export async function requestCareerComparison(careerIds: string[], input: CareerMatchingInput) {
  const local = engine.match(input).filter(item => careerIds.includes(item.careerId));
  try {
    const data = await post<{ results: CareerMatchResult[] }>('/api/career-compare', { ...input, careerIds });
    return { ...data, computation: 'api' as const };
  } catch { return { results: local, computation: 'local' as const }; }
}

export async function requestCareerAdvice(careerId: string, input: CareerMatchingInput, signal?: AbortSignal, feedback?: string) {
  try {
    return await post<{ advice: CareerAdvice; degraded: boolean; reason?: string }>('/api/agent/career-advice', { careerId, input, feedback }, signal);
  } catch (error) {
    if (signal?.aborted) throw error;
    return { advice: createRuleAdvice(careerId, input, feedback), degraded: true, reason: 'NETWORK_UNAVAILABLE' };
  }
}
