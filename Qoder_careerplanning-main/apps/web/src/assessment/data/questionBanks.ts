import type { AssessmentItemType, AssessmentQuestion, ModuleDefinition, ModuleId } from "../types";

export const MODULES: ModuleDefinition[] = [
  { id: "RIASEC", name: "霍兰德兴趣探索", description: "探索你偏好的活动与工作任务", dimensions: ["R", "I", "A", "S", "E", "C"], minQuestions: 6 },
  { id: "MBTI", name: "性格偏好探索", description: "了解信息处理与决策偏好，不等同官方 MBTI", dimensions: ["EI", "SN", "TF", "JP"], minQuestions: 4 },
  { id: "DISC", name: "DISC 行为风格探索", description: "观察工作情境中的行为倾向", dimensions: ["D", "I", "S", "C"], minQuestions: 4 },
  { id: "OCEAN", name: "大五人格特质探索", description: "探索五类相对稳定的自我描述倾向", dimensions: ["O", "C", "E", "A", "N"], minQuestions: 5 },
  { id: "ANCHOR", name: "职业价值观探索", description: "了解工作中更看重的回报与条件", dimensions: ["TECH", "MGMT", "AUTONOMY", "SECURITY", "ENTRE", "SERVICE", "CHALLENGE", "LIFESTYLE"], minQuestions: 8 },
  { id: "APTITUDE", name: "能力任务自评", description: "自评不同任务的熟悉度与信心，不是客观能力考试", dimensions: ["VERBAL", "NUMERIC", "LOGIC", "SPATIAL", "CLERICAL", "COORDINATION"], minQuestions: 6 },
];

const likert = (dimension: string) => [
  { id: "1", label: "非常不像我 / 完全不愿意", scores: { [dimension]: 1 } },
  { id: "2", label: "不太像我 / 不太愿意", scores: { [dimension]: 2 } },
  { id: "3", label: "一般", scores: { [dimension]: 3 } },
  { id: "4", label: "比较像我 / 比较愿意", scores: { [dimension]: 4 } },
  { id: "5", label: "非常像我 / 非常愿意", scores: { [dimension]: 5 } },
];

function q(id: string, module: AssessmentQuestion["module"], dimension: string, prompt: string, reverse = false, itemType?: AssessmentItemType, careerTags?: string[]): AssessmentQuestion {
  const defaultType: AssessmentItemType = module === "APTITUDE" ? "task-confidence" : module === "RIASEC" ? "activity" : module === "ANCHOR" ? "scenario" : "self-description";
  return { id, module, dimension, itemType: itemType ?? defaultType, prompt, options: likert(dimension), reverse, careerTags, provenance: "pathmap-original" };
}

export const BANK_VERSION = "pathmap-original-v2";
export const BANK_METADATA = {
  name: "PathMap 六模块原创职业探索题库",
  version: BANK_VERSION,
  itemCount: 118,
  language: "zh-CN",
  rights: "项目内原创探索题，不是官方 MBTI、DISC、RIASEC/SDS 或标准化心理量表。",
  usage: "用于自我了解与职业探索；不得宣称为官方测验、诊断结果或就业选拔依据。",
  itemTypes: ["activity", "self-description", "scenario", "task-confidence"] as AssessmentItemType[],
};

