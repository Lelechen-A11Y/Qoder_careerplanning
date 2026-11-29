import { CATALOG_VERSION, careerCategories, careerProfiles, industries } from '../data/catalog';
import type { CareerMatchingInput, CareerMatchResult, CareerProfile, DimensionRequirement, GapAnalysis, MatchDimensionKey, MatchDimensionResult, PersonalEvidenceMatch, UserCareerProfile, WorkStylePreferences } from '../types';
import { buildUserCareerProfile, combineConfidence, deriveConfidence } from './profileBuilder';

export const WEIGHTS_VERSION = 'career-weights-2026.11-v1';
export const SCORE_VERSION = 'career-score-2026.11-v1';
const baseWeights: Record<MatchDimensionKey, number> = {
  personality: 0.2, interests: 0.2, abilities: 0.25, values: 0.15, workStyle: 0.1, development: 0.1,
};
const strategyWeights = {
  balanced: baseWeights,
  readiness: { personality: 0.15, interests: 0.1, abilities: 0.35, values: 0.1, workStyle: 0.1, development: 0.2 },
  potential: { personality: 0.15, interests: 0.25, abilities: 0.3, values: 0.1, workStyle: 0.05, development: 0.15 },
};
const labels: Record<MatchDimensionKey, string> = {
  personality: '性格与行为偏好', interests: '职业兴趣', abilities: '能力自评', values: '职业价值', workStyle: '工作方式', development: '发展条件',
};
const skillLevels = { unknown: -1, none: 0, learning: 1, familiar: 2, proficient: 3 };

function personalEvidence(career: CareerProfile, input: CareerMatchingInput): PersonalEvidenceMatch[] {
  const fields = [
    { label: '个人兴趣', value: input.background.personalInterests, relation: 'exploratory' as const },
    { label: '社群经历', value: input.background.communityExperience, relation: 'direct' as const },
    { label: '内容经历', value: input.background.contentExperience, relation: 'direct' as const },
    { label: '表达沟通证据', value: input.background.communicationEvidence, relation: 'direct' as const },
    { label: '分析证据', value: input.background.analyticalEvidence, relation: 'direct' as const },
    { label: '项目经历', value: input.background.projectExperience, relation: 'transferable' as const },
    { label: '喜欢的课程', value: input.profile.subjects, relation: 'transferable' as const },
    { label: '自述优势', value: input.profile.strengths, relation: 'transferable' as const },
  ].filter(item => item.value?.trim());
  const matches: PersonalEvidenceMatch[] = [];
  for (const signal of career.evidenceSignals ?? []) {
    for (const field of fields) {
      const keyword = signal.keywords.find(item => field.value?.toLowerCase().includes(item.toLowerCase()));
      if (!keyword) continue;
      matches.push({
        signalId: signal.id,
        label: signal.label,
        matchedText: `${field.label}中出现“${keyword}”`,
        relation: field.relation,
        reason: `${signal.label}与${signal.relatedTasks.join('、')}有关；${signal.note}`,
        confidence: 'low',
      });
      break;
    }
  }
  return matches;
}

function mergePersonalEvidence(score: number | null, matches: PersonalEvidenceMatch[], maxShare: number): { score: number | null; evidence: string[] } {
  if (!matches.length) return { score, evidence: [] };
  const affinity = { direct: 80, transferable: 68, exploratory: 55 };
  const weighted = matches.reduce((sum, item) => sum + affinity[item.relation], 0) / matches.length;
  return {
    score: score === null ? null : score * (1 - maxShare) + weighted * maxShare,
    evidence: matches.map(item => `${item.matchedText} → ${item.label}（${item.relation === 'direct' ? '直接自述证据' : item.relation === 'transferable' ? '可迁移证据' : '探索线索'}，低置信度，不等于岗位胜任保证）`),
  };
}

function matchDimensions(requirements: DimensionRequirement[], profile: UserCareerProfile) {
  let weighted = 0;
  let weight = 0;
  let known = 0;
  const evidence: string[] = [];
  for (const requirement of requirements) {
    const value = profile.normalizedDimensions[`${requirement.module}:${requirement.dimension}`];
    if (value === undefined) continue;
    const affinity = requirement.direction === 'high' ? value / 100 : (100 - value) / 100;
    weighted += affinity * requirement.importance;
    weight += requirement.importance;
    known += 1;
    evidence.push(`${requirement.module}/${requirement.dimension} ${value} 分，${requirement.direction === 'high' ? '偏好较高' : '偏好较低'}侧更贴近该画像（重要性 ${requirement.importance}，置信度 ${requirement.confidence}）`);
  }
  return { score: weight ? weighted / weight * 100 : null, coverage: requirements.length ? known / requirements.length : 0, evidence };
}

