/**
 * 缓动函数。
 *
 * @param t - 归一化进度（0~1）
 * @returns 缓动后的进度（0~1）
 */
export type EasingFn = (t: number) => number;

/**
 * 内置缓动预设名称。
 *
 * 缓动（easing）用于把线性的时间进度 `t`（0~1）映射成“更自然的运动曲线”。
 * 在 {@link MotionKeyframe} 中填写 `ease` 后，每一段关键帧过渡都会先对进度做缓动，再进行插值。
 *
 * 命名规则：
 * - `xxxIn`：开始慢、后面快（加速）。
 * - `xxxOut`：开始快、后面慢（减速）。
 * - `xxxInOut`：前半段加速、后半段减速。
 *
 * 也可以在关键帧里传入自定义 {@link EasingFn}。
 */
export type EasingName =
  | 'linear'
  | 'sineIn'
  | 'sineOut'
  | 'sineInOut'
  | 'smoothstep'
  | 'smootherstep'
  | 'easeInOut'
  | 'easeIn'
  | 'easeOut'
  | 'quadIn'
  | 'quadOut'
  | 'quadInOut'
  | 'cubicIn'
  | 'cubicOut'
  | 'cubicInOut'
  | 'quartIn'
  | 'quartOut'
  | 'quartInOut'
  | 'quintIn'
  | 'quintOut'
  | 'quintInOut'
  | 'expoIn'
  | 'expoOut'
  | 'expoInOut'
  | 'circIn'
  | 'circOut'
  | 'circInOut'
  | 'backIn'
  | 'backOut'
  | 'backInOut'
  | 'bounceIn'
  | 'bounceOut'
  | 'bounceInOut'
  | 'springIn'
  | 'springOut'
  | 'springInOut'
  | 'elasticIn'
  | 'elasticOut'
  | 'elasticInOut';

export type OffsetScaleConfig = {
  /** 尺寸偏移量 */
  offset?: Vec2;
  /** 尺寸缩放比例(0-1) */
  scale?: Vec2;
};
export type MotionKeyframeValue<T> = Partial<
  Omit<Partial<T>, 'position' | 'size'> & {
    position?: OffsetScaleConfig;
    size?: OffsetScaleConfig;
  }
>;
/**
 * 单个 motion 关键帧。
 *
 * @example
 * ```ts
 * const frames: MotionKeyframe<UiBox>[] = [
 *   { value: { backgroundOpacity: 0 }, duration: 200 },
 *   { value: { backgroundOpacity: 1 }, duration: 300, ease: 'easeOut' },
 * ];
 * ```
 */
export type MotionKeyframe<T> = {
  /**
   * 部分样式对象；只会对传入的字段做动画。
   */
  value: MotionKeyframeValue<T>;
  /**
   * 该段动画的持续时间，单位为毫秒（ms）。
   */
  duration: number;
  /**
   * 可以传预设名或自定义缓动函数。
   */
  ease?: EasingName | EasingFn;
};

/**
 * {@link useMotion} 的参数。
 */
export type UseMotionOptions<T> = {
  /**
   * 关键帧序列。
   */
  to: MotionKeyframe<T>[];
  /**
   * 起播延迟（ms）。
   */
  delay?: number;
  /**
   * 速度倍率（> 0）。
   */
  speed?: number;
  /**
   * 是否自动播放。
   */
  autoPlay?: boolean;
  /**
   * 外部驱动进度（0~1）。
   *
   * 传入后内部不再自动计时推进，你需要自己更新该值。
   */
  drivenProgress?: number;
  /**
   * 循环次数；`'infinite'` 表示无限循环。
   */
  loop?: number | 'infinite';
  /**
   * 是否往返播放（A->B->A）。
   */
  yoyo?: boolean;
  /**
   * 第一次开始播放时触发。
   */
  onStart?: () => void;
  /**
   * 每次样式更新时触发。
   */
  onUpdate?: (payload: { progress: number; style: Partial<T> }) => void;
  /**
   * 自然播放结束且不再循环时触发。
   */
  onComplete?: () => void;
};

/**
 * 一次“播放”的句柄。
 *
 * - `cancel()`：取消本次播放（通常用于组件卸载或开始新一轮播放时中断上一轮）。
 * - `finished`：当播放自然结束 / 被取消 / 被 reset 时 resolve，并带上原因。
 */
export type MotionPlayHandle = {
  cancel: () => void;
  finished: Promise<{ reason: 'finished' | 'cancelled' | 'reset' }>;
};

/**
 * {@link useMotion} 返回的控制器。
 */
export type UseMotionController = {
  /**
   * 开始或继续播放。
   */
  play: () => MotionPlayHandle;
  /**
   * 设置播放方向：`1` 正向，`-1` 反向。
   */
  reverse: (direction: number) => void;
  /**
   * 暂停播放。
   */
  pause: () => void;
  /**
   * 重置到起始状态，并停止播放。
   */
  reset: () => void;
  /**
   * 设置整体进度（0~1）。
   */
  setProgress: (progress: number) => void;
  /**
   * 跳到第 `index` 段片段的起点。
   */
  seekToSegment: (index: number) => void;
  /**
   * 是否正在播放。
   */
  isPlaying: boolean;
  /**
   * 当前整体进度（0~1）。
   */
  progress: number;
  /**
   * 当前方向：`1` 正向，`-1` 反向。
   */
  direction: number;
};

/**
 * {@link useMotionOrchestrator} 需要的最小控制器接口。
 *
 * @public
 */
export type MotionController = {
  /**
   * 开始或继续播放。
   */
  play: () => MotionPlayHandle;
  /**
   * 暂停播放。
   */
  pause: () => void;
  /**
   * 重置到起始状态，并停止播放。
   */
  reset: () => void;
  /**
   * 设置整体进度（0~1）。
   */
  setProgress: (progress: number) => void;
};

/**
 * {@link useTimeline} 的参数。
 */
export type UseTimelineOptions = {
  /**
   * 总时长（ms）。
   */
  duration: number;
  /**
   * 起播延迟（ms）。
   */
  delay?: number;
  /**
   * 是否自动播放。
   */
  autoPlay?: boolean;
  /**
   * 循环次数；`'infinite'` 表示无限循环。
   */
  loop?: boolean | number | 'infinite';
  /**
   * 是否往返播放（0->1->0）。
   */
  yoyo?: boolean;
};

/**
 * {@link useTimeline} 的控制器。
 */
export type TimelineController = {
  /**
   * 开始或继续播放。
   */
  play: () => void;
  /**
   * 暂停播放。
   */
  pause: () => void;
  /**
   * 重置到起始状态，并停止播放。
   */
  reset: () => void;
  /**
   * 跳转到指定进度（0~1），不会自动播放。
   */
  seekTo: (progress: number) => void;
  /**
   * 是否正在播放。
   */
  isPlaying: boolean;
  /**
   * 当前进度（0~1）。
   */
  progress: number;
  /**
   * 当前方向：`1` 正向，`-1` 反向（yoyo 时会切换）。
   */
  direction: number;
};
