/** Convert a computed numeric result to its simplest nearby rational form. */
export function formatNumericAnswer(value: number): string {
  if (!Number.isFinite(value)) throw new RangeError('Answer must be finite.');
  const sign = value < 0 ? -1 : 1;
  const target = Math.abs(value);
  let x = target;
  let h0 = 0, h1 = 1, k0 = 1, k1 = 0;
  for (let i = 0; i < 32; i += 1) {
    const a = Math.floor(x);
    const h2 = a * h1 + h0, k2 = a * k1 + k0;
    if (k2 > 1_000_000) break;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    if (Math.abs(h1 / k1 - target) <= 1e-10) break;
    const remainder = x - a;
    if (remainder < 1e-12) break;
    x = 1 / remainder;
  }
  return k1 === 1 ? String(sign * h1) : `${sign * h1}/${k1}`;
}
