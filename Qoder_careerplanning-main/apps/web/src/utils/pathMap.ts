import type { Edge, Node } from '@xyflow/react';
import { MarkerType, Position } from '@xyflow/react';
import { bottomLineLabels, careerDetails, getDecisionScenario, getLifeStageLabel, preferenceLabels } from '../data/productData';
import type { UserProfile } from '../types';
import type { CareerAssessment } from './decision';

export type PathNodeKind = 'root' | 'profile' | 'goal' | 'constraint' | 'direction' | 'gap' | 'evidence' | 'review' | 'support';

export interface PathNodeData extends Record<string, unknown> {
  title: string;
  eyebrow: string;
  description: string;
  detail: string;
  items: string[];
  kind: PathNodeKind;
  tone: 'neutral' | 'positive' | 'warning' | 'negative';
}

export type PathNode = Node<PathNodeData>;

type PathCardContent = Pick<PathNodeData, 'title' | 'eyebrow' | 'description' | 'detail' | 'tone'> & { items?: string[] };

export interface PathMapInput {
  profile?: UserProfile;
  primary?: CareerAssessment;
  fallback?: CareerAssessment;
  assessments?: CareerAssessment[];
  evidenceCount?: number;
}

const workStyleLabels: Record<string, string> = {
  'deep-focus': '独立专注',
  collaboration: '沟通协作',
  varied: '任务多样',
};

const budgetLabels: Record<string, string> = {
  low: '尽量零成本',
  medium: '有限预算',
  flexible: '预算可调整',
};

function node(
  id: string,
  kind: PathNodeKind,
  position: { x: number; y: number },
  data: PathCardContent,
): PathNode {
  return {
    id,
    type: 'path',
    position,
    data: { ...data, kind, items: data.items ?? [] },
    targetPosition: kind === 'root' ? undefined : Position.Left,
    sourcePosition: Position.Right,
  };
}

function directionNode(
  id: string,
  assessment: CareerAssessment,
  role: 'primary' | 'fallback' | 'alternative' | 'excluded',
  y: number,
): PathNode {
  const detail = careerDetails[assessment.career.id];
  const isExcluded = role === 'excluded';
  const titlePrefix = role === 'primary' ? '' : role === 'fallback' ? '' : role === 'alternative' ? '补充候选 · ' : '当前排除 · ';
  return node(id, 'direction', { x: 590, y }, {
    title: `${titlePrefix}${assessment.career.title}`,
    eyebrow: role === 'primary' ? '30 天主验证' : role === 'fallback' ? '可逆出口' : isExcluded ? '排除路径' : '候选方向',
    description: role === 'fallback' ? assessment.career.fallback : assessment.career.realScene,
    detail: isExcluded
      ? assessment.conflicts.length > 0
        ? `触及底线：${assessment.conflicts.join('、')}。`
        : assessment.warnings[0] ?? '当前约束下不建议进入验证。'
      : assessment.reasons.find(reason => reason.tone === 'positive')?.detail ?? assessment.career.crossover,
    items: [
      `验证约 ${detail.evidenceWeeks} 周`,
      detail.cost,
      `建议 ${detail.hours} 小时/周`,
      ...(assessment.status === 'conditional' ? ['有条件候选'] : []),
    ],
    tone: isExcluded ? 'negative' : assessment.status === 'conditional' ? 'warning' : 'positive',
  });
}

