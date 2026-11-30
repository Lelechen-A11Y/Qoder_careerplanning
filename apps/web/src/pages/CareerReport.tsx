import { ArrowLeft, Clock3, FileText, Printer } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { Disclaimer, MatchRadar } from '../career/components/CareerUi';

export default function CareerReport() {
  const { reportId } = useParams();
  const { careerReports } = useAppContext();
  const report = reportId ? careerReports.find(item => item.id === reportId) : careerReports[0];
  if (!report) return <div className="mx-auto max-w-xl py-20 text-center"><FileText size={32} className="mx-auto text-white/20" /><h1 className="mt-5 text-2xl">还没有职业报告</h1><p className="mt-3 text-sm text-white/40">完成一次职业匹配后，报告会自动保存在当前浏览器。</p><Link to="/careers" className="mt-6 inline-flex items-center gap-2 text-sm text-[#6FFF00]"><ArrowLeft size={16} />去生成职业匹配</Link></div>;
  return <div className="space-y-6 pb-14 print:text-black"><header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="eyebrow">CAREER REPORT / {report.catalogVersion}</p><h1 className="mt-3 text-3xl font-semibold">个人职业规划报告</h1><p className="mt-3 flex items-center gap-2 text-xs text-white/35"><Clock3 size={14} />{new Date(report.createdAt).toLocaleString('zh-CN')} · 权重 {report.weightsVersion}</p></div><button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-white/55 print:hidden"><Printer size={15} />打印 / 导出 PDF</button></header><Disclaimer>{report.disclaimer}</Disclaimer>
    <section className="glass-panel rounded-3xl border-white/10 p-5 sm:p-6">
      <h2 className="text-lg font-medium">报告概览</h2>
      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <div className="rounded-2xl bg-white/[.02] p-5">
          <h3 className="text-sm font-medium">自画像完整度</h3>
          <div className="mt-5 flex items-end gap-3"><span className="font-mono text-4xl text-[#6FFF00]">{Math.round(report.userProfile.completeness * 100)}%</span><span className="pb-1 text-xs text-white/35">可信度 {report.userProfile.confidence}</span></div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#6FFF00]" style={{ width: `${report.userProfile.completeness * 100}%` }} /></div>
          <ul className="mt-5 space-y-2">{report.userProfile.warnings.map(item => <li key={item} className="text-[11px] leading-5 text-white/40">· {item}</li>)}</ul>
        </div>
        <div className="rounded-2xl bg-white/[.02] p-5">
          <h3 className="text-sm font-medium">前三职业六维对照</h3>
          <MatchRadar results={report.results.slice(0, 3)} />
        </div>
      </div>
      {careerReports.length > 1 && <div className="mt-6 border-t border-white/10 pt-6 print:hidden"><h3 className="text-sm font-medium">历史版本</h3><div className="mt-4 flex flex-wrap gap-2">{careerReports.map(item => <Link key={item.id} to={`/careers/report/${item.id}`} className={`rounded-xl border px-3 py-2 text-[11px] ${item.id === report.id ? 'border-[#6FFF00]/30 text-[#6FFF00]' : 'border-white/10 text-white/40'}`}>{new Date(item.createdAt).toLocaleString('zh-CN')} · {item.results[0]?.careerName}</Link>)}</div></div>}
    </section>
    <section className="overflow-x-auto glass-panel rounded-3xl border-white/10 p-5"><h2 className="text-sm font-medium">职业结果摘要</h2><table className="mt-5 w-full min-w-[680px] border-collapse text-left text-xs"><thead><tr><th className="p-3 text-white/30">排名 / 职业</th><th className="p-3 text-white/30">人职适配</th><th className="p-3 text-white/30">当前准备</th><th className="p-3 text-white/30">发展潜力</th><th className="p-3 text-white/30">现实可行</th><th className="p-3 text-white/30">可信度</th></tr></thead><tbody>{report.results.map(result => <tr key={result.careerId} className="border-t border-white/10"><td className="p-3"><Link className="text-white/65 hover:text-[#6FFF00]" to={`/careers/${result.careerId}`}>#{result.rank} {result.careerName}</Link></td>{[result.personJobFit, result.currentReadiness, result.growthPotential, result.practicalFeasibility].map((value, index) => <td key={index} className="p-3 font-mono text-[#6FFF00]">{value?.toFixed(1) ?? '待补充'}</td>)}<td className="p-3 text-white/35">{result.confidence}</td></tr>)}</tbody></table></section>
  </div>;
}
