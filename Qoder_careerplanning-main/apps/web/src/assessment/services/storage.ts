import type { Answers, AssessmentReport, GeneratedAssessment } from "../types";
import { getData, removeData, saveData } from "../../utils/storage";
import { BANK_VERSION } from "../data/questionBanks";
import { assessmentDraftSchema, assessmentReportSchema } from "./validation";
import { assertValidAssessment, validAnswerCount } from "./scoringEngine";

const DRAFT_KEY = "pathmap-assessment-draft-v2";
const REPORT_KEY = "pathmap-assessment-report-v1";

export interface AssessmentDraft {
  version: 1;
  currentIndex: number;
  assessment: GeneratedAssessment;
  answers: Answers;
  savedAt: string;
}

export function saveDraft(assessment: GeneratedAssessment, answers: Answers, currentIndex: number): void {
  const draft = { version: 1 as const, currentIndex, assessment, answers, savedAt: new Date().toISOString() };
  const parsed = assessmentDraftSchema.safeParse(draft);
  if (!parsed.success) return;
  saveData(DRAFT_KEY, parsed.data);
}

export function loadDraft(): AssessmentDraft | null {
  const parsed = assessmentDraftSchema.safeParse(getData<unknown>(DRAFT_KEY, null));
  if (!parsed.success) return null;
  const { assessment, currentIndex } = parsed.data;
  if (assessment.bankVersion !== BANK_VERSION || currentIndex >= assessment.questions.length) return null;
  try {
    assertValidAssessment(assessment);
    const validAnswers = Object.fromEntries(Object.entries(parsed.data.answers).filter(([id, answer]) => {
      const question = assessment.questions.find(item => item.id === id);
      return question?.options.some(option => option.id === answer);
    }));
    if (validAnswerCount(assessment, validAnswers) !== Object.keys(validAnswers).length) return null;
    return { ...parsed.data, answers: validAnswers };
  } catch { return null; }
}

export function clearDraft(): void {
  removeData(DRAFT_KEY);
}

export function saveReport(report: AssessmentReport): boolean {
  const parsed = assessmentReportSchema.safeParse(report);
  return parsed.success ? saveData(REPORT_KEY, parsed.data) : false;
}

export function loadReport(): AssessmentReport | null {
  const parsed = assessmentReportSchema.safeParse(getData<unknown>(REPORT_KEY, null));
  if (!parsed.success || parsed.data.bankVersion !== BANK_VERSION) return null;
  return parsed.data;
}

export function clearReport(): void {
  removeData(REPORT_KEY);
}
