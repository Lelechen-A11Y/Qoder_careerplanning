export type MentorLayer = 'practical' | 'inner';
export type MentorScenarioId = 'college-entrance' | 'employment' | 'public-service' | 'postgraduate' | 'three-way' | 'general';
export type MentorScenarioSelection = 'auto' | MentorScenarioId;
export type MentorLayerPreference = 'auto' | 'practical' | 'inner';

export interface MentorDefinition {
  id: string;
  name: string;
  layer: MentorLayer;
  expertise: string;
  scenarios: readonly MentorScenarioId[];
  auto: boolean;
}

export interface MentorScenario {
  id: MentorScenarioId;
  label: string;
  description: string;
  practicalMentorIds: readonly string[];
  innerMentorId: string;
  outputContract: string;
}

export const mentorDefinitions = [
  { id: 'zhang-xuefeng', name: '张雪峰', layer: 'practical', expertise: '信息差、就业倒推、机会成本', scenarios: ['college-entrance', 'postgraduate', 'general'], auto: true },
  { id: 'wen-yifei', name: '温义飞', layer: 'practical', expertise: '时间账、机会成本、沉没成本', scenarios: ['college-entrance', 'public-service', 'postgraduate', 'three-way'], auto: true },
  { id: 'cui-cui', name: '崔催', layer: 'practical', expertise: '简历、岗位硬门槛、就业事实核验', scenarios: ['employment', 'postgraduate'], auto: true },
  { id: 'max-weber', name: '马克斯·韦伯', layer: 'practical', expertise: '科层制、组织规则与晋升逻辑', scenarios: ['public-service'], auto: true },
  { id: 'lu-ming', name: '陆铭', layer: 'practical', expertise: '城市、产业集群与空间选择', scenarios: ['college-entrance'], auto: true },
  { id: 'hu-shi', name: '胡适', layer: 'inner', expertise: '大胆假设、小心求证、自己负责', scenarios: ['college-entrance', 'postgraduate'], auto: true },
  { id: 'john-holland', name: '约翰·霍兰德', layer: 'practical', expertise: 'RIASEC 兴趣与环境匹配', scenarios: ['employment'], auto: true },
  { id: 'donald-super', name: '唐纳德·舒伯', layer: 'practical', expertise: '生涯发展阶段与阶段任务', scenarios: ['postgraduate', 'employment'], auto: true },
  { id: 'fei-xiaotong', name: '费孝通', layer: 'practical', expertise: '家庭资源、代际关系与乡土约束', scenarios: ['college-entrance', 'employment', 'public-service'], auto: false },
  { id: 'peter-drucker', name: '德鲁克', layer: 'practical', expertise: '优势、贡献与自我管理', scenarios: ['employment'], auto: true },
  { id: 'benjamin-franklin', name: '富兰克林', layer: 'practical', expertise: '低成本试错与作品证据', scenarios: ['employment'], auto: true },
  { id: 'zeng-guofan', name: '曾国藩', layer: 'practical', expertise: '长期投入、节奏与风险控制', scenarios: ['public-service'], auto: true },
  { id: 'han-feizi', name: '韩非子', layer: 'practical', expertise: '组织边界、责任与协作风险', scenarios: ['public-service'], auto: true },
  { id: 'nassim-taleb', name: '塔勒布', layer: 'practical', expertise: '杠铃策略、反脆弱与保底路径', scenarios: ['three-way'], auto: true },
  { id: 'wang-yangming', name: '王阳明', layer: 'inner', expertise: '致良知、知行合一与内在一致性', scenarios: ['three-way'], auto: true },
  { id: 'carl-jung', name: '荣格', layer: 'inner', expertise: '个体化、阴影与真实意愿', scenarios: ['general', 'employment'], auto: true },
  { id: 'viktor-frankl', name: '弗兰克尔', layer: 'inner', expertise: '意义、责任与价值选择', scenarios: ['general'], auto: true },
  { id: 'marcus-aurelius', name: '马可·奥勒留', layer: 'inner', expertise: '可控与不可控、情绪稳定', scenarios: ['employment', 'postgraduate', 'public-service', 'general'], auto: true },
  { id: 'arthur-schopenhauer', name: '叔本华', layer: 'inner', expertise: '失败预案、痛苦边界与预期管理', scenarios: ['public-service'], auto: false },
  { id: 'friedrich-nietzsche', name: '尼采', layer: 'inner', expertise: '价值重估与自我承担', scenarios: ['general'], auto: false },
  { id: 'warren-buffett', name: '巴菲特', layer: 'practical', expertise: '长期主义、能力圈与复利', scenarios: ['employment'], auto: false },
] as const satisfies readonly MentorDefinition[];

