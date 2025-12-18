import type { EasingFn, EasingName } from '../types';

function linear(t: number): number {
  return t;
}

function sineIn(t: number): number {
  return 1 - Math.cos((t * Math.PI) / 2);
}

function sineOut(t: number): number {
  return Math.sin((t * Math.PI) / 2);
}

function sineInOut(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function smootherstep(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function easeInOut(t: number): number {
  return 6 * Math.pow(t, 5) - 15 * Math.pow(t, 4) + 10 * Math.pow(t, 3);
}

function easeIn(t: number): number {
  return Math.sqrt(t);
}

function easeOut(t: number): number {
  return Math.pow(t, 3);
}

function quadIn(t: number): number {
  return t * t;
}

function quadOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function quadInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function cubicIn(t: number): number {
  return t * t * t;
}

function cubicOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function cubicInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function quartIn(t: number): number {
  return t * t * t * t;
}

function quartOut(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

function quartInOut(t: number): number {
  return t < 0.5 ? 8 * Math.pow(t, 4) : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

function quintIn(t: number): number {
  return Math.pow(t, 5);
}

function quintOut(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

function quintInOut(t: number): number {
  return t < 0.5 ? 16 * Math.pow(t, 5) : 1 - Math.pow(-2 * t + 2, 5) / 2;
}

function expoIn(t: number): number {
  return t === 0 ? 0 : Math.pow(2, 10 * t - 10);
}

function expoOut(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function expoInOut(t: number): number {
  if (t === 0) {
    return 0;
  }
  if (t === 1) {
    return 1;
  }
  return t < 0.5
    ? Math.pow(2, 20 * t - 10) / 2
    : (2 - Math.pow(2, -20 * t + 10)) / 2;
}

function circIn(t: number): number {
  return 1 - Math.sqrt(1 - Math.pow(t, 2));
}

function circOut(t: number): number {
  return Math.sqrt(1 - Math.pow(t - 1, 2));
}

function circInOut(t: number): number {
  return t < 0.5
    ? (1 - Math.sqrt(1 - Math.pow(2 * t, 2))) / 2
    : (Math.sqrt(1 - Math.pow(-2 * t + 2, 2)) + 1) / 2;
}

function backIn(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return c3 * t * t * t - c1 * t * t;
}

function backOut(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function backInOut(t: number): number {
  const c1 = 1.70158;
  const c2 = c1 * 1.525;
  return t < 0.5
    ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
    : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
}

function bounceOut(t: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) {
    return n1 * t * t;
  }
  if (t < 2 / d1) {
    const tt = t - 1.5 / d1;
    return n1 * tt * tt + 0.75;
  }
  if (t < 2.5 / d1) {
    const tt = t - 2.25 / d1;
    return n1 * tt * tt + 0.9375;
  }
  const tt = t - 2.625 / d1;
  return n1 * tt * tt + 0.984375;
}

function bounceIn(t: number): number {
  return 1 - bounceOut(1 - t);
}

function bounceInOut(t: number): number {
  return t < 0.5
    ? (1 - bounceOut(1 - 2 * t)) / 2
    : (1 + bounceOut(2 * t - 1)) / 2;
}

function springOut(t: number): number {
  return 1 - Math.cos(t * Math.PI * 2.5) * Math.exp(-t * 5);
}

function springIn(t: number): number {
  return 1 - springOut(1 - t);
}

function springInOut(t: number): number {
  return t < 0.5 ? springIn(t * 2) / 2 : 0.5 + springOut((t - 0.5) * 2) / 2;
}

function elasticOut(t: number): number {
  if (t === 0) {
    return 0;
  }
  if (t === 1) {
    return 1;
  }
  const c4 = (2 * Math.PI) / 3;
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

function elasticIn(t: number): number {
  if (t === 0) {
    return 0;
  }
  if (t === 1) {
    return 1;
  }
  const c4 = (2 * Math.PI) / 3;
  return -Math.pow(2, 10 * t - 10) * Math.sin((t * 10 - 10.75) * c4);
}

function elasticInOut(t: number): number {
  if (t === 0) {
    return 0;
  }
  if (t === 1) {
    return 1;
  }
  const c5 = (2 * Math.PI) / 4.5;
  return t < 0.5
    ? (-Math.pow(2, 20 * t - 10) * Math.sin((20 * t - 11.125) * c5)) / 2
    : (Math.pow(2, -20 * t + 10) * Math.sin((20 * t - 11.125) * c5)) / 2 + 1;
}

const MineEases: Record<EasingName, EasingFn> = {
  linear,
  sineIn,
  sineOut,
  sineInOut,
  smoothstep,
  smootherstep,
  easeInOut,
  easeIn,
  easeOut,
  quadIn,
  quadOut,
  quadInOut,
  cubicIn,
  cubicOut,
  cubicInOut,
  quartIn,
  quartOut,
  quartInOut,
  quintIn,
  quintOut,
  quintInOut,
  expoIn,
  expoOut,
  expoInOut,
  circIn,
  circOut,
  circInOut,
  backIn,
  backOut,
  backInOut,
  bounceIn,
  bounceOut,
  bounceInOut,
  springIn,
  springOut,
  springInOut,
  elasticIn,
  elasticOut,
  elasticInOut,
};

export function resolveEasing(ease?: EasingName | EasingFn): EasingFn {
  if (!ease) {
    return MineEases.linear;
  }
  if (typeof ease === 'function') {
    return ease;
  }
  return MineEases[ease] ?? MineEases.linear;
}
