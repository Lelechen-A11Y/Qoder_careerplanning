import { careers } from '../../data/mockData';
import { careerDetails, preferenceLabels } from '../../data/productData';
import type { UserProfile } from '../../types';
import { assessCareer, type CareerAssessment } from '../../utils/decision';
import type { AssessmentReport, DimensionResult } from '../types';

export interface CareerExplorationSuggestion {
  careerId: string;
  title: string;
  status: CareerAssessment['status'];
  fitLevel: 'high' | 'medium' | 'low' | 'unknown' | 'excluded';
  fitScore: number;
  reasons: string[];
  capabilityChecks: string[];
  microExperiment: string;
  warnings: string[];
}

export interface AssessmentInsights {
  version: 1;
  generatedAt: string;
  careers: CareerExplorationSuggestion[];
  developmentSteps: Array<{ title: string; detail: string; deliverable: string }>;
  decisionBoundary: string;
}

const signals: Record<string, Partial<Record<DimensionResult['module'], string[]>>> = {
  bioinformatics: {
    RIASEC: ['I', 'C'],
    MBTI: ['SN', 'JP'],
    DISC: ['C', 'S'],
    OCEAN: ['C', 'O'],
    ANCHOR: ['TECH', 'SECURITY'],
    APTITUDE: ['LOGIC', 'NUMERIC'],
  },
  'new-media-operations': {
    RIASEC: ['E', 'A', 'S'],
    MBTI: ['EI', 'JP'],
    DISC: ['I', 'E'],
    OCEAN: ['E', 'O'],
    ANCHOR: ['AUTONOMY', 'ENTRE'],
    APTITUDE: ['VERBAL', 'COORDINATION'],
  },
  'data-analyst': {
    RIASEC: ['I', 'C'],
    MBTI: ['SN', 'JP'],
    DISC: ['C', 'S'],
    OCEAN: ['C', 'O'],
    ANCHOR: ['TECH', 'SECURITY'],
    APTITUDE: ['LOGIC', 'NUMERIC', 'CLERICAL'],
  },
};

const capabilityChecks: Record<string, string[]> = {
  bioinformatics: ['阅读并解释一份真实数据的字段与质控结果', '用 Python 或 R 完成一次可复现的数据清洗', '向非技术同伴说明分析结论与局限'],
  'new-media-operations': ['完成一次从选题到发布的真实内容', '记录制作耗时、反馈与修改过程', '区分阅读量、报名量等不同业务目标'],
  'data-analyst': ['用 SQL 或表格完成一次完整的数据清洗', '写清指标口径并发现异常', '把分析结论转成可执行的业务建议'],
};

function moduleRelativeScores(report: AssessmentReport, careerId: string): { score: number; evidence: number; labels: string[] } {
  let weighted = 0;
  let weight = 0;
  const labels: string[] = [];
  for (const moduleId of new Set(report.dimensions.map(item => item.module))) {
    const dimensions = report.dimensions.filter(item => item.module === moduleId);
    const minimum = Math.min(...dimensions.map(item => item.score));
    const maximum = Math.max(...dimensions.map(item => item.score));
    const selected = dimensions.filter(item => signals[careerId]?.[moduleId]?.includes(item.dimension));
    if (!selected.length) continue;
    const local = selected.reduce((sum, item) => {
      labels.push(item.label);
      return sum + (maximum === minimum ? 0.5 : (item.score - minimum) / (maximum - minimum));
    }, 0) / selected.length;
    weighted += local;
    weight++;
  }
  return { score: weight ? Math.round(weighted / weight * 100) : 0, evidence: weight, labels: [...new Set(labels)] };
}

function buildInsights(report: AssessmentReport, profile: UserProfile, now: Date): AssessmentInsights {
  const suggestions = careers.map(career => {
    const assessment = assessCareer(career, profile, now);
    const affinity = moduleRelativeScores(report, career.id);
    const reasons = [
      `已选底线与现实约束检查：${assessment.status === 'excluded' ? '当前不进入验证' : assessment.status === 'conditional' ? '可进入，但需先处理条件' : '当前可进入低成本验证'}。`,
    ];
    if (affinity.evidence && assessment.eligible) {
      reasons.push(`有 ${affinity.evidence} 个已选模块提供方向线索，涉及${affinity.labels.join('、')}；这只是模块内相对倾向，不是能力证明。`);
    }
    if (assessment.matches.length) reasons.push(`与已填偏好的交集：${assessment.matches.map(value => preferenceLabels[value] ?? value).join('、')}。`);
    if (!affinity.evidence) reasons.push('本次所选模块与该方向缺少直接对应线索，先用微体验补充证据。');
    const detail = careerDetails[career.id];
    return {
      careerId: career.id,
      title: career.title,
      status: assessment.status,
      fitLevel: !assessment.eligible ? 'excluded' as const : !affinity.evidence ? 'unknown' as const : affinity.score >= 65 ? 'high' as const : affinity.score >= 40 ? 'medium' as const : 'low' as const,
      fitScore: affinity.score,
      reasons,
      capabilityChecks: capabilityChecks[career.id],
      microExperiment: detail.microTask.brief,
      warnings: assessment.warnings,
    };
  }).sort((a, b) => {
    const excludedDelta = Number(a.status === 'excluded') - Number(b.status === 'excluded');
    return excludedDelta || b.fitScore - a.fitScore || a.title.localeCompare(b.title, 'zh-CN');
  });

  const viable = suggestions.filter(item => item.status !== 'excluded');
  const primary = viable[0];
  const fallback = viable.find(item => item.careerId !== primary?.careerId);
  const primaryCareer = careers.find(item => item.id === primary?.careerId);
  const detail = primary ? careerDetails[primary.careerId] : undefined;
  const developmentSteps = primary && detail ? [
    { title: '核实现实任务', detail: `围绕${primary.title}核对真实工作内容、入门条件和时间要求。`, deliverable: '记录 3 个岗位要求与 1 个仍未确认的问题。' },
    { title: '完成 20 分钟微体验', detail: detail.microTask.brief, deliverable: detail.microTask.deliverable },
    { title: '补齐一项可展示能力', detail: primaryCareer?.crossover ?? '围绕一个真实任务补齐关键技能，并保留可复现的产出。', deliverable: '提交一个能解释过程、结果与局限的小作品。' },
    { title: '复盘并决定下一步', detail: fallback ? `对比${primary.title}与${fallback.title}的精力、成本、退出难度和证据质量。` : '检查精力、成本、退出难度和证据质量。', deliverable: '写出继续、调整或暂停的一项理由与一个退出条件。' },
  ] : [
    { title: '复核约束', detail: '当前目录中的职业均未通过约束检查，不代表没有其他方向。', deliverable: '确认底线是否过严，以及哪些条件可以被低成本测试替代。' },
    { title: '补充个人决策信息', detail: '先明确可投入时间、预算和决策节点。', deliverable: '形成一份可执行的探索约束清单。' },
  ];

  return {
    version: 1,
    generatedAt: now.toISOString(),
    careers: suggestions,
    developmentSteps,
    decisionBoundary: '以上方向由本地规则生成，仅用于安排探索顺序；AI 不参与筛选、排名或最终选择。职业资料仍为演示样本，需用真实岗位与从业者经验核验。',
  };
}

export function generateAssessmentInsights(report: AssessmentReport, profile: UserProfile, now = new Date()): AssessmentInsights {
  return buildInsights(report, profile, now);
}
