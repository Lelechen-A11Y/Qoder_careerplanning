import type { CareerCategory, CareerProfile, DataSource, DimensionRequirement, EvidenceSignal, Industry, SkillRequirement, WorkStyleRequirement } from '../types';

export const MEDIA_CATALOG_VERSION = 'media-careers-2026.11-v1';

export const mediaIndustries: Industry[] = [
  { id: 'media', name: '文娱与新媒体', description: '内容运营、艺人宣传、公关媒介、社群活动与自媒体方向', enabled: true },
];

export const mediaCategories: CareerCategory[] = [
  { id: 'entertainment', industryId: 'media', name: '文娱与粉丝向', description: '艺人宣传、娱乐内容与文娱舆情' },
  { id: 'new_media', industryId: 'media', name: '内容与新媒体', description: '品牌内容、直播、社群与用户运营' },
  { id: 'pr_media', industryId: 'media', name: '公关与媒介', description: '媒体合作、品牌传播与口碑管理' },
  { id: 'events_market', industryId: 'media', name: '活动与市场', description: '活动策划、市场推广与自媒体创业' },
];

const source: DataSource = {
  type: 'product-estimate',
  name: 'PathMap 文娱与新媒体初始职业画像',
  version: MEDIA_CATALOG_VERSION,
  note: '基于公开职业任务常识与用户提供的岗位方向整理，未经本轮招聘数据核验，不是官方职业标准或薪资承诺。',
};
const req = (module: DimensionRequirement['module'], dimension: string, direction: DimensionRequirement['direction'] = 'high', importance: 1 | 2 | 3 = 2): DimensionRequirement => ({ module, dimension, direction, importance, confidence: 'low' });
const ws = (key: WorkStyleRequirement['key'], target: number, importance: 1 | 2 | 3 = 2): WorkStyleRequirement => ({ key, target, importance, confidence: 'low' });
const skill = (name: string, requiredLevel: SkillRequirement['requiredLevel'] = 'familiar', importance: 1 | 2 | 3 = 2): SkillRequirement => ({ name, requiredLevel, importance });

const signals: Record<string, EvidenceSignal[]> = {
  entertainment: [
    { id: 'fandom', label: '粉丝社群与文娱兴趣', keywords: ['追星', '粉丝', '饭圈', '艺人', '娱乐', '社群'], importance: 3, relatedTasks: ['理解受众', '策划宣发', '社群沟通'], note: '兴趣只是探索线索，需用内容或活动成果验证执行能力。' },
    { id: 'expression', label: '表达与内容呈现', keywords: ['表达', '沟通', '主持', '演讲', '文案', '脚本'], importance: 3, relatedTasks: ['口播', '采访', '内容策划'], note: '自述表达能力需通过作品或现场表现核验。' },
    { id: 'analysis', label: '舆论与用户分析', keywords: ['分析', '舆情', '热点', '用户心理', '复盘'], importance: 2, relatedTasks: ['舆情研判', '选题分析', '数据复盘'], note: '分析能力需用报告、选题依据或数据复盘证明。' },
  ],
  new_media: [
    { id: 'content', label: '内容创作与剪辑', keywords: ['新媒体', '短视频', '剪辑', '排版', '公众号', '小红书', '抖音', '内容'], importance: 3, relatedTasks: ['内容制作', '账号运营', '脚本策划'], note: '工具熟悉不等于稳定产出，需要作品集。' },
    { id: 'community', label: '社群与用户互动', keywords: ['社群', '用户', '粉丝', '聊天', '活动', '沟通'], importance: 3, relatedTasks: ['用户运营', '社群维护', '直播互动'], note: '社群经验可以迁移，但需说明规模、职责与结果。' },
    { id: 'data', label: '数据复盘意识', keywords: ['数据', '复盘', '阅读', '互动', '转化', '分析'], importance: 2, relatedTasks: ['内容复盘', '直播复盘', '运营优化'], note: '数据证据应包含指标口径与行动结论。' },
  ],
  pr_media: [
    { id: 'communication', label: '沟通协调与写作', keywords: ['沟通', '表达', '写作', '文案', '对接', '协调'], importance: 3, relatedTasks: ['媒体对接', '稿件撰写', '合作推进'], note: '沟通优势需用具体协作案例支撑。' },
    { id: 'analysis', label: '信息整合与研判', keywords: ['分析', '舆情', '热点', '调研', '报告'], importance: 3, relatedTasks: ['舆情报告', '媒介调研', '方案评估'], note: '信息整合能力需以结构化产出证明。' },
    { id: 'content', label: '内容与传播感知', keywords: ['新媒体', '内容', '传播', '短视频', '粉丝'], importance: 2, relatedTasks: ['传播策划', '内容评审'], note: '传播感知是探索线索，不替代项目结果。' },
  ],
  events_market: [
    { id: 'coordination', label: '组织协调与控场', keywords: ['活动', '组织', '协调', '控场', '执行', '沟通'], importance: 3, relatedTasks: ['活动执行', '现场协调', '项目推进'], note: '组织能力需说明实际职责与交付结果。' },
    { id: 'market', label: '用户与市场分析', keywords: ['市场', '用户', '调研', '竞品', '分析', '数据'], importance: 2, relatedTasks: ['市场调研', '推广复盘'], note: '市场分析需用调研或复盘材料验证。' },
    { id: 'creation', label: '内容创作与个人表达', keywords: ['自媒体', '博主', '短视频', '表达', '创作', '剪辑'], importance: 3, relatedTasks: ['内容策划', '账号运营', '品牌合作'], note: '个人账号是探索证据，不等于稳定职业能力。' },
  ],
};

