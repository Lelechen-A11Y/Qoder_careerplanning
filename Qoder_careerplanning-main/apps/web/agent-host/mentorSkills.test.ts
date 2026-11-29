import { describe, expect, it } from 'vitest';
import { routeMentorTeam } from '../src/agent/mentorCatalog';
import { buildMentorSystemPrompt } from './mentorPrompt';

describe('multi-mentor prompt assembly', () => {
  it('injects only the practical team for a first-turn practical question', () => {
    const route = routeMentorTeam({ message: '高考志愿学校专业城市怎么选？' });
    const prompt = buildMentorSystemPrompt({}, route);
    expect(prompt).toContain('张雪峰方法');
    expect(prompt).toContain('陆铭方法');
    expect(prompt).toContain('温义飞方法');
    expect(prompt).toContain('本轮只启用“算账定路”层');
    expect(prompt).not.toContain('尼采方法');
    expect(prompt).not.toContain('叔本华方法');
  });

  it('adds the inner mentor after practical analysis only when triggered', () => {
    const route = routeMentorTeam({ message: '高考志愿怎么选，我就是不甘心。' });
    const prompt = buildMentorSystemPrompt({}, route);
    expect(prompt).toContain('胡适方法');
    expect(prompt).toContain('第一层“算账定路”先完成');
    expect(prompt).toContain('第二层“安顿内心”只处理');
  });

  it('preserves disagreement instead of manufacturing a single master consensus', () => {
    const prompt = buildMentorSystemPrompt({}, routeMentorTeam({ message: '考编地区怎么选？' }));
    expect(prompt).toContain('不要按导师轮流发表演讲稿');
    expect(prompt).toContain('显式标出分歧');
    expect(prompt).not.toContain('每条回复固定三个段落');
  });

  it('requires cross-validation between retrieved field figures and fixed mentors', () => {
    const route = routeMentorTeam({ message: '新媒体运营岗位怎么入门？' });
    const prompt = buildMentorSystemPrompt({ major: '新媒体技术', targetRole: '新媒体运营' }, route, [], [], {
      status: 'completed',
      query: '新媒体运营 代表人物',
      figures: [{ id: 'field-1', name: '示例研究者', role: '领域研究者', perspective: '用作品验证岗位任务。', evidence: '公开访谈支持。', sourceIds: ['web-1'] }],
    });
    expect(prompt).toContain('领域人物交叉验证');
    expect(prompt).toContain('示例研究者');
    expect(prompt).toContain('[来源:web-1]');
    expect(prompt).toContain('不是固定导师的替代');
    expect(prompt).toContain('崔催方法');
  });

  it('does not repeat first-turn identity note when already introduced', () => {
    const route = routeMentorTeam({ message: '你好' });
    const prompt = buildMentorSystemPrompt({}, route, [
      { role: 'assistant', content: '这是基于公开表达的方法模拟，不是本人。' },
    ]);
    expect(prompt).toContain('不要重复免责声明');
  });
});
