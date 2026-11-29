import type { Career, ExperienceRecord, UserProfile } from '../types';
import { bottomLineLabels, careerDetails } from '../data/productData';
export function getConflicts(career: Career, bottomLines: string[]): string[] {
  return career.conflictTags.filter(tag => bottomLines.includes(tag)).map(tag => bottomLineLabels[tag] ?? tag);
}
/**
 * 纯函数加权评分：硬底线一票否决（eligible=false，score=-100）；
 * 专业/技能命中背景标签合计 +20；每项不同的偏好 +10；
 * 演示月薪中点（k/月）低于期望月薪（元/月）时 -20。
 * 未填写期望薪资不扣分。分数是排序依据，不是录用概率。
 * 保持原有返回结构，不修改职业、画像及其数组。
 */
export function assessCareer(career: Career, profile: UserProfile) {
  const detail = careerDetails[career.id];
  const matches = [...new Set(detail?.preferences ?? [])].filter(preference => profile.preferences.includes(preference));
  const conflicts = getConflicts(career, profile.bottomLines);
  const background = `${profile.major} ${profile.strengths ?? ''}`.normalize('NFKC').toLowerCase();
  const backgroundMatch = (career.backgroundTags ?? []).some(value => {
    const tag = value.trim().normalize('NFKC').toLowerCase();
    if (!tag) return false;
    // R、SQL 等英文技能按词边界匹配，避免把 research 中的 r 算作 R 技能。
    return /^[a-z0-9]+$/.test(tag)
      ? new RegExp(`(^|[^a-z0-9])${tag}($|[^a-z0-9])`, 'u').test(background)
      : background.includes(tag);
  });
  const salaryPenalty = typeof profile.expectedSalary === 'number' && Number.isFinite(profile.expectedSalary)
    && profile.expectedSalary > career.salaryMid * 1000 ? 20 : 0;
  const hours = detail?.hours ?? 3;
  return { career, conflicts, matches, eligible: conflicts.length === 0,
    score: conflicts.length ? -100 : (backgroundMatch ? 20 : 0) + matches.length * 10 - salaryPenalty,
    constraints: [
      profile.weeklyHours && profile.weeklyHours < hours ? `当前每周可投入 ${profile.weeklyHours} 小时，建议将 ${hours} 小时任务拆成两周完成` : `建议每周 ${hours} 小时`,
      detail?.qualification ?? '请核实具体岗位要求',
      backgroundMatch ? '专业/技能匹配 +20' : '暂无背景标签匹配',
      `偏好匹配 ${matches.length} 项 +${matches.length * 10}`,
      salaryPenalty ? '演示薪资中点低于期望 -20' : profile.expectedSalary === undefined ? '未设置期望薪资' : '演示薪资中点达到期望',
    ] };
}
/** 保留有效的主动选择顺序，以加权评分补齐至两个职业，不修改候选数组。 */
export function selectPlanCareers(candidates: Career[], profile: UserProfile, selectedIds: string[]): Career[] {
  const ranked = candidates.map(career => assessCareer(career, profile))
    .filter(result => result.eligible)
    .sort((a, b) => b.score - a.score || b.career.salaryMid - a.career.salaryMid)
    .map(result => result.career);
  const selected = selectedIds.map(id => ranked.find(career => career.id === id))
    .filter((career): career is Career => career !== undefined);
  return [...new Map([...selected, ...ranked].map(career => [career.id, career])).values()].slice(0, 2);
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
