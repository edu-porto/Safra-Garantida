import { useEffect, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Steps a counter from `start` to `end`, one stage per tick, once `play()` is called.
 * With reduced motion it jumps straight to the end.
 */
export function usePlayback(start: number, end: number, tickMs = 700) {
  const [position, setPosition] = useState(start);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    if (position >= end) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setPosition((p) => p + 1), tickMs);
    return () => window.clearTimeout(timer);
  }, [playing, position, end, tickMs]);

  return {
    position,
    playing,
    finished: position >= end,
    play: () => {
      if (prefersReducedMotion()) {
        setPosition(end);
        return;
      }
      setPosition(start);
      setPlaying(true);
    },
    reset: () => {
      setPlaying(false);
      setPosition(start);
    },
  };
}
