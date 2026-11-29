import type { CareerMatchingInput, Confidence, UserCareerProfile } from '../types';

const confidenceRank: Record<Confidence, number> = { unknown: 0, low: 1, medium: 2, high: 3 };

export function deriveConfidence(value: number): Confidence {
  if (value >= 0.75) return 'high';
  if (value >= 0.45) return 'medium';
  return 'low';
}

export function combineConfidence(values: Confidence[]): Confidence {
  if (!values.length) return 'unknown';
  return values.reduce((current, value) => confidenceRank[value] < confidenceRank[current] ? value : current, 'high');
}

export function buildUserCareerProfile(input: CareerMatchingInput): UserCareerProfile {
  const normalizedDimensions: Record<string, number> = {};
  const dimensions = input.assessment?.dimensions ?? [];
  for (const dimension of dimensions) {
    normalizedDimensions[`${dimension.module}:${dimension.dimension}`] = dimension.score;
  }
  const background = input.background;
  const skillCount = Object.values(background.skills).filter(level => level !== 'unknown').length;
  const personalEvidenceCount = [background.personalInterests, background.communityExperience, background.contentExperience, background.communicationEvidence, background.analyticalEvidence].filter(value => value?.trim()).length;
  const backgroundChecks = [
    Boolean(background.education),
    background.workExperienceYears !== undefined,
    Boolean(background.projectExperience?.trim()),
    skillCount >= 3,
    personalEvidenceCount >= 2,
  ];
  const workStyleCount = Object.values(input.workStyle).filter(value => typeof value === 'number').length;
  const completeness = (input.assessment ? 0.35 : 0)
    + (backgroundChecks.filter(Boolean).length / backgroundChecks.length) * 0.3
    + Math.min(workStyleCount / 4, 1) * 0.2
    + (Boolean(input.profile.major.trim()) ? 0.075 : 0)
    + (Boolean(input.profile.stage.trim()) ? 0.075 : 0);
  const warnings: string[] = [];
  if (!input.assessment) warnings.push('尚无测评结果：兴趣、性格与价值维度不会按 0 分处理，而是在匹配时降低覆盖度。');
  if (background.workExperienceYears === undefined) warnings.push('工作年限未填写，发展条件与当前准备度将降低置信度。');
  if (!background.projectExperience?.trim()) warnings.push('项目经历未填写，无法充分判断实践准备度。');
  if (skillCount < 3) warnings.push('技能证据不足，建议先完成技能自评。');
  if (personalEvidenceCount < 2) warnings.push('个人兴趣与经历证据较少，建议补充喜欢做的事、社群/内容经历和可验证产出。');
  if (workStyleCount < 4) warnings.push('工作方式偏好不足，已完成项会按权重重新归一化。');
  return {
    version: 1,
    assessmentBankVersion: input.assessment?.bankVersion ?? null,
    assessmentDimensions: dimensions,
    normalizedDimensions,
    background,
    workStyle: input.workStyle,
    completeness: Math.round(completeness * 100) / 100,
    confidence: deriveConfidence(completeness),
    warnings,
  };
}
