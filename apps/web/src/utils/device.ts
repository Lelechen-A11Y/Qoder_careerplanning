import { useEffect, useState } from 'react';

export interface DeviceCapabilities {
  lowEnd: boolean;
  saveData: boolean;
  reducedMotion: boolean;
}

export function detectDeviceCapabilities(input: { cores?: number; memory?: number; saveData?: boolean; reducedMotion?: boolean } = {}): DeviceCapabilities {
  const cores = input.cores ?? 8;
  const memory = input.memory ?? 8;
  return {
    lowEnd: Boolean(input.saveData) || cores <= 4 || memory <= 4,
    saveData: Boolean(input.saveData),
    reducedMotion: Boolean(input.reducedMotion),
  };
}

export function useDeviceCapabilities(): DeviceCapabilities {
  const [capabilities, setCapabilities] = useState<DeviceCapabilities>(() => {
    if (typeof navigator === 'undefined') return detectDeviceCapabilities();
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    return detectDeviceCapabilities({ cores: nav.hardwareConcurrency, memory: nav.deviceMemory, saveData: nav.connection?.saveData, reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches });
  });
  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
    const update = () => {
      const nav = navigator as Navigator & { deviceMemory?: number };
      setCapabilities(detectDeviceCapabilities({ cores: nav.hardwareConcurrency, memory: nav.deviceMemory, saveData: connection?.saveData, reducedMotion: motion.matches }));
    };
    motion.addEventListener('change', update);
    connection?.addEventListener('change', update);
    return () => { motion.removeEventListener('change', update); connection?.removeEventListener('change', update); };
  }, []);
  return capabilities;
}
