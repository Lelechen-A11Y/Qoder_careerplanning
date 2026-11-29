export type MentorResearchStatus = 'completed' | 'not-applicable' | 'unavailable' | 'failed';

export interface MentorResearchFigure {
  id: string;
  name: string;
  role: string;
  perspective: string;
  evidence: string;
  sourceIds: string[];
}

export interface MentorResearchResult {
  status: MentorResearchStatus;
  query?: string;
  figures: MentorResearchFigure[];
  notice?: string;
}
