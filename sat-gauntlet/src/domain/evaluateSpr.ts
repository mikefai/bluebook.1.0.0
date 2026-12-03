interface Rational {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

export interface SprEvaluation {
  readonly correct: boolean;
}

const FRACTION = /^([+-]?)(\d+)\/(\d+)$/u;
const DECIMAL = /^([+-]?)(?:(\d+)(?:\.(\d+))?|\.(\d+))$/u;
const DECIMAL_WITH_PRECISION = /^[+-]?(?:(?:\d+)\.(\d+)|\.(\d+))$/u;

function greatestCommonDivisor(left: bigint, right: bigint): bigint {
  let a = left < 0n ? -left : left;
  let b = right < 0n ? -right : right;

  while (b !== 0n) {
    [a, b] = [b, a % b];
  }

  return a;
}

function rational(numerator: bigint, denominator: bigint): Rational | undefined {
  if (denominator === 0n) return undefined;
  const sign = denominator < 0n ? -1n : 1n;
  const positiveDenominator = denominator * sign;
  const signedNumerator = numerator * sign;
  const divisor = greatestCommonDivisor(signedNumerator, positiveDenominator);

  return {
    numerator: signedNumerator / divisor,
    denominator: positiveDenominator / divisor,
  };
}

function parseRational(value: string): Rational | undefined {
  const normalized = value.trim();
  if (!normalized) return undefined;

  const fractionMatch = FRACTION.exec(normalized);
  if (fractionMatch) {
    const sign = fractionMatch[1] === '-' ? -1n : 1n;
    const numerator = BigInt(fractionMatch[2]!) * sign;
    const denominator = BigInt(fractionMatch[3]!);
    return rational(numerator, denominator);
  }

  const decimalMatch = DECIMAL.exec(normalized);
  if (!decimalMatch) return undefined;

  const sign = decimalMatch[1] === '-' ? -1n : 1n;
  const wholeDigits = decimalMatch[2] ?? '0';
  const fractionalDigits = decimalMatch[3] ?? decimalMatch[4] ?? '';
  const numerator = BigInt(`${wholeDigits}${fractionalDigits}`) * sign;
  const denominator = 10n ** BigInt(fractionalDigits.length);
  return rational(numerator, denominator);
}

function areEqual(left: Rational, right: Rational): boolean {
  return left.numerator === right.numerator && left.denominator === right.denominator;
}

function hasNonTerminatingDecimalExpansion(value: Rational): boolean {
  let denominator = value.denominator;
  while (denominator % 2n === 0n) denominator /= 2n;
  while (denominator % 5n === 0n) denominator /= 5n;
  return denominator !== 1n;
}

function decimalPrecision(value: string): number | undefined {
  const match = DECIMAL_WITH_PRECISION.exec(value);
  if (!match) return undefined;
  return (match[1] ?? match[2] ?? '').length;
}

function roundedAtPrecision(value: Rational, precision: number): Rational {
  const scale = 10n ** BigInt(precision);
  const magnitude = value.numerator < 0n ? -value.numerator : value.numerator;
  const scaledMagnitude = magnitude * scale;
  let roundedMagnitude = scaledMagnitude / value.denominator;
  const remainder = scaledMagnitude % value.denominator;

  // Round a half away from zero using exact integer arithmetic.
  if (remainder * 2n >= value.denominator) roundedMagnitude += 1n;

  const roundedNumerator = value.numerator < 0n ? -roundedMagnitude : roundedMagnitude;
  return rational(roundedNumerator, scale)!;
}

function matchesAcceptedValue(inputText: string, input: Rational, accepted: Rational): boolean {
  if (areEqual(input, accepted)) return true;
  if (!hasNonTerminatingDecimalExpansion(accepted)) return false;

  const precision = decimalPrecision(inputText);
  if (precision !== 3 && precision !== 4) return false;
  return areEqual(input, roundedAtPrecision(accepted, precision));
}

export function evaluateSpr(input: string, acceptedAnswers: readonly string[]): SprEvaluation {
  const inputText = typeof input === 'string' ? input.trim() : '';
  const parsedInput = parseRational(inputText);
  if (!parsedInput || !Array.isArray(acceptedAnswers)) return { correct: false };

  for (const acceptedAnswer of acceptedAnswers) {
    if (typeof acceptedAnswer !== 'string') continue;
    const parsedAccepted = parseRational(acceptedAnswer);
    if (parsedAccepted && matchesAcceptedValue(inputText, parsedInput, parsedAccepted)) {
      return { correct: true };
    }
  }

  return { correct: false };
}
