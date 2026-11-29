import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return <main className="grid min-h-screen place-items-center bg-[#010828] px-5 text-white"><section className="max-w-md text-center"><Compass size={36} className="mx-auto text-[#6FFF00]" /><p className="mt-5 font-mono text-xs tracking-[.2em] text-[#6FFF00]">404 / UNKNOWN ORBIT</p><h1 className="mt-4 text-3xl font-semibold">这条路径还没有被绘制</h1><p className="mt-4 text-sm leading-7 text-slate-400">页面可能已经移动。回到入口，继续你的生涯探索。</p><Link to="/" className="button-primary mt-7"><ArrowLeft size={16} />返回 PathMap 首页</Link></section></main>;
}
