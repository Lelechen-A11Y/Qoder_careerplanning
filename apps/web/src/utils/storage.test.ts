// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_DATA, getData, removeData, saveData, STORAGE_VERSION } from './storage';
import { runCareerAgent } from '../agent/careerAgent';
import { careers } from '../data/mockData';
import type { UserProfile } from '../types';

beforeEach(() => {
  window.localStorage.clear();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('validated, versioned local storage', () => {
  it.each(['{broken', 'null', '[]', '{"preferences":null}', '{"bottomLines":"boring"}', '{"weeklyHours":-1}', '{"deadline":"2026-02-30"}'])('falls back for malformed profiles: %s', raw => {
    localStorage.setItem('pathmap-profile', raw);
    expect(getData('pathmap-profile', {})).toEqual(DEFAULT_DATA['pathmap-profile']);
    expect(console.warn).toHaveBeenCalled();
  });

  it('reads an old explicit empty boundary answer without treating it as unanswered', () => {
    localStorage.setItem('pathmap-profile', JSON.stringify({ major: '统计学', bottomLines: [] }));
    expect(getData<UserProfile>('pathmap-profile', DEFAULT_DATA['pathmap-profile']))
      .toMatchObject({ major: '统计学', preferences: [], bottomLines: [], bottomLinesAnswered: true });
  });

  it('keeps missing legacy boundaries and new profiles unanswered', () => {
    expect(getData('pathmap-profile', {})).toMatchObject({ bottomLinesAnswered: false });
    localStorage.setItem('pathmap-profile', JSON.stringify({ major: '统计学' }));
    expect(getData('pathmap-profile', {})).toMatchObject({ bottomLines: [], bottomLinesAnswered: false });
    expect(saveData('pathmap-profile', DEFAULT_DATA['pathmap-profile'])).toBe(true);
    expect(getData('pathmap-profile', {})).toMatchObject({ bottomLinesAnswered: false });
  });

  it('writes versioned data and reads it back', () => {
    expect(saveData('pathmap-selection', ['data-analyst'])).toBe(true);
    expect(JSON.parse(localStorage.getItem('pathmap-selection')!))
      .toEqual({ version: STORAGE_VERSION, data: ['data-analyst'] });
    expect(getData('pathmap-selection', [])).toEqual(['data-analyst']);
    removeData('pathmap-selection');
    expect(getData('pathmap-selection', [])).toEqual([]);
  });

  it.each([0, 2, '1'])('rejects unsupported version %s', version => {
    localStorage.setItem('pathmap-profile', JSON.stringify({ version, data: { major: 'bad', bottomLines: [] } }));
    expect(getData('pathmap-profile', {})).toEqual(DEFAULT_DATA['pathmap-profile']);
    expect(console.warn).toHaveBeenCalled();
  });

  it.each([
    ['pathmap-selection', ['removed-career']],
    ['pathmap-30-day-plan', { createdAt: '2026-11-26', careerIds: ['data-analyst'], tasks: null }],
    ['pathmap-experiences', [{ careerId: 'data-analyst', output: 123 }]],
    ['pathmap-reviews', [{ answers: null }]],
    ['pathmap-requests', {}],
    ['pathmap-checked-tasks', [null]],
    ['pathmap-agent-data-analyst', [{ content: 'incomplete' }]],
  ])('rejects corrupt nested data for %s', (key, value) => {
    localStorage.setItem(key, JSON.stringify(value));
    const expected = key === 'pathmap-30-day-plan' ? null : [];
    expect(getData(key, expected)).toEqual(expected);
    expect(console.warn).toHaveBeenCalled();
  });

  it('preserves valid assistant history and its nested citations', () => {
    const response = runCareerAgent('日常工作内容是什么？', careers[0]);
    const message = { id: 'answer', role: 'assistant', content: response.answer, createdAt: '2026-11-26T09:00:00.000Z', ...response };
    expect(saveData('pathmap-agent-bioinformatics', [message])).toBe(true);
    expect(getData('pathmap-agent-bioinformatics', [])).toMatchObject([{ sources: response.sources, content: response.answer }]);
  });

  it('returns isolated defaults and does not overwrite valid data on an invalid save', () => {
    const defaults = getData<UserProfile>('pathmap-profile', DEFAULT_DATA['pathmap-profile']);
    defaults.bottomLines.push('boring');
    expect(DEFAULT_DATA['pathmap-profile'].bottomLines).toEqual([]);
    saveData('pathmap-selection', ['data-analyst']);
    expect(saveData('pathmap-selection', [null])).toBe(false);
    expect(getData('pathmap-selection', [])).toEqual(['data-analyst']);
  });

  it('does not throw when browser storage is blocked or full', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
    expect(getData('pathmap-profile', {})).toEqual(DEFAULT_DATA['pathmap-profile']);
    expect(saveData('pathmap-selection', [])).toBe(false);
    expect(console.warn).toHaveBeenCalled();
  });

  it('can render without a window', () => {
    vi.stubGlobal('window', undefined);
    expect(getData('pathmap-profile', {})).toEqual(DEFAULT_DATA['pathmap-profile']);
    expect(saveData('pathmap-selection', [])).toBe(false);
  });
});
