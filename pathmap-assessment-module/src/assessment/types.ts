export type ModuleId = "RIASEC" | "MBTI" | "DISC" | "OCEAN" | "ANCHOR" | "APTITUDE";

export interface ScoreMap {
  [dimension: string]: number;
}

export interface AnswerOption {
  id: string;
  label: string;
  scores: ScoreMap;
}

export interface AssessmentQuestion {
  id: string;
  module: ModuleId;
  dimension: string;
  prompt: string;
  options: AnswerOption[];
  reverse?: boolean;
  explanation?: string;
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
  strategy: "balanced" | "random";
  seed?: string;
}

export interface GeneratedAssessment {
  id: string;
  createdAt: string;
  config: AssessmentConfig;
  questions: AssessmentQuestion[];
}

export type Answers = Record<string, string>;

export interface DimensionResult {
  module: ModuleId;
  moduleName: string;
  dimension: string;
  score: number;
  answered: number;
}

export interface AssessmentReport {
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
