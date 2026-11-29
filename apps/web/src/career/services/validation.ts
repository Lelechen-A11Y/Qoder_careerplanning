import { z } from 'zod';
import { assessmentReportSchema } from '../../assessment/services/validation';
import type { UserProfile } from '../../types';

const moduleId = z.enum(['RIASEC', 'MBTI', 'DISC', 'OCEAN', 'ANCHOR', 'APTITUDE']);
const confidence = z.enum(['unknown', 'low', 'medium', 'high']);
const sourceType = z.enum(['official', 'job-posting', 'industry-research', 'expert', 'product-estimate']);
const dimensionRequirement = z.object({
  module: moduleId,
  dimension: z.string().min(1).max(40),
  direction: z.enum(['high', 'low']),
  importance: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  confidence,
});
const workStyleKey = z.enum(['independence', 'research', 'technical', 'stability', 'creativity', 'communication', 'travel', 'pressure']);
const workStyleRequirement = z.object({ key: workStyleKey, target: z.number().min(0).max(100), importance: z.union([z.literal(1), z.literal(2), z.literal(3)]), confidence });
const skillLevel = z.enum(['unknown', 'none', 'learning', 'familiar', 'proficient']);
const skillRequirement = z.object({ name: z.string().min(1).max(80), requiredLevel: z.enum(['none', 'learning', 'familiar', 'proficient']), importance: z.union([z.literal(1), z.literal(2), z.literal(3)]) });
const evidenceSignalSchema = z.object({
  id: z.string().min(1).max(60),
  label: z.string().min(1).max(120),
  keywords: z.array(z.string().min(1).max(40)).min(1).max(20),
  importance: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  relatedTasks: z.array(z.string().min(1).max(120)).min(1).max(12),
  note: z.string().min(1).max(300),
});
const growthStage = z.object({ title: z.string().min(1).max(80), goals: z.array(z.string().min(1).max(200)).min(1).max(8), tools: z.array(z.string().min(1).max(80)).max(12), practice: z.string().min(1).max(500), acceptance: z.string().min(1).max(500), estimatedWeeks: z.tuple([z.number().int().min(1).max(104), z.number().int().min(1).max(104)]) });

export const careerProfileSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9_]{1,59}$/),
  name: z.string().min(1).max(80),
  industryId: z.string().min(1).max(60),
  categoryId: z.string().min(1).max(60),
  version: z.string().min(1).max(80),
  description: z.string().min(1).max(500),
  dailyTasks: z.array(z.string().min(1).max(300)).min(1).max(20),
  workEnvironment: z.array(z.string().min(1).max(120)).min(1).max(20),
  interests: z.array(dimensionRequirement).min(1).max(20),
  personalityPreferences: z.array(dimensionRequirement).min(1).max(20),
  abilities: z.array(dimensionRequirement).min(1).max(20),
  values: z.array(dimensionRequirement).min(1).max(20),
  technicalSkills: z.array(skillRequirement).min(1).max(30),
  communication: z.array(workStyleRequirement).min(1).max(8),
  workStyle: z.array(workStyleRequirement).min(1).max(16),
  educationRequirements: z.array(z.string().min(1).max(300)).min(1).max(12),
  entryRequirements: z.array(z.string().min(1).max(300)).min(1).max(12),
  growthPath: z.array(growthStage).min(1).max(12),
  projects: z.array(z.string().min(1).max(300)).min(1).max(12),
  dataSources: z.array(z.object({ type: sourceType, name: z.string().min(1).max(120), version: z.string().min(1).max(80), note: z.string().min(1).max(500) })).min(1).max(12),
  overallConfidence: confidence,
  unknowns: z.array(z.string().min(1).max(500)).min(1).max(20),
  evidenceSignals: z.array(evidenceSignalSchema).max(12).optional(),
});