export const QUESTION_BANKS: AssessmentQuestion[] = [
  // RIASEC — 原创探索题
  q("R01","RIASEC","R","我喜欢动手安装、调试或维修具体设备。"),
  q("R02","RIASEC","R","相比讨论概念，我更愿意通过实际操作解决问题。"),
  q("I01","RIASEC","I","遇到问题时，我会主动查找资料并分析原因。"),
  q("I02","RIASEC","I","我享受研究复杂问题、寻找规律的过程。"),
  q("A01","RIASEC","A","我喜欢设计新颖的内容或尝试不同表达方式。"),
  q("A02","RIASEC","A","在任务允许时，我倾向于提出有创意的方案。"),
  q("S01","RIASEC","S","我愿意花时间帮助他人理解或掌握新知识。"),
  q("S02","RIASEC","S","团队成员遇到困难时，我通常愿意倾听并协助。"),
  q("E01","RIASEC","E","我愿意组织团队、推动大家达成目标。"),
  q("E02","RIASEC","E","我享受说服他人接受一个有价值的方案。"),
  q("C01","RIASEC","C","我喜欢把资料分类整理，并按流程完成任务。"),
  q("C02","RIASEC","C","我会仔细检查数据、表格或文档中的细节。"),

  // MBTI-like preference exploration (not official MBTI)
  q("M01","MBTI","EI","连续完成一项任务后，我通常更愿意与同伴交流想法。"),
  q("M02","MBTI","EI","在陌生团队中，我往往会主动开启讨论。"),
  q("M03","MBTI","SN","理解新知识时，我更关注具体事实和可操作步骤。"),
  q("M04","MBTI","SN","做计划时，我常先考虑可能出现的新方向和整体图景。", true),
  q("M05","MBTI","TF","做决定时，我通常优先比较逻辑、证据和一致性。"),
  q("M06","MBTI","TF","做决定时，我会认真考虑对相关人员的影响。", true),
  q("M07","MBTI","JP","我喜欢提前安排任务，并尽量按计划完成。"),
  q("M08","MBTI","JP","面对变化时，我更愿意保留选择并灵活调整。", true),

  // DISC
  q("D01","DISC","D","遇到紧急任务时，我倾向于快速确定方向并推动行动。"),
  q("D02","DISC","D","意见不一致时，我愿意明确表达立场并承担决策责任。"),
  q("I01D","DISC","I","我擅长调动气氛，让团队成员参与讨论。"),
  q("I02D","DISC","I","我愿意通过表达和交流争取他人支持。"),
  q("S01D","DISC","S","我更喜欢节奏稳定、彼此支持的合作环境。"),
  q("S02D","DISC","S","团队出现分歧时，我愿意耐心协调。"),
  q("C01D","DISC","C","开始工作前，我会先确认标准、数据和细节。"),
  q("C02D","DISC","C","我倾向于先评估风险，再采取行动。"),

  // OCEAN
  q("O01","OCEAN","O","我愿意尝试陌生领域，并从不同观点中寻找启发。"),
  q("O02","OCEAN","O","我经常对艺术、科学或新想法产生好奇。"),
  q("O03","OCEAN","C","即使没人提醒，我也会按时推进自己的任务。"),
  q("O04","OCEAN","C","我会把复杂任务拆分，并持续跟进进度。"),
  q("O05","OCEAN","E","参加团队活动时，我通常愿意主动参与。"),
  q("O06","OCEAN","E","与人交流通常会让我感到精力充沛。"),
  q("O07","OCEAN","A","合作时，我会努力理解他人的立场。"),
  q("O08","OCEAN","A","即使意见不同，我也会尽量保持尊重。"),
  q("O09","OCEAN","N","面对不确定任务时，我容易反复担心结果。"),
  q("O10","OCEAN","N","压力较大时，我需要一些时间才能平复情绪。"),

  // Career anchors / values
  q("A01V","ANCHOR","TECH","工作中持续精进某项专业技能，对我很重要。"),
  q("A02V","ANCHOR","MGMT","我希望未来能够负责团队或业务整体目标。"),
  q("A03V","ANCHOR","AUTONOMY","我很看重安排工作方式和节奏的自主权。"),
  q("A04V","ANCHOR","SECURITY","稳定的收入和清晰的发展预期对我很重要。"),
  q("A05V","ANCHOR","ENTRE","我希望有机会从零开始创造新产品或新业务。"),
  q("A06V","ANCHOR","SERVICE","工作能为他人或社会带来积极影响，会让我有成就感。"),
  q("A07V","ANCHOR","CHALLENGE","我愿意接受高难度任务，以突破自己的能力边界。"),
  q("A08V","ANCHOR","LIFESTYLE","我希望工作与个人生活之间保持良好平衡。"),

  // Aptitude self-assessment
  q("P01","APTITUDE","VERBAL","阅读长篇材料并提炼重点，是我比较擅长的任务。"),
  q("P02","APTITUDE","NUMERIC","处理数字、比例和基础统计信息时，我通常比较有把握。"),
  q("P03","APTITUDE","LOGIC","面对规则或条件较多的问题，我能逐步推导解决方案。"),
  q("P04","APTITUDE","SPATIAL","理解图表、结构图或空间布局，对我来说比较容易。"),
  q("P05","APTITUDE","CLERICAL","核对信息、发现格式或数据差异，是我能稳定完成的任务。"),
  q("P06","APTITUDE","COORDINATION","需要手眼协调或精细操作的任务，我通常能较快熟悉。"),

  // 扩充原创题：每个维度至少三题，并记录题型与职业线索。
  q("R03","RIASEC","R","我愿意花一个下午组装、修理或调试一件实物。", false, "activity", ["embedded", "operations"]),
  q("R04","RIASEC","R","面对设备故障，我更喜欢先观察现象再动手排查。", false, "scenario", ["embedded", "security"]),
  q("I03","RIASEC","I","我喜欢把一个复杂问题拆成假设，再逐项收集证据。", false, "activity", ["algorithm", "data", "security"]),
  q("I04","RIASEC","I","读到互相矛盾的数据时，我会主动寻找原因和规律。", false, "self-description", ["data", "product", "pr"]),
  q("A03","RIASEC","A","我享受把普通经历改写成有画面感的故事。", false, "activity", ["content", "pr", "creator"]),
  q("A04","RIASEC","A","我常为视频、海报或活动想出新的呈现方式。", false, "self-description", ["content", "design", "event"]),
  q("S03","RIASEC","S","朋友遇到困扰时，我通常能耐心听完并帮助梳理。", false, "self-description", ["community", "pr", "event"]),
  q("S04","RIASEC","S","我愿意花时间组织信息，让新手更容易理解。", false, "activity", ["community", "media", "training"]),
  q("E03","RIASEC","E","我喜欢推动一群人把想法变成可执行的活动。", false, "activity", ["event", "media", "market"]),
  q("E04","RIASEC","E","面对不同意见，我能够说明价值并争取合作。", false, "scenario", ["pr", "media", "sales"]),
  q("C03","RIASEC","C","我习惯用清单和固定流程减少遗漏。", false, "self-description", ["operations", "testing", "community"]),
  q("C04","RIASEC","C","我会定期核对数据、链接和物料的准确性。", false, "task-confidence", ["media", "data", "testing"]),

  q("M09","MBTI","EI","在活动现场，我通常会主动与陌生人交流。", false, "scenario", ["pr", "event", "community"]),
  q("M10","MBTI","EI","连续社交后，我往往仍想继续参与讨论。", false, "self-description", ["media", "community"]),
  q("M11","MBTI","SN","我更喜欢从具体案例中理解知识，而不是先听抽象理论。", false, "self-description", ["testing", "operations"]),
  q("M12","MBTI","SN","我常从整体趋势和未来可能性解读眼前信息。", true, "self-description", ["strategy", "content", "product"]),
  q("M13","MBTI","TF","评价一个方案时，我会先看证据是否充分。", false, "scenario", ["data", "product", "pr"]),
  q("M14","MBTI","TF","做决定时，我会认真考虑相关人的感受与关系。", true, "scenario", ["community", "pr", "event"]),
  q("M15","MBTI","JP","我习惯为多线程任务排优先级并设截止时间。", false, "self-description", ["media", "event", "operations"]),
  q("M16","MBTI","JP","计划被打乱时，我能较快重新安排资源。", true, "scenario", ["media", "event", "startup"]),

  q("D03","DISC","D","团队迟迟无法决定时，我愿意推动做出选择。", false, "scenario", ["event", "market", "product"]),
  q("D04","DISC","D","我能在信息不全时先确定下一步并承担责任。", false, "self-description", ["creator", "market", "operations"]),
  q("I03D","DISC","I","我善于用讲故事的方式让别人理解一个观点。", false, "self-description", ["content", "pr", "media"]),
  q("I04D","DISC","I","我乐于在直播或公开场合调动气氛。", false, "activity", ["live", "creator", "event"]),
  q("S03D","DISC","S","我能在高压协作中保持耐心并支持同伴。", false, "scenario", ["community", "event", "operations"]),
  q("S04D","DISC","S","我通常会先倾听，再表达自己的判断。", false, "self-description", ["community", "pr", "user"]),
  q("C03D","DISC","C","发布内容前，我会检查事实、版权和链接。", false, "task-confidence", ["media", "pr", "content"]),
  q("C04D","DISC","C","我擅长从细节中发现流程或数据异常。", false, "self-description", ["data", "testing", "pr"]),

  q("O11","OCEAN","O","我喜欢尝试新的内容形式或工具。", false, "activity", ["content", "design", "media"]),
  q("O12","OCEAN","O","我常从不同领域寻找解决同一个问题的灵感。", false, "self-description", ["product", "content", "strategy"]),
  q("C11","OCEAN","C","即使任务重复，我也会保持稳定的完成标准。", false, "self-description", ["operations", "testing", "media"]),
  q("C12","OCEAN","C","我会主动跟踪项目风险并提前提醒相关人。", false, "scenario", ["event", "pr", "operations"]),
  q("E11","OCEAN","E","在陌生群体中，我通常能较快找到共同话题。", false, "scenario", ["pr", "community", "market"]),
  q("E12","OCEAN","E","我倾向于主动争取表达和展示想法的机会。", false, "self-description", ["media", "creator", "sales"]),
  q("A11","OCEAN","A","我愿意理解与我偏好不同的人。", false, "self-description", ["community", "pr", "user"]),
  q("A12","OCEAN","A","出现冲突时，我会尽量寻找双方都能接受的方案。", false, "scenario", ["pr", "event", "product"]),
  q("N11","OCEAN","N","任务结果不确定时，我容易反复思考最坏情况。", false, "self-description", ["operations", "security"]),
  q("N12","OCEAN","N","突发变化会明显影响我的情绪和专注。", false, "scenario", ["event", "media", "operations"]),

  q("A09V","ANCHOR","TECH","我希望持续积累一项能被作品证明的专业能力。", false, "scenario", ["technical", "content", "data"]),
  q("A10V","ANCHOR","TECH","解决专业难题本身就能带给我成就感。", false, "self-description", ["technical", "research"]),
  q("A11V","ANCHOR","MGMT","我愿意协调资源并对团队结果负责。", false, "scenario", ["management", "event", "market"]),
  q("A12V","ANCHOR","MGMT","我希望通过影响他人共同完成更大的目标。", false, "self-description", ["management", "pr", "media"]),
  q("A13V","ANCHOR","AUTONOMY","我希望能够自主决定内容方向和表达方式。", false, "scenario", ["creator", "content", "design"]),
  q("A14V","ANCHOR","AUTONOMY","我喜欢自己安排工作节奏并承担结果。", false, "self-description", ["creator", "technical"]),
  q("A15V","ANCHOR","SECURITY","我会优先考虑收入与工作环境的可预期性。", false, "scenario", ["stable", "operations"]),
  q("A16V","ANCHOR","SECURITY","面对高波动机会时，我通常需要明确的保障条件。", false, "self-description", ["stable", "public-sector"]),
  q("A17V","ANCHOR","ENTRE","我愿意从零开始测试一个新项目或新账号。", false, "activity", ["creator", "startup", "market"]),
  q("A18V","ANCHOR","ENTRE","我享受把创意变成可以持续运营的产品。", false, "self-description", ["creator", "product", "media"]),
  q("A19V","ANCHOR","SERVICE","帮助用户或公众解决问题会让我获得意义感。", false, "scenario", ["community", "public-sector", "user"]),
  q("A20V","ANCHOR","SERVICE","我希望工作能对具体的人产生积极影响。", false, "self-description", ["community", "service", "education"]),
  q("A21V","ANCHOR","CHALLENGE","我愿意承担需要快速学习和公开表达的任务。", false, "scenario", ["media", "pr", "event"]),
  q("A22V","ANCHOR","CHALLENGE","复杂且没有标准答案的问题更能吸引我。", false, "self-description", ["research", "strategy", "product"]),
  q("A23V","ANCHOR","LIFESTYLE","我不希望工作长期侵占休息和兴趣时间。", false, "scenario", ["stable", "remote"]),
  q("A24V","ANCHOR","LIFESTYLE","我会把生活节奏作为选择岗位的重要条件。", false, "self-description", ["stable", "remote"]),

  q("P07","APTITUDE","VERBAL","我能把复杂信息整理成清晰的文案或口头表达。", false, "task-confidence", ["content", "pr", "media"]),
  q("P08","APTITUDE","VERBAL","我能识别不同受众需要的语气和表达方式。", false, "task-confidence", ["pr", "community", "sales"]),
  q("P09","APTITUDE","NUMERIC","我能阅读基础数据看板并解释变化趋势。", false, "task-confidence", ["data", "media", "market"]),
  q("P10","APTITUDE","NUMERIC","我能用比例和均值比较不同方案的效果。", false, "task-confidence", ["data", "market", "product"]),
  q("P11","APTITUDE","LOGIC","我能从多条线索中找出可能的原因。", false, "task-confidence", ["data", "security", "pr"]),
  q("P12","APTITUDE","LOGIC","我能在限制条件下比较方案并说明取舍。", false, "task-confidence", ["product", "strategy", "operations"]),
  q("P13","APTITUDE","SPATIAL","我能快速理解页面布局或视频画面构图。", false, "task-confidence", ["design", "content", "creator"]),
  q("P14","APTITUDE","SPATIAL","我能根据空间关系调整物料或界面元素。", false, "task-confidence", ["design", "event"]),
  q("P15","APTITUDE","CLERICAL","我能稳定发现文档、表格或链接中的遗漏。", false, "task-confidence", ["testing", "media", "operations"]),
  q("P16","APTITUDE","CLERICAL","我擅长核对多版本内容并标记差异。", false, "task-confidence", ["content", "pr", "testing"]),
  q("P17","APTITUDE","COORDINATION","我能在拍摄或现场活动中同时处理多个操作细节。", false, "task-confidence", ["content", "event", "live"]),
  q("P18","APTITUDE","COORDINATION","我能按节奏完成需要手工或设备配合的任务。", false, "task-confidence", ["creator", "embedded", "event"]),
];

export const DIMENSION_LABELS: Record<ModuleId, Record<string, string>> = {
  RIASEC: { R: "现实型", I: "研究型", A: "艺术型", S: "社会型", E: "企业型", C: "常规型" },
  MBTI: { EI: "外向倾向", SN: "实感倾向", TF: "思考倾向", JP: "判断倾向" },
  DISC: { D: "支配倾向", I: "影响倾向", S: "稳健倾向", C: "谨慎倾向" },
  OCEAN: { O: "开放性", C: "尽责性", E: "外向性", A: "宜人性", N: "情绪敏感性" },
  ANCHOR: { TECH: "专业技术", MGMT: "管理", AUTONOMY: "自主", SECURITY: "稳定", ENTRE: "创业", SERVICE: "服务", CHALLENGE: "挑战", LIFESTYLE: "生活方式" },
  APTITUDE: { VERBAL: "言语理解", NUMERIC: "数字处理", LOGIC: "逻辑推理", SPATIAL: "空间理解", CLERICAL: "文书核对", COORDINATION: "协调操作" },
};

export function getDimensionLabel(module: ModuleId, dimension: string): string {
  return DIMENSION_LABELS[module][dimension] ?? dimension;
}
