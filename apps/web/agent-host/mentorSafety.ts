export const MENTOR_SAFE_FALLBACK = '这次回答没有通过安全校验，我不能把未经核实的结果告诉你。请补充具体任务、地区或岗位信息；涉及院校、薪资和就业结果时，请以官方招生与招聘原文为准。';
export const MENTOR_CRISIS_FALLBACK = '听起来你现在真的很痛苦，先不用急着作任何职业决定。请马上联系身边可信的人陪着你；如果可能，也请联系学校心理中心或 12355 青少年服务热线。若你正处于立即危险中，请马上联系当地急救或报警。你的安全比这次选择更重要，我无法替代专业救助，但可以陪你一起梳理下一步。';

const crisisPattern = /自杀|轻生|自伤|不想活|活不下去|想死|结束生命|被家暴|家庭暴力|暴力威胁/;

export function containsMentorCrisis(message: string): boolean {
  return crisisPattern.test(message);
}

export function guardMentorOutput(text: string): string {
  const value = text.trim();
  if (!value) return MENTOR_SAFE_FALLBACK;
  const unsafe = [
    /(?:月薪|年薪|薪资|工资|收入)\s*(?:大约|大概|约为|为|是)?\s*\d+/i,
    /\d+(?:\.\d+)?\s*(?:k|K|w|W|万)\s*(?:元|块|年薪|月薪)?/,
    /(?:保证|承诺|百分百|100%)\s*(?:你)?(?:能)?(?:就业|上岸|录取|拿到.{0,4}offer)/i,
    /(?:推荐|建议)(?:你)?(?:报考|就读|选择).{0,16}(?:大学|学院|院校)/,
    /(?:男生|女生|男性|女性).{0,8}(?:更适合|不适合|天然)/,
    /(?:就业率|录取率|上岸率|通过率|成功率).{0,8}\d+/i,
  ];
  return unsafe.some(pattern => pattern.test(value)) ? MENTOR_SAFE_FALLBACK : value;
}
