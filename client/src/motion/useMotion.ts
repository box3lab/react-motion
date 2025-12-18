import { useEffect, useRef, useState } from 'react';

import type {
  EasingFn,
  MotionPlayHandle,
  MotionKeyframe,
  UseMotionOptions,
} from './types';

import { resolveEasing } from './easing';
import {
  canonicalizeForStyle,
  deepLerp,
  normalizeForUpdate,
} from './interpolate';

type InternalFrame<T> = MotionKeyframe<T> & {
  easeFn: EasingFn;
};

/**
 * 通过关键帧列表，让一个“部分样式对象”按时间播放（或由外部进度驱动）。
 *
 * @example
 * ```ts
 * import { Box } from '@dao3fun/react-ui';
 * import { useMotion } from '@dao3fun/react-motion';
 *
 * const [style, controls] = useMotion({
 *   to: [
 *     { value: { backgroundOpacity: 0 }, duration: 200 },
 *     { value: { backgroundOpacity: 1 }, duration: 300, ease: 'easeOut' },
 *   ],
 *   autoPlay: true,
 * });
 *
 * return <Box style={style} />;
 * ```
 *
 */
export function useMotion<T extends UiRenderable>(
  options: UseMotionOptions<T>
): [
  Partial<T>,
  {
    play: () => MotionPlayHandle;
    reverse: (direction: number) => void;
    pause: () => void;
    reset: () => void;
    setProgress: (progress: number) => void;
    seekToSegment: (index: number) => void;
    isPlaying: boolean;
    progress: number;
    direction: number;
  },
] {
  const {
    to,
    delay = 0,
    speed = 1,
    autoPlay = false,
    drivenProgress,
    loop,
    yoyo,
    onStart,
    onUpdate,
    onComplete,
  } = options;

  const [style, setStyle] = useState<Partial<T>>(() => {
    if (!to || to.length === 0) {
      return {};
    }
    return canonicalizeForStyle((to[0].value ?? {}) as Partial<T>);
  });

  const [progress, setProgressState] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [direction, setDirectionState] = useState<number>(1);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const framesRef = useRef<InternalFrame<T>[]>([]);
  const fromValuesRef = useRef<Partial<T>[]>([]);
  const totalDurationRef = useRef(0);
  const fullDurationRef = useRef(0);
  const delayRef = useRef(delay);
  const elapsedRef = useRef(0);
  const isPlayingRef = useRef(autoPlay);
  const directionRef = useRef<number>(1);
  const cancelledRef = useRef(false);
  const startedRef = useRef(false);
  const completedRef = useRef(false);
  const loopsLeftRef = useRef<number | 'infinite' | undefined>(loop);

  const playHandleRef = useRef<{
    token: number;
    resolve:
      | ((value: { reason: 'finished' | 'cancelled' | 'reset' }) => void)
      | null;
    settled: boolean;
  } | null>(null);
  const playTokenRef = useRef(0);

  const resolvePlay = (reason: 'finished' | 'cancelled' | 'reset') => {
    const h = playHandleRef.current;
    if (!h || h.settled || !h.resolve) {
      return;
    }
    h.settled = true;
    h.resolve({ reason });
  };

  const applyAt = (elapsed: number) => {
    const frames = framesRef.current;
    const fromValues = fromValuesRef.current;
    const totalDuration = totalDurationRef.current;
    const localDelay = delayRef.current;

    if (!frames.length || totalDuration <= 0) {
      return;
    }

    if (elapsed < localDelay) {
      setStyle(canonicalizeForStyle(frames[0].value as Partial<T>));
      return;
    }

    const t = elapsed - localDelay;

    if (t >= totalDuration) {
      const finalStyle = canonicalizeForStyle(
        frames[frames.length - 1].value as Partial<T>
      );
      setStyle(finalStyle);
      const loopsLeft = loopsLeftRef.current;
      const noMoreLoops =
        loopsLeft === undefined || loopsLeft === 0 || loopsLeft === null;
      if (noMoreLoops && !completedRef.current) {
        completedRef.current = true;
        if (onComplete) {
          onComplete();
        }
      }
      return;
    }

    let acc = 0;
    let currentIndex = 0;
    for (let i = 0; i < frames.length; i++) {
      const nextAcc = acc + frames[i].duration;
      if (t <= nextAcc) {
        currentIndex = i;
        break;
      }
      acc = nextAcc;
    }

    const frame = frames[currentIndex];
    const from = fromValues[currentIndex];
    const localTime = t - acc;
    const ratio =
      frame.duration === 0
        ? 1
        : Math.min(Math.max(localTime / frame.duration, 0), 1);
    const eased = frame.easeFn(ratio);

    const nextStyle = deepLerp(from, frame.value, eased) as Partial<T>;
    setStyle(nextStyle);
    if (onUpdate) {
      const full = fullDurationRef.current || 1;
      const p = Math.min(Math.max(elapsed / full, 0), 1);
      onUpdate({ progress: p, style: normalizeForUpdate(nextStyle) });
    }
  };

  useEffect(() => {
    if (drivenProgress === undefined) {
      return;
    }
    if (!framesRef.current.length || fullDurationRef.current <= 0) {
      return;
    }
    const clamped = Number.isNaN(drivenProgress)
      ? 0
      : Math.min(Math.max(drivenProgress, 0), 1);
    const full = fullDurationRef.current;
    const elapsed = clamped * full;
    elapsedRef.current = elapsed;
    setProgressState(clamped);
    applyAt(elapsed);
  }, [drivenProgress]);

  useEffect(() => {
    if (!to || to.length === 0 || speed <= 0) {
      return;
    }

    const baseFrames: InternalFrame<T>[] = to.map((frame) => ({
      ...frame,
      duration: frame.duration / speed,
      easeFn: resolveEasing(frame.ease),
    }));

    const frames: InternalFrame<T>[] = baseFrames;

    const totalDuration = frames.reduce((acc, f) => acc + f.duration, 0);

    const fromValues: Partial<T>[] = [];
    for (let i = 0; i < frames.length; i++) {
      if (i === 0) {
        fromValues[i] = frames[0].value as Partial<T>;
      } else {
        fromValues[i] = frames[i - 1].value as Partial<T>;
      }
    }

    framesRef.current = frames;
    fromValuesRef.current = fromValues;
    totalDurationRef.current = totalDuration;
    fullDurationRef.current = delay + totalDuration;
    delayRef.current = delay;
    elapsedRef.current = 0;
    cancelledRef.current = false;
    startedRef.current = false;
    completedRef.current = false;
    loopsLeftRef.current = loop;
    isPlayingRef.current = drivenProgress === undefined ? autoPlay : false;
    setIsPlaying(drivenProgress === undefined ? autoPlay : false);
    setProgressState(0);

    const step = () => {
      if (cancelledRef.current) {
        return;
      }
      if (!isPlayingRef.current) {
        return;
      }

      if (!startedRef.current) {
        startedRef.current = true;
        if (onStart) {
          onStart();
        }
      }

      const full = fullDurationRef.current || 1;
      const delta = 16 * directionRef.current;
      const nextElapsed = Math.max(
        0,
        Math.min(elapsedRef.current + delta, full)
      );
      elapsedRef.current = nextElapsed;

      const p = Math.min(Math.max(nextElapsed / full, 0), 1);
      setProgressState(p);
      applyAt(nextElapsed);

      const atStart = nextElapsed <= 0;
      const atEnd = nextElapsed >= full;

      if (!atStart && !atEnd) {
        return;
      }

      const loopsLeft = loopsLeftRef.current;
      if (yoyo) {
        if (atEnd && directionRef.current === 1) {
          if (typeof loopsLeft === 'number') {
            const nextLoops = loopsLeft - 1;
            loopsLeftRef.current = nextLoops;
            if (nextLoops <= 0) {
              isPlayingRef.current = false;
              setIsPlaying(false);
              resolvePlay('finished');
              return;
            }
          }

          directionRef.current = -1;
          setDirectionState(-1);
          return;
        }

        if (atStart && directionRef.current === -1) {
          if (typeof loopsLeft === 'number') {
            const nextLoops = loopsLeft - 1;
            loopsLeftRef.current = nextLoops;
            if (nextLoops <= 0) {
              isPlayingRef.current = false;
              setIsPlaying(false);
              resolvePlay('finished');
              return;
            }
          }

          directionRef.current = 1;
          setDirectionState(1);
          startedRef.current = false;
          completedRef.current = false;
          return;
        }

        return;
      }

      const canLoop =
        loopsLeft === 'infinite' ||
        (typeof loopsLeft === 'number' && loopsLeft > 0);

      if (!canLoop) {
        isPlayingRef.current = false;
        setIsPlaying(false);
        resolvePlay('finished');
        return;
      }

      if (typeof loopsLeft === 'number') {
        loopsLeftRef.current = loopsLeft - 1;
      }

      elapsedRef.current = directionRef.current === 1 ? 0 : full;
      startedRef.current = false;
      completedRef.current = false;
      setProgressState(0);
      applyAt(elapsedRef.current);
    };

    if (drivenProgress === undefined) {
      timerRef.current = setInterval(step, 16);
    }

    return () => {
      cancelledRef.current = true;
      if (timerRef.current !== null) {
        clearInterval(timerRef.current);
      }
      timerRef.current = null;

      resolvePlay('cancelled');
    };
  }, []);

  const play = () => {
    if (!framesRef.current.length) {
      return {
        cancel: () => {},
        finished: Promise.resolve({ reason: 'cancelled' as const }),
      };
    }

    const token = ++playTokenRef.current;
    if (playHandleRef.current && !playHandleRef.current.settled) {
      resolvePlay('cancelled');
    }
    let resolve:
      | ((value: { reason: 'finished' | 'cancelled' | 'reset' }) => void)
      | null = null;
    const finished = new Promise<{
      reason: 'finished' | 'cancelled' | 'reset';
    }>((r) => {
      resolve = r;
    });
    playHandleRef.current = { token, resolve, settled: false };

    const full = fullDurationRef.current;
    if (full > 0 && elapsedRef.current >= full) {
      elapsedRef.current = 0;
      startedRef.current = false;
      completedRef.current = false;
      setProgressState(0);
      applyAt(0);
    }
    if (!isPlayingRef.current) {
      isPlayingRef.current = true;
      setIsPlaying(true);
    }

    return {
      cancel: () => {
        const { current } = playHandleRef;
        if (!current || current.token !== token) {
          return;
        }
        const { current: playing } = isPlayingRef;
        if (playing) {
          isPlayingRef.current = false;
          setIsPlaying(false);
        }
        resolvePlay('cancelled');
      },
      finished,
    };
  };

  const reverse = (dir: number) => {
    directionRef.current = dir;
    setDirectionState(directionRef.current);
  };

  const pause = () => {
    if (!framesRef.current.length) {
      return;
    }
    if (isPlayingRef.current) {
      isPlayingRef.current = false;
      setIsPlaying(false);
    }
  };

  const reset = () => {
    if (!framesRef.current.length) {
      return;
    }
    elapsedRef.current = 0;
    isPlayingRef.current = false;
    setIsPlaying(false);
    setProgressState(0);
    const frames = framesRef.current;
    setStyle(frames[0].value as Partial<T>);

    resolvePlay('reset');
  };

  const setProgressExternal = (value: number) => {
    if (!framesRef.current.length || fullDurationRef.current <= 0) {
      return;
    }
    const clamped = Number.isNaN(value) ? 0 : Math.min(Math.max(value, 0), 1);
    const full = fullDurationRef.current;
    const elapsed = clamped * full;
    elapsedRef.current = elapsed;
    setProgressState(clamped);
    applyAt(elapsed);
  };

  const seekToSegment = (index: number) => {
    const frames = framesRef.current;
    if (!frames.length || fullDurationRef.current <= 0) {
      return;
    }
    const clampedIndex = Math.max(0, Math.min(index, frames.length - 1));
    let start = 0;
    for (let i = 0; i < clampedIndex; i++) {
      start += frames[i].duration;
    }
    const elapsed = delayRef.current + start;
    elapsedRef.current = elapsed;
    const full = fullDurationRef.current;
    const p = Math.min(Math.max(elapsed / full, 0), 1);
    setProgressState(p);
    applyAt(elapsed);
  };

  return [
    style,
    {
      play,
      reverse,
      pause,
      reset,
      setProgress: setProgressExternal,
      seekToSegment,
      isPlaying,
      progress,
      direction,
    },
  ];
}