interface Seed {
  id: string;
  name: string;
  categoryId: string;
  description: string;
  tasks: string[];
  environment: string[];
  skills: SkillRequirement[];
  education: string[];
  entry: string[];
  projects: string[];
  interests?: DimensionRequirement[];
  abilities?: DimensionRequirement[];
  workStyle?: WorkStyleRequirement[];
}

const seeds: Seed[] = [
  { id: 'artist_assistant', name: '艺人经纪助理 / 宣传经纪', categoryId: 'entertainment', description: '协助艺人日常事务与宣传执行，对接媒体、活动和粉丝沟通。', tasks: ['对接艺人与工作人员日程', '整理宣发物料与媒体名单', '跟进活动与采访执行', '收集粉丝和舆情反馈'], environment: ['节奏快', '突发任务多', '沟通密集', '可能加班'], skills: [skill('沟通协调', 'proficient', 3), skill('文案与物料整理'), skill('舆情监测'), skill('项目执行')], education: ['专业限制因团队而异，宣传、传媒、新媒体相关背景可能有帮助'], entry: ['活动或宣传执行案例', '清晰的时间线与沟通记录', '基础内容制作能力'], projects: ['为虚构艺人策划一次专辑或作品宣发', '完成一次粉丝活动执行与反馈复盘'] },
  { id: 'entertainment_social_media', name: '娱乐新媒体运营', categoryId: 'entertainment', description: '运营娱乐账号与工作室官号，策划内容、互动和数据复盘。', tasks: ['策划微博、小红书、抖音内容', '撰写直播与视频文案', '维护粉丝互动与评论', '分析阅读、互动与转化数据'], environment: ['热点驱动', '高频协作', '数据反馈快'], skills: [skill('内容策划', 'proficient', 3), skill('短视频剪辑'), skill('文案写作'), skill('数据复盘'), skill('平台运营')], education: ['新媒体、新闻、广告、中文等相关专业可能有帮助，以招聘原文为准'], entry: ['可展示的账号或内容作品', '一次完整内容策划与复盘', '基础剪辑与排版'], projects: ['运营一个娱乐向账号并完成四周复盘', '为工作室官号制定月度内容日历'] },
  { id: 'entertainment_content_planner', name: '娱乐内容策划 / 短视频编导', categoryId: 'entertainment', description: '策划明星向、解说向或盘点向内容，负责选题、脚本与拍摄执行。', tasks: ['分析热点与受众', '策划选题和内容结构', '撰写采访、解说或短视频脚本', '协调拍摄与后期并复盘'], environment: ['创意与 Deadline 并存', '需要快速迭代', '团队协作'], skills: [skill('选题策划', 'proficient', 3), skill('脚本写作'), skill('基础剪辑'), skill('热点分析')], education: ['传媒、新媒体、影视等相关背景可能有帮助'], entry: ['脚本与成片对照作品', '选题依据与数据复盘', '基础拍摄或剪辑能力'], projects: ['完成一支明星向解说视频并记录选题依据', '为娱乐账号制作系列脚本与拍摄清单'] },
  { id: 'entertainment_pr_specialist', name: '文娱舆情专员', categoryId: 'entertainment', description: '监测文娱相关信息，识别舆情风险并支持宣传团队研判和应对。', tasks: ['监测艺人相关话题与评论', '汇总舆情数据和风险信号', '撰写舆情简报', '配合宣传团队提出沟通建议'], environment: ['信息量大', '需要快速判断', '高压事件场景'], skills: [skill('舆情分析', 'proficient', 3), skill('信息检索'), skill('报告写作'), skill('数据整理')], education: ['新闻、传播、中文、数据分析等相关背景可能有帮助'], entry: ['一次公开信息监测报告', '风险分级与证据引用', '清晰的事实与推测区分'], projects: ['对公开娱乐话题做七日舆情监测', '完成一次危机沟通情景演练与复盘'] },
  { id: 'brand_social_media', name: '品牌新媒体运营', categoryId: 'new_media', description: '运营品牌内容账号，策划活动、口播、互动与数据复盘。', tasks: ['制定品牌内容日历', '运营小红书、抖音或公众号', '策划直播口播与用户互动', '复盘内容与转化效果'], environment: ['多平台协作', '目标导向', '需要快速响应'], skills: [skill('内容运营', 'proficient', 3), skill('文案写作'), skill('基础剪辑'), skill('数据复盘'), skill('活动策划')], education: ['专业范围较广，新媒体、广告、市场营销等相关背景可能有帮助'], entry: ['品牌或模拟品牌账号作品', '内容策划与数据复盘', '跨平台内容适配案例'], projects: ['为一个虚构品牌完成月度内容运营', '策划并执行一次直播活动并复盘'] },
  { id: 'content_copywriter', name: '内容策划 / 文案', categoryId: 'new_media', description: '围绕用户与品牌目标策划内容，完成文案、脚本与传播物料。', tasks: ['理解用户与传播目标', '策划选题和内容角度', '撰写稿件、脚本与口播', '根据反馈迭代内容'], environment: ['反馈评审较多', '需要兼顾创意与转化', '节奏紧凑'], skills: [skill('文案写作', 'proficient', 3), skill('内容策划'), skill('用户洞察'), skill('基础数据复盘')], education: ['中文、新闻、广告、新媒体等相关专业可能有帮助'], entry: ['文案作品集', '策划说明与目标受众分析', '一次内容迭代案例'], projects: ['为三个不同受众撰写同一主题文案', '完成品牌专题内容策划与脚本包'] },
  { id: 'live_operations', name: '直播运营 / 直播场控', categoryId: 'new_media', description: '负责直播流程、脚本、互动控场与数据复盘，保障直播执行。', tasks: ['制定直播流程与脚本', '协调主播、场控和运营', '维护评论区互动', '复盘观看、互动与转化数据'], environment: ['实时性强', '高压', '需要快速反应'], skills: [skill('直播流程', 'proficient', 3), skill('场控协调'), skill('互动话术'), skill('数据复盘')], education: ['专业限制因团队而异，表达与执行能力更重要'], entry: ['直播执行或模拟场控记录', '流程表与应急预案', '一次直播复盘'], projects: ['设计一场完整直播流程与话术包', '完成模拟直播并输出复盘报告'] },
  { id: 'community_operations', name: '用户运营 / 社群运营', categoryId: 'new_media', description: '维护用户与社群关系，组织活动、收集需求并推动用户成长。', tasks: ['维护社群日常沟通', '策划社群活动与话题', '收集用户反馈与需求', '分析活跃、留存与转化'], environment: ['高频互动', '情绪劳动', '需要耐心与边界'], skills: [skill('社群运营', 'proficient', 3), skill('活动策划'), skill('用户沟通'), skill('数据复盘')], education: ['专业范围较广，用户运营经验与作品更重要'], entry: ['社群运营案例', '活动执行与反馈记录', '用户分层或需求分析'], projects: ['为一个兴趣社群设计四周运营方案', '完成一次线上社群活动与复盘'] },
  { id: 'media_specialist', name: '媒介专员', categoryId: 'pr_media', description: '对接博主与媒体，推进合作、发稿和投放效果跟进。', tasks: ['维护媒体与博主名单', '沟通合作方案与排期', '跟进内容发布与执行', '整理投放效果与反馈'], environment: ['外部沟通多', '排期紧张', '需关注数据'], skills: [skill('媒介沟通', 'proficient', 3), skill('合作谈判'), skill('数据整理'), skill('项目跟进')], education: ['广告、新闻、市场营销、传播等相关专业可能有帮助'], entry: ['媒介名单与沟通记录', '合作方案作品', '投放复盘案例'], projects: ['为虚构品牌制定媒介组合方案', '完成一次博主合作从洽谈到复盘的模拟'] },
  { id: 'brand_pr', name: '品牌公关', categoryId: 'pr_media', description: '维护品牌形象，撰写传播内容并协调媒体与公众沟通。', tasks: ['撰写新闻稿与公关稿件', '策划传播主题与媒体沟通', '监测口碑与舆情', '支持危机沟通与复盘'], environment: ['声誉风险', '跨方协调', '事件响应快'], skills: [skill('公关写作', 'proficient', 3), skill('舆情分析'), skill('媒体沟通'), skill('策略思考')], education: ['新闻、传播、广告、中文等相关专业可能有帮助'], entry: ['公关稿件或传播方案', '舆情分析报告', '清晰的价值与风险判断'], projects: ['为品牌设计一次新品传播方案', '完成一次模拟舆情应对与新闻稿'] },
  { id: 'event_planner', name: '活动策划', categoryId: 'events_market', description: '策划并执行发布会、粉丝见面会或品牌活动，协调多方资源。', tasks: ['明确活动目标与受众', '制定流程、预算与分工', '对接场地、嘉宾与物料', '现场控场与活动复盘'], environment: ['项目制', '现场变动多', '节点压力大'], skills: [skill('活动策划', 'proficient', 3), skill('项目协调'), skill('文案与物料'), skill('数据复盘')], education: ['专业限制因团队而异，执行案例与作品重要'], entry: ['完整活动方案', '执行清单与应急预案', '活动复盘与照片记录'], projects: ['策划一场粉丝见面会并完成预算与流程', '为品牌设计线下快闪活动方案'] },
  { id: 'short_video_creator', name: '短视频达人 / 自媒体博主', categoryId: 'events_market', description: '以个人账号为载体持续创作内容，探索文娱、生活方式或品牌合作。', tasks: ['定位账号与目标受众', '持续策划和制作内容', '维护评论与粉丝关系', '分析数据并尝试商业化'], environment: ['收入波动', '自主性高', '更新压力大'], skills: [skill('内容策划', 'proficient', 3), skill('短视频剪辑'), skill('个人表达'), skill('数据复盘')], education: ['不设统一学历门槛，但需要作品、迭代能力与风险准备'], entry: ['持续更新的账号', '内容定位与复盘', '基础版权与合规意识'], projects: ['运营一个娱乐向账号并完成阶段复盘', '制作系列短视频验证内容定位'] },
  { id: 'marketing_specialist', name: '市场专员', categoryId: 'events_market', description: '执行市场推广、用户调研和活动传播，分析效果并支持策略调整。', tasks: ['协助市场活动执行', '整理用户与竞品信息', '对接渠道与合作方', '分析推广效果并输出建议'], environment: ['跨部门协作', '目标驱动', '活动节点压力'], skills: [skill('市场调研', 'familiar', 3), skill('项目执行'), skill('数据复盘'), skill('沟通协调')], education: ['市场营销、广告、新闻、新媒体等相关专业可能有帮助'], entry: ['调研或推广案例', '数据复盘', '活动执行记录'], projects: ['完成一次目标用户调研', '为虚构产品制定推广计划与复盘指标'] },
];

