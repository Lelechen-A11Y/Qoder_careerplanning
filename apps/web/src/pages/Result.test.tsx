import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../context/AppContext';
import * as storage from '../utils/storage';
import Result from './Result';

function renderResult(bottomLines: string[], selection: string[]) {
  const data: Record<string, unknown> = {
    'pathmap-profile': { major: '统计学', stage: '大学阶段', preferences: [], bottomLines },
    'pathmap-selection': selection,
  };
  vi.spyOn(storage, 'getData').mockImplementation((key, fallback) => {
    return key in data ? JSON.parse(JSON.stringify(data[key])) : fallback;
  });
  return renderToStaticMarkup(<MemoryRouter><AppProvider><Result /></AppProvider></MemoryRouter>);
}

afterEach(() => vi.restoreAllMocks());

describe('result page boundaries', () => {
  it('shows an empty state and prevents saving when all careers conflict', () => {
    const html = renderResult(['boring', 'copywriting'], ['data-analyst']);
    expect(html).toContain('当前边界下暂无可行方向');
    expect(html).not.toContain('保存计划并继续');
  });

  it('only uses the remaining eligible career for every recommended path', () => {
    const html = renderResult(['boring'], ['data-analyst']);
    const headings = [...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(match => match[1]);
    expect(headings.filter(title => title === '新媒体运营')).toHaveLength(3);
    expect(headings).not.toContain('数据分析师');
    expect(headings).not.toContain('生物信息分析师');
    expect(html).toContain('保存计划并继续');
  });
});
