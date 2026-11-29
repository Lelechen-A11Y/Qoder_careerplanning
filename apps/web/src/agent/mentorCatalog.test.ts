import { describe, expect, it } from 'vitest';
import { routeMentorTeam } from './mentorCatalog';

function ids(message: string) {
  return routeMentorTeam({ message }).mentors.map(item => item.id);
}

describe('multi-mentor routing', () => {
  it('starts with the practical layer and the requested college-entrance team', () => {
    const route = routeMentorTeam({ message: '高考志愿学校专业城市怎么选？' });
    expect(route.scenario.id).toBe('college-entrance');
    expect(route.layers).toEqual(['practical']);
    expect(route.mentors.map(item => item.id)).toEqual(['zhang-xuefeng', 'lu-ming', 'wen-yifei']);
  });

  it('routes employment, public service, postgraduate study and the three-way choice', () => {
    expect(routeMentorTeam({ message: '我不知道投什么岗位' }).scenario.id).toBe('employment');
    expect(routeMentorTeam({ message: '考编选哪个岗位' }).scenario.id).toBe('public-service');
    expect(routeMentorTeam({ message: '要不要考研' }).scenario.id).toBe('postgraduate');
    expect(routeMentorTeam({ message: '考公、考研、就业三选一' }).scenario.id).toBe('three-way');
  });

  it('adds the inner layer only for an inner signal or explicit request', () => {
    expect(routeMentorTeam({ message: '我选计算机但我不甘心。' }).mentors.some(item => item.layer === 'inner')).toBe(true);
    expect(routeMentorTeam({ message: '我选计算机但我不甘心。', layer: 'practical' }).mentors.every(item => item.layer === 'practical')).toBe(true);
    expect(routeMentorTeam({ message: '学校专业怎么比较？', layer: 'inner' }).layers).toEqual(['practical', 'inner']);
  });

  it('adds Fei Xiaotong only when family context is relevant', () => {
    expect(ids('父母希望我回县城，高考志愿专业怎么选？')).toContain('fei-xiaotong');
    expect(ids('专业怎么选？')).not.toContain('fei-xiaotong');
    expect(ids('怎么安排实习？')).not.toContain('fei-xiaotong');
    const followUp = routeMentorTeam({ message: '那第三条路线呢？', history: [{ role: 'user', content: '父母希望我回县城，高考志愿怎么选？' }] });
    expect(followUp.mentors.some(item => item.id === 'fei-xiaotong')).toBe(true);
  });

  it('inherits the scenario from history and profile for short follow-ups', () => {
    const route = routeMentorTeam({
      message: '那第三个方案呢？',
      history: [{ role: 'user', content: '考编地区怎么选？' }, { role: 'assistant', content: '先比较资格与岗位。' }],
    });
    expect(route.scenario.id).toBe('public-service');
    expect(routeMentorTeam({ message: '那我该怎么选？', profile: { decisionScenario: 'exam-education-employment' } }).scenario.id).toBe('three-way');
  });

  it('uses Schopenhauer only for public-service failure contingency', () => {
    expect(ids('考编考不上怎么办？')).toContain('arthur-schopenhauer');
    expect(ids('考研考不上怎么办？')).not.toContain('arthur-schopenhauer');
    expect(ids('考公岗位怎么选？')).not.toContain('arthur-schopenhauer');
  });

  it('keeps Nietzsche and Buffett out of automatic rosters', () => {
    const route = routeMentorTeam({ message: '我很焦虑，不甘心，毕业三年怎么选？' });
    expect(route.mentors.some(item => item.id === 'friedrich-nietzsche' || item.id === 'warren-buffett')).toBe(false);
  });
});
