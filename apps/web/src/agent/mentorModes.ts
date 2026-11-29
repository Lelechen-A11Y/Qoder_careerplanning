import { mentorScenarios, type MentorLayerPreference, type MentorScenarioSelection } from './mentorCatalog';

export type MentorMode = MentorScenarioSelection;
export type MentorLayer = MentorLayerPreference;

export const mentorModes: Array<{ value: MentorScenarioSelection; label: string; description: string }> = [
  { value: 'auto', label: '自动识别场景', description: '结合本轮问题、最近对话和画像判断' },
  ...mentorScenarios.map(scenario => ({ value: scenario.id, label: scenario.label, description: scenario.description })),
];

export const mentorLayers: Array<{ value: MentorLayerPreference; label: string; description: string }> = [
  { value: 'auto', label: '自动分层', description: '默认算账，出现情绪或价值信号时再加安顿层' },
  { value: 'practical', label: '只算账定路', description: '信息、规则、成本、风险和下一步' },
  { value: 'inner', label: '加入安顿内心', description: '保留算账分析，再处理情绪与价值冲突' },
];
