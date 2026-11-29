import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import type { UserProfile } from '../types';
import { buildPreferenceRadar } from '../utils/survey';
import EChart from './EChart';

export default function PreferenceRadar({ profile, compact = false }: { profile: UserProfile; compact?: boolean }) {
  const data = useMemo(() => buildPreferenceRadar(profile), [profile]);
  const option = useMemo<EChartsOption>(() => ({
    animationDuration: 450,
    radar: {
      indicator: data.map(item => ({ name: item.name, max: 100 })),
      radius: compact ? '62%' : '68%',
      splitNumber: 4,
      axisName: { color: 'rgba(239,244,255,.55)', fontSize: 11 },
      splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
      axisLine: { lineStyle: { color: 'rgba(255,255,255,.08)' } },
    },
    series: [{
      type: 'radar',
      data: [{ value: data.map(item => item.value), name: '自我报告偏好', areaStyle: { color: 'rgba(111,255,0,.16)' }, lineStyle: { color: '#6FFF00', width: 2 }, itemStyle: { color: '#6FFF00' } }],
    }],
  }), [compact, data]);

  return <section className="liquid-glass rounded-3xl p-5 sm:p-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">PREFERENCE RADAR</p><h2 className="mt-2 text-lg font-medium">偏好轮廓</h2></div><span className="text-[10px] text-white/35">自我报告 · 非能力预测</span></div>
    <EChart option={option} height={compact ? 250 : 320} label="用户自我报告偏好雷达图" fallback={<div className="w-full space-y-2 text-left">{data.map(item => <div key={item.name} className="flex items-center justify-between gap-4 rounded-xl bg-white/5 px-3 py-2 text-xs text-white/60"><span>{item.name}</span><span className={item.selected ? 'text-[#6FFF00]' : 'text-white/30'}>{item.selected ? '已选择' : '未选择'}</span></div>)}</div>} />
    <p className="mt-2 text-[11px] leading-5 text-white/35">仅可视化你主动选择的偏好；未选择不代表没有能力，也不会直接决定职业推荐。</p>
  </section>;
}
