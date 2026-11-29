export type ModuleId = "RIASEC" | "MBTI" | "DISC" | "OCEAN" | "ANCHOR" | "APTITUDE";

export interface ScoreMap {
  [dimension: string]: number;
}

export interface AnswerOption {
  id: string;
  label: string;
  scores: ScoreMap;
}

export type AssessmentItemType = "activity" | "self-description" | "scenario" | "task-confidence";

export interface AssessmentQuestion {
  id: string;
  module: ModuleId;
  dimension: string;
  itemType: AssessmentItemType;
  prompt: string;
  options: AnswerOption[];
  reverse?: boolean;
  explanation?: string;
  careerTags?: string[];
  provenance: "pathmap-original";
}

export interface ModuleDefinition {
  id: ModuleId;
  name: string;
  description: string;
  dimensions: string[];
  minQuestions: number;
}

export interface AssessmentConfig {
  totalQuestions: number;
  selectedModules: ModuleId[];
  strategy: "balanced" | "random" | "career-aware";
  focusDimensionKeys?: string[];
  targetCareerId?: string;
  seed?: string;
}

export interface AssessmentAllocation {
  module: ModuleId;
  dimension: string;
  itemType: AssessmentItemType;
  count: number;
}

export interface GeneratedAssessment {
  version: 1;
  bankVersion: string;
  id: string;
  createdAt: string;
  config: AssessmentConfig;
  questions: AssessmentQuestion[];
  allocation: AssessmentAllocation[];
}

export type Answers = Record<string, string>;

export interface DimensionResult {
  module: ModuleId;
  moduleName: string;
  dimension: string;
  label: string;
  score: number;
  answered: number;
}

export interface AssessmentReport {
  version: 1;
  bankVersion: string;
  assessmentId: string;
  completedAt: string;
  totalAnswered: number;
  totalQuestions: number;
  dimensions: DimensionResult[];
  moduleHighlights: Record<string, string[]>;
  profileSummary: string;
  careerExploration: string[];
  disclaimer: string;
}

export interface AssessmentAgentContext {
  schemaVersion: "pathmap-assessment-agent-v1";
  bankVersion: string;
  completedAt: string;
  profileSummary: string;
  dimensions: Array<Pick<DimensionResult, "module" | "moduleName" | "dimension" | "label" | "score" | "answered">>;
  careerExploration: string[];
  disclaimer: string;
}
