import type { Career, UserProfile } from '../types';

export function filterCareersByBottomLines(
  careers: Career[],
  userBottomLines: string[],
): Career[] {
  const bottomLines = new Set(userBottomLines.map(value => value.trim().toLocaleLowerCase()).filter(Boolean));
  if (bottomLines.size === 0) return careers;
  return careers.filter(career => !career.conflictTags.some(tag => bottomLines.has(tag.toLocaleLowerCase())));
}

export function calculateProgress(userProfile: UserProfile): number {
  const fields = [
    Boolean(userProfile.major.trim()),
    Boolean(userProfile.stage),
    Boolean(userProfile.decisionScenario),
    Boolean(userProfile.deadline),
    userProfile.bottomLines.length > 0,
    userProfile.preferences.length > 0,
  ];
  return Math.round(fields.filter(Boolean).length / fields.length * 100);
}
