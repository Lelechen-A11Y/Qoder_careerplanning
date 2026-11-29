import { z } from "zod";

const moduleId = z.enum(["RIASEC", "MBTI", "DISC", "OCEAN", "ANCHOR", "APTITUDE"]);
const scoreMap = z.record(z.string(), z.number().min(1).max(5));
const answerOptionSchema = z.object({
  id: z.string().min(1).max(20),
  label: z.string().min(1).max(120),
  scores: scoreMap,
});
const questionSchema = z.object({
  id: z.string().min(1).max(30),
  module: moduleId,
  dimension: z.string().min(1).max(30),
  itemType: z.enum(["activity", "self-description", "scenario", "task-confidence"]),
  prompt: z.string().min(1).max(300),
  options: z.array(answerOptionSchema).min(2).max(7),
  reverse: z.boolean().optional(),
  explanation: z.string().max(500).optional(),
  careerTags: z.array(z.string().max(40)).max(12).optional(),
  provenance: z.literal("pathmap-original"),
});
const configSchema = z.object({
  totalQuestions: z.number().int().min(20).max(180),
  selectedModules: z.array(moduleId).min(1).max(6),
  strategy: z.enum(["balanced", "random", "career-aware"]),
  focusDimensionKeys: z.array(z.string().max(40)).max(40).optional(),
  targetCareerId: z.string().max(60).optional(),
  seed: z.string().max(80).optional(),
});
const allocationSchema = z.object({
  module: moduleId,
  dimension: z.string().min(1).max(30),
  itemType: z.enum(["activity", "self-description", "scenario", "task-confidence"]),
  count: z.number().int().min(1).max(180),
});

export const generatedAssessmentSchema = z.object({
  version: z.literal(1),
  bankVersion: z.string().min(1).max(60),
  id: z.string().min(1).max(100),
  createdAt: z.string().min(1).max(60),
  config: configSchema,
  questions: z.array(questionSchema).min(20).max(180),
  allocation: z.array(allocationSchema).min(1).max(200),
});

export const assessmentDraftSchema = z.object({
  version: z.literal(1),
  currentIndex: z.number().int().min(0).max(179),
  assessment: generatedAssessmentSchema,
  answers: z.record(z.string(), z.string().max(20)),
  savedAt: z.string().max(60),
});

const dimensionResultSchema = z.object({
  module: moduleId,
  moduleName: z.string().min(1).max(80),
  dimension: z.string().min(1).max(30),
  label: z.string().min(1).max(60),
  score: z.number().int().min(0).max(100),
  answered: z.number().int().min(1).max(180),
});

export const assessmentReportSchema = z.object({
  version: z.literal(1),
  bankVersion: z.string().min(1).max(60),
  assessmentId: z.string().min(1).max(100),
  completedAt: z.string().min(1).max(60),
  totalAnswered: z.number().int().min(20).max(180),
  totalQuestions: z.number().int().min(20).max(180),
  dimensions: z.array(dimensionResultSchema).min(1).max(40),
  moduleHighlights: z.record(z.string(), z.array(z.string().max(100)).max(3)),
  profileSummary: z.string().min(1).max(1200),
  careerExploration: z.array(z.string().max(240)).max(6),
  disclaimer: z.string().min(1).max(1000),
}).refine(report => report.totalAnswered === report.totalQuestions, "答题数量不完整");

export const assessmentAgentContextSchema = z.object({
  schemaVersion: z.literal("pathmap-assessment-agent-v1"),
  bankVersion: z.string().min(1).max(60),
  completedAt: z.string().min(1).max(60),
  profileSummary: z.string().min(1).max(1200),
  dimensions: z.array(dimensionResultSchema).min(1).max(40),
  careerExploration: z.array(z.string().max(240)).max(6),
  disclaimer: z.string().min(1).max(1000),
});
