import { MODULES, QUESTION_BANKS } from "../data/questionBanks";
import type { AssessmentConfig, AssessmentQuestion, GeneratedAssessment, ModuleId } from "../types";

function shuffle<T>(items: T[], random = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function generateAssessment(config: AssessmentConfig): GeneratedAssessment {
  const selected = config.selectedModules;
  if (!selected.length) throw new Error("请至少选择一个测评模块。");
  if (config.totalQuestions < selected.length) throw new Error("题目总数不能少于所选模块数量。");

  const random = Math.random;
  const bank = QUESTION_BANKS.filter(q => selected.includes(q.module));
  const byModule = new Map<ModuleId, AssessmentQuestion[]>();
  selected.forEach(id => byModule.set(id, shuffle(bank.filter(q => q.module === id), random)));

  const available = bank.length;
  if (config.totalQuestions > available) {
    throw new Error(`当前所选题库只有 ${available} 道可用题目，请减少题量或补充题库。`);
  }

  let picked: AssessmentQuestion[] = [];
  if (config.strategy === "random") {
    picked = shuffle(bank, random).slice(0, config.totalQuestions);
  } else {
    // 先尽量满足各模块最低题量；题库不足时会在后续校验中提示
    const minByModule = new Map<ModuleId, number>();
    selected.forEach(id => {
      const def = MODULES.find(m => m.id === id)!;
      minByModule.set(id, Math.min(def.minQuestions, byModule.get(id)!.length));
    });
    const minimumTotal = [...minByModule.values()].reduce((a,b) => a+b, 0);
    if (minimumTotal > config.totalQuestions) {
      throw new Error(`当前题量不足以覆盖所选模块的建议最低题量（至少 ${minimumTotal} 题）。`);
    }
    selected.forEach(id => {
      const list = byModule.get(id)!;
      const n = minByModule.get(id)!;
      picked.push(...list.slice(0, n));
    });
    const remaining = config.totalQuestions - picked.length;
    const rest = shuffle(bank.filter(q => !picked.some(p => p.id === q.id)), random);
    picked.push(...rest.slice(0, remaining));
    picked = shuffle(picked, random);
  }

  return {
    id: `asm_${Date.now()}_${Math.random().toString(36).slice(2,8)}`,
    createdAt: new Date().toISOString(),
    config,
    questions: picked,
  };
}
