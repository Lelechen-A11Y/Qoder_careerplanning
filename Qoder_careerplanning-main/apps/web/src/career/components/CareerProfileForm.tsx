import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { careerProfiles } from '../data/catalog';
import type { CareerMatchingInput, SkillLevel, WorkStyleKey } from '../types';

const workStyles: Array<{ key: WorkStyleKey; label: string; low: string; high: string }> = [
  { key: 'independence', label: '独立工作', low: '团队协作', high: '独立推进' },
  { key: 'research', label: '研究探索', low: '明确实践', high: '深入研究' },
  { key: 'technical', label: '技术开发', low: '沟通协调', high: '技术开发' },
  { key: 'stability', label: '环境稳定', low: '变化探索', high: '稳定规范' },
  { key: 'creativity', label: '创造创新', low: '优化执行', high: '创造设计' },
  { key: 'communication', label: '沟通交流', low: '少交流', high: '高频协作' },
  { key: 'travel', label: '出差接受度', low: '不希望出差', high: '接受出差' },
  { key: 'pressure', label: '压力接受度', low: '低压力', high: '高压挑战' },
];
const skillNames = [...new Set(careerProfiles.flatMap(career => career.technicalSkills.map(item => item.name)))].sort((a, b) => a.localeCompare(b, 'zh-CN'));

