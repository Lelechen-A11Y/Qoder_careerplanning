import type { AssessmentReport, ModuleId } from '../assessment/types';
import type { UserProfile } from '../types';

export type DataSourceType = 'official' | 'job-posting' | 'industry-research' | 'expert' | 'product-estimate';
export type Confidence = 'unknown' | 'low' | 'medium' | 'high';
export type SkillLevel = 'unknown' | 'none' | 'learning' | 'familiar' | 'proficient';
export type MatchStrategy = 'balanced' | 'readiness' | 'potential';

export interface DataSource {
  type: DataSourceType;
  name: string;
  version: string;
  note: string;
}

export interface Industry {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

export interface CareerCategory {
  id: string;
  industryId: string;
  name: string;
  description: string;
}

export interface DimensionRequirement {
  module: ModuleId;
  dimension: string;
  direction: 'high' | 'low';
  importance: 1 | 2 | 3;
  confidence: Confidence;
}

export interface WorkStyleRequirement {
  key: WorkStyleKey;
  target: number;
  importance: 1 | 2 | 3;
  confidence: Confidence;
}

export type WorkStyleKey = 'independence' | 'research' | 'technical' | 'stability' | 'creativity' | 'communication' | 'travel' | 'pressure';

export interface SkillRequirement {
  name: string;
  importance: 1 | 2 | 3;
  requiredLevel: Exclude<SkillLevel, 'unknown'>;
}

export interface EvidenceSignal {
  id: string;
  label: string;
  keywords: string[];
  importance: 1 | 2 | 3;
  relatedTasks: string[];
  note: string;
}

export interface GrowthStage {
  title: string;
  goals: string[];
  tools: string[];
  practice: string;
  acceptance: string;
  estimatedWeeks: [number, number];
}

export interface CareerProfile {
  id: string;
  name: string;
  industryId: string;
  categoryId: string;
  version: string;
  description: string;
  dailyTasks: string[];
  workEnvironment: string[];
  interests: DimensionRequirement[];
  personalityPreferences: DimensionRequirement[];
  abilities: DimensionRequirement[];
  values: DimensionRequirement[];
  technicalSkills: SkillRequirement[];
  communication: WorkStyleRequirement[];
  workStyle: WorkStyleRequirement[];
  educationRequirements: string[];
  entryRequirements: string[];
  growthPath: GrowthStage[];
  projects: string[];
  dataSources: DataSource[];
  overallConfidence: Confidence;
  unknowns: string[];
  evidenceSignals?: EvidenceSignal[];
}

export interface CareerBackground {
  education?: 'high-school' | 'college' | 'bachelor' | 'master' | 'doctor' | 'other';
  graduationStatus?: 'studying' | 'graduated' | 'other';
  workExperienceYears?: number;
  internshipExperience?: string;
  projectExperience?: string;
  personalInterests?: string;
  communityExperience?: string;
  contentExperience?: string;
  communicationEvidence?: string;
  analyticalEvidence?: string;
  portfolioGoal?: string;
  skills: Record<string, SkillLevel>;
  region?: string;
}

export interface WorkStylePreferences {
  independence?: number;
  research?: number;
  technical?: number;
  stability?: number;
  creativity?: number;
  communication?: number;
  travel?: number;
  pressure?: number;
}

export interface CareerMatchingInput {
  assessment: AssessmentReport | null;
  profile: UserProfile;
  background: CareerBackground;
  workStyle: WorkStylePreferences;
  industryId: string;
  categoryId?: string;
  strategy: MatchStrategy;
}

export interface UserCareerProfile {
  version: 1;
  assessmentBankVersion: string | null;
  assessmentDimensions: AssessmentReport['dimensions'];
  normalizedDimensions: Record<string, number>;
  background: CareerBackground;
  workStyle: WorkStylePreferences;
  completeness: number;
  confidence: Confidence;
  warnings: string[];
}

export type MatchDimensionKey = 'personality' | 'interests' | 'abilities' | 'values' | 'workStyle' | 'development';

export interface MatchDimensionResult {
  key: MatchDimensionKey;
  label: string;
  score: number | null;
  weight: number;
  effectiveWeight: number;
  coverage: number;
  evidence: string[];
}

export interface PersonalEvidenceMatch {
  signalId: string;
  label: string;
  matchedText: string;
  relation: 'direct' | 'transferable' | 'exploratory';
  reason: string;
  confidence: Confidence;
}

export interface CareerMatchResult {
  careerId: string;
  careerName: string;
  categoryId: string;
  industryId: string;
  rank: number;
  personJobFit: number | null;
  currentReadiness: number | null;
  growthPotential: number | null;
  practicalFeasibility: number | null;
  confidence: Confidence;
  dimensions: MatchDimensionResult[];
  strengths: string[];
  gaps: string[];
  unknowns: string[];
  matchReasons: string[];
  evidenceMatches: PersonalEvidenceMatch[];
  dailyWorkPreview: string[];
  entryAdvantages: string[];
  risks: string[];
  recommendation: 'primary' | 'secondary' | 'alternative';
  scoreVersion: string;
  catalogVersion: string;
}

export interface CareerMatchingReport {
  version: 1;
  id: string;
  createdAt: string;
  input: CareerMatchingInput;
  userProfile: UserCareerProfile;
  results: CareerMatchResult[];
  weightsVersion: string;
  catalogVersion: string;
  disclaimer: string;
}

export interface SkillGap {
  skill: string;
  currentLevel: SkillLevel;
  requiredLevel: Exclude<SkillLevel, 'unknown'>;
  priority: 'high' | 'medium' | 'low';
  suggestion: string;
}

export interface GapAnalysis {
  careerId: string;
  summary: string;
  skillGaps: SkillGap[];
  strengths: string[];
  unknowns: string[];
  readiness: number | null;
}

export interface GrowthPlan {
  careerId: string;
  version: 1;
  summary: string;
  stages: GrowthStage[];
  skillGaps: SkillGap[];
  estimatedWeeks: [number, number];
  disclaimer: string;
  source: 'rules' | 'ai';
}

export interface CareerAdvice {
  careerId: string;
  explanation: string;
  advantages: string[];
  priorities: string[];
  projects: string[];
  jobPreparation: string[];
  disclaimer: string;
  source: 'ai' | 'rules';
}
