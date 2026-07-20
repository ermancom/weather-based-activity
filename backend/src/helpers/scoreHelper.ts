export const clamp = (value: number, min = 0, max = 100): number =>
  Math.min(max, Math.max(min, value));