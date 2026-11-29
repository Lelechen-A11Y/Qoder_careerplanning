import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import { careerDetails } from '../data/productData';
import type { UserProfile } from '../types';
import type { CareerAssessment } from '../utils/decision';
import EChart from './EChart';

const costScore = { free: 100, low: 75, medium: 45, high: 20 } as const;
const reversibilityScore = { high: 100, medium: 60, low: 25 } as const;
const evidenceScore = { high: 90, medium: 60, low: 25 } as const;
const colors = ['#6FFF00', '#67C8FF'];

export default function CareerComparisonChart({ assessments, profile }: { assessments: CareerAssessment[]; profile: UserProfile }) {
  const option = useMemo<EChartsOption>(() => {
    const indicators = ['验证成本可控', '退出可逆性', '偏好匹配', '证据置信度', '时间可及性', 'AI 影响适应'];
    return {
      animationDuration: 450,
      legend: { bottom: 0, textStyle: { color: 'rgba(239,244,255,.6)', fontSize: 11 } },
      radar: {
        indicator: indicators.map(name => ({ name, max: 100 })),
        radius: '62%',
        splitNumber: 4,
        axisName: { color: 'rgba(239,244,255,.55)', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
        axisLine: { lineStyle: { color: 'rgba(255,255,255,.08)' } },
      },
      series: [{
        type: 'radar',
        data: assessments.map((assessment, index) => {
          const detail = careerDetails[assessment.career.id];
          const values = [
            costScore[detail.costLevel],
            reversibilityScore[detail.reversibilityLevel],
            Math.min(100, assessment.matches.length * 25),
            evidenceScore[detail.evidenceConfidence],
            profile.weeklyHours ? (profile.weeklyHours >= detail.hours ? 100 : 50) : 50,
            100 - assessment.career.riskScore,
          ];
          return { value: values, name: assessment.career.title, lineStyle: { color: colors[index % colors.length], width: 2 }, itemStyle: { color: colors[index % colors.length] }, areaStyle: { color: `${colors[index % colors.length]}18` } };
        }),
      }],
    };
  }, [assessments, profile.weeklyHours]);

  return <section className="liquid-glass mt-6 rounded-3xl p-5 sm:p-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">DECISION COMPARISON</p><h3 className="mt-2 text-lg font-medium">决策维度对比</h3></div><span className="text-[10px] text-white/35">规则样本 · 不含薪资预测</span></div>
    <EChart option={option} height={340} label="两个职业方向的决策维度雷达对比" fallback={<div className="grid gap-3 text-left sm:grid-cols-2">{assessments.map(assessment => { const detail = careerDetails[assessment.career.id]; return <div key={assessment.career.id} className="rounded-2xl bg-white/5 p-4 text-xs text-white/60"><p className="mb-3 text-sm font-medium text-white">{assessment.career.title}</p><p>验证成本：{detail.costLevel}</p><p>退出可逆性：{detail.reversibilityLevel}</p><p>证据置信度：{detail.evidenceConfidence}</p><p>建议投入：每周 {detail.hours} 小时</p><p>AI 风险：{assessment.career.aiRisk}</p></div>; })}</div>} />
    <p className="mt-2 text-[11px] leading-5 text-white/35">成本、可逆性、证据与时间均来自当前产品规则；AI 影响为示意样本，不代表实时岗位结论。</p>
  </section>;
}
