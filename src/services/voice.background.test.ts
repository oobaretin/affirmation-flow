import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getTodayViewSession,
  resetTodayViewSession,
  setTodayVoicePracticeActive,
  setTodayVoiceSnapshot,
} from './todayViewSession';

vi.unmock('./services/voice');

vi.mock('@capacitor/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@capacitor/core')>();
  return {
    ...actual,
    Capacitor: {
      ...actual.Capacitor,
      isNativePlatform: () => false,
    },
  };
});

describe('voice background playback guard', () => {
  beforeEach(() => {
    vi.resetModules();
    resetTodayViewSession();
    document.body.innerHTML = '';
  });

  it('does not treat a background pause as a playback stall', async () => {
    const voice = await import('./voice');

    setTodayVoicePracticeActive(true);
    setTodayVoiceSnapshot({
      text: 'I am calm',
      repeatCount: 3,
      unlimited: false,
      elevenLabsVoiceId: 'voice-id',
      volume: 1,
      pauseMs: 100,
    });

    const audio = document.createElement('audio');
    Object.defineProperty(audio, 'paused', { configurable: true, get: () => true });
    Object.defineProperty(audio, 'ended', { configurable: true, get: () => false });
    document.body.appendChild(audio);

    voice.initVoicePlaybackGuard();
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));

    expect(getTodayViewSession().voicePracticeActive).toBe(true);
    expect(() => voice.ensurePlaybackContinues()).not.toThrow();

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
});