import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'framer-motion';

const orbs = [
  { label: '探索星球', className: 'orb-green', size: 56 },
  { label: '证据星球', className: 'orb-pink', size: 46 },
  { label: '复盘星球', className: 'orb-blue', size: 64 },
];

export default function InteractiveSpaceBackdrop() {
  const reduce = useReducedMotion();
  const scene = useRef<HTMLDivElement>(null);
  const [activeOrb, setActiveOrb] = useState<number | null>(null);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const move = (event: PointerEvent) => {
      if (!scene.current) return;
      const x = event.clientX / window.innerWidth - .5;
      const y = event.clientY / window.innerHeight - .5;
      scene.current.style.setProperty('--shift-x', `${x * -34}px`);
      scene.current.style.setProperty('--shift-y', `${y * -26}px`);
      scene.current.style.setProperty('--shift-x-soft', `${x * -16}px`);
      scene.current.style.setProperty('--shift-y-soft', `${y * -12}px`);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [reduce]);

  const activate = (index: number) => {
    setActiveOrb(index);
    setBurst(value => value + 1);
  };

  return <>
    <div ref={scene} className="interactive-space pointer-events-none absolute inset-0 overflow-hidden">
      <div className="nebula nebula-one" />
      <div className="nebula nebula-two" />
      <div className="parallax-layer layer-deep" aria-hidden="true">
        {Array.from({ length: 18 }, (_, index) => <span key={index} className="space-star" style={{ left: `${(index * 37 + 11) % 100}%`, top: `${(index * 53 + 7) % 100}%`, animationDelay: `${-(index % 8)}s`, opacity: .12 + (index % 4) * .08 }} />)}
      </div>
      <div className="parallax-layer layer-soft" aria-hidden="true">
        <span className="space-comet comet-one" />
      </div>
    </div>
    {createPortal(<div className="interactive-orb-layer">
      {orbs.map((orb, index) => <button key={orb.label} type="button" aria-label={`${orb.label}，点击触发动画`} onClick={() => activate(index)} className={`space-orb ${orb.className} ${activeOrb === index ? 'is-active' : ''}`} style={{ width: orb.size, height: orb.size }}>
        <span className="orb-surface" />
        <span className="orb-ring" />
        {activeOrb === index && <span key={burst} className="orb-burst" aria-hidden="true">{Array.from({ length: 10 }, (_, particle) => <i key={particle} style={{ '--angle': `${particle * 36}deg` } as CSSProperties} />)}</span>}
        <span className="orb-label">{orb.label}</span>
      </button>)}
      <div className="interaction-hint"><span className="hint-dot" />点击星球，唤醒你的决策宇宙</div>
    </div>, document.body)}
  </>;
}
