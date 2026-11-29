export type AnalyticsEventName = 'page_view' | 'survey_started' | 'survey_completed' | 'career_compared' | 'career_match_generated' | 'experience_saved' | 'ai_feedback_requested' | 'plan_saved' | 'report_exported' | 'parent_share_created' | 'reminder_downloaded' | 'review_completed';

export interface AnalyticsEvent {
  name: AnalyticsEventName;
  at: string;
  props: Record<string, string | number | boolean>;
}

const allowedKeys = new Set(['path', 'careerId', 'status', 'mode', 'format']);
const STORAGE_KEY = 'pathmap-analytics-v1';

export function sanitizeAnalyticsProps(input: Record<string, unknown> = {}): Record<string, string | number | boolean> {
  const result: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(input)) {
    if (!allowedKeys.has(key)) continue;
    if (typeof value === 'string') result[key] = value.slice(0, 80);
    else if (typeof value === 'number' || typeof value === 'boolean') result[key] = value;
  }
  return result;
}

export function trackEvent(name: AnalyticsEventName, props: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  try {
    const previous = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]') as unknown;
    const events = Array.isArray(previous) ? previous.slice(-99) : [];
    events.push({ name, at: new Date().toISOString(), props: sanitizeAnalyticsProps(props) });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch { /* 埋点失败不影响业务流程 */ }
}
