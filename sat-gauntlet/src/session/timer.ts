function assertTimestamp(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be a finite, nonnegative timestamp`);
  }
}

/** Return the ceiling of the remaining seconds, clamped to zero after the deadline. */
export function remainingSeconds(deadlineMs: number, nowMs: number): number {
  assertTimestamp(deadlineMs, 'deadlineMs');
  assertTimestamp(nowMs, 'nowMs');
  return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1_000));
}
