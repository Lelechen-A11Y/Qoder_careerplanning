import { BANK_VERSION, MODULES, QUESTION_BANKS } from "../data/questionBanks";
import type { AssessmentConfig, AssessmentQuestion, GeneratedAssessment, ModuleId } from "../types";

const MIN_TOTAL = 20;
const MAX_TOTAL = 180;
const moduleIds = new Set<string>(MODULES.map(module => module.id));
const questionIds = new Set<string>();

for (const question of QUESTION_BANKS) {
  if (questionIds.has(question.id)) throw new Error("测评题库存在重复题目 ID。");
  questionIds.add(question.id);
}

function hashSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seed: string): () => number {
  let state = hashSeed(seed);
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const target = Math.floor(random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

export function minimumQuestionCount(modules: ModuleId[]): number {
  return [...new Set(modules)].reduce((total, id) => {
    const module = MODULES.find(item => item.id === id);
    return total + (module?.dimensions.length ?? 0);
  }, 0);
}

export function availableQuestionCount(modules: ModuleId[]): number {
  return QUESTION_BANKS.filter(question => modules.includes(question.module)).length;
}

function validateConfig(config: AssessmentConfig): ModuleId[] {
  if (!Array.isArray(config.selectedModules) || !config.selectedModules.length) throw new Error("请至少选择一个测评模块。");
  if (new Set(config.selectedModules).size !== config.selectedModules.length) throw new Error("测评模块不能重复选择。");
  if (config.selectedModules.some(id => !moduleIds.has(id))) throw new Error("包含未知测评模块。");
  if (!Number.isInteger(config.totalQuestions) || config.totalQuestions < MIN_TOTAL || config.totalQuestions > MAX_TOTAL) {
    throw new Error(`题目数量需为 ${MIN_TOTAL}–${MAX_TOTAL} 之间的整数。`);
  }
  if (config.strategy !== "balanced" && config.strategy !== "random" && config.strategy !== "career-aware") throw new Error("组卷方式不正确。");
  if (config.seed !== undefined && (typeof config.seed !== "string" || config.seed.length > 80)) throw new Error("组卷种子格式不正确。");
  if (config.focusDimensionKeys !== undefined && (!Array.isArray(config.focusDimensionKeys) || config.focusDimensionKeys.length > 40 || config.focusDimensionKeys.some(key => typeof key !== "string" || key.length > 40))) throw new Error("职业导向维度格式不正确。");

  const minimum = minimumQuestionCount(config.selectedModules);
  if (config.totalQuestions < minimum) throw new Error(`当前题量不足以覆盖每个维度，至少需要 ${minimum} 题。`);
  const available = availableQuestionCount(config.selectedModules);
  if (config.totalQuestions > available) throw new Error(`当前所选题库只有 ${available} 道可用题目，请减少题量或补充题库。`);
  return config.selectedModules;
}

export function generateAssessment(config: AssessmentConfig): GeneratedAssessment {
  const selected = validateConfig(config);
  const seed = config.seed ?? (typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`);
  const random = seededRandom(seed);
  const byModule = new Map<ModuleId, AssessmentQuestion[]>();
  const byDimension = new Map<string, AssessmentQuestion[]>();

  for (const moduleId of selected) {
    const questions = shuffle(QUESTION_BANKS.filter(question => question.module === moduleId), random);
    byModule.set(moduleId, questions);
    for (const question of questions) {
      const key = `${moduleId}:${question.dimension}`;
      byDimension.set(key, [...(byDimension.get(key) ?? []), question]);
    }
  }

  const picked: AssessmentQuestion[] = [];
  for (const module of MODULES.filter(item => selected.includes(item.id))) {
    for (const dimension of module.dimensions) {
      const question = byDimension.get(`${module.id}:${dimension}`)?.[0];
      if (!question) throw new Error(`${module.name}的${dimension}维度缺少题目。`);
      picked.push(question);
    }
  }

  const pickedIds = new Set(picked.map(question => question.id));
  const remaining = config.totalQuestions - picked.length;
  if (config.strategy === "random") {
    const rest = shuffle(QUESTION_BANKS.filter(question => selected.includes(question.module) && !pickedIds.has(question.id)), random);
    picked.push(...rest.slice(0, remaining));
  } else if (config.strategy === "career-aware") {
    const focus = new Set(config.focusDimensionKeys ?? []);
    const dimensions = MODULES.filter(module => selected.includes(module.id)).flatMap(module => module.dimensions.map(dimension => ({
      key: `${module.id}:${dimension}`,
      candidates: shuffle((byDimension.get(`${module.id}:${dimension}`) ?? []).filter(question => !pickedIds.has(question.id)), random),
    })));
    const allocate = (pool: typeof dimensions, count: number) => {
      let left = count;
      let allocated = 0;
      while (left > 0) {
        const eligible = pool.filter(item => item.candidates.length > 0);
        const totalCapacity = eligible.reduce((sum, item) => sum + item.candidates.length, 0);
        if (!totalCapacity) break;
        const quotas = eligible.map(item => {
          const ideal = left * item.candidates.length / totalCapacity;
          const quota = Math.min(item.candidates.length, Math.floor(ideal));
          return { ...item, quota, remainder: ideal - Math.floor(ideal) };
        });
        let roundCount = quotas.reduce((sum, item) => sum + item.quota, 0);
        const expandable = [...quotas].filter(item => item.quota < item.candidates.length).sort((a, b) => b.remainder - a.remainder || a.key.localeCompare(b.key));
        for (let index = 0; roundCount < left && expandable.length; index++) {
          const item = expandable[index % expandable.length];
          item.quota++;
          roundCount++;
          if (item.quota === item.candidates.length) expandable.splice(index % expandable.length, 1);
        }
        for (const item of quotas) {
          const types = [...new Set(item.candidates.map(question => question.itemType))];
          let typeIndex = 0;
          for (let count = 0; count < item.quota && item.candidates.length; count++) {
            const type = types[typeIndex % types.length];
            const candidateIndex = item.candidates.findIndex(question => question.itemType === type);
            const [question] = item.candidates.splice(candidateIndex < 0 ? 0 : candidateIndex, 1);
            picked.push(question);
            pickedIds.add(question.id);
            typeIndex++;
          }
        }
        allocated += roundCount;
        left -= roundCount;
      }
      return allocated;
    };
    const focused = dimensions.filter(item => focus.has(item.key));
    const baseline = dimensions.filter(item => !focus.has(item.key));
    const focusCapacity = focused.reduce((sum, item) => sum + item.candidates.length, 0);
    const focusTarget = Math.min(remaining, focusCapacity, Math.round(remaining * 0.65));
    let unassigned = remaining - allocate(focused, focusTarget);
    unassigned -= allocate(baseline, unassigned);
    unassigned -= allocate(focused, unassigned);
    if (unassigned > 0) picked.push(...shuffle(QUESTION_BANKS.filter(question => selected.includes(question.module) && !pickedIds.has(question.id)), random).slice(0, unassigned));
  } else {
    const capacities = selected.map(id => ({ id, capacity: (byModule.get(id)?.length ?? 0) - MODULES.find(module => module.id === id)!.dimensions.length }));
    const totalCapacity = capacities.reduce((sum, item) => sum + item.capacity, 0);
    const quotas = capacities.map(item => {
      const ideal = totalCapacity ? remaining * item.capacity / totalCapacity : 0;
      return { ...item, quota: Math.floor(ideal), remainder: ideal - Math.floor(ideal) };
    });
    let unassigned = remaining - quotas.reduce((sum, item) => sum + item.quota, 0);
    const byRemainder = [...quotas].sort((a, b) => b.remainder - a.remainder || a.id.localeCompare(b.id));
    for (let index = 0; index < unassigned; index++) byRemainder[index % byRemainder.length].quota++;
    for (const item of quotas) {
      const rest = (byModule.get(item.id) ?? []).filter(question => !pickedIds.has(question.id));
      picked.push(...rest.slice(0, item.quota));
      rest.slice(0, item.quota).forEach(question => pickedIds.add(question.id));
    }
    unassigned = config.totalQuestions - picked.length;
    if (unassigned > 0) picked.push(...shuffle(QUESTION_BANKS.filter(question => selected.includes(question.module) && !pickedIds.has(question.id)), random).slice(0, unassigned));
  }

  const questions = shuffle(picked, random);
  const allocationMap = new Map<string, { module: AssessmentQuestion["module"]; dimension: string; itemType: AssessmentQuestion["itemType"]; count: number }>();
  for (const question of questions) {
    const key = `${question.module}:${question.dimension}:${question.itemType}`;
    const current = allocationMap.get(key) ?? { module: question.module, dimension: question.dimension, itemType: question.itemType, count: 0 };
    current.count++;
    allocationMap.set(key, current);
  }
  if (questions.length !== config.totalQuestions || new Set(questions.map(question => question.id)).size !== questions.length) {
    throw new Error("组卷结果校验失败，请重新生成。");
  }

  return {
    version: 1,
    bankVersion: BANK_VERSION,
    id: `asm_${Date.now()}_${random().toString(36).slice(2, 10)}`,
    createdAt: new Date().toISOString(),
    config: { ...config, selectedModules: [...selected], seed },
    questions,
    allocation: [...allocationMap.values()].sort((a, b) => a.module.localeCompare(b.module) || a.dimension.localeCompare(b.dimension) || a.itemType.localeCompare(b.itemType)),
  };
}