export default function CareerProfileForm({ input }: { input: CareerMatchingInput }) {
  const { careerBackground, setCareerBackground, workStylePreferences, setWorkStylePreferences, assessmentReport } = useAppContext();
  const [selectedSkill, setSelectedSkill] = useState('');
  const selectedSkills = useMemo(() => Object.keys(careerBackground.skills).sort((a, b) => a.localeCompare(b, 'zh-CN')), [careerBackground.skills]);
  const setBackground = (patch: Partial<typeof careerBackground>) => setCareerBackground(current => ({ ...current, ...patch }));
  const setSkill = (name: string, level: SkillLevel) => setCareerBackground(current => ({ ...current, skills: { ...current.skills, [name]: level } }));
  return <details className="group rounded-3xl border border-white/10 bg-white/[.035]">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5"><span className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#6FFF00]/10 text-[#6FFF00]"><SlidersHorizontal size={18} /></span><span><strong className="block text-sm">个人职业自画像</strong><span className="mt-1 block text-xs text-white/40">六模块测评、发展条件与工作方式；未填写项不会被当成 0 分</span></span></span><ChevronDown size={17} className="text-white/40 transition group-open:rotate-180" /></summary>
    <div className="space-y-7 border-t border-white/10 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#04102b]/60 p-4"><div><p className="text-sm font-medium">{assessmentReport ? `已读取六模块测评 · ${assessmentReport.bankVersion}` : '尚未完成六模块测评'}</p><p className="mt-1 text-xs text-white/40">也可以先选行业，再前往测评，回来后继续匹配。</p></div><a href="/assessment" className="rounded-xl border border-[#6FFF00]/25 px-4 py-2 text-xs text-[#6FFF00] transition hover:bg-[#6FFF00]/10">{assessmentReport ? '查看 / 重新测评' : '前往六大测评'}</a></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs text-white/55">学历<select className="field mt-2" value={careerBackground.education ?? ''} onChange={event => setBackground({ education: (event.target.value || undefined) as typeof careerBackground.education })}><option value="">未填写</option><option value="high-school">高中及以下</option><option value="college">专科</option><option value="bachelor">本科</option><option value="master">硕士</option><option value="doctor">博士</option><option value="other">其他</option></select></label>
        <label className="text-xs text-white/55">毕业状态<select className="field mt-2" value={careerBackground.graduationStatus ?? ''} onChange={event => setBackground({ graduationStatus: (event.target.value || undefined) as typeof careerBackground.graduationStatus })}><option value="">未填写</option><option value="studying">在读</option><option value="graduated">已毕业</option><option value="other">其他</option></select></label>
        <label className="text-xs text-white/55">工作年限<input className="field mt-2" type="number" min="0" max="60" step="0.5" value={careerBackground.workExperienceYears ?? ''} onChange={event => setBackground({ workExperienceYears: event.target.value === '' ? undefined : Number(event.target.value) })} placeholder="未填写" /></label>
        <label className="text-xs text-white/55">目标地区（可选）<input className="field mt-2" value={careerBackground.region ?? ''} onChange={event => setBackground({ region: event.target.value || undefined })} placeholder="例如：杭州" /></label>
        <label className="text-xs text-white/55 sm:col-span-2">实习经历<textarea className="field mt-2 min-h-20" value={careerBackground.internshipExperience ?? ''} onChange={event => setBackground({ internshipExperience: event.target.value || undefined })} placeholder="简述岗位、任务与产出；内容仅保存在本机" /></label>
        <label className="text-xs text-white/55 sm:col-span-2">项目经历<textarea className="field mt-2 min-h-20" value={careerBackground.projectExperience ?? ''} onChange={event => setBackground({ projectExperience: event.target.value || undefined })} placeholder="简述项目目标、你的贡献与可验证结果" /></label>
      </div>
      <section><div className="mb-3"><h3 className="text-sm font-medium">兴趣与经历证据</h3><p className="mt-1 text-xs text-white/35">用于把“我喜欢什么、我做过什么”连接到具体工作任务；只作为低置信度自述证据，不会替代测评或作品。</p></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs text-white/55">兴趣爱好 / 追星与社群<textarea className="field mt-2 min-h-20" value={careerBackground.personalInterests ?? ''} onChange={event => setBackground({ personalInterests: event.target.value || undefined })} placeholder="例如：喜欢追星、娱乐内容、粉丝社群" /></label>
          <label className="text-xs text-white/55">社群 / 粉丝经历<textarea className="field mt-2 min-h-20" value={careerBackground.communityExperience ?? ''} onChange={event => setBackground({ communityExperience: event.target.value || undefined })} placeholder="例如：组织过社群活动、维护过粉丝群" /></label>
          <label className="text-xs text-white/55">内容创作经历<textarea className="field mt-2 min-h-20" value={careerBackground.contentExperience ?? ''} onChange={event => setBackground({ contentExperience: event.target.value || undefined })} placeholder="例如：写过公众号、做过短视频脚本或剪辑" /></label>
          <label className="text-xs text-white/55">表达与沟通证据<textarea className="field mt-2 min-h-20" value={careerBackground.communicationEvidence ?? ''} onChange={event => setBackground({ communicationEvidence: event.target.value || undefined })} placeholder="例如：主持、采访、直播、公开演讲或用户沟通" /></label>
          <label className="text-xs text-white/55">分析能力证据<textarea className="field mt-2 min-h-20" value={careerBackground.analyticalEvidence ?? ''} onChange={event => setBackground({ analyticalEvidence: event.target.value || undefined })} placeholder="例如：舆情分析、用户调研、数据复盘" /></label>
          <label className="text-xs text-white/55">作品集目标<textarea className="field mt-2 min-h-20" value={careerBackground.portfolioGoal ?? ''} onChange={event => setBackground({ portfolioGoal: event.target.value || undefined })} placeholder="例如：运营娱乐向账号，积累脚本、剪辑与复盘" /></label>
        </div>
      </section>
      <section><div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-sm font-medium">技能自评</h3><span className="text-[11px] text-white/35">自评不是客观能力考试</span></div>
        <div className="grid gap-3 sm:grid-cols-[1fr_12rem]"><select aria-label="技能名称" className="field" value={selectedSkill} onChange={event => setSelectedSkill(event.target.value)}><option value="">选择技能后填写水平</option>{skillNames.map(name => <option key={name}>{name}</option>)}</select><select aria-label="技能水平" className="field" disabled={!selectedSkill} value={selectedSkill ? careerBackground.skills[selectedSkill] ?? 'unknown' : 'unknown'} onChange={event => setSkill(selectedSkill, event.target.value as SkillLevel)}><option value="unknown">unknown</option><option value="none">未掌握</option><option value="learning">学习中</option><option value="familiar">熟悉</option><option value="proficient">熟练</option></select></div>
        {selectedSkills.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{selectedSkills.map(name => <button type="button" key={name} onClick={() => setSelectedSkill(name)} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-white/60">{name} · {careerBackground.skills[name]}</button>)}</div>}
      </section>
      <section><h3 className="text-sm font-medium">工作方式偏好</h3><p className="mt-1 text-xs text-white/35">只有实际拖动后才写入；空白项会在计算时重新归一化。</p><div className="mt-4 grid gap-x-8 gap-y-5 md:grid-cols-2">{workStyles.map(item => <label key={item.key} className="block"><span className="flex justify-between gap-3 text-xs"><span className="text-white/65">{item.label}</span><span className="font-mono text-[#6FFF00]">{workStylePreferences[item.key] ?? '未填写'}</span></span><input aria-label={item.label} className="mt-3 w-full accent-[#6FFF00]" type="range" min="0" max="100" step="5" value={workStylePreferences[item.key] ?? 50} onChange={event => setWorkStylePreferences(current => ({ ...current, [item.key]: Number(event.target.value) }))} /><span className="mt-1 flex justify-between text-[10px] text-white/25"><span>{item.low}</span><span>{item.high}</span></span></label>)}</div></section>
      <p className="text-[11px] leading-5 text-white/30">当前行业：{input.industryId}。专业、底线和每周可投入时间沿用生涯问卷，可在“知己”中修改。所有新职业模块数据仅保存在当前浏览器。</p>
    </div>
  </details>;
}
