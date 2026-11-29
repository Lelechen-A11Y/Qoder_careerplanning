import type { AssessmentQuestion, ModuleDefinition } from "../types";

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

function q(id: string, module: AssessmentQuestion["module"], dimension: string, prompt: string): AssessmentQuestion {
  return { id, module, dimension, prompt, options: likert(dimension) };
}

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
  q("M04","MBTI","SN","做计划时，我常先考虑可能出现的新方向和整体图景。"),
  q("M05","MBTI","TF","做决定时，我通常优先比较逻辑、证据和一致性。"),
  q("M06","MBTI","TF","做决定时，我会认真考虑对相关人员的影响。"),
  q("M07","MBTI","JP","我喜欢提前安排任务，并尽量按计划完成。"),
  q("M08","MBTI","JP","面对变化时，我更愿意保留选择并灵活调整。"),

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
];

export const MODULE_LABELS: Record<string, string> = {
  R:"现实型 R", I:"研究型 I", A:"艺术型 A", S:"社会型 S", E:"企业型 E", C:"常规型 C",
  EI:"外向/内向偏好", SN:"实感/直觉偏好", TF:"思考/情感偏好", JP:"判断/知觉偏好",
  D:"支配倾向", I_DISC:"影响倾向", S_DISC:"稳健倾向", C_DISC:"谨慎倾向",
  O:"开放性", C_O:"尽责性", E_O:"外向性", A_O:"宜人性", N:"情绪敏感性",
  TECH:"专业技术", MGMT:"管理", AUTONOMY:"自主", SECURITY:"稳定", ENTRE:"创业", SERVICE:"服务", CHALLENGE:"挑战", LIFESTYLE:"生活方式",
  VERBAL:"言语", NUMERIC:"数字", LOGIC:"逻辑", SPATIAL:"空间", CLERICAL:"文书知觉", COORDINATION:"协调操作",
};
