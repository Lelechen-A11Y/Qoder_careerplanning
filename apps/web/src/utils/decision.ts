import { bottomLineLabels, careerDetails, preferenceLabels } from '../data/productData';
import type { Career, ExperienceRecord, UserProfile } from '../types';

export type RecommendationStatus = 'recommended' | 'conditional' | 'excluded';
export type RecommendationLayer = 'bottom-line' | 'feasibility' | 'preference' | 'evidence' | 'reversibility';
export type RecommendationTone = 'positive' | 'warning' | 'negative' | 'neutral';

export interface RecommendationReason {
  layer: RecommendationLayer;
  tone: RecommendationTone;
  title: string;
  detail: string;
}

export interface CareerAssessment {
  career: Career;
  conflicts: string[];
  matches: string[];
  eligible: boolean;
  recommendable: boolean;
  status: RecommendationStatus;
  exclusionType: 'bottom-line' | 'feasibility' | null;
  score: number;
  rankScore: number;
  constraints: string[];
  reasons: RecommendationReason[];
  warnings: string[];
  unknowns: string[];
  evidenceConfidence: 'low' | 'medium' | 'high';
  reversibilityLevel: 'high' | 'medium' | 'low';
}

const costRank = { free: 0, low: 1, medium: 2, high: 3 };
const budgetRank: Record<string, number> = { low: 1, medium: 2, flexible: 3 };
const reversibilityRank = { high: 2, medium: 1, low: 0 };
const statusRank: Record<RecommendationStatus, number> = { recommended: 0, conditional: 1, excluded: 2 };

export function isCostWithinBudget(budget: string | undefined, costLevel: keyof typeof costRank): boolean {
  return !budget || budgetRank[budget] === undefined || costRank[costLevel] <= budgetRank[budget];
}

export function getConflicts(career: Career, bottomLines: string[]): string[] {
  return career.conflictTags.filter(tag => bottomLines.includes(tag)).map(tag => bottomLineLabels[tag] ?? tag);
}

function daysUntil(date: string, now: Date): number {
  const target = new Date(`${date.slice(0, 10)}T12:00:00Z`);
  const current = new Date(`${now.toISOString().slice(0, 10)}T12:00:00Z`);
  return Math.round((target.getTime() - current.getTime()) / 86_400_000);
}

