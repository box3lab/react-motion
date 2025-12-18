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

export function deepLerp<T>(from: T, to: T, t: number): T {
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

export function normalizeForUpdate<T>(value: T): T {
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

export function canonicalizeForStyle<T>(value: T): T {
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
