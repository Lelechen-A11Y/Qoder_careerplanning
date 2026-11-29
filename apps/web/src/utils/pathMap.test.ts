import { describe, expect, it } from 'vitest';
import { careers } from '../data/mockData';
import { assessCareer } from './decision';
import { buildPathMap } from './pathMap';
import type { UserProfile } from '../types';

const profile: UserProfile = { major: '生物', stage: 'college', decisionScenario: 'direction-uncertainty', bottomLines: [], preferences: ['research'] };

describe('buildPathMap', () => {
  it('builds a complete decision analysis with a reversible fallback', () => {
    const primary = assessCareer(careers[0], profile);
    const fallback = assessCareer(careers[1], profile);
    const map = buildPathMap({ profile, primary, fallback });
    expect(map.nodes.map(item => item.id)).toEqual(['current', 'profile', 'goal', 'constraints', 'fallback', 'primary', 'gap', 'evidence', 'review', 'support']);
    expect(map.nodes.find(item => item.id === 'profile')?.data).toMatchObject({ kind: 'profile', title: '个人情况' });
    expect(map.nodes.find(item => item.id === 'goal')?.data.description).toContain('可验证');
    expect(map.nodes.find(item => item.id === 'constraints')?.data).toMatchObject({ kind: 'constraint', title: '现实约束' });
    expect(map.nodes.find(item => item.id === 'gap')?.data).toMatchObject({ kind: 'gap', title: '能力与门槛' });
    expect(map.nodes.find(item => item.id === 'evidence')?.data).toMatchObject({ kind: 'evidence', title: '微体验与证据' });
    expect(map.edges.find(edge => edge.id === 'review-fallback')).toMatchObject({ target: 'fallback', style: { strokeDasharray: '6 5' } });
  });

  it('keeps a route back to the current decision when no fallback exists', () => {
    const map = buildPathMap({ profile, primary: assessCareer(careers[2], profile) });
    expect(map.edges.find(edge => edge.id === 'review-fallback')?.target).toBe('current');
    expect(map.nodes.some(item => item.id === 'fallback')).toBe(false);
  });

  it('does not fabricate a career route when no career is available', () => {
    const map = buildPathMap({ profile });
    expect(map.nodes.map(item => item.id)).toEqual(['current', 'profile', 'goal', 'constraints']);
    expect(map.edges).toHaveLength(3);
  });

  it('shows excluded directions without recommending them', () => {
    const constrainedProfile: UserProfile = { ...profile, bottomLines: ['boring'], weeklyHours: 2 };
    const assessments = careers.map(career => assessCareer(career, constrainedProfile));
    const recommended = assessments.find(item => item.recommendable);
    const map = buildPathMap({ profile: constrainedProfile, primary: recommended, assessments });
    const excludedNode = map.nodes.find(item => item.id.startsWith('excluded-'));
    expect(excludedNode?.data.tone).toBe('negative');
    expect(excludedNode?.data.detail).toContain('触及底线');
    expect(map.edges.some(edge => edge.target === excludedNode?.id && edge.style?.strokeDasharray === '6 5')).toBe(true);
  });
});
