import type { MathValidator, MathValidatorResult } from '../validatorRegistry';
import {
  addRationals,
  divideRationals,
  formatRational,
  multiplyRationals,
  negateRational,
  parseRational,
  subtractRationals,
  type Rational,
} from '../rational';

function record(args: unknown): Record<string, unknown> {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) {
    throw new TypeError('Algebra validator arguments must be an object.');
  }
  return args as Record<string, unknown>;
}

function value(args: Record<string, unknown>, key: string): Rational {
  const found = args[key];
  if (typeof found !== 'string' && typeof found !== 'number' && typeof found !== 'bigint') {
    throw new TypeError(`Algebra argument ${key} must be a rational value.`);
  }
  return parseRational(found);
}

function spr(answer: Rational): MathValidatorResult {
  return { format: 'spr', acceptedAnswers: [formatRational(answer)] };
}

const solveLinearEquation: MathValidator = (input) => {
  const args = record(input);
  const coefficient = value(args, 'a');
  if (coefficient.numerator === 0n) throw new RangeError('Linear coefficient a cannot be zero.');
  return spr(divideRationals(negateRational(value(args, 'b')), coefficient));
};

const solveLinearSystemForX: MathValidator = (input) => {
  const args = record(input);
  const a = value(args, 'a');
  const b = value(args, 'b');
  const c = value(args, 'c');
  const d = value(args, 'd');
  const e = value(args, 'e');
  const f = value(args, 'f');
  const determinant = subtractRationals(multiplyRationals(a, e), multiplyRationals(b, d));
  if (determinant.numerator === 0n) throw new RangeError('The linear system must have a unique solution.');
  const numerator = subtractRationals(multiplyRationals(c, e), multiplyRationals(b, f));
  return spr(divideRationals(numerator, determinant));
};

export const ALGEBRA_VALIDATORS: Readonly<Record<string, MathValidator>> = Object.freeze({
  'algebra.linear-equation': solveLinearEquation,
  'algebra.linear-system': solveLinearSystemForX,
});
