import { careerKnowledge, type CareerKnowledge } from '../src/data/agentKnowledge';
import type { AgentSource } from '../src/types';

export interface MentorKnowledgeEntry extends CareerKnowledge {
  careerId: CareerKnowledge['careerId'] | 'general';
  url?: string;
}

const principles: MentorKnowledgeEntry[] = [
  {
    id: 'principle-bottom-line', careerId: 'general', intent: 'overview', title: '底线与偏好的不同作用', keywords: ['底线', '偏好', '怎么选', '选择', '适合'], sourceName: 'PathMap 决策方法', asOf: '2026-11-28', scope: '产品决策原则，不是劳动力市场事实', requiresHuman: false,
    content: '底线用于否决不可接受的代价；偏好用于解释排序，不单独证明一个人适合或不适合某个职业。',
  },
  {
    id: 'principle-reversibility', careerId: 'general', intent: 'overview', title: '可逆性与机会成本', keywords: ['机会成本', '可逆', '风险', '后悔', '放弃', '稳定'], sourceName: 'PathMap 决策方法', asOf: '2026-11-28', scope: '通用分析框架，不预测具体结果', requiresHuman: false,
    content: '比较选项时，应同时看投入、退出成本、保留的备选路径，以及需要多久才能获得新证据。优先设计可撤回的小步测试。',
  },
  {
    id: 'principle-micro-experiment', careerId: 'general', intent: 'learning', title: '用微体验补充证据', keywords: ['体验', '测试', '作品', '怎么准备', '实习', '练习', '简历', '面试'], sourceName: 'PathMap 行动方法', asOf: '2026-11-28', scope: '行动建议，不构成资格或录取承诺', requiresHuman: false,
    content: '微体验的目标是获得真实任务感受与可展示证据，不是提前证明职业结果。记录耗时、困难、精力变化和下一步假设。',
  },
];

export function retrieveMentorKnowledge(query: string, careerId?: string): MentorKnowledgeEntry[] {
  const normalized = query.toLocaleLowerCase();
  const candidates: MentorKnowledgeEntry[] = [...principles, ...careerKnowledge.filter(item => item.intent !== 'salary' && (!careerId || item.careerId === careerId))];
  return candidates.map(item => {
    const keywordScore = item.keywords.reduce((score, keyword) => score + (normalized.includes(keyword.toLocaleLowerCase()) ? Math.max(1, keyword.length) : 0), 0);
    const careerBoost = careerId && item.careerId === careerId ? 1 : 0;
    return { item, score: keywordScore + careerBoost };
  }).filter(entry => entry.score > 0).sort((a, b) => b.score - a.score).slice(0, 4).map(entry => entry.item);
}

export function toMentorSources(entries: MentorKnowledgeEntry[]): AgentSource[] {
  return entries.map(({ id, title, sourceName, asOf, scope, url }) => ({ id, title, sourceName, asOf, scope, ...(url ? { url } : {}) }));
}
