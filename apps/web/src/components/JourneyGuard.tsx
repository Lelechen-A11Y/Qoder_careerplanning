import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { getJourneyProgress, canOpenResult } from '../utils/journey';

export type JourneyRequirement = 'survey' | 'selection' | 'plan' | 'overview';

export default function JourneyGuard({ require, children }: { require: JourneyRequirement; children: ReactNode }) {
  const { userProfile, selectedCareerIds, plan, reviewRecords } = useAppContext();
  const location = useLocation();
  const progress = getJourneyProgress({ userProfile, selectedCareerIds, plan, reviewRecords });
  const allowed = require === 'survey'
    ? progress.stages[0].complete
    : require === 'selection'
      ? progress.stages[0].complete && canOpenResult(userProfile, selectedCareerIds)
      : require === 'plan'
        ? progress.stages[0].complete && progress.stages[1].complete && progress.stages[2].complete
        : progress.overviewUnlocked;
  return allowed ? children : <Navigate to={progress.nextPath} replace state={{ from: location.pathname }} />;
}
