import { describe, expect, it } from 'vitest';
import { sanitizeAnalyticsProps } from './analytics';

describe('analytics privacy', () => {
  it('keeps only coarse allowlisted fields', () => {
    expect(sanitizeAnalyticsProps({ path: '/explore', careerId: 'bioinformatics', output: '私密内容', bottomLines: ['boring'], profile: { major: '生物' } })).toEqual({ path: '/explore', careerId: 'bioinformatics' });
  });
});
