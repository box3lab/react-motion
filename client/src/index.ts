/**
 * motion 动画工具。
 *
 * @example
 * ```ts
 * import { useMotion } from '@dao3fun/react-motion';
 *
 * const [style, controls] = useMotion({
 *   to: [
 *     { value: { backgroundOpacity: 0 }, duration: 200 },
 *     { value: { backgroundOpacity: 1 }, duration: 300, ease: 'easeOut' },
 *   ],
 *   autoPlay: true,
 * });
 * ```
 */
export type {
  EasingFn,
  EasingName,
  MotionController,
  MotionKeyframe,
  UseMotionOptions,
} from './motion/types';

export { useMotion } from './motion/useMotion';
export { useMotionGroup } from './motion/useMotionGroup';
