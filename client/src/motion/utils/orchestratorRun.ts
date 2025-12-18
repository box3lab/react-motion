import type { MotionPlayHandle } from '../types';

type ResolveFn = (value: {
  reason: 'finished' | 'cancelled' | 'reset';
}) => void;

export type OrchestratorRunHandle = MotionPlayHandle & { token: number };

export type RunState = {
  token: number;
  resolve: ResolveFn | null;
  settled: boolean;
  timeouts: ReturnType<typeof setTimeout>[];
  childHandles: MotionPlayHandle[];
};

export function isActiveRun(
  runRef: { current: RunState | null },
  token: number
) {
  const r = runRef.current;
  return !!r && r.token === token && !r.settled;
}

export function resolveRun(
  runRef: { current: RunState | null },
  reason: 'finished' | 'cancelled' | 'reset'
) {
  const r = runRef.current;
  if (!r || r.settled || !r.resolve) {
    return;
  }
  r.settled = true;
  r.resolve({ reason });
}

export function cancelRun(
  runRef: { current: RunState | null },
  reason: 'cancelled' | 'reset' = 'cancelled'
) {
  const r = runRef.current;
  if (!r || r.settled) {
    return;
  }
  r.timeouts.forEach((id) => clearTimeout(id));
  r.timeouts = [];
  r.childHandles.forEach((h) => h.cancel());
  r.childHandles = [];
  resolveRun(runRef, reason);
}

export function newRunHandle(
  runRef: { current: RunState | null },
  runTokenRef: { current: number }
): OrchestratorRunHandle {
  cancelRun(runRef, 'cancelled');

  const token = ++runTokenRef.current;
  let resolve: ResolveFn | null = null;
  const finished = new Promise<{ reason: 'finished' | 'cancelled' | 'reset' }>(
    (r) => {
      resolve = r;
    }
  );

  runRef.current = {
    token,
    resolve,
    settled: false,
    timeouts: [],
    childHandles: [],
  };

  return {
    token,
    cancel: () => {
      const { current } = runRef;
      if (!current || current.token !== token) {
        return;
      }
      cancelRun(runRef, 'cancelled');
    },
    finished,
  };
}
