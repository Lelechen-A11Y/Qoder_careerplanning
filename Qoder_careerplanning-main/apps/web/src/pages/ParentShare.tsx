import { ArrowLeft, CalendarDays, CheckCircle2, Route, ShieldCheck } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { decodeParentSummary } from '../utils/parentSummary';

export default function ParentShare() {
  const { hash } = useLocation();
  const summary = useMemo(() => decodeParentSummary(hash.startsWith('#summary=') ? hash.slice(9) : ''), [hash]);

  return <main className="min-h-screen bg-[#f4f7fb] px-5 py-10 text-slate-900 sm:px-8">
    <div className="mx-auto max-w-3xl">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-teal-700"><ArrowLeft size={15} />返回 PathMap</Link>
      {!summary ? <section className="mt-10 rounded-3xl border border-rose-200 bg-white p-8 shadow-sm"><ShieldCheck size={28} className="text-rose-600" /><h1 className="mt-4 text-2xl font-semibold">链接无效或摘要不完整</h1><p className="mt-3 text-sm leading-7 text-slate-500">请让分享者重新生成链接。此页面不会显示或恢复任何个人资料。</p></section> : <div className="mt-8 space-y-5">
        <header className="rounded-3xl bg-[#07133d] p-7 text-white sm:p-9"><p className="flex items-center gap-2 text-xs tracking-[.16em] text-[#6FFF00]"><Route size={15} />PATHMAP / FAMILY VIEW</p><h1 className="mt-4 text-2xl font-semibold sm:text-3xl">一份可逆的生涯验证摘要</h1><p className="mt-3 max-w-xl text-sm leading-7 text-slate-400">这是只读视图，用于家庭讨论。它不替当事人做决定，也不代表就业或录取预测。</p></header>
        <section className="grid gap-4 sm:grid-cols-3">{[['当前阶段', summary.stage], ['决策场景', summary.scenario], ['复盘日期', summary.reviewDate]].map(([label, value]) => <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-400">{label}</p><p className="mt-2 text-sm font-semibold">{value}</p></div>)}</section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-lg font-semibold">正在验证的方向</h2>{summary.careers.length ? <div className="mt-4 flex flex-wrap gap-2">{summary.careers.map(career => <span key={career} className="rounded-full bg-teal-50 px-4 py-2 text-sm text-teal-800">{career}</span>)}</div> : <p className="mt-3 text-sm text-slate-500">仍在探索，尚未确定候选方向。</p>}<div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2"><div><p className="text-xs text-slate-400">行动进度</p><p className="mt-2 text-sm font-semibold">{summary.completedTasks} / {summary.totalTasks} 项</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-600" style={{ width: `${summary.totalTasks ? summary.completedTasks / summary.totalTasks * 100 : 0}%` }} /></div></div><div><p className="text-xs text-slate-400">投入边界</p><p className="mt-2 text-sm leading-6 text-slate-600">每周约 {summary.weeklyHours ?? '未设置'} 小时{summary.budget ? ` · ${summary.budget}` : ''}<br />已记录 {summary.boundaryCount} 项硬边界（原文不共享）</p></div></div></section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-lg font-semibold">里程碑</h2>{summary.milestones.length ? <ol className="mt-4 space-y-3">{summary.milestones.map((milestone, index) => <li key={`${milestone}-${index}`} className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700"><CheckCircle2 size={17} className="shrink-0 text-teal-700" />{milestone}</li>)}</ol> : <p className="mt-3 text-sm text-slate-500">尚未保存 30 天计划。</p>}</section>
        <section className="flex gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm leading-7 text-amber-900"><CalendarDays size={20} className="mt-1 shrink-0" /><p>建议在复盘日一起回看：哪些任务有投入感、哪些代价无法接受、是否要增加、调整或停止投入。排除不适合，也是有效结论。</p></section>
        <p className="text-center text-[11px] leading-5 text-slate-400">生成于 {new Date(summary.generatedAt).toLocaleString('zh-CN')} · 只读脱敏摘要 · 不包含专业、底线原文、聊天或体验产出</p>
      </div>}
    </div>
  </main>;
}
