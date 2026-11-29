import { createContext, useContext, useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { clearReport, loadReport, saveReport } from '../assessment/services/storage';
import type { AssessmentReport } from '../assessment/types';
import { normalizeUserProfile } from '../data/productData';
import type { ExperienceRecord, LocalRequest, ReviewRecord, ThirtyDayPlan, UserProfile } from '../types';
import type { CareerBackground, CareerMatchingReport, WorkStylePreferences } from '../career/types';
import { getData, saveData } from '../utils/storage';

type Setter<T> = Dispatch<SetStateAction<T>>;
interface AppContextValue {
  userProfile: UserProfile; setUserProfile: Setter<UserProfile>;
  reviewRecords: ReviewRecord[]; setReviewRecords: Setter<ReviewRecord[]>;
  selectedCareerIds: string[]; setSelectedCareerIds: Setter<string[]>;
  experiences: ExperienceRecord[]; setExperiences: Setter<ExperienceRecord[]>;
  plan: ThirtyDayPlan | null; setPlan: Setter<ThirtyDayPlan | null>;
  requests: LocalRequest[]; setRequests: Setter<LocalRequest[]>;
  checkedTasks: string[]; setCheckedTasks: Setter<string[]>;
  assessmentReport: AssessmentReport | null; setAssessmentReport: Setter<AssessmentReport | null>;
  careerBackground: CareerBackground; setCareerBackground: Setter<CareerBackground>;
  workStylePreferences: WorkStylePreferences; setWorkStylePreferences: Setter<WorkStylePreferences>;
  careerFavorites: string[]; setCareerFavorites: Setter<string[]>;
  careerCompareIds: string[]; setCareerCompareIds: Setter<string[]>;
  careerReports: CareerMatchingReport[]; setCareerReports: Setter<CareerMatchingReport[]>;
  storageAvailable: boolean;
}
const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [userProfile, setUserProfile] = useState<UserProfile>(() => normalizeUserProfile(
    getData<Record<string, unknown>>('pathmap-profile', {}),
    getData<string>('pathmap-scenario', ''),
  ));
  const [reviewRecords, setReviewRecords] = useState<ReviewRecord[]>(() => getData('pathmap-reviews', []));
  const [selectedCareerIds, setSelectedCareerIds] = useState<string[]>(() => getData('pathmap-selection', []));
  const [experiences, setExperiences] = useState<ExperienceRecord[]>(() => getData('pathmap-experiences', []));
  const [plan, setPlan] = useState<ThirtyDayPlan | null>(() => getData('pathmap-30-day-plan', null));
  const [requests, setRequests] = useState<LocalRequest[]>(() => getData('pathmap-requests', []));
  const [checkedTasks, setCheckedTasks] = useState<string[]>(() => getData('pathmap-checked-tasks', []));
  const [assessmentReport, setAssessmentReport] = useState<AssessmentReport | null>(() => loadReport());
  const [careerBackground, setCareerBackground] = useState<CareerBackground>(() => getData('pathmap-career-background-v1', { skills: {} }));
  const [workStylePreferences, setWorkStylePreferences] = useState<WorkStylePreferences>(() => getData('pathmap-work-style-v1', {}));
  const [careerFavorites, setCareerFavorites] = useState<string[]>(() => getData('pathmap-career-favorites-v1', []));
  const [careerCompareIds, setCareerCompareIds] = useState<string[]>(() => getData('pathmap-career-compare-v1', []));
  const [careerReports, setCareerReports] = useState<CareerMatchingReport[]>(() => getData('pathmap-career-reports-v1', []));
  const [storageAvailable, setStorageAvailable] = useState(true);
  useEffect(() => {
    const reportSaved = assessmentReport ? saveReport(assessmentReport) : (clearReport(), true);
    const results = [saveData('pathmap-profile', userProfile), saveData('pathmap-reviews', reviewRecords), saveData('pathmap-selection', selectedCareerIds), saveData('pathmap-experiences', experiences), saveData('pathmap-30-day-plan', plan), saveData('pathmap-requests', requests), saveData('pathmap-checked-tasks', checkedTasks), saveData('pathmap-career-background-v1', careerBackground), saveData('pathmap-work-style-v1', workStylePreferences), saveData('pathmap-career-favorites-v1', careerFavorites), saveData('pathmap-career-compare-v1', careerCompareIds), saveData('pathmap-career-reports-v1', careerReports), reportSaved];
    setStorageAvailable(results.every(Boolean));
  }, [userProfile, reviewRecords, selectedCareerIds, experiences, plan, requests, checkedTasks, assessmentReport, careerBackground, workStylePreferences, careerFavorites, careerCompareIds, careerReports]);
  return <AppContext.Provider value={{ userProfile, setUserProfile, reviewRecords, setReviewRecords, selectedCareerIds, setSelectedCareerIds, experiences, setExperiences, plan, setPlan, requests, setRequests, checkedTasks, setCheckedTasks, assessmentReport, setAssessmentReport, careerBackground, setCareerBackground, workStylePreferences, setWorkStylePreferences, careerFavorites, setCareerFavorites, careerCompareIds, setCareerCompareIds, careerReports, setCareerReports, storageAvailable }}>{children}</AppContext.Provider>;
}

export function useAppContext(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
}
