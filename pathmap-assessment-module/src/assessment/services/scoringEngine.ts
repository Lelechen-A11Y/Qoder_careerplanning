import { MODULES } from "../data/questionBanks";
import type { Answers, AssessmentQuestion, AssessmentReport, DimensionResult, GeneratedAssessment } from "../types";

export function scoreAssessment(assessment: GeneratedAssessment, answers: Answers): AssessmentReport {
  const sums = new Map<string, { sum: number; count: number; module: AssessmentQuestion["module"] }>();
  let totalAnswered = 0;

  for (const question of assessment.questions) {
    const selectedId = answers[question.id];
    if (!selectedId) continue;
    const option = question.options.find(o => o.id === selectedId);
    if (!option) continue;
    totalAnswered++;
    const score = option.scores[question.dimension];
    if (typeof score !== "number") continue;
    const key = `${question.module}:${question.dimension}`;
    const current = sums.get(key) ?? { sum: 0, count: 0, module: question.module };
    current.sum += question.reverse ? 6 - score : score;
    current.count++;
    sums.set(key, current);
  }

  const dimensions: DimensionResult[] = [];
  for (const [key, value] of sums.entries()) {
    const [, dimension] = key.split(":");
    const module = MODULES.find(m => m.id === value.module)!;
    dimensions.push({
      module: value.module,
      moduleName: module.name,
      dimension,
      score: Math.round((value.sum / value.count / 5) * 100),
      answered: value.count,
    });
  }

  const moduleHighlights: Record<string, string[]> = {};
  for (const module of MODULES) {
    const results = dimensions.filter(d => d.module === module.id).sort((a,b) => b.score-a.score);
    if (results.length) moduleHighlights[module.id] = results.slice(0, 3).map(d => `${d.dimension}（${d.score}分）`);
  }

  const top = [...dimensions].sort((a,b) => b.score-a.score).slice(0, 3);
  const profileSummary = top.length
    ? `本次探索中，较突出的倾向集中在：${top.map(d => `${d.dimension}（${d.score}分）`).join("、")}。建议结合真实经历、课程表现、项目成果与职业目标进一步验证。`
    : "目前有效作答不足，暂时无法形成稳定的职业画像。";

  return {
    assessmentId: assessment.id,
    completedAt: new Date().toISOString(),
    totalAnswered,
    totalQuestions: assessment.questions.length,
    dimensions,
    moduleHighlights,
    profileSummary,
    careerExploration: [],
    disclaimer: "本报告基于项目内原创探索性题目，仅用于自我了解与职业探索，不是官方标准量表、心理诊断或客观能力鉴定。样本题量较少时，结果稳定性有限。",
  };
}