function matchWorkStyle(career: CareerProfile, preferences: WorkStylePreferences, communicationEvidence = '') {
  let weighted = 0;
  let weight = 0;
  let known = 0;
  const evidence: string[] = [];
  for (const requirement of career.workStyle) {
    let value = preferences[requirement.key];
    if (value === undefined && requirement.key === 'communication' && /沟通|表达|交流|主持|演讲/.test(communicationEvidence)) value = 80;
    if (value === undefined) continue;
    weighted += Math.max(0, 100 - Math.abs(requirement.target - value)) * requirement.importance;
    weight += requirement.importance;
    known += 1;
    evidence.push(`${requirement.key}：${preferences[requirement.key] === undefined ? '根据自述沟通经历保守估计' : `你的偏好 ${value}`}，职业画像参考值 ${requirement.target}`);
  }
  return { score: weight ? weighted / weight : null, coverage: career.workStyle.length ? known / career.workStyle.length : 0, evidence };
}

function currentSkillLevel(profile: UserCareerProfile, name: string) {
  return profile.background.skills[name] ?? profile.background.skills[name.toLowerCase()] ?? 'unknown';
}

function matchAbilities(career: CareerProfile, profile: UserCareerProfile) {
  const assessed = matchDimensions(career.abilities, profile);
  const items: Array<{ score: number; weight: number; evidence: string }> = [];
  for (const requirement of career.technicalSkills) {
    const current = currentSkillLevel(profile, requirement.name);
    if (current === 'unknown') continue;
    const target = skillLevels[requirement.requiredLevel];
    const score = Math.min(skillLevels[current] / target, 1) * 100;
    items.push({ score, weight: requirement.importance, evidence: `${requirement.name} 自评 ${current}，参考 ${requirement.requiredLevel}（技能证据，非客观能力考试）` });
  }
  const skillWeight = items.reduce((sum, item) => sum + item.weight, 0);
  const assessmentWeight = career.abilities.reduce((sum, item) => sum + (profile.normalizedDimensions[`${item.module}:${item.dimension}`] === undefined ? 0 : item.importance), 0);
  const totalWeight = skillWeight + assessmentWeight;
  const knownSkills = items.length;
  const knownAssessments = career.abilities.filter(item => profile.normalizedDimensions[`${item.module}:${item.dimension}`] !== undefined).length;
  const totalRequirements = career.abilities.length + career.technicalSkills.length;
  return {
    score: totalWeight ? ((items.reduce((sum, item) => sum + item.score * item.weight, 0)) + (assessed.score ?? 0) * assessmentWeight) / totalWeight : null,
    coverage: totalRequirements ? (knownSkills + knownAssessments) / totalRequirements : 0,
    evidence: [...items.map(item => item.evidence), ...assessed.evidence],
  };
}

function developmentResult(profile: UserCareerProfile) {
  const items: Array<{ score: number; weight: number; label: string }> = [];
  const background = profile.background;
  if (background.education) {
    items.push({ score: 100, weight: 0.2, label: `已填写学历：${background.education}（仅记录证据存在，不评价学历层次或判定准入）` });
  }
  if (background.workExperienceYears !== undefined) {
    items.push({ score: 100, weight: 0.25, label: `已填写工作年限：${background.workExperienceYears} 年（不据此推定经验质量）` });
  }
  if (background.projectExperience?.trim()) {
    items.push({ score: 100, weight: 0.35, label: '已填写项目经历，具体质量需在后续核验' });
  }
  if (background.internshipExperience?.trim()) {
    items.push({ score: 100, weight: 0.2, label: '已填写实习经历，具体质量需在后续核验' });
  }
  const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
  return {
    score: totalWeight ? items.reduce((sum, item) => sum + item.score * item.weight, 0) / totalWeight : null,
    coverage: totalWeight,
    evidence: items.map(item => item.label),
  };
}

function skillGaps(career: CareerProfile, profile: UserCareerProfile): GapAnalysis['skillGaps'] {
  return career.technicalSkills.flatMap(requirement => {
    const current = currentSkillLevel(profile, requirement.name);
    if (skillLevels[current] >= skillLevels[requirement.requiredLevel]) return [];
    const priority = requirement.importance === 3 ? 'high' as const : requirement.importance === 2 ? 'medium' as const : 'low' as const;
    return [{ skill: requirement.name, currentLevel: current, requiredLevel: requirement.requiredLevel, priority, suggestion: current === 'unknown' ? `先完成 ${requirement.name} 自评或最小练习，再决定学习投入。` : `围绕 ${requirement.name} 完成一个可验证练习，目标达到 ${requirement.requiredLevel}。` }];
  }).sort((a, b) => ({ high: 0, medium: 1, low: 2 })[a.priority] - ({ high: 0, medium: 1, low: 2 })[b.priority]);
}

