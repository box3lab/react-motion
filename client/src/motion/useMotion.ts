import { useEffect, useRef, useState } from 'react';

import type {
  EasingFn,
  EasingName,
  MotionKeyframe,
  UseMotionOptions,
} from './types';

/**
 * 内置缓动预设。
 *
 * @remarks
 * 内部实现细节，不建议外部依赖。
 */
const MineEases = {
  linear: (r: number) => r,
  sine: (r: number) => Math.sin((r * Math.PI) / 2),
  easeInOut: (r: number) =>
    6 * Math.pow(r, 5) - 15 * Math.pow(r, 4) + 10 * Math.pow(r, 3),
  easeIn: (r: number) => Math.sqrt(r),
  easeOut: (r: number) => Math.pow(r, 3),
  quadIn: (t: number) => t * t,
  quadOut: (t: number) => 1 - (1 - t) * (1 - t),
  quadInOut: (t: number) =>
    t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2,
  cubicIn: (t: number) => t * t * t,
  cubicOut: (t: number) => 1 - Math.pow(1 - t, 3),
  cubicInOut: (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  quartIn: (t: number) => t * t * t * t,
  quartOut: (t: number) => 1 - Math.pow(1 - t, 4),
  quartInOut: (t: number) =>
    t < 0.5 ? 8 * Math.pow(t, 4) : 1 - Math.pow(-2 * t + 2, 4) / 2,
  quintIn: (t: number) => Math.pow(t, 5),
  quintOut: (t: number) => 1 - Math.pow(1 - t, 5),
  quintInOut: (t: number) =>
    t < 0.5 ? 16 * Math.pow(t, 5) : 1 - Math.pow(-2 * t + 2, 5) / 2,
  expoIn: (t: number) => (t === 0 ? 0 : Math.pow(2, 10 * t - 10)),
  expoOut: (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  expoInOut: (t: number) => {
    if (t === 0) {
      return 0;
    }
    if (t === 1) {
      return 1;
    }
    return t < 0.5
      ? Math.pow(2, 20 * t - 10) / 2
      : (2 - Math.pow(2, -20 * t + 10)) / 2;
  },
  circIn: (t: number) => 1 - Math.sqrt(1 - Math.pow(t, 2)),
  circOut: (t: number) => Math.sqrt(1 - Math.pow(t - 1, 2)),
  circInOut: (t: number) =>
    t < 0.5
      ? (1 - Math.sqrt(1 - Math.pow(2 * t, 2))) / 2
      : (Math.sqrt(1 - Math.pow(-2 * t + 2, 2)) + 1) / 2,
  backIn: (t: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return c3 * t * t * t - c1 * t * t;
  },
  backOut: (t: number) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  backInOut: (t: number) => {
    const c1 = 1.70158;
    const c2 = c1 * 1.525;
    return t < 0.5
      ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
      : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
  },
} satisfies Record<EasingName, EasingFn>;

function resolveEasing(ease?: EasingName | EasingFn): EasingFn {
  if (!ease) {
    return MineEases.linear;
  }
  if (typeof ease === 'function') {
    return ease;
  }
  if (ease === 'linear') {
    return MineEases.linear;
  }
  return (MineEases as Record<string, EasingFn>)[ease] ?? MineEases.linear;
}

function lerp(current: number, target: number, rate: number) {
  return (1.0 - rate) * current + rate * target;
}

function isObjectLike(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object';
}

function getNumber(
  obj: Record<string, unknown>,
  key: string
): number | undefined {
  const v = obj[key];
  return typeof v === 'number' ? v : undefined;
}

function isRGBOrXYZLike(val: unknown): boolean {
  if (!isObjectLike(val)) {
    return false;
  }
  const v = val;
  const hasRgb =
    typeof v.r === 'number' ||
    typeof v.g === 'number' ||
    typeof v.b === 'number';
  const hasXyz =
    typeof v.x === 'number' ||
    typeof v.y === 'number' ||
    typeof v.z === 'number';
  return hasRgb || hasXyz;
}

function isPureXYLike(val: unknown): val is { x: number; y: number } {
  if (!isObjectLike(val)) {
    return false;
  }
  const v = val;
  const hasXY = typeof v.x === 'number' && typeof v.y === 'number';
  const hasZ = typeof v.z === 'number';
  const hasRgb =
    typeof v.r === 'number' ||
    typeof v.g === 'number' ||
    typeof v.b === 'number';
  return hasXY && !hasZ && !hasRgb;
}

function readXY(value: unknown): { x: number; y: number } {
  if (!isObjectLike(value)) {
    return { x: 0, y: 0 };
  }
  const x = getNumber(value, 'x') ?? 0;
  const y = getNumber(value, 'y') ?? 0;
  return { x, y };
}

function readRGB(value: unknown): { r: number; g: number; b: number } {
  if (!isObjectLike(value)) {
    return { r: 0, g: 0, b: 0 };
  }
  const r = getNumber(value, 'r') ?? getNumber(value, 'x') ?? 0;
  const g = getNumber(value, 'g') ?? getNumber(value, 'y') ?? 0;
  const b = getNumber(value, 'b') ?? getNumber(value, 'z') ?? 0;
  return { r, g, b };
}

function deepLerp<T>(from: T, to: T, t: number): T {
  if (from === undefined || from === null) {
    return to;
  }
  if (to === undefined || to === null) {
    return to;
  }

  if (typeof from === 'number' && typeof to === 'number') {
    return lerp(from, to, t) as T;
  }

  if (Array.isArray(from) && Array.isArray(to)) {
    const len = Math.min(from.length, to.length);
    const result: unknown[] = [];
    for (let i = 0; i < len; i++) {
      result[i] = deepLerp(from[i], to[i], t);
    }
    return result as T;
  }

  if (isRGBOrXYZLike(from) && isRGBOrXYZLike(to)) {
    const a = readRGB(from);
    const b = readRGB(to);
    const r = lerp(a.r, b.r, t);
    const g = lerp(a.g, b.g, t);
    const bValue = lerp(a.b, b.b, t);
    return { r, g, b: bValue, x: r, y: g, z: bValue } as T;
  }

  if (isPureXYLike(from) && isPureXYLike(to)) {
    const a = readXY(from);
    const b = readXY(to);
    const x = lerp(a.x, b.x, t);
    const y = lerp(a.y, b.y, t);

    return { x, y } as T;
  }

  if (typeof from === 'object' && typeof to === 'object') {
    const fromObj = from as Record<string, unknown>;
    const toObj = to as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    const keys = new Set([...Object.keys(fromObj), ...Object.keys(toObj)]);
    keys.forEach((key) => {
      if (toObj[key] === undefined) {
        result[key] = fromObj[key];
      } else if (fromObj[key] === undefined) {
        result[key] = toObj[key];
      } else {
        result[key] = deepLerp(fromObj[key], toObj[key], t);
      }
    });
    return result as T;
  }

  return to;
}

function normalizeForUpdate<T>(value: T): T {
  if (value === undefined || value === null) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((v) => normalizeForUpdate(v)) as T;
  }

  if (isRGBOrXYZLike(value)) {
    return readRGB(value) as T;
  }

  if (isPureXYLike(value)) {
    return readXY(value) as T;
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    Object.keys(obj).forEach((key) => {
      result[key] = normalizeForUpdate(obj[key]);
    });
    return result as T;
  }

  return value;
}

function canonicalizeForStyle<T>(value: T): T {
  if (value === undefined || value === null) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((v) => canonicalizeForStyle(v)) as T;
  }

  if (isRGBOrXYZLike(value)) {
    const { r, g, b } = readRGB(value);
    return { r, g, b, x: r, y: g, z: b } as T;
  }

  if (isPureXYLike(value)) {
    const { x, y } = readXY(value);
    return { x, y } as T;
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    Object.keys(obj).forEach((key) => {
      result[key] = canonicalizeForStyle(obj[key]);
    });
    return result as T;
  }

  return value;
}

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
 * @returns
 * 返回 `[style, controller]`：
 * - `style`：当前插值得到的样式，可直接用于 `@dao3fun/react-ui` 组件 `style`。
 * - `controller`：播放控制器（play/pause/reset/setProgress/seekToSegment 等）。
 */
export function useMotion<T extends UiRenderable>(
  options: UseMotionOptions<T>
): [
  Partial<T>,
  {
    play: () => void;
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

    let frames: InternalFrame<T>[] = baseFrames;

    if (yoyo && baseFrames.length > 1) {
      const reversed: InternalFrame<T>[] = [...baseFrames]
        .slice(0, -1)
        .reverse();
      frames = [...baseFrames, ...reversed];
    }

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

      if (atStart || atEnd) {
        const loopsLeft = loopsLeftRef.current;
        const hasLoops =
          loopsLeft === 'infinite' ||
          (typeof loopsLeft === 'number' && loopsLeft > 0);

        if (hasLoops) {
          if (typeof loopsLeft === 'number') {
            loopsLeftRef.current = loopsLeft - 1;
          }
          elapsedRef.current = directionRef.current === 1 ? 0 : full;
          startedRef.current = false;
          completedRef.current = false;
          setProgressState(0);
          applyAt(elapsedRef.current);
          return;
        }
        isPlayingRef.current = false;
        setIsPlaying(false);
      }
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
    };
  }, []);

  const play = () => {
    if (!framesRef.current.length) {
      return;
    }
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
