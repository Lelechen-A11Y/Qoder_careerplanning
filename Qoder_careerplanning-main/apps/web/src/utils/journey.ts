import { careers } from '../data/mockData';
import type { ReviewRecord, ThirtyDayPlan, UserProfile } from '../types';
import { rankCareers } from './decision';

export interface JourneyProgress {
  stages: Array<{ id: 'survey' | 'explore' | 'result' | 'safeguard'; label: string; complete: boolean }>;
  completedCount: number;
  overviewUnlocked: boolean;
  nextPath: '/survey' | '/explore' | '/result' | '/safeguard' | '/overview';
}

export function canOpenResult(userProfile: UserProfile, selectedCareerIds: string[]) {
  return selectedCareerIds.length > 0 || !rankCareers(careers, userProfile).some(item => item.recommendable);
}

export function getJourneyProgress(input: {
  userProfile: UserProfile;
  selectedCareerIds: string[];
  plan: ThirtyDayPlan | null;
  reviewRecords: ReviewRecord[];
}): JourneyProgress {
  const { userProfile, selectedCareerIds, plan, reviewRecords } = input;
  const surveyComplete = Boolean(
    userProfile.major.trim()
    && userProfile.stage
    && userProfile.decisionScenario
    && userProfile.deadline
    && userProfile.preferences.length
    && userProfile.workStyle,
  );
  const exploreComplete = selectedCareerIds.length > 0;
  const resultComplete = Boolean(plan?.careerIds.length);
  const safeguardComplete = reviewRecords.some(record => record.status === 'completed');
  const stages: JourneyProgress['stages'] = [
    { id: 'survey', label: '知己', complete: surveyComplete },
    { id: 'explore', label: '知彼', complete: exploreComplete },
    { id: 'result', label: '执行', complete: resultComplete },
    { id: 'safeguard', label: '护航', complete: safeguardComplete },
  ];
  const completedCount = stages.filter(stage => stage.complete).length;
  const overviewUnlocked = completedCount === stages.length;
  const nextPath = !surveyComplete
    ? '/survey'
    : !exploreComplete
      ? '/explore'
      : !resultComplete
        ? '/result'
        : !safeguardComplete
          ? '/safeguard'
          : '/overview';

  return { stages, completedCount, overviewUnlocked, nextPath };
}
