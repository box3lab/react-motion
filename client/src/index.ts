export type {
  EasingFn,
  EasingName,
  MotionController,
  MotionPlayHandle,
  MotionKeyframe,
  MotionKeyframeValue,
  OffsetScaleConfig,
  TimelineController,
  UseMotionController,
  UseMotionOptions,
  UseTimelineOptions,
} from './motion/types';

export { useMotion } from './motion/useMotion';
export { useMotionOrchestrator } from './motion/useMotionOrchestrator';
export { useTimeline } from './motion/useTimeline';

export { resolveEasing } from './motion/easing';
export {
  canonicalizeForStyle,
  deepLerp,
  normalizeForUpdate,
} from './motion/interpolate';
export { clampIndex, normalizeIndexes } from './motion/orchestratorIndexes';
export {
  cancelRun,
  isActiveRun,
  newRunHandle,
  resolveRun,
  type OrchestratorRunHandle,
  type RunState,
} from './motion/orchestratorRun';