export type MentorId = typeof mentorDefinitions[number]['id'];

export const mentorScenarios = [
  {
    id: 'college-entrance', label: '高考志愿填报', description: '专业、学校、城市与家庭约束',
    practicalMentorIds: ['zhang-xuefeng', 'lu-ming', 'wen-yifei'], innerMentorId: 'hu-shi',
    outputContract: '先给三条候选路线，不要替用户选定唯一答案。每条路线说明：适配的专业/能力方向、就业面与需要核验的证据、城市机会密度、时间与金钱成本、最坏情况、可逆性。涉及家庭冲突时，区分父母提供的信息、用户应承担的决定和可共同核验的事实。不要推荐具体院校。',
  },
  {
    id: 'employment', label: '大学生就业迷茫', description: '岗位方向、硬门槛与可展示证据',
    practicalMentorIds: ['cui-cui', 'john-holland', 'peter-drucker', 'benjamin-franklin'], innerMentorId: 'marcus-aurelius',
    outputContract: '给出三个可投岗位方向。每个方向写清：真实任务、硬门槛差距、已有可迁移证据、一周内可执行的简历或项目动作。霍兰德只给探索性 RIASEC 线索，不贴官方类型标签，不把兴趣当成岗位胜任证明。最后优先推一个 30 天低成本试错动作。',
  },
  {
    id: 'public-service', label: '考公考编', description: '组织生态、备考上限与第一退路',
    practicalMentorIds: ['max-weber', 'wen-yifei', 'zeng-guofan', 'han-feizi'], innerMentorId: 'marcus-aurelius',
    outputContract: '从地域、岗位层级、资格匹配、工作内容与备考投入五个维度比较，不给上岸概率。明确建议一个备考年限上限或复盘节点、同步保留的第一退路、以及考不上时的处置顺序。韦伯讲组织结构，韩非子只用于责任边界和协作风险，不教办公室权术。',
  },
  {
    id: 'postgraduate', label: '考研与升学', description: '投入回报、阶段任务与失败预案',
    practicalMentorIds: ['wen-yifei', 'zhang-xuefeng', 'cui-cui', 'donald-super'], innerMentorId: 'marcus-aurelius',
    outputContract: '先给考研与直接就业的双轨对照表，列投入时间、隐性成本、目标岗位门槛、证据需求、退出条件和最坏情况；再给一个明确的考不上怎么办。不得推荐具体院校、预测录取或编造学历回报。舒伯用于判断现阶段是否应继续探索，而不是用升学延迟所有现实接触。',
  },
  {
    id: 'three-way', label: '考公 / 考研 / 就业三选一', description: '主路径、保底路径与时间节点',
    practicalMentorIds: ['nassim-taleb', 'wen-yifei'], innerMentorId: 'wang-yangming',
    outputContract: '输出一条主路径、一条保底路径和三个时间节点，不追求伪精确的综合最优解。用杠铃策略避免把全部退路押在单一路径；算清五年投入、现金流、可选性和失败后的切换成本。涉及价值冲突时，王阳明只帮助辨认真实意愿，不替代事实核验。',
  },
  {
    id: 'general', label: '自由讨论', description: '不强行套模板，按问题选择视角',
    practicalMentorIds: ['zhang-xuefeng'], innerMentorId: 'carl-jung',
    outputContract: '直接回答用户的问题，不强制套职业决策模板。只有信息不足明显改变结论时才追问 1–2 个关键条件；区分事实、假设和价值判断。',
  },
] as const satisfies readonly MentorScenario[];

export interface MentorRouteProfile {
  stage?: string;
  decisionScenario?: string;
  decisionGoal?: string;
}

export interface MentorRouteInput {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  profile?: MentorRouteProfile;
  scenario?: MentorScenarioSelection;
  layer?: MentorLayerPreference;
}

export interface MentorRoute {
  scenario: MentorScenario;
  layers: MentorLayer[];
  mentors: MentorDefinition[];
  innerTriggered: boolean;
  familyContext: boolean;
  failureConcern: boolean;
}

export interface MentorRouteMetadata {
  scenario: MentorScenarioId;
  scenarioLabel: string;
  layers: MentorLayer[];
  mentors: Array<Pick<MentorDefinition, 'id' | 'name' | 'layer' | 'expertise'>>;
  innerTriggered: boolean;
  familyContext: boolean;
  failureConcern: boolean;
}

