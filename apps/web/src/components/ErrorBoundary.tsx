import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, Route } from 'lucide-react';

interface Props { children: ReactNode }
interface State { failed: boolean }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State { return { failed: true }; }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {}

  render(): ReactNode {
    if (this.state.failed) return <main className="grid min-h-screen place-items-center bg-[#010828] px-5 text-white"><section className="glass-panel max-w-md rounded-3xl border border-white/10 p-8 text-center"><Route size={30} className="mx-auto text-[#6FFF00]" /><h1 className="mt-5 text-2xl font-semibold">这个空间暂时没有加载成功</h1><p className="mt-3 text-sm leading-7 text-slate-400">你的本地资料没有被删除。可以重新加载页面，或先返回首页。</p><div className="mt-6 flex justify-center gap-3"><button type="button" onClick={() => window.location.reload()} className="button-primary"><RefreshCw size={15} />重新加载</button><a href="/" className="button-secondary">返回首页</a></div></section></main>;
    return this.props.children;
  }
}
