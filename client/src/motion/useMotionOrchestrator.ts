import { useRef, useState } from 'react';

import type { MotionController, MotionPlayHandle } from './types';
import { clampIndex, normalizeIndexes } from './orchestratorIndexes';
import {
  cancelRun,
  isActiveRun,
  newRunHandle,
  type RunState,
  resolveRun,
} from './orchestratorRun';

/**
 * 用于编排/管理多个 motion 控制器的辅助 hook。
 *
 * @example
 * ```ts
 * const [a, ca] = useMotion(...);
 * const [b, cb] = useMotion(...);
 *
 * const group = useMotionOrchestrator([ca, cb], {
 *   onComplete: () => console.log('done'),
 * });
 *
 * group.play(0); // 先播放第 0 个
 * // 在合适的时机调用 group.next() / group.prev()
 * ```
 */
export function useMotionOrchestrator(
  controllers: MotionController[],
  options?: {
    onComplete?: () => void;
  }
) {
  const indexRef = useRef(0);
  const [index, setIndex] = useState(0);

  const allFinished = (handles: MotionPlayHandle[]) =>
    Promise.all(handles.map((h) => h.finished));

  const runTokenRef = useRef(0);
  const runRef = useRef<RunState | null>(null);

  const newRun = () => newRunHandle(runRef, runTokenRef);
  const active = (token: number) => isActiveRun(runRef, token);
  const resolve = (reason: 'finished' | 'cancelled' | 'reset') =>
    resolveRun(runRef, reason);
  const cancel = (reason: 'cancelled' | 'reset' = 'cancelled') =>
    cancelRun(runRef, reason);

  const listIndexes = (indexes?: number[]) =>
    normalizeIndexes(controllers.length, indexes);

  const parallel = (indexes?: number[]) => {
    const run = newRun();
    const { current } = runRef;
    const list = listIndexes(indexes);
    if (!current || !list.length) {
      resolve('finished');
      return run;
    }
    current.childHandles = list.map((i) => controllers[i].play());
    allFinished(current.childHandles).then(() => {
      if (!active(run.token)) {
        return;
      }
      resolve('finished');
    });
    return run;
  };

  const sequence = (indexes?: number[]) => {
    const run = newRun();
    const { token } = run;
    const list = listIndexes(indexes);
    const step = async () => {
      for (const i of list) {
        if (!active(token)) {
          return;
        }
        indexRef.current = i;
        setIndex(i);
        controllers[i].reset();
        const handle = controllers[i].play();
        if (runRef.current) {
          runRef.current.childHandles = [handle];
        }
        await handle.finished;
      }
      if (!active(token)) {
        return;
      }
      if (options?.onComplete) {
        options.onComplete();
      }
      resolve('finished');
    };
    step();
    return run;
  };

  const stagger = (each: number, indexes?: number[]) => {
    const run = newRun();
    const { current } = runRef;
    const list = listIndexes(indexes);
    if (!current || !list.length) {
      resolve('finished');
      return run;
    }

    const count = list.length;
    const started: MotionPlayHandle[] = new Array(count);

    list.forEach((i, pos) => {
      const delay = Math.max(0, each) * pos;
      const id = setTimeout(() => {
        if (!active(run.token)) {
          return;
        }
        indexRef.current = i;
        setIndex(i);
        controllers[i].reset();
        const h = controllers[i].play();
        started[pos] = h;
        const handles = started.filter(Boolean);
        if (runRef.current) {
          runRef.current.childHandles = handles;
        }
        if (handles.length === count) {
          allFinished(handles).then(() => {
            if (!active(run.token)) {
              return;
            }
            resolve('finished');
          });
        }
      }, delay);
      current.timeouts.push(id);
    });

    return run;
  };

  const pauseAll = () => {
    controllers.forEach((c) => c.pause());
  };

  const resetAll = () => {
    controllers.forEach((c) => c.reset());
    cancel('reset');
  };

  const setProgressAll = (progress: number) => {
    controllers.forEach((c) => c.setProgress(progress));
  };

  const play = (fromIndex = 0) => {
    if (!controllers.length) {
      return;
    }
    const clamped = clampIndex(fromIndex, controllers.length);
    indexRef.current = clamped;
    setIndex(clamped);
    controllers.forEach((c) => c.reset());
    controllers[clamped].play();
  };

  const playAsync = async (fromIndex = 0) => {
    if (!controllers.length) {
      return { reason: 'cancelled' as const };
    }
    const clamped = clampIndex(fromIndex, controllers.length);
    indexRef.current = clamped;
    setIndex(clamped);
    controllers.forEach((c) => c.reset());
    const handle = controllers[clamped].play();
    const result = await handle.finished;
    return result;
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
    parallel,
    sequence,
    stagger,
    pauseAll,
    resetAll,
    setProgressAll,
    play,
    playAsync,
    next,
    prev,
    restart,
    index,
    length,
    hasNext,
    hasPrev,
  };
}
