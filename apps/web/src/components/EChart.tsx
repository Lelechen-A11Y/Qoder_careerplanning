import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { EChartsOption } from 'echarts';
import type { EChartsType } from 'echarts/core';
import clsx from 'clsx';
import { useDeviceCapabilities } from '../utils/device';

export default function EChart({ option, height = 280, className, label = '数据图表', fallback }: {
  option: EChartsOption;
  height?: number;
  className?: string;
  label?: string;
  fallback?: ReactNode;
}) {
  const container = useRef<HTMLDivElement>(null);
  const chartRef = useRef<EChartsType | null>(null);
  const reduce = useReducedMotion();
  const { lowEnd } = useDeviceCapabilities();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (lowEnd) return;
    let disposed = false;
    let observer: ResizeObserver | undefined;
    void import('./echartsRuntime').then(({ init }) => {
      if (disposed || !container.current) return;
      try {
        chartRef.current = init(container.current, undefined, { renderer: 'canvas' });
        chartRef.current.setOption(reduce ? { ...option, animation: false } : option);
        observer = new ResizeObserver(() => chartRef.current?.resize());
        observer.observe(container.current);
      } catch { setFailed(true); }
    }).catch(() => setFailed(true));
    return () => {
      disposed = true;
      observer?.disconnect();
      chartRef.current?.dispose();
      chartRef.current = null;
    };
  }, [lowEnd]);

  useEffect(() => { if (!lowEnd) chartRef.current?.setOption(reduce ? { ...option, animation: false } : option, { notMerge: true }); }, [option, reduce, lowEnd]);

  if (failed || lowEnd) return <div className={clsx('grid place-items-center rounded-2xl border border-white/10 bg-white/5 p-4 text-center text-xs text-white/45', className)} style={{ height }}>{fallback ?? '图表暂时无法加载，核心决策信息仍可在下方查看。'}</div>;

  return <div ref={container} role="img" aria-label={label} className={clsx('w-full', className)} style={{ height }} />;
}