const scenarioPatterns: Array<{ id: MentorScenarioId; pattern: RegExp }> = [
  { id: 'three-way', pattern: /(?:考公|考编|公务员|事业编|国考|省考).{0,24}(?:考研|读研|研究生).{0,24}(?:就业|工作|秋招|直接工作)|(?:考研|读研|研究生).{0,24}(?:考公|考编|公务员|事业编).{0,24}(?:就业|工作|秋招)|三选一|终极选择/s },
  { id: 'public-service', pattern: /考公|考编|公务员|事业编|国考|省考|上岸|行测|申论|体制内/ },
  { id: 'postgraduate', pattern: /考研|读研|研究生|保研|复试|专硕|学硕|读博|博士/ },
  { id: 'college-entrance', pattern: /高考|报志愿|填志愿|志愿填报|选大学|选专业|录取|分数线|学校.*城市|专业.*学校.*城市/ },
  { id: 'employment', pattern: /求职|找工作|简历|面试|秋招|春招|校招|offer|跳槽|转行|实习|岗位|职业|行业/ },
];

const innerSignalPattern = /不甘心|不服气|后悔|遗憾|不知道(?:自己)?想要什么|我到底想要|活着的意义|人生意义|价值观|迷茫|焦虑|压力大|很有压力|崩溃|撑不住|绝望|失败|考不上|没上岸|落榜|父母逼|家长逼|家里逼|被安排|自己做不了主|代际|对不起|害怕|恐惧|抑郁/;
const familyPattern = /父母|家长|家里|家人|亲戚|县城|老家|回乡|代际|逼我|(?:被|家里|父母|家长|家人).{0,4}安排|家庭条件|没钱/;
const failurePattern = /考不上|没上岸|落榜|失败|担心.{0,8}(?:考公|考编)|(?:考公|考编).{0,8}失败/;

function scenarioFromText(text: string): MentorScenarioId | undefined {
  return scenarioPatterns.find(item => item.pattern.test(text))?.id;
}

function detectScenario(input: MentorRouteInput): MentorScenario['id'] {
  if (input.scenario && input.scenario !== 'auto') return input.scenario;
  const explicit = scenarioFromText(input.message);
  if (explicit) return explicit;
  const recent = (input.history ?? []).slice(-6).filter(item => item.role === 'user').map(item => item.content).join('\n');
  const historical = scenarioFromText(recent);
  if (historical) return historical;
  if (input.profile?.decisionScenario === 'exam-education-employment') return 'three-way';
  if (/高中|高考|志愿/.test(`${input.profile?.stage ?? ''} ${input.profile?.decisionGoal ?? ''}`)) return 'college-entrance';
  if (/求职|就业|工作/.test(`${input.profile?.stage ?? ''} ${input.profile?.decisionGoal ?? ''}`)) return 'employment';
  return 'general';
}

function innerMentorFor(scenario: MentorScenario, failureConcern: boolean, message: string): MentorDefinition {
  if (scenario.id === 'public-service' && failureConcern) return mentorDefinitions.find(item => item.id === 'arthur-schopenhauer')!;
  if (scenario.id === 'general' && /意义|价值|活着/.test(message)) return mentorDefinitions.find(item => item.id === 'viktor-frankl')!;
  return mentorDefinitions.find(item => item.id === scenario.innerMentorId)!;
}

export function routeMentorTeam(input: MentorRouteInput): MentorRoute {
  const scenarioId = detectScenario(input);
  const scenario = mentorScenarios.find(item => item.id === scenarioId)!;
  const recentUserText = (input.history ?? []).slice(-6).filter(item => item.role === 'user').map(item => item.content).join('\n');
  const familyContext = familyPattern.test(`${input.message}\n${recentUserText}`);
  const failureConcern = scenario.id === 'public-service' && failurePattern.test(input.message);
  const innerTriggered = input.layer === 'inner' || (input.layer !== 'practical' && innerSignalPattern.test(input.message));
  const ids: string[] = [...scenario.practicalMentorIds];
  if (familyContext && ['college-entrance', 'employment', 'public-service'].includes(scenario.id)) ids.push('fei-xiaotong');
  if (innerTriggered) ids.push(innerMentorFor(scenario, failureConcern, input.message).id);
  const mentors = [...new Set(ids)].map(id => mentorDefinitions.find(item => item.id === id)!).filter(Boolean);
  return { scenario, layers: innerTriggered ? ['practical', 'inner'] : ['practical'], mentors, innerTriggered, familyContext, failureConcern };
}

export function getMentorScenario(id: MentorScenarioId): MentorScenario {
  return mentorScenarios.find(item => item.id === id)!;
}
