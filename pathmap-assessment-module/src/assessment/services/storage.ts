import type { Answers, GeneratedAssessment } from "../types";

const KEY = "pathmap_assessment_draft_v1";

export function saveDraft(assessment: GeneratedAssessment, answers: Answers) {
  localStorage.setItem(KEY, JSON.stringify({ assessment, answers, savedAt: new Date().toISOString() }));
}

export function loadDraft(): { assessment: GeneratedAssessment; answers: Answers } | null {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export function clearDraft() {
  localStorage.removeItem(KEY);
}