function meanAvailable(values: Array<number | null>, weights = values.map(() => 1)): number | null {
  const available = values.map((value, index) => ({ value, weight: weights[index] })).filter((item): item is { value: number; weight: number } => item.value !== null);
  const total = available.reduce((sum, item) => sum + item.weight, 0);
  return total ? available.reduce((sum, item) => sum + item.value * item.weight, 0) / total : null;
}

function matchCareer(career: CareerProfile, input: CareerMatchingInput, profile: UserCareerProfile): CareerMatchResult {
  const evidenceMatches = personalEvidence(career, input);
  const personality = matchDimensions(career.personalityPreferences, profile);
  const assessedInterests = matchDimensions(career.interests, profile);
  const interestEvidence = mergePersonalEvidence(assessedInterests.score, evidenceMatches, 0.2);
  const interests = { ...assessedInterests, score: interestEvidence.score, evidence: [...assessedInterests.evidence, ...interestEvidence.evidence] };
  const assessedAbilities = matchAbilities(career, profile);
  const abilityMatches = evidenceMatches.filter(item => ['expression', 'analysis', 'communication', 'content', 'data', 'coordination', 'creation', 'market'].includes(item.signalId));
  const abilityEvidence = mergePersonalEvidence(assessedAbilities.score, abilityMatches, 0.15);
  const abilities = { ...assessedAbilities, score: abilityEvidence.score, evidence: [...assessedAbilities.evidence, ...abilityEvidence.evidence] };
  const values = matchDimensions(career.values, profile);
  const workStyle = matchWorkStyle(career, profile.workStyle, input.background.communicationEvidence);
  const development = developmentResult(profile);
  const raw = [
    { key: 'personality' as const, ...personality },
    { key: 'interests' as const, ...interests },
    { key: 'abilities' as const, ...abilities },
    { key: 'values' as const, ...values },
    { key: 'workStyle' as const, ...workStyle },
    { key: 'development' as const, ...development },
  ];
  const weights = strategyWeights[input.strategy];
  const availableWeight = raw.reduce((sum, item) => sum + (item.score === null ? 0 : weights[item.key]), 0);
  const dimensions: MatchDimensionResult[] = raw.map(item => ({
    key: item.key, label: labels[item.key], score: item.score === null ? null : Math.round(item.score * 10) / 10,
    weight: weights[item.key], effectiveWeight: item.score === null || !availableWeight ? 0 : weights[item.key] / availableWeight,
    coverage: Math.round(item.coverage * 100) / 100, evidence: item.evidence,
  }));
  const get = (key: MatchDimensionKey) => dimensions.find(item => item.key === key)?.score ?? null;
  const personJobFit = meanAvailable([get('personality'), get('interests'), get('values'), get('workStyle')], [0.3, 0.3, 0.2, 0.2]);
  const currentReadiness = meanAvailable([get('abilities'), get('development')], [0.4, 0.6]);
  const growthPotential = meanAvailable([get('abilities'), get('interests'), get('development')], [0.5, 0.25, 0.25]);
  const practicalFeasibility = meanAvailable([get('development'), get('workStyle'), get('values')], [0.5, 0.3, 0.2]);
  const gaps = skillGaps(career, profile);
  const strengths = dimensions.filter(item => item.score !== null && item.score >= 70).map(item => `${item.label}较贴近：${item.evidence[0] ?? '已有部分证据'}`);
  const unknowns = gaps.filter(item => item.currentLevel === 'unknown').map(item => `${item.skill} 水平未知`);
  if (personality.score === null) unknowns.push('性格行为偏好缺少对应测评维度');
  if (interests.score === null) unknowns.push('职业兴趣缺少对应测评维度');
  if (abilities.score === null) unknowns.push('能力自评缺少对应测评维度');
  if (values.score === null) unknowns.push('职业价值缺少对应测评维度');
  const dimensionCoverage = dimensions.reduce((sum, item) => sum + item.coverage, 0) / dimensions.length;
  const confidence = combineConfidence([profile.confidence, career.overallConfidence, deriveConfidence(dimensionCoverage)]);
  const major = input.profile.major.trim();
  const majorMatched = career.industryId === 'media' && /新媒体|传媒|新闻|广告|中文|市场|广播|影视|传播/.test(major);
  const matchReasons = [
    ...(majorMatched ? [`专业“${major}”与${career.name}的任务领域相关，但专业不等于能力证明`] : []),
    ...evidenceMatches.map(item => `${item.label}：${item.matchedText}，可联系到${career.dailyTasks[0]}等任务`),
  ].slice(0, 6);
  const round = (value: number | null) => value === null ? null : Math.round(value * 10) / 10;
  return {
    careerId: career.id, careerName: career.name, categoryId: career.categoryId, industryId: career.industryId, rank: 0,
    personJobFit: round(personJobFit), currentReadiness: round(currentReadiness), growthPotential: round(growthPotential), practicalFeasibility: round(practicalFeasibility),
    confidence, dimensions, strengths,
    gaps: [...gaps.map(item => `${item.skill}：当前 ${item.currentLevel}，目标 ${item.requiredLevel}`), ...dimensions.filter(item => item.score !== null && item.score < 50).map(item => `${item.label}与当前画像差距较大，需要真实体验验证`)],
    unknowns: [...new Set([...unknowns, ...career.unknowns])],
    matchReasons, evidenceMatches,
    dailyWorkPreview: career.dailyTasks.slice(0, 3),
    entryAdvantages: [...(majorMatched ? [`${major}专业提供相关领域基础`] : []), ...evidenceMatches.filter(item => item.relation !== 'exploratory').map(item => `${item.label}可作为${item.relation === 'direct' ? '直接' : '可迁移'}经历线索`)].slice(0, 4),
    risks: career.workEnvironment.slice(0, 3),
    recommendation: 'alternative', scoreVersion: SCORE_VERSION, catalogVersion: CATALOG_VERSION,
  };
}

