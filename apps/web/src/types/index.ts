import type { MentorLayer, MentorRouteMetadata, MentorScenarioId } from '../agent/mentorCatalog';
import type { MentorResearchResult } from '../agent/mentorResearchTypes';

export type LifeStageId = 'high-school' | 'college' | 'job-seeking' | 'employed';
export type DecisionScenarioId = 'major-remediation' | 'direction-uncertainty' | 'exam-education-employment' | 'role-mismatch';

export interface UserProfile {
  major: string;
  stage: LifeStageId | '';
  decisionScenario?: DecisionScenarioId;
  bottomLines: string[];
  preferences: string[];
  deadline?: string;
  subjects?: string;
  strengths?: string;
  scoreRange?: string;
  schoolTier?: string;
  budget?: string;
  weeklyHours?: number;
  workStyle?: string;
}

export interface Career {
  id: string;
  title: string;
  tasks: string[];
  aiRisk: string;
  realScene: string;
  riskScore: number;
  conflictTags: string[];
  fallback: string;
  crossover: string;
  experiment: string[];
  expertAnswers: string[];
}

export interface ReviewRecord {
  careerId: string;
  status: 'ongoing' | 'completed';
  answers: string[];
  createdAt?: string;
  verdict?: string;
}

export interface ThirtyDayPlan {
  createdAt: string;
  careerIds: string[];
  milestones: { title: string; description: string; days: string }[];
  tasks: { week: string; items: string[] }[];
  exitConditions?: string[];
  reviewAt?: string;
  weeklyHours?: number;
}

export interface ExperienceRecord {
  careerId: string;
  output: string;
  energy: 'energized' | 'neutral' | 'drained';
  crossedBottomLine: boolean;
  createdAt: string;
}

export interface LocalRequest {
  id: string;
  kind: 'expert' | 'calibrator' | 'hr';
  title: string;
  detail: string;
  createdAt: string;
}

export type AgentIntent = 'overview' | 'salary' | 'market' | 'ai-risk' | 'learning' | 'qualification' | 'handoff';

export interface AgentSource {
  id: string;
  title: string;
  sourceName: string;
  asOf: string;
  scope: string;
  url?: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  intent?: AgentIntent;
  sources?: AgentSource[];
  trace?: string[];
  handoff?: boolean;
  agentSkillId?: string;
  agentSkillLabel?: string;
  mentors?: MentorRouteMetadata['mentors'];
  research?: MentorResearchResult;
  scenario?: MentorScenarioId;
  scenarioLabel?: string;
  layers?: MentorLayer[];
}

export interface AgentResponse {
  answer: string;
  intent: AgentIntent;
  sources: AgentSource[];
  trace: string[];
  handoff: boolean;
}

export interface QuestionnaireOption {
  value: string;
  label: string;
}

export interface QuestionnaireQuestion {
  id: string;
  prompt: string;
  type: 'single' | 'multiple' | 'text';
  options?: QuestionnaireOption[];
}
