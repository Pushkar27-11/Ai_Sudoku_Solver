import { useCallback, useRef } from "react";

const SOUND_PROFILES = {
  compare: [420, 0.045, "triangle"],
  error: [170, 0.08, "sawtooth"],
  generate: [520, 0.055, "sine"],
  save: [660, 0.045, "sine"],
  solve: [740, 0.065, "sine"],
  step: [360, 0.025, "square"],
};

export function useSound(enabled) {
  const audioContextRef = useRef(null);

  return useCallback(
    (soundName = "step") => {
      if (!enabled || typeof window === "undefined") {
        return;
      }

      const AudioContext = window.AudioContext || window.webkitAudioContext;

      if (!AudioContext) {
        return;
      }

      const context =
        audioContextRef.current ?? new AudioContext({ latencyHint: "interactive" });
      audioContextRef.current = context;

      const [frequency, duration, type] =
        SOUND_PROFILES[soundName] ?? SOUND_PROFILES.step;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const startAt = context.currentTime;

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.035, startAt + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + duration + 0.015);
    },
    [enabled],
  );
}
