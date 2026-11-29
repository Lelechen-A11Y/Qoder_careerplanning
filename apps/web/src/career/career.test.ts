import { describe, expect, it } from 'vitest';
import type { AssessmentReport } from '../assessment/types';
import { careerCategories, careerProfiles, CATALOG_VERSION, COMPUTER_CATALOG_VERSION, industries, MEDIA_CATALOG_VERSION } from './data/catalog';
import { CareerMatchingEngine, analyzeSkillGaps, SCORE_VERSION, WEIGHTS_VERSION } from './services/CareerMatchingEngine';
import type { CareerMatchingInput } from './types';
import { validateCatalog, careerAdviceSchema } from './services/validation';
import { buildCareerAdviceMessages, createRuleAdvice } from './services/careerAdvice';

const assessment: AssessmentReport = {
  version: 1, bankVersion: 'test-v1', assessmentId: 'test-assessment', completedAt: '2026-11-29T00:00:00.000Z', totalAnswered: 40, totalQuestions: 40,
  dimensions: [
    { module: 'RIASEC', moduleName: '霍兰德', dimension: 'I', label: '研究', score: 90, answered: 10 },
    { module: 'RIASEC', moduleName: '霍兰德', dimension: 'C', label: '常规', score: 85, answered: 10 },
    { module: 'MBTI', moduleName: 'MBTI偏好', dimension: 'SN', label: '实感', score: 80, answered: 5 },
    { module: 'MBTI', moduleName: 'MBTI偏好', dimension: 'JP', label: '判断', score: 75, answered: 5 },
    { module: 'DISC', moduleName: 'DISC', dimension: 'C', label: '谨慎', score: 80, answered: 5 },
    { module: 'OCEAN', moduleName: '大五', dimension: 'C', label: '尽责', score: 85, answered: 5 },
    { module: 'OCEAN', moduleName: '大五', dimension: 'O', label: '开放', score: 70, answered: 5 },
    { module: 'ANCHOR', moduleName: '锚', dimension: 'TECH', label: '技术', score: 90, answered: 5 },
    { module: 'ANCHOR', moduleName: '锚', dimension: 'SECURITY', label: '安全', score: 70, answered: 5 },
    { module: 'APTITUDE', moduleName: '能力', dimension: 'LOGIC', label: '逻辑', score: 90, answered: 5 },
    { module: 'APTITUDE', moduleName: '能力', dimension: 'NUMERIC', label: '数理', score: 85, answered: 5 },
    { module: 'APTITUDE', moduleName: '能力', dimension: 'CLERICAL', label: '细节', score: 80, answered: 5 },
  ],
  moduleHighlights: {}, profileSummary: '测试画像', careerExploration: [], disclaimer: '探索性结果',
};

const input: CareerMatchingInput = {
  assessment,
  profile: { major: '计算机科学与技术', stage: 'job-seeking', bottomLines: [], preferences: ['技术成长'] },
  background: { education: 'bachelor', graduationStatus: 'studying', workExperienceYears: 1, projectExperience: '完成课程项目', skills: { Python: 'familiar', SQL: 'learning', React: 'learning', Linux: 'none' } },
  workStyle: { independence: 70, research: 75, technical: 85, stability: 60, communication: 55, pressure: 60 },
  industryId: 'computer', strategy: 'balanced',
};

const mediaAssessment: AssessmentReport = {
  ...assessment,
  dimensions: [
    { module: 'RIASEC', moduleName: '霍兰德', dimension: 'A', label: '艺术', score: 92, answered: 8 },
    { module: 'RIASEC', moduleName: '霍兰德', dimension: 'S', label: '社会', score: 88, answered: 8 },
    { module: 'RIASEC', moduleName: '霍兰德', dimension: 'E', label: '企业', score: 84, answered: 8 },
    { module: 'MBTI', moduleName: '性格偏好', dimension: 'EI', label: '外向', score: 90, answered: 6 },
    { module: 'DISC', moduleName: '行为风格', dimension: 'I', label: '影响', score: 86, answered: 6 },
    { module: 'OCEAN', moduleName: '大五', dimension: 'E', label: '外向性', score: 88, answered: 6 },
    { module: 'OCEAN', moduleName: '大五', dimension: 'O', label: '开放性', score: 82, answered: 6 },
    { module: 'ANCHOR', moduleName: '职业价值', dimension: 'AUTONOMY', label: '自主', score: 85, answered: 6 },
    { module: 'ANCHOR', moduleName: '职业价值', dimension: 'ENTRE', label: '创业', score: 80, answered: 6 },
    { module: 'APTITUDE', moduleName: '能力任务', dimension: 'VERBAL', label: '言语', score: 90, answered: 6 },
    { module: 'APTITUDE', moduleName: '能力任务', dimension: 'LOGIC', label: '逻辑', score: 86, answered: 6 },
    { module: 'APTITUDE', moduleName: '能力任务', dimension: 'NUMERIC', label: '数字', score: 78, answered: 6 },
  ],
};

const mediaInput: CareerMatchingInput = {
  assessment: mediaAssessment,
  profile: { major: '新媒体技术', stage: 'job-seeking', bottomLines: [], preferences: ['内容创作'], strengths: '表达沟通和用户分析' },
  background: {
    education: 'bachelor', graduationStatus: 'studying', projectExperience: '运营娱乐向账号并完成复盘',
    personalInterests: '喜欢追星和娱乐内容', communityExperience: '维护粉丝社群并组织线上活动',
    contentExperience: '撰写短视频脚本并完成基础剪辑', communicationEvidence: '善于表达和与人交流',
    analyticalEvidence: '能分析用户心理与舆情', skills: { '文案写作': 'familiar', '基础剪辑': 'learning' },
  },
  workStyle: { communication: 90, creativity: 85, pressure: 70, stability: 45 },
  industryId: 'media', strategy: 'balanced',
};

const mediaInputWithoutEvidence: CareerMatchingInput = {
  ...mediaInput,
  profile: { ...mediaInput.profile, strengths: undefined },
  background: { education: 'bachelor', projectExperience: '运营娱乐向账号并完成复盘', skills: {} },
};

describe('职业目录', () => {
  it('覆盖计算机行业要求的 7 个分类与 22 个岗位', () => {
    expect(careerCategories.filter(item => item.industryId === 'computer')).toHaveLength(7);
    expect(careerProfiles.filter(item => item.industryId === 'computer')).toHaveLength(22);
    expect(new Set(careerProfiles.map(item => item.id)).size).toBe(35);
    for (const id of ['frontend_engineer', 'backend_engineer', 'mobile_engineer', 'fullstack_engineer', 'embedded_engineer', 'ai_implementation_engineer', 'ml_engineer', 'algorithm_researcher', 'data_engineer', 'qa_engineer', 'automation_qa_engineer', 'ops_engineer', 'sre_engineer', 'devops_engineer', 'security_engineer', 'penetration_tester', 'product_manager', 'presales_engineer', 'ui_ux_designer', 'bank_technology', 'telecom_technology', 'public_security_technology']) expect(careerProfiles.some(item => item.id === id)).toBe(true);
  });

  it('所有画像严格通过校验且不冒充官方标准', () => {
    expect(() => validateCatalog(careerProfiles)).not.toThrow();
    for (const career of careerProfiles) {
      expect(career.dataSources.every(item => item.type === 'product-estimate')).toBe(true);
      expect(career.unknowns.length).toBeGreaterThan(0);
      expect(career.overallConfidence).toBe('low');
      expect([COMPUTER_CATALOG_VERSION, MEDIA_CATALOG_VERSION]).toContain(career.version);
      expect(career.growthPath.length).toBeGreaterThanOrEqual(3);
    }
    expect(industries[0].enabled).toBe(true);
  });

  it('提供 13 个文娱与新媒体方向及完整任务、作品、风险和未知项', () => {
    const media = careerProfiles.filter(item => item.industryId === 'media');
    expect(careerCategories.filter(item => item.industryId === 'media')).toHaveLength(4);
    expect(media).toHaveLength(13);
    expect(media.map(item => item.id)).toEqual(expect.arrayContaining(['artist_assistant', 'entertainment_social_media', 'entertainment_content_planner', 'entertainment_pr_specialist', 'brand_social_media', 'content_copywriter', 'live_operations', 'community_operations', 'media_specialist', 'brand_pr', 'event_planner', 'short_video_creator', 'marketing_specialist']));
    for (const career of media) {
      expect(career.version).toBe(MEDIA_CATALOG_VERSION);
      expect(career.dailyTasks.length).toBeGreaterThanOrEqual(3);
      expect(career.workEnvironment.length).toBeGreaterThanOrEqual(3);
      expect(career.projects.length).toBeGreaterThanOrEqual(2);
      expect(career.entryRequirements.length).toBeGreaterThanOrEqual(2);
      expect(career.unknowns.length).toBeGreaterThanOrEqual(3);
      expect(career.evidenceSignals?.length).toBeGreaterThanOrEqual(3);
      expect(career.dataSources[0].type).toBe('product-estimate');
    }
  });
});

