import type { EasingFn, EasingName } from './types';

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

export function resolveEasing(ease?: EasingName | EasingFn): EasingFn {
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
