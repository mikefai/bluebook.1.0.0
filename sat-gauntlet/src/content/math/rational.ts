export interface Rational {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

export type RationalInput = string | number | bigint;

function gcd(left: bigint, right: bigint): bigint {
  let a = left < 0n ? -left : left;
  let b = right < 0n ? -right : right;
  while (b !== 0n) [a, b] = [b, a % b];
  return a === 0n ? 1n : a;
}

export function rational(numerator: bigint, denominator = 1n): Rational {
  if (denominator === 0n) throw new RangeError('A rational denominator cannot be zero.');
  const sign = denominator < 0n ? -1n : 1n;
  const divisor = gcd(numerator, denominator);
  return Object.freeze({
    numerator: (numerator / divisor) * sign,
    denominator: (denominator / divisor) * sign,
  });
}

/** Parse decimal and fraction notation directly into BigInt-backed exact values. */
export function parseRational(input: RationalInput): Rational {
  const text = typeof input === 'bigint' ? input.toString() : String(input).trim();
  const fraction = /^([+-]?\d+)\s*\/\s*([+-]?\d+)$/u.exec(text);
  if (fraction) return rational(BigInt(fraction[1]!), BigInt(fraction[2]!));

  const decimal = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))$/u.exec(text);
  if (!decimal) throw new TypeError(`Invalid rational value: ${text}`);
  const sign = decimal[1] === '-' ? -1n : 1n;
  const whole = decimal[2] ?? '0';
  const fractionDigits = decimal[3] ?? decimal[4] ?? '';
  const denominator = 10n ** BigInt(fractionDigits.length);
  const numerator = BigInt(`${whole}${fractionDigits}` || '0') * sign;
  return rational(numerator, denominator);
}

export function addRationals(left: Rational, right: Rational): Rational {
  return rational(
    left.numerator * right.denominator + right.numerator * left.denominator,
    left.denominator * right.denominator,
  );
}

export function subtractRationals(left: Rational, right: Rational): Rational {
  return rational(
    left.numerator * right.denominator - right.numerator * left.denominator,
    left.denominator * right.denominator,
  );
}

export function multiplyRationals(left: Rational, right: Rational): Rational {
  return rational(left.numerator * right.numerator, left.denominator * right.denominator);
}

export function divideRationals(left: Rational, right: Rational): Rational {
  if (right.numerator === 0n) throw new RangeError('Cannot divide by zero.');
  return rational(left.numerator * right.denominator, left.denominator * right.numerator);
}

export function negateRational(value: Rational): Rational {
  return rational(-value.numerator, value.denominator);
}

export function compareRationals(left: Rational, right: Rational): -1 | 0 | 1 {
  const difference = left.numerator * right.denominator - right.numerator * left.denominator;
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
}

function integerSquareRoot(value: bigint): bigint | undefined {
  if (value < 0n) return undefined;
  if (value < 2n) return value;
  let estimate = value;
  let next = (estimate + 1n) >> 1n;
  while (next < estimate) {
    estimate = next;
    next = (estimate + value / estimate) >> 1n;
  }
  return estimate * estimate === value ? estimate : undefined;
}

export function sqrtRationalExact(value: Rational): Rational | undefined {
  if (value.numerator < 0n) return undefined;
  const numerator = integerSquareRoot(value.numerator);
  const denominator = integerSquareRoot(value.denominator);
  if (numerator === undefined || denominator === undefined) return undefined;
  return rational(numerator, denominator);
}

export function formatRational(value: Rational): string {
  return value.denominator === 1n
    ? value.numerator.toString()
    : `${value.numerator}/${value.denominator}`;
}

export function canonicalRational(input: RationalInput): string {
  return formatRational(parseRational(input));
}