describe('CareerMatchingEngine', () => {
  const engine = new CareerMatchingEngine();

  it('输出 22 个可解释结果、版本与四项指标', () => {
    const results = engine.match(input);
    expect(results).toHaveLength(22);
    expect(results[0].rank).toBe(1);
    for (const result of results) {
      expect(result.scoreVersion).toBe(SCORE_VERSION);
      expect(result.catalogVersion).toBe(CATALOG_VERSION);
      expect(result.dimensions).toHaveLength(6);
      expect(result.dimensions.every(item => item.effectiveWeight >= 0)).toBe(true);
      expect(result.personJobFit).toBeGreaterThanOrEqual(0);
      expect(result.currentReadiness).toBeLessThanOrEqual(100);
      expect(result.growthPotential).toBeLessThanOrEqual(100);
      expect(result.practicalFeasibility).toBeLessThanOrEqual(100);
    }
    expect(results.some(result => result.strengths.length > 0)).toBe(true);
  });

  it('基础权重符合规定且有效权重重新归一化', () => {
    const result = engine.match(input)[0];
    const weights = Object.fromEntries(result.dimensions.map(item => [item.key, item.weight]));
    expect(weights).toEqual({ personality: 0.2, interests: 0.2, abilities: 0.25, values: 0.15, workStyle: 0.1, development: 0.1 });
    expect(result.dimensions.reduce((sum, item) => sum + item.effectiveWeight, 0)).toBeCloseTo(1);
    expect(WEIGHTS_VERSION).toContain('2026.11');
  });

  it('缺失测评不会变成 0 分，并会降低置信度', () => {
    const results = engine.match({ ...input, assessment: null, background: { ...input.background, skills: {} } });
    for (const result of results) {
      expect(result.dimensions.find(item => item.key === 'personality')?.score).toBeNull();
      expect(result.dimensions.find(item => item.key === 'interests')?.score).toBeNull();
      expect(result.dimensions.find(item => item.key === 'abilities')?.score).toBeNull();
      expect(result.dimensions.find(item => item.key === 'values')?.score).toBeNull();
      expect(result.unknowns.some(item => item.includes('测评'))).toBe(true);
      expect(result.confidence).toBe('low');
    }
  });

  it('只有一项 MBTI 维度时不会决定推荐职业', () => {
    const single = { ...assessment, dimensions: assessment.dimensions.filter(item => item.module === 'MBTI').slice(0, 1) };
    const results = engine.match({ ...input, assessment: single });
    expect(results.every(result => result.recommendation === 'alternative')).toBe(true);
    expect(results.every(result => result.dimensions.find(item => item.key === 'interests')?.score === null)).toBe(true);
  });

  it('技能自评可形成能力证据，但没有测评时仍保持低置信度', () => {
    const results = engine.match({ ...input, assessment: null, background: { ...input.background, skills: { 'React 或 Vue': 'familiar' } } });
    const frontend = results.find(result => result.careerId === 'frontend_engineer')!;
    const ability = frontend.dimensions.find(item => item.key === 'abilities')!;
    expect(ability.score).not.toBeNull();
    expect(ability.evidence.some(item => item.includes('技能证据'))).toBe(true);
    expect(frontend.recommendation).toBe('alternative');
    expect(frontend.confidence).toBe('low');
  });

  it('支持分类筛选、行业隔离和确定性排序', () => {
    expect(engine.match({ ...input, categoryId: 'security' })).toHaveLength(2);
    expect(engine.match({ ...input, industryId: 'finance' })).toHaveLength(0);
    expect(engine.match(input)).toEqual(engine.match(input));
  });

  it('支持准备度与潜力排序策略', () => {
    expect(engine.match({ ...input, strategy: 'readiness' })[0].dimensions.find(item => item.key === 'abilities')?.weight).toBe(0.35);
    expect(engine.match({ ...input, strategy: 'potential' })[0].dimensions.find(item => item.key === 'interests')?.weight).toBe(0.25);
  });

  it('把追星、新媒体专业、表达与分析经历连接到具体媒体工作任务', () => {
    const results = engine.match(mediaInput);
    expect(results).toHaveLength(13);
    const social = results.find(item => item.careerId === 'entertainment_social_media')!;
    expect(social.evidenceMatches.map(item => item.signalId)).toEqual(expect.arrayContaining(['fandom', 'expression', 'analysis']));
    expect(social.matchReasons.some(item => item.includes('新媒体技术'))).toBe(true);
    expect(social.matchReasons.some(item => item.includes('追星'))).toBe(true);
    expect(social.dailyWorkPreview).toHaveLength(3);
    expect(social.entryAdvantages.some(item => item.includes('新媒体技术'))).toBe(true);
    expect(social.risks.length).toBeGreaterThanOrEqual(3);
    expect(social.evidenceMatches.every(item => item.confidence === 'low')).toBe(true);
  });

  it('个人证据只以 20% 兴趣和 15% 能力上限修正已有测评分数', () => {
    const baseline = new Map(engine.match(mediaInputWithoutEvidence).map(item => [item.careerId, item]));
    for (const result of engine.match(mediaInput)) {
      const base = baseline.get(result.careerId)!;
      const interest = result.dimensions.find(item => item.key === 'interests')!.score!;
      const baseInterest = base.dimensions.find(item => item.key === 'interests')!.score!;
      const ability = result.dimensions.find(item => item.key === 'abilities')!.score!;
      const baseAbility = base.dimensions.find(item => item.key === 'abilities')!.score!;
      expect(Math.abs(interest - baseInterest)).toBeLessThanOrEqual(20);
      expect(Math.abs(ability - baseAbility)).toBeLessThanOrEqual(15);
    }
  });

  it('单一兴趣不会伪造缺失维度或生成优先推荐', () => {
    const results = engine.match({
      ...mediaInput, assessment: null, workStyle: {},
      profile: { ...mediaInput.profile, strengths: undefined },
      background: { skills: {}, personalInterests: '喜欢追星' },
    });
    expect(results.every(item => item.recommendation === 'alternative')).toBe(true);
    for (const result of results) {
      for (const key of ['personality', 'interests', 'abilities', 'values']) {
        expect(result.dimensions.find(item => item.key === key)?.score).toBeNull();
      }
    }
  });

  it('AI 建议只接收派生证据，不发送原始兴趣与经历叙述', () => {
    const messages = buildCareerAdviceMessages('entertainment_social_media', mediaInput);
    const payload = JSON.stringify(JSON.parse(messages[1].content));
    expect(payload).toContain('"signalId":"fandom"');
    expect(payload).not.toContain('喜欢追星和娱乐内容');
    expect(payload).not.toContain('维护粉丝社群并组织线上活动');
    expect(payload).not.toContain('能分析用户心理与舆情');
  });

  it('规则降级建议遵守结构化长度约束', () => {
    const advice = createRuleAdvice('frontend_engineer', input, '目标'.repeat(250));
    expect(careerAdviceSchema.safeParse(advice).success).toBe(true);
    expect(advice.explanation.length).toBeLessThanOrEqual(1800);
    expect(advice.priorities.every(item => item.length <= 300)).toBe(true);
    expect(advice.source).toBe('rules');
  });

  it('技能差距区分 unknown、none 与达标', () => {
    const gap = analyzeSkillGaps('frontend_engineer', { ...input, background: { ...input.background, skills: { 'React 或 Vue': 'learning' } } });
    expect(gap.skillGaps.some(item => item.currentLevel === 'unknown')).toBe(true);
    expect(gap.unknowns.length).toBeGreaterThan(0);
    expect(gap.readiness).not.toBeNull();
    const unknownGap = analyzeSkillGaps('frontend_engineer', { ...input, background: { ...input.background, skills: {} } });
    expect(unknownGap.readiness).toBeNull();
    expect(unknownGap.skillGaps.every(item => item.currentLevel === 'unknown')).toBe(true);
    expect(() => analyzeSkillGaps('missing', input)).toThrow('CAREER_NOT_FOUND');
  });
});
