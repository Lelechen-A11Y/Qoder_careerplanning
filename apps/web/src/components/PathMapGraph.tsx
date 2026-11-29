import { Background, BackgroundVariant, Controls, Handle, MiniMap, Position, ReactFlow, ReactFlowProvider, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ArrowUpRight, ClipboardCheck, Compass, CornerDownLeft, FlaskConical, GraduationCap, MessagesSquare, Move, Route, ShieldCheck, SlidersHorizontal, Target, UserRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { buildPathMap, type PathMapInput, type PathNode, type PathNodeKind } from '../utils/pathMap';

const toneStyles = {
  neutral: { border: '#e2e8f0', background: '#ffffff' },
  positive: { border: '#99f6e4', background: '#f0fdfa' },
  warning: { border: '#fde68a', background: '#fffbeb' },
  negative: { border: '#fecdd3', background: '#fff1f2' },
};

const kindIcons: Record<PathNodeKind, typeof Route> = {
  root: Route,
  profile: UserRound,
  goal: Target,
  constraint: SlidersHorizontal,
  direction: Compass,
  gap: GraduationCap,
  evidence: FlaskConical,
  review: ClipboardCheck,
  support: MessagesSquare,
};

function PathCard({ data, selected }: NodeProps<PathNode>) {
  const Icon = kindIcons[data.kind];
  const tone = toneStyles[data.tone];
  return <div
    className={`w-[252px] rounded-2xl border p-4 shadow-[0_12px_35px_rgba(15,23,42,.08)] transition ${data.kind === 'root' ? 'border-slate-700 bg-slate-900' : ''} ${selected ? 'ring-2 ring-slate-400/30' : ''}`}
    style={data.kind === 'root' ? undefined : { borderColor: tone.border, backgroundColor: tone.background }}
  >
    <Handle type="target" position={Position.Left} className="!size-2 !border-slate-400 !bg-white" />
    <div className="flex items-center justify-between gap-3">
      <p className={`text-[10px] font-semibold tracking-[.16em] ${data.kind === 'root' ? 'text-slate-400' : '!text-slate-400'}`}>{data.eyebrow}</p>
      <Icon size={15} className={data.kind === 'root' ? 'text-slate-300' : '!text-slate-400'} />
    </div>
    <h3 className={`mt-1.5 text-sm font-semibold ${data.kind === 'root' ? 'text-white' : '!text-slate-900'}`}>{data.title}</h3>
    <p className={`mt-2 line-clamp-3 text-[11px] leading-5 ${data.kind === 'root' ? 'text-slate-300' : '!text-slate-500'}`}>{data.description}</p>
    {data.items.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">
      {data.items.slice(0, 3).map(item => <span key={item} className={`rounded-full px-2 py-1 text-[9px] leading-4 ${data.kind === 'root' ? 'bg-white/10 text-slate-300' : 'bg-white/80 !text-slate-500'}`}>{item}</span>)}
    </div>}
    <Handle type="source" position={Position.Right} className="!size-2 !border-slate-400 !bg-white" />
  </div>;
}

const nodeTypes = { path: PathCard };

function PathMapCanvas({ profile, primary, fallback, assessments = [], evidenceCount = 0 }: PathMapInput) {
  const navigate = useNavigate();
  const { nodes, edges } = useMemo(
    () => buildPathMap({ profile, primary, fallback, assessments, evidenceCount }),
    [profile, primary, fallback, assessments, evidenceCount],
  );
  const [selectedId, setSelectedId] = useState('current');
  const selected = nodes.find(item => item.id === selectedId) ?? nodes[0];

  return <section className="surface overflow-hidden p-5 sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="eyebrow">COMPLETE DECISION MAP</p><h2 className="mt-2 text-xl font-semibold">完整决策分析图</h2><p className="mt-2 max-w-2xl text-xs leading-5 text-slate-500">从个人情况、目标与约束出发，展开候选方向、能力缺口、验证证据和复盘；虚线表示排除或回退路线。</p></div>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] text-slate-500"><Move size={13} />拖动 / 缩放</span>
    </div>
    <div className="mt-5 h-[680px] overflow-hidden rounded-2xl border border-slate-200 bg-[radial-gradient(circle_at_1px_1px,#cbd5e1_1px,transparent_0)] [background-size:18px_18px]" style={{ backgroundColor: '#f8fafc' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, item) => setSelectedId(item.id)}
        onPaneClick={() => setSelectedId('current')}
        fitView
        fitViewOptions={{ padding: 0.12 }}
        minZoom={0.3}
        maxZoom={1.6}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
      >
        <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="#cbd5e1" />
        <Controls showInteractive={false} position="bottom-left" />
        <MiniMap pannable zoomable nodeColor="#cbd5e1" maskColor="rgba(241,245,249,.75)" position="bottom-right" />
      </ReactFlow>
    </div>
    <div className="mt-4 flex flex-wrap gap-3 text-[10px] text-slate-500">
      <span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full bg-teal-500" />可进入验证</span>
      <span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full bg-amber-400" />有条件或需补齐</span>
      <span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full bg-rose-400" />当前排除 / 回退</span>
    </div>
    {selected && <div className="mt-4 flex flex-col gap-4 rounded-2xl bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3"><span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-white text-teal-700 shadow-sm">{selected.data.kind === 'direction' && selected.id === 'fallback' ? <ShieldCheck size={16} /> : <CornerDownLeft size={16} />}</span><div><p className="text-sm font-medium !text-slate-800">{selected.data.title}</p><p className="mt-1 text-xs leading-5 !text-slate-500">{selected.data.detail}</p>{selected.data.items.length > 0 && <p className="mt-1 text-[10px] leading-5 !text-slate-400">{selected.data.items.join(' · ')}</p>}</div></div>
      {primary && <button type="button" onClick={() => navigate('/explore')} className="button-secondary shrink-0 self-start">查看职业任务<ArrowUpRight size={15} /></button>}
    </div>}
  </section>;
}

export default function PathMapGraph(props: PathMapInput) {
  return <ReactFlowProvider><PathMapCanvas {...props} /></ReactFlowProvider>;
}
