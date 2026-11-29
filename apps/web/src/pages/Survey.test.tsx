// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AppProvider } from '../context/AppContext';
import { DEFAULT_DATA, getData } from '../utils/storage';
import Survey from './Survey';

// 动画与本测试无关；保留真实 DOM、输入事件、Context 与 localStorage 行为。
vi.mock('framer-motion', async () => {
  const { createElement, forwardRef } = await import('react');
  const node = (tag: string) => forwardRef<HTMLElement, Record<string, unknown>>((props, ref) => {
    const domProps = { ...props };
    for (const key of ['children', 'initial', 'animate', 'exit', 'transition', 'layout']) delete domProps[key];
    return createElement(tag, { ...domProps, ref }, props.children as ReactNode);
  });
  return { motion: { div: node('div'), section: node('section'), label: node('label') },
    AnimatePresence: ({ children }: { children: ReactNode }) => children, useReducedMotion: () => true };
});

beforeEach(() => { localStorage.clear(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function mount(profile?: unknown) {
  if (profile !== undefined) localStorage.setItem('pathmap-profile', JSON.stringify(profile));
  return render(<MemoryRouter initialEntries={['/survey']}><AppProvider><Routes>
    <Route path="/survey" element={<Survey />} />
    <Route path="/explore" element={<p>职业探索已打开</p>} />
  </Routes></AppProvider></MemoryRouter>);
}

function continueToBottomLines() {
  fireEvent.change(screen.getByRole('textbox', { name: '专业或擅长方向' }), { target: { value: '统计学' } });
  fireEvent.click(screen.getByRole('button', { name: '继续' }));
  fireEvent.click(screen.getByRole('button', { name: '继续' }));
  fireEvent.change(screen.getByLabelText('紧迫决策节点'), { target: { value: '2027-06-01' } });
  fireEvent.click(screen.getByRole('button', { name: '继续' }));
  fireEvent.click(screen.getByRole('button', { name: '保存条件并继续' }));
  for (const name of ['持续学习与成长', '研究信息，寻找原因']) {
    const option = screen.getByRole('checkbox', { name }) as HTMLInputElement;
    if (!option.checked) fireEvent.click(option);
    fireEvent.click(screen.getByRole('button', { name: '继续' }));
  }
  const style = screen.getByRole('radio', { name: '独立专注，把一个问题钻透' }) as HTMLInputElement;
  if (!style.checked) fireEvent.click(style);
  fireEvent.click(screen.getByRole('button', { name: '继续' }));
}

const noBoundary = () => screen.getByRole('checkbox', { name: '目前没有明确底线，先通过体验确认' }) as HTMLInputElement;

describe('survey boundary answers and restoration', () => {
  it('keeps a fresh answer null and blocks submitting before any boundary choice', () => {
    mount(); continueToBottomLines();
    expect(noBoundary().checked).toBe(false);
    expect(screen.queryByRole('button', { name: '生成我的决策路径' })).toBeNull();
    fireEvent.submit(noBoundary().closest('form')!);
    expect(screen.getByRole('alert').textContent).toContain('请选择一项底线');
    expect(getData('pathmap-profile', DEFAULT_DATA['pathmap-profile']).bottomLinesAnswered).toBe(false);
  });

  it('restores an old saved empty array as an explicit no-boundary answer', () => {
    mount({ major: '统计学', stage: '大学阶段', preferences: [], bottomLines: [] });
    continueToBottomLines();
    expect(noBoundary().checked).toBe(true);
    expect(screen.getByRole('button', { name: '生成我的决策路径' })).toBeDefined();
  });

  it('persists an explicit empty answer and restores it after remounting', () => {
    const first = mount(); continueToBottomLines();
    fireEvent.click(noBoundary());
    fireEvent.click(screen.getByRole('button', { name: '生成我的决策路径' }));
    expect(screen.getByText('职业探索已打开')).toBeDefined();
    expect(getData('pathmap-profile', DEFAULT_DATA['pathmap-profile']))
      .toMatchObject({ bottomLines: [], bottomLinesAnswered: true });
    first.unmount(); mount(); continueToBottomLines();
    expect(noBoundary().checked).toBe(true);
  });

  it('keeps none and tags exclusive, and clearing the last tag does not automatically answer none', () => {
    mount(); continueToBottomLines();
    fireEvent.click(noBoundary());
    const boring = screen.getByRole('checkbox', { name: '无法忍受枯燥' }) as HTMLInputElement;
    fireEvent.click(boring);
    expect(noBoundary().checked).toBe(false);
    fireEvent.click(boring);
    expect(noBoundary().checked).toBe(false);
    expect(screen.queryByRole('button', { name: '生成我的决策路径' })).toBeNull();
    fireEvent.click(boring);
    fireEvent.click(screen.getByRole('button', { name: '生成我的决策路径' }));
    expect(getData('pathmap-profile', DEFAULT_DATA['pathmap-profile']).bottomLines).toEqual(['boring']);
  });

  it('does not mark a partially saved new questionnaire as having no boundaries', () => {
    const first = mount();
    fireEvent.change(screen.getByRole('textbox', { name: '专业或擅长方向' }), { target: { value: '统计学' } });
    fireEvent.click(screen.getByRole('button', { name: '继续' }));
    first.unmount(); mount(); continueToBottomLines();
    expect(noBoundary().checked).toBe(false);
  });

  it('renders after corrupt profile data without crashing', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mount({ preferences: null, bottomLines: [42] });
    expect((screen.getByRole('textbox', { name: '专业或擅长方向' }) as HTMLInputElement).value).toBe('');
    expect(console.warn).toHaveBeenCalled();
  });
});