export const careerCatalogSchema = z.array(careerProfileSchema).superRefine((careers, context) => {
  const ids = new Set<string>();
  for (const career of careers) {
    if (ids.has(career.id)) context.addIssue({ code: 'custom', message: `重复职业 ID: ${career.id}` });
    ids.add(career.id);
    const dimensions = [...career.interests, ...career.personalityPreferences, ...career.abilities, ...career.values];
    const keys = dimensions.map(item => `${item.module}:${item.dimension}`);
    if (new Set(keys).size !== keys.length) context.addIssue({ code: 'custom', message: `${career.id} 存在重复维度` });
    const [min, max] = career.growthPath[0].estimatedWeeks;
    if (min > max) context.addIssue({ code: 'custom', message: `${career.id} 周期区间无效` });
  }
});

const workStylePreferencesSchema = z.object({
  independence: z.number().min(0).max(100).optional(),
  research: z.number().min(0).max(100).optional(),
  technical: z.number().min(0).max(100).optional(),
  stability: z.number().min(0).max(100).optional(),
  creativity: z.number().min(0).max(100).optional(),
  communication: z.number().min(0).max(100).optional(),
  travel: z.number().min(0).max(100).optional(),
  pressure: z.number().min(0).max(100).optional(),
});

const careerBackgroundSchema = z.object({
  education: z.enum(['high-school', 'college', 'bachelor', 'master', 'doctor', 'other']).optional(),
  graduationStatus: z.enum(['studying', 'graduated', 'other']).optional(),
  workExperienceYears: z.number().min(0).max(60).optional(),
  internshipExperience: z.string().max(2000).optional(),
  projectExperience: z.string().max(2000).optional(),
  personalInterests: z.string().max(1000).optional(),
  communityExperience: z.string().max(1000).optional(),
  contentExperience: z.string().max(1000).optional(),
  communicationEvidence: z.string().max(1000).optional(),
  analyticalEvidence: z.string().max(1000).optional(),
  portfolioGoal: z.string().max(500).optional(),
  skills: z.record(z.string().max(80), skillLevel),
  region: z.string().max(80).optional(),
});

const userProfileSchema = z.object({
  major: z.string().max(120),
  stage: z.enum(['high-school', 'college', 'job-seeking', 'employed', '']),
  decisionScenario: z.enum(['major-remediation', 'direction-uncertainty', 'exam-education-employment', 'role-mismatch']).optional(),
  bottomLines: z.array(z.string().max(120)).max(30),
  preferences: z.array(z.string().max(120)).max(30),
  deadline: z.string().max(80).optional(),
  subjects: z.string().max(2000).optional(),
  strengths: z.string().max(2000).optional(),
  scoreRange: z.string().max(80).optional(),
  schoolTier: z.string().max(80).optional(),
  budget: z.string().max(120).optional(),
  weeklyHours: z.number().min(0).max(168).optional(),
  workStyle: z.string().max(120).optional(),
}) satisfies z.ZodType<UserProfile>;

export const careerMatchingInputSchema = z.object({
  assessment: assessmentReportSchema.nullable(),
  profile: userProfileSchema,
  background: careerBackgroundSchema,
  workStyle: workStylePreferencesSchema,
  industryId: z.string().min(1).max(60),
  categoryId: z.string().min(1).max(60).optional(),
  strategy: z.enum(['balanced', 'readiness', 'potential']),
});

export const matchRequestSchema = careerMatchingInputSchema;
export const gapRequestSchema = z.object({ careerId: z.string().min(1).max(60), input: careerMatchingInputSchema });
export const planRequestSchema = gapRequestSchema;
export const compareRequestSchema = careerMatchingInputSchema.extend({ careerIds: z.array(z.string().min(1).max(60)).min(2).max(3) });
export const careerAdviceSchema = z.object({
  careerId: z.string().min(1).max(60),
  explanation: z.string().min(20).max(1800),
  advantages: z.array(z.string().min(1).max(300)).min(1).max(6),
  priorities: z.array(z.string().min(1).max(300)).min(1).max(8),
  projects: z.array(z.string().min(1).max(400)).min(1).max(6),
  jobPreparation: z.array(z.string().min(1).max(300)).min(1).max(8),
  disclaimer: z.string().min(10).max(500),
});

export function validateCatalog(value: unknown) {
  return careerCatalogSchema.parse(value);
}
