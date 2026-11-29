import { z } from 'zod';
import type { AgentMessage, ExperienceRecord, LocalRequest, ReviewRecord, ThirtyDayPlan, UserProfile } from '../types';

export const STORAGE_VERSION = 1;

// 修改点：每个存储键有独立默认值，不能把对象、数组和 null 混为一谈。
export const DEFAULT_DATA = {
  'pathmap-profile': { major: '', stage: '', bottomLines: [], preferences: [], bottomLinesAnswered: false } as UserProfile,
  'pathmap-reviews': [] as ReviewRecord[],
  'pathmap-scenario': '',
  'pathmap-selection': [] as string[],
  'pathmap-experiences': [] as ExperienceRecord[],
  'pathmap-30-day-plan': null as ThirtyDayPlan | null,
  'pathmap-requests': [] as LocalRequest[],
  'pathmap-checked-tasks': [] as string[],
  agentMessages: [] as AgentMessage[],
};

const strings = z.array(z.string());
const careerId = z.enum(['bioinformatics', 'new-media-operations', 'data-analyst']);
const intent = z.enum(['overview', 'salary', 'market', 'ai-risk', 'learning', 'qualification', 'handoff']);
const date = z.iso.date();
const timestamp = z.union([z.iso.datetime({ offset: true }), date]);
const optionalDate = z.preprocess(value => value === '' ? undefined : value, date.optional());

const profileSchema: z.ZodType<UserProfile> = z.object({
  major: z.string().default(''), stage: z.string().default(''),
  bottomLines: strings.optional(), preferences: strings.default([]),
  bottomLinesAnswered: z.boolean().optional(),
  deadline: optionalDate, subjects: z.string().optional(), strengths: z.string().optional(),
  scoreRange: z.string().optional(), schoolTier: z.string().optional(), budget: z.string().optional(),
  weeklyHours: z.number().finite().min(1).max(40).optional(),
  decisionGoal: z.string().optional(), workStyle: z.string().optional(),
  expectedSalary: z.number().finite().nonnegative().optional(),
}).transform(value => ({
  ...value,
  // 修改点：旧版显式保存的 [] 视为已作答；新版默认值明确带 false。
  bottomLinesAnswered: value.bottomLinesAnswered ?? value.bottomLines !== undefined,
  bottomLines: value.bottomLines ?? [],
}));

const agentSchema = z.array(z.object({
  id: z.string(), role: z.enum(['user', 'assistant']), content: z.string(), createdAt: timestamp,
  intent: intent.optional(), trace: strings.optional(), handoff: z.boolean().optional(),
  sources: z.array(z.object({
    id: z.string(), title: z.string(), sourceName: z.string(), asOf: date, scope: z.string(),
  })).optional(),
}));

const schemas: Record<string, z.ZodType> = {
  'pathmap-profile': profileSchema,
  'pathmap-scenario': z.string(),
  'pathmap-selection': z.array(careerId).max(2),
  'pathmap-checked-tasks': strings,
  'pathmap-reviews': z.array(z.object({
    careerId: z.string(), status: z.enum(['ongoing', 'completed']), answers: strings,
    createdAt: timestamp.optional(), verdict: z.string().optional(),
  })),
  'pathmap-experiences': z.array(z.object({
    careerId, output: z.string(), energy: z.enum(['energized', 'neutral', 'drained']),
    crossedBottomLine: z.boolean(), createdAt: timestamp,
  })),
  'pathmap-30-day-plan': z.object({
    createdAt: timestamp, careerIds: z.array(careerId).min(1).max(2),
    milestones: z.array(z.object({ title: z.string(), description: z.string(), days: z.string() })),
    tasks: z.array(z.object({ week: z.string(), items: strings })),
    exitConditions: strings.optional(), reviewAt: optionalDate,
    weeklyHours: z.number().finite().min(1).max(40).optional(),
  }).nullable(),
  'pathmap-requests': z.array(z.object({
    id: z.string(), kind: z.enum(['expert', 'calibrator', 'hr']),
    title: z.string(), detail: z.string(), createdAt: timestamp,
  })),
};

const envelopeSchema = z.object({ version: z.literal(STORAGE_VERSION), data: z.unknown() });
const schemaFor = (key: string) => key.startsWith('pathmap-agent-') ? agentSchema : schemas[key];

function defaultFor<T>(key: string, fallback: T): T {
  const defaults = DEFAULT_DATA as Record<string, unknown>;
  const value = key.startsWith('pathmap-agent-') ? DEFAULT_DATA.agentMessages
    : Object.hasOwn(defaults, key) ? defaults[key] : fallback;
  // 防止调用者意外修改共享的 DEFAULT_DATA。
  return structuredClone(value) as T;
}

function warn(key: string, reason: string): void {
  // 不记录用户原文或完整存储内容。
  console.warn(`[PathMap storage] ${key}: ${reason}，已使用安全降级。`);
}

/** 兼容旧版裸数据；新版保存为 { version: 1, data }。无效数据按键独立降级。 */
export function getData<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined') return defaultFor(key, fallback);
    const raw = window.localStorage.getItem(key);
    if (raw === null) return defaultFor(key, fallback);
    const parsed: unknown = JSON.parse(raw);
    let payload = parsed;
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
      && (Object.hasOwn(parsed, 'version') || Object.hasOwn(parsed, 'data'))) {
      const envelope = envelopeSchema.safeParse(parsed);
      if (!envelope.success) {
        warn(key, '存储版本或封装格式不受支持');
        return defaultFor(key, fallback);
      }
      payload = envelope.data.data;
    }
    const result = schemaFor(key)?.safeParse(payload);
    if (!result?.success) {
      warn(key, '数据结构校验失败');
      return defaultFor(key, fallback);
    }
    return result.data as T;
  } catch {
    warn(key, '无法读取或解析本地数据');
    return defaultFor(key, fallback);
  }
}

/** 写入前同样校验；配额不足、禁用存储或数据不合法均返回 false。 */
export function saveData<T>(key: string, value: T): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const result = schemaFor(key)?.safeParse(value);
    if (!result?.success) {
      warn(key, '拒绝保存不合法的数据');
      return false;
    }
    window.localStorage.setItem(key, JSON.stringify({ version: STORAGE_VERSION, data: result.data }));
    return true;
  } catch {
    warn(key, '无法写入本地存储');
    return false;
  }
}

export function removeData(key: string): void {
  try { if (typeof window !== 'undefined') window.localStorage.removeItem(key); }
  catch { warn(key, '无法删除本地数据'); }
}
