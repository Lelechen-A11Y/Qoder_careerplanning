import { describe, expect, it } from 'vitest';
import { detectDeviceCapabilities } from './device';

describe('detectDeviceCapabilities', () => {
  it('keeps full visualizations on capable devices', () => {
    expect(detectDeviceCapabilities({ cores: 8, memory: 8 }).lowEnd).toBe(false);
  });

  it('degrades low-core, low-memory and save-data devices', () => {
    expect(detectDeviceCapabilities({ cores: 4, memory: 8 }).lowEnd).toBe(true);
    expect(detectDeviceCapabilities({ cores: 8, memory: 4 }).lowEnd).toBe(true);
    expect(detectDeviceCapabilities({ cores: 8, memory: 8, saveData: true }).lowEnd).toBe(true);
  });

  it('keeps reduced motion independent from device performance', () => {
    expect(detectDeviceCapabilities({ cores: 8, memory: 8, reducedMotion: true })).toEqual({ lowEnd: false, saveData: false, reducedMotion: true });
  });
});
