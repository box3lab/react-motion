import { useEffect, useRef, useState } from 'react';

import type { TimelineController, UseTimelineOptions } from './types';

/**
 * 一个轻量“时间轴”hook：内部用 setInterval 推进时间，输出 `progress`（0~1）。
 *
 * @example
 * ```ts
 * import { useTimeline } from '@dao3fun/react-motion';
 *
 * const [t, timeline] = useTimeline({ duration: 1200, autoPlay: true, loop: true });
 * // t: 0~1
 * // timeline.play/pause/reset/seekTo
 * ```
 */
export function useTimeline(
  options: UseTimelineOptions
): [number, TimelineController] {
  const { duration, delay = 0, autoPlay = false, loop, yoyo = false } = options;
  let normalizedLoop: number | 'infinite' | undefined;
  if (loop === true) {
    normalizedLoop = 'infinite';
  } else if (loop === false) {
    normalizedLoop = undefined;
  } else {
    normalizedLoop = loop;
  }

  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [direction, setDirection] = useState<number>(1);

  // 用 ref 存放“可变且不希望触发 re-render”的状态，避免 interval 回调读到旧闭包。
  const timerRef = useRef<ReturnType<typeof globalThis.setInterval> | null>(
    null
  );
  const elapsedRef = useRef(0);
  const isPlayingRef = useRef(autoPlay);
  const directionRef = useRef<number>(1);
  const loopsLeftRef = useRef<number | 'infinite' | undefined>(normalizedLoop);
  const cancelledRef = useRef(false);
  const lastTickRef = useRef<number | null>(null);

  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

  const stopTimer = () => {
    if (timerRef.current !== null) {
      globalThis.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const tick = () => {
    if (cancelledRef.current) {
      return;
    }
    if (!isPlayingRef.current) {
      return;
    }

    const full = Math.max(1, delay + duration);

    const now = Date.now();
    if (lastTickRef.current === null) {
      lastTickRef.current = now;
      return;
    }
    const last = lastTickRef.current;
    lastTickRef.current = now;
    const dt = now - last;

    const nextElapsed = Math.max(
      0,
      Math.min(elapsedRef.current + dt * directionRef.current, full)
    );
    elapsedRef.current = nextElapsed;

    const p = clamp01(full <= 0 ? 0 : nextElapsed / full);
    setProgress(p);

    const atStart = nextElapsed <= 0;
    const atEnd = nextElapsed >= full;

    if (atStart || atEnd) {
      const loopsLeft = loopsLeftRef.current;
      const hasLoops =
        loopsLeft === 'infinite' ||
        (typeof loopsLeft === 'number' && loopsLeft > 0);

      if (hasLoops) {
        if (typeof loopsLeft === 'number') {
          loopsLeftRef.current = loopsLeft - 1;
        }

        if (yoyo) {
          directionRef.current = directionRef.current * -1;
          setDirection(directionRef.current);
          lastTickRef.current = null;
        } else {
          elapsedRef.current = directionRef.current === 1 ? 0 : full;
          lastTickRef.current = null;
          setProgress(0);
        }
        return;
      }

      isPlayingRef.current = false;
      setIsPlaying(false);
      stopTimer();
      return;
    }
  };

  useEffect(() => {
    cancelledRef.current = false;
    loopsLeftRef.current = normalizedLoop;
    isPlayingRef.current = autoPlay;
    setIsPlaying(autoPlay);
    setProgress(0);
    elapsedRef.current = 0;
    lastTickRef.current = null;

    if (autoPlay) {
      stopTimer();
      timerRef.current = globalThis.setInterval(tick, 16);
    }

    return () => {
      cancelledRef.current = true;
      stopTimer();
    };
  }, []);

  const play = () => {
    if (duration <= 0) {
      return;
    }
    if (!isPlayingRef.current) {
      isPlayingRef.current = true;
      setIsPlaying(true);
      lastTickRef.current = null;
      stopTimer();
      timerRef.current = globalThis.setInterval(tick, 16);
    }
  };

  const pause = () => {
    if (isPlayingRef.current) {
      isPlayingRef.current = false;
      setIsPlaying(false);
      stopTimer();
    }
  };

  const reset = () => {
    pause();
    loopsLeftRef.current = normalizedLoop;
    elapsedRef.current = 0;
    lastTickRef.current = null;
    setProgress(0);
  };

  const seekTo = (p: number) => {
    const full = Math.max(1, delay + duration);
    const clamped = clamp01(p);
    const nextElapsed = clamped * full;
    elapsedRef.current = nextElapsed;
    lastTickRef.current = null;
    setProgress(clamped);
  };

  return [
    progress,
    { play, pause, reset, seekTo, isPlaying, progress, direction },
  ];
}