function growthPath(name: string, skills: SkillRequirement[]) {
  const core = skills.slice(0, 4).map(item => item.name);
  return [
    { title: '基础准备', goals: [`理解${name}的工作目标与流程`, '建立学习与作品整理环境'], tools: ['官方文档', '笔记工具', '素材管理'], practice: '完成一次岗位任务拆解，列出所需技能与证据。', acceptance: '能说明岗位日常、关键产出与自身差距。', estimatedWeeks: [1, 2] as [number, number] },
    { title: '核心技能', goals: [`学习${core.join('、')}`, '完成针对性练习'], tools: core, practice: '围绕核心技能完成两个小练习。', acceptance: '提交可展示产出与修改记录。', estimatedWeeks: [2, 4] as [number, number] },
    { title: '项目实践', goals: ['完成一个贴近真实任务的项目', '保留过程、反馈与数据'], tools: ['项目模板', '协作工具', '数据表'], practice: '独立或组队交付一个完整项目。', acceptance: '有作品、过程说明、结果与局限分析。', estimatedWeeks: [3, 6] as [number, number] },
    { title: '求职与校准', goals: ['核验真实招聘要求', '准备作品集与面试案例'], tools: ['招聘原文', '作品集', '模拟面试'], practice: '访谈从业者并完成一次模拟面试。', acceptance: '形成岗位清单、作品集和行动计划。', estimatedWeeks: [2, 4] as [number, number] },
  ];
}