export function buildPathMap({
  profile,
  primary,
  fallback,
  assessments = [],
  evidenceCount = 0,
}: PathMapInput = {}): { nodes: PathNode[]; edges: Edge[] } {
  const nodes: PathNode[] = [node('current', 'root', { x: 0, y: 280 }, {
    title: '我的决策全景',
    eyebrow: '从这里开始',
    description: '不押注单一答案，把条件、方向、证据和退出路线放在同一张图里。',
    detail: '先守住底线与现实约束，再用低成本行动验证。任何方向都可以调整。',
    items: ['底线优先', '证据驱动', '随时回退'],
    tone: 'neutral',
  })];

  nodes.push(node('profile', 'profile', { x: 280, y: 0 }, {
    title: '个人情况',
    eyebrow: '知己',
    description: `${getLifeStageLabel(profile?.stage)}${profile?.major ? ` · ${profile.major}` : ' · 专业待补充'}`,
    detail: `工作方式：${profile?.workStyle ? workStyleLabels[profile.workStyle] ?? profile.workStyle : '待验证'}；优势：${profile?.strengths || '待通过行动补充证据'}。`,
    items: [
      profile?.subjects ? `相关积累：${profile.subjects}` : '相关积累待补充',
      profile?.schoolTier ? `院校层次：${profile.schoolTier}` : '院校层次不影响本图排序',
    ],
    tone: 'neutral',
  }));

  const scenario = getDecisionScenario(profile?.decisionScenario);
  nodes.push(node('goal', 'goal', { x: 280, y: 230 }, {
    title: scenario?.title ?? '当前决策目标',
    eyebrow: '要去哪里',
    description: scenario?.goal ?? '先把模糊的喜欢与不喜欢变成可验证的方向。',
    detail: scenario?.action ?? '比较真实任务、完成微体验，再决定是否加大投入。',
    items: [
      `决策节点：${profile?.deadline ?? '待确认'}`,
      profile?.preferences.length ? `偏好：${profile.preferences.map(value => preferenceLabels[value] ?? value).join('、')}` : '偏好待补充，仅用于解释排序',
    ],
    tone: 'neutral',
  }));

  nodes.push(node('constraints', 'constraint', { x: 280, y: 460 }, {
    title: '现实约束',
    eyebrow: '先排除不可接受',
    description: `${profile?.weeklyHours ?? '待确认'} 小时/周 · ${profile?.budget ? budgetLabels[profile.budget] ?? profile.budget : '预算待确认'}`,
    detail: profile?.bottomLines.length
      ? `当前底线：${profile.bottomLines.map(value => bottomLineLabels[value] ?? value).join('、')}。`
      : '尚未设置底线。先补充不愿承受的代价，再判断方向是否可进入验证。',
    items: ['时间与预算影响可行性', '底线冲突直接排除', '偏好只解释排序'],
    tone: 'warning',
  }));

  if (fallback) nodes.push(directionNode('fallback', fallback, 'fallback', 230));
  if (primary) nodes.push(directionNode('primary', primary, 'primary', 0));

  if (primary) {
    const detail = careerDetails[primary.career.id];
    nodes.push(node('gap', 'gap', { x: 590, y: 460 }, {
      title: '能力与门槛',
      eyebrow: '还缺什么',
      description: primary.career.crossover,
      detail: detail.qualification,
      items: [...primary.warnings.slice(0, 2), ...primary.unknowns.slice(0, 1)],
      tone: primary.warnings.length ? 'warning' : 'neutral',
    }));

    nodes.push(node('evidence', 'evidence', { x: 890, y: 0 }, {
      title: '微体验与证据',
      eyebrow: '30 天验证',
      description: detail.microTask.brief,
      detail: primary.career.experiment[0] ?? detail.microTask.deliverable,
      items: [
        `已留存 ${evidenceCount} 项体验证据`,
        `验证约 ${detail.evidenceWeeks} 周`,
        '记录作品、精力、成本与门槛',
      ],
      tone: 'positive',
    }));

    nodes.push(node('review', 'review', { x: 890, y: 230 }, {
      title: '证据复盘',
      eyebrow: '继续 / 调整 / 停止',
      description: '用行动证据决定下一步，不靠一次测评给自己定性。',
      detail: '检查是否触碰底线、是否形成可展示作品、精力是否可持续、资格与成本是否可接受。',
      items: ['通过：增加更真实的任务', '不足：补充一次验证', '不适合：排除并转向保底出口'],
      tone: 'neutral',
    }));

    nodes.push(node('support', 'support', { x: 890, y: 460 }, {
      title: '真人校准',
      eyebrow: '机器补信息，真人答个体问题',
      description: '把仍无法确认的岗位日常、入行门槛和个人困惑交给真实从业者。',
      detail: 'AI 只解释已有资料，不承诺 offer、薪资或录取；职业结论仍由你根据证据作出。',
      items: ['核实岗位日常', '确认资格与时间线', '复盘具体困惑'],
      tone: 'neutral',
    }));
  }

  const knownIds = new Set([primary?.career.id, fallback?.career.id]);
  const otherAssessments = assessments.filter(item => !knownIds.has(item.career.id));
  otherAssessments.forEach((assessment, index) => {
    nodes.push(directionNode(
      assessment.recommendable ? `alternative-${assessment.career.id}` : `excluded-${assessment.career.id}`,
      assessment,
      assessment.recommendable ? 'alternative' : 'excluded',
      690 + index * 210,
    ));
  });

  const edgeDefaults = {
    type: 'smoothstep',
    animated: false,
    style: { stroke: '#94a3b8', strokeWidth: 1.5 },
    labelStyle: { fill: '#64748b', fontSize: 11 },
    labelBgStyle: { fill: '#ffffff', fillOpacity: .92 },
  };
  const edges: Edge[] = [
    { ...edgeDefaults, id: 'current-profile', source: 'current', target: 'profile', label: '看清条件', markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' } },
    { ...edgeDefaults, id: 'current-goal', source: 'current', target: 'goal', label: '明确目标', markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' } },
    { ...edgeDefaults, id: 'current-constraints', source: 'current', target: 'constraints', label: '守住约束', markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' } },
  ];

  if (primary) {
    edges.push(
      { ...edgeDefaults, id: 'current-primary', source: 'current', target: 'primary', label: '进入验证', labelStyle: { fill: '#0f766e', fontSize: 11 }, labelBgStyle: edgeDefaults.labelBgStyle, style: { stroke: '#0f766e', strokeWidth: 2 }, markerEnd: { type: MarkerType.ArrowClosed, color: '#0f766e' } },
      { ...edgeDefaults, id: 'constraints-primary', source: 'constraints', target: 'primary', label: '满足约束', markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' } },
      { ...edgeDefaults, id: 'primary-gap', source: 'primary', target: 'gap', label: '补齐缺口', markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' } },
      { ...edgeDefaults, id: 'primary-evidence', source: 'primary', target: 'evidence', label: '交付证据', markerEnd: { type: MarkerType.ArrowClosed, color: '#0f766e' } },
      { ...edgeDefaults, id: 'evidence-review', source: 'evidence', target: 'review', label: '复盘', markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' } },
      { ...edgeDefaults, id: 'review-support', source: 'review', target: 'support', label: '不清时再校准', markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' } },
      { id: 'review-fallback', source: 'review', target: fallback ? 'fallback' : 'current', type: 'smoothstep', label: '未通过则回退', labelStyle: { fill: '#be123c', fontSize: 11 }, labelBgStyle: edgeDefaults.labelBgStyle, style: { stroke: '#fb7185', strokeWidth: 1.5, strokeDasharray: '6 5' }, markerEnd: { type: MarkerType.ArrowClosed, color: '#fb7185' } },
    );
  }

  if (fallback) {
    edges.push(
      { ...edgeDefaults, id: 'current-fallback', source: 'current', target: 'fallback', label: '保留出口', markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' } },
      { ...edgeDefaults, id: 'constraints-fallback', source: 'constraints', target: 'fallback', label: '可并行准备', markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' } },
    );
  }

  otherAssessments.forEach(assessment => {
    const id = assessment.recommendable ? `alternative-${assessment.career.id}` : `excluded-${assessment.career.id}`;
    edges.push({
      ...edgeDefaults,
      id: `current-${id}`,
      source: 'current',
      target: id,
      label: assessment.recommendable ? '保留对照' : '当前排除',
      labelStyle: { fill: assessment.recommendable ? '#64748b' : '#be123c', fontSize: 11 },
      style: assessment.recommendable ? edgeDefaults.style : { stroke: '#fb7185', strokeWidth: 1.5, strokeDasharray: '6 5' },
      markerEnd: { type: MarkerType.ArrowClosed, color: assessment.recommendable ? '#94a3b8' : '#fb7185' },
    });
  });

  return { nodes, edges };
}
