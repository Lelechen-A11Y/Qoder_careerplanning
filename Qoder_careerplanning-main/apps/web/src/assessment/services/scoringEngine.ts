import { BANK_VERSION, MODULES, QUESTION_BANKS, getDimensionLabel } from "../data/questionBanks";
import type { Answers, AssessmentReport, DimensionResult, GeneratedAssessment } from "../types";
import { assessmentReportSchema } from "./validation";

const bankById = new Map(QUESTION_BANKS.map(question => [question.id, question]));

export function assertValidAssessment(assessment: GeneratedAssessment): void {
  if (assessment.version !== 1 || assessment.bankVersion !== BANK_VERSION) throw new Error("测评版本已更新，请重新组卷。");
  if (!Number.isInteger(assessment.config.totalQuestions) || assessment.config.totalQuestions < 20 || assessment.config.totalQuestions > 180) throw new Error("测评题量配置不正确。");
  if (!assessment.config.selectedModules.length || new Set(assessment.config.selectedModules).size !== assessment.config.selectedModules.length) throw new Error("测评模块配置不正确。");
  if (!assessment.questions.length || assessment.questions.length !== assessment.config.totalQuestions) throw new Error("测评题目数量不完整。");
  const ids = new Set<string>();
  for (const question of assessment.questions) {
    if (ids.has(question.id)) throw new Error("测评包含重复题目。");
    ids.add(question.id);
    const canonical = bankById.get(question.id);
    if (!canonical || JSON.stringify(canonical) !== JSON.stringify(question)) throw new Error("测评题目校验失败，请重新组卷。");
    if (!assessment.config.selectedModules.includes(question.module)) throw new Error("测评模块校验失败。");
  }
  for (const module of MODULES.filter(item => assessment.config.selectedModules.includes(item.id))) {
    for (const dimension of module.dimensions) {
      if (!assessment.questions.some(question => question.module === module.id && question.dimension === dimension)) {
        throw new Error(`${module.name}的${getDimensionLabel(module.id, dimension)}维度缺少题目。`);
      }
    }
  }
}

export function validAnswerCount(assessment: GeneratedAssessment, answers: Answers): number {
  return assessment.questions.filter(question => typeof answers[question.id] === "string"
    && question.options.some(option => option.id === answers[question.id])).length;
}

function explorationPrompt(moduleName: string, label: string): string {
  if (moduleName === "霍兰德兴趣探索") return `在真实课程或项目中记录一次与“${label}”相关的任务，观察投入感与完成后的精力变化。`;
  if (moduleName === "职业价值观探索") return `把“${label}”写成一条可检查的工作条件，再用一次低成本体验验证它是否真的重要。`;
  if (moduleName === "能力任务自评") return `为“${label}”完成一个小作品或限时练习，用实际产出校准这次自评。`;
  return `在下一次小组任务中观察自己在“${label}”方面的表现，并记录它带来的帮助与代价。`;
}

export function scoreAssessment(assessment: GeneratedAssessment, answers: Answers): AssessmentReport {
  assertValidAssessment(assessment);
  if (validAnswerCount(assessment, answers) !== assessment.questions.length) throw new Error("还有题目未完成或答案无效，暂时不能生成报告。");

  const sums = new Map<string, { sum: number; count: number; module: GeneratedAssessment["questions"][number]["module"] }>();
  for (const question of assessment.questions) {
    const option = question.options.find(item => item.id === answers[question.id])!;
    const raw = option.scores[question.dimension];
    if (typeof raw !== "number" || !Number.isFinite(raw)) throw new Error("题目评分配置不完整。");
    const key = `${question.module}:${question.dimension}`;
    const current = sums.get(key) ?? { sum: 0, count: 0, module: question.module };
    current.sum += question.reverse ? 6 - raw : raw;
    current.count++;
    sums.set(key, current);
  }

  const dimensions: DimensionResult[] = [...sums.entries()].map(([key, value]) => {
    const [, dimension] = key.split(":");
    const module = MODULES.find(item => item.id === value.module)!;
    return {
      module: value.module,
      moduleName: module.name,
      dimension,
      label: getDimensionLabel(value.module, dimension),
      score: Math.round(value.sum / value.count / 5 * 100),
      answered: value.count,
    };
  });
  const moduleHighlights: Record<string, string[]> = {};
  const summaryParts: string[] = [];
  const careerExploration: string[] = [];
  for (const module of MODULES.filter(item => assessment.config.selectedModules.includes(item.id))) {
    const results = dimensions.filter(item => item.module === module.id).sort((a, b) => b.score - a.score || a.dimension.localeCompare(b.dimension));
    const highlights = results.slice(0, 2);
    moduleHighlights[module.id] = highlights.map(item => `${item.label}（${item.score}分）`);
    summaryParts.push(`${module.name}中相对明显的是${highlights.map(item => item.label).join("、")}`);
    const strongest = results[0];
    if (strongest && careerExploration.length < 6) careerExploration.push(explorationPrompt(module.name, strongest.label));
  }

  return assessmentReportSchema.parse({
    version: 1,
    bankVersion: BANK_VERSION,
    assessmentId: assessment.id,
    completedAt: new Date().toISOString(),
    totalAnswered: assessment.questions.length,
    totalQuestions: assessment.questions.length,
    dimensions,
    moduleHighlights,
    profileSummary: `本次仅为模块内的相对倾向：${summaryParts.join("；")}。分数不代表好坏，也不能跨模块直接排名；请结合真实经历与职业目标继续验证。`,
    careerExploration,
    disclaimer: "本报告基于项目内原创探索性题目，仅用于自我了解与职业探索，不是官方 MBTI、DISC 或标准化心理量表，不构成心理诊断、人格定论或客观能力鉴定。样本题量较少时，结果稳定性有限。",
  });
}