export const mediaCareers: CareerProfile[] = seeds.map(seed => ({
  id: seed.id,
  name: seed.name,
  industryId: 'media',
  categoryId: seed.categoryId,
  version: MEDIA_CATALOG_VERSION,
  description: seed.description,
  dailyTasks: seed.tasks,
  workEnvironment: seed.environment,
  interests: seed.interests ?? [req('RIASEC', 'A', 'high', 3), req('RIASEC', 'S', 'high', 3), req('RIASEC', 'E', 'high', seed.categoryId === 'pr_media' ? 3 : 2)],
  personalityPreferences: [req('MBTI', 'EI', 'high', 3), req('DISC', 'I', 'high', 3), req('OCEAN', 'E', 'high', 2), req('OCEAN', 'O', 'high', 2)],
  abilities: seed.abilities ?? [req('APTITUDE', 'VERBAL', 'high', 3), req('APTITUDE', 'LOGIC', 'high', 2), req('APTITUDE', 'NUMERIC', 'high', seed.categoryId === 'entertainment' ? 1 : 2)],
  values: [req('ANCHOR', 'AUTONOMY', 'high', 2), req('ANCHOR', 'ENTRE', 'high', 2), req('ANCHOR', 'LIFESTYLE', 'low', 1)],
  technicalSkills: seed.skills,
  communication: [ws('communication', 85, 3), ws('creativity', 75, 2)],
  workStyle: seed.workStyle ?? [ws('communication', 85, 3), ws('creativity', 75, 3), ws('pressure', 65), ws('stability', seed.id === 'short_video_creator' ? 35 : 50)],
  educationRequirements: seed.education,
  entryRequirements: seed.entry,
  growthPath: growthPath(seed.name, seed.skills),
  projects: seed.projects,
  dataSources: [source],
  overallConfidence: 'low',
  unknowns: ['本轮未核验具体城市、公司规模、薪酬与实时招聘要求。', '行业节奏、加班与收入波动因团队和项目而异。', '匹配线索不是岗位胜任保证，需用作品和真实体验验证。'],
  evidenceSignals: signals[seed.categoryId],
}));