export function assessCareer(career: Career, profile: UserProfile, now = new Date()): CareerAssessment {
  const detail = careerDetails[career.id];
  const conflicts = getConflicts(career, profile.bottomLines);
  const matches = detail.preferences.filter(preference => profile.preferences.includes(preference));
  const reasons: RecommendationReason[] = [];
  const warnings: string[] = [];
  const unknowns: string[] = [];
  let status: RecommendationStatus = 'recommended';
  let exclusionType: CareerAssessment['exclusionType'] = null;

  if (conflicts.length > 0) {
    status = 'excluded';
    exclusionType = 'bottom-line';
    reasons.push({ layer: 'bottom-line', tone: 'negative', title: '触及硬底线', detail: `与已设置的底线冲突：${conflicts.join('、')}。` });
  } else {
    reasons.push({ layer: 'bottom-line', tone: 'positive', title: '未触及硬底线', detail: '当前没有发现与已设置底线的直接冲突。' });
  }

  const budgetLimit = profile.budget ? budgetRank[profile.budget] : undefined;
  const budgetBlocked = !isCostWithinBudget(profile.budget, detail.costLevel);
  if (budgetBlocked && status !== 'excluded') {
    status = 'excluded';
    exclusionType = 'feasibility';
  }
  if (budgetBlocked) {
    const message = `当前试错预算不足以覆盖该方向的验证成本（${detail.cost}）。`;
    warnings.push(message);
    reasons.push({ layer: 'feasibility', tone: 'negative', title: '预算约束不满足', detail: message });
  } else if (budgetLimit !== undefined) {
    reasons.push({ layer: 'feasibility', tone: 'positive', title: '验证成本在预算内', detail: detail.cost });
  } else {
    unknowns.push('尚未填写试错预算，成本可及性仍需确认。');
  }

  if (profile.weeklyHours && profile.weeklyHours < detail.hours) {
    const message = `当前每周可投入 ${profile.weeklyHours} 小时，低于建议的 ${detail.hours} 小时；需要把任务拆成更长时间。`;
    warnings.push(message);
    reasons.push({ layer: 'feasibility', tone: 'warning', title: '时间投入偏紧', detail: message });
    if (status === 'recommended') status = 'conditional';
  } else if (profile.weeklyHours) {
    reasons.push({ layer: 'feasibility', tone: 'positive', title: '时间投入可覆盖', detail: `建议每周 ${detail.hours} 小时，当前可投入 ${profile.weeklyHours} 小时。` });
  } else {
    unknowns.push('尚未填写每周可投入时间，暂时无法判断执行强度。');
  }

  if (profile.deadline) {
    const remainingDays = daysUntil(profile.deadline, now);
    if (remainingDays < 0) {
      const message = '决策节点已经过去，建议先重新确认时间窗口。';
      warnings.push(message);
      reasons.push({ layer: 'feasibility', tone: 'warning', title: '决策节点已过', detail: message });
      if (status === 'recommended') status = 'conditional';
    } else if (remainingDays < detail.evidenceWeeks * 7) {
      const message = `距离决策节点约 ${remainingDays} 天，短于形成首轮证据所需的 ${detail.evidenceWeeks} 周。`;
      warnings.push(message);
      reasons.push({ layer: 'feasibility', tone: 'warning', title: '验证窗口偏短', detail: message });
      if (status === 'recommended') status = 'conditional';
    } else {
      reasons.push({ layer: 'feasibility', tone: 'positive', title: '具备首轮验证窗口', detail: `距离决策节点约 ${remainingDays} 天，可覆盖约 ${detail.evidenceWeeks} 周的首轮验证。` });
    }
  } else {
    unknowns.push('尚未填写决策节点，暂时无法判断验证时间是否充足。');
  }

  const scenarioMatch = Boolean(profile.decisionScenario && detail.scenarioFit.includes(profile.decisionScenario));
  if (!profile.decisionScenario) {
    unknowns.push('尚未选择决策场景，场景匹配度暂不参与排序。');
  } else if (scenarioMatch) {
    reasons.push({ layer: 'preference', tone: 'positive', title: '适配当前决策场景', detail: '该方向的验证方式与当前决策问题较匹配。' });
  } else {
    const message = '该方向与当前决策场景的匹配较弱，建议仅作为补充对照。';
    warnings.push(message);
    reasons.push({ layer: 'preference', tone: 'warning', title: '场景匹配较弱', detail: message });
    if (status === 'recommended') status = 'conditional';
  }

  if (matches.length > 0) {
    reasons.push({ layer: 'preference', tone: 'positive', title: '偏好有交集', detail: `匹配 ${matches.length} 项已填偏好：${matches.map(value => preferenceLabels[value] ?? value).join('、')}。` });
  } else {
    unknowns.push('暂无明确的偏好匹配，建议先通过微体验补充证据。');
  }

  if (detail.evidenceConfidence === 'low') {
    const message = '当前职业资料为演示样本，市场结论需要重新核验。';
    unknowns.push(message);
    reasons.push({ layer: 'evidence', tone: 'neutral', title: '证据置信度低', detail: message });
  } else {
    reasons.push({ layer: 'evidence', tone: 'neutral', title: '资料置信度', detail: `当前证据等级为 ${detail.evidenceConfidence}。` });
  }
  unknowns.push(detail.qualification);

  if (detail.reversibilityLevel === 'low') {
    const message = '该方向的退出成本较高，需要更保守的验证顺序。';
    warnings.push(message);
    reasons.push({ layer: 'reversibility', tone: 'warning', title: '可逆性偏低', detail: message });
    if (status === 'recommended') status = 'conditional';
  } else {
    reasons.push({ layer: 'reversibility', tone: 'positive', title: '可逆性较好', detail: detail.reversible });
  }

  const rankScore = matches.length * 2 + (scenarioMatch ? 1 : 0) + reversibilityRank[detail.reversibilityLevel];
  return {
    career,
    conflicts,
    matches,
    eligible: status !== 'excluded',
    recommendable: status !== 'excluded',
    status,
    exclusionType,
    score: matches.length,
    rankScore,
    constraints: [
      profile.weeklyHours && profile.weeklyHours < detail.hours
        ? `当前每周 ${profile.weeklyHours} 小时，建议将 ${detail.hours} 小时任务拆成两周完成`
        : `建议每周 ${detail.hours} 小时`,
      detail.qualification,
    ],
    reasons,
    warnings,
    unknowns,
    evidenceConfidence: detail.evidenceConfidence,
    reversibilityLevel: detail.reversibilityLevel,
  };
}

export function rankCareers(careers: Career[], profile: UserProfile, now = new Date()): CareerAssessment[] {
  return careers
    .map(career => assessCareer(career, profile, now))
    .sort((a, b) => statusRank[a.status] - statusRank[b.status]
      || b.rankScore - a.rankScore
      || reversibilityRank[b.reversibilityLevel] - reversibilityRank[a.reversibilityLevel]
      || a.career.title.localeCompare(b.career.title, 'zh-CN'));
}

export function reviewVerdict(crossed: string, evidence: string, energy: string): { title: string; description: string } {
  if (crossed === 'yes') return { title: '建议调整', description: '底线已被触及。先暂停新增投入，调整岗位条件或替代方向。排除不适合也是成功。' };
  if (crossed === 'uncertain' || evidence.trim().length < 15 || energy === 'drained') return { title: '建议补充验证', description: '现有证据不足或任务持续消耗精力。先补做一次低成本任务与一次访谈，再决定是否加码。' };
  return { title: '建议加码', description: '已有行动证据且未确认触碰底线。可以增加一次更接近真实工作的测试，仍保留退出条件。' };
}

export function experienceSummary(records: ExperienceRecord[], careerId: string) {
  return records.filter(record => record.careerId === careerId).at(-1);
}

export function dateAfter(date: string, days: number): string {
  const result = new Date(`${date.slice(0, 10)}T12:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}
