import { useRef, useState } from 'react';

import type { MotionController } from './types';

/**
 * 用于编排/管理多个 motion 控制器的辅助 hook。
 *
 * @public
 *
 * @remarks
 * 同时提供：
 * - 一组“广播”控制（playAll/pauseAll/resetAll/setProgressAll）
 * - 一个简单的顺序播放控制（play/next/prev/restart）
 *
 * @example
 * ```ts
 * const [a, ca] = useMotion(...);
 * const [b, cb] = useMotion(...);
 *
 * const group = useMotionGroup([ca, cb], {
 *   onComplete: () => console.log('done'),
 * });
 *
 * group.play(0); // 先播放第 0 个
 * // 在合适的时机调用 group.next() / group.prev()
 * ```
 */
export function useMotionGroup(
  controllers: MotionController[],
  options?: {
    onComplete?: () => void;
  }
) {
  const indexRef = useRef(0);
  const [index, setIndex] = useState(0);

  const playAll = () => {
    controllers.forEach((c) => c.play());
  };

  const pauseAll = () => {
    controllers.forEach((c) => c.pause());
  };

  const resetAll = () => {
    controllers.forEach((c) => c.reset());
  };

  const setProgressAll = (progress: number) => {
    controllers.forEach((c) => c.setProgress(progress));
  };

  const play = (fromIndex = 0) => {
    if (!controllers.length) {
      return;
    }
    const clamped = Math.max(0, Math.min(fromIndex, controllers.length - 1));
    indexRef.current = clamped;
    setIndex(clamped);
    controllers.forEach((c) => c.reset());
    controllers[clamped].play();
  };

  const next = () => {
    if (!controllers.length) {
      return;
    }
    const nextIndex = indexRef.current + 1;
    if (nextIndex >= controllers.length) {
      if (options?.onComplete) {
        options.onComplete();
      }
      return;
    }
    indexRef.current = nextIndex;
    setIndex(nextIndex);
    controllers[nextIndex].reset();
    controllers[nextIndex].play();
  };

  const prev = () => {
    if (!controllers.length) {
      return;
    }
    const prevIndex = indexRef.current - 1;
    if (prevIndex < 0) {
      return;
    }
    indexRef.current = prevIndex;
    setIndex(prevIndex);
    controllers[prevIndex].reset();
    controllers[prevIndex].play();
  };

  const restart = () => {
    play(0);
  };

  const { length } = controllers;
  const hasNext = index < length - 1;
  const hasPrev = index > 0;

  return {
    playAll,
    pauseAll,
    resetAll,
    setProgressAll,
    play,
    next,
    prev,
    restart,
    index,
    length,
    hasNext,
    hasPrev,
  };
}