export function overallScore(result: CareerMatchResult, strategy: CareerMatchingInput['strategy'] = 'balanced'): number | null {
  return meanAvailable(result.dimensions.map(item => item.score), result.dimensions.map(item => strategyWeights[strategy][item.key]));
}

export class CareerMatchingEngine {
  match(input: CareerMatchingInput): CareerMatchResult[] {
    const profile = buildUserCareerProfile(input);
    const careers = careerProfiles.filter(career => career.industryId === input.industryId && (!input.categoryId || career.categoryId === input.categoryId));
    const results = careers.map(career => matchCareer(career, input, profile));
    const overall = (result: CareerMatchResult) => meanAvailable(result.dimensions.map(item => item.score), result.dimensions.map(item => strategyWeights[input.strategy][item.key]));
    results.sort((a, b) => (overall(b) ?? -1) - (overall(a) ?? -1) || a.careerName.localeCompare(b.careerName, 'zh-CN') || a.careerId.localeCompare(b.careerId));
    return results.map((result, index) => {
      const score = overall(result);
      const modulesWithEvidence = new Set(profile.assessmentDimensions.filter(dimension => profile.normalizedDimensions[`${dimension.module}:${dimension.dimension}`] !== undefined).map(dimension => dimension.module));
      const hasEnoughEvidence = result.dimensions.filter(item => item.score !== null).length >= 3 && modulesWithEvidence.size >= 2;
      return { ...result, rank: index + 1, recommendation: hasEnoughEvidence && index === 0 && (score ?? 0) >= 60 ? 'primary' : hasEnoughEvidence && (score ?? 0) >= 55 ? 'secondary' : 'alternative' };
    });
  }

  detail(careerId: string): CareerProfile {
    const career = careerProfiles.find(item => item.id === careerId);
    if (!career) throw new Error('CAREER_NOT_FOUND');
    return career;
  }

  categories(industryId = 'computer') {
    return careerCategories.filter(item => item.industryId === industryId);
  }

  industries() {
    return industries;
  }
}

export function analyzeSkillGaps(careerId: string, input: CareerMatchingInput): GapAnalysis {
  const career = careerProfiles.find(item => item.id === careerId);
  if (!career) throw new Error('CAREER_NOT_FOUND');
  const profile = buildUserCareerProfile(input);
  const gaps = skillGaps(career, profile);
  const knownLevels = career.technicalSkills.map(item => currentSkillLevel(profile, item.name)).filter(level => level !== 'unknown').map(level => skillLevels[level]);
  const readiness = knownLevels.length ? knownLevels.reduce((sum, value) => sum + Math.max(value, 0) / 3 * 100, 0) / knownLevels.length : null;
  return {
    careerId,
    summary: gaps.length ? `发现 ${gaps.length} 项技能差距，优先处理高优先级技能。` : '已填写的核心技能均达到画像参考水平，仍需用项目证据验证。',
    skillGaps: gaps,
    strengths: career.technicalSkills.filter(item => skillLevels[currentSkillLevel(profile, item.name)] >= skillLevels[item.requiredLevel]).map(item => item.name),
    unknowns: career.technicalSkills.filter(item => currentSkillLevel(profile, item.name) === 'unknown').map(item => item.name),
    readiness: readiness === null ? null : Math.round(readiness * 10) / 10,
  };
}
