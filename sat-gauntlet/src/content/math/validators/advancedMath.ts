import type { MathValidator, MathValidatorResult } from '../validatorRegistry';
import {
  addRationals,
  compareRationals,
  divideRationals,
  formatRational,
  multiplyRationals,
  negateRational,
  parseRational,
  sqrtRationalExact,
  subtractRationals,
  type Rational,
} from '../rational';

function record(args: unknown): Record<string, unknown> {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) {
    throw new TypeError('Advanced Math validator arguments must be an object.');
  }
  return args as Record<string, unknown>;
}

function value(args: Record<string, unknown>, key: string): Rational {
  const found = args[key];
  if (typeof found !== 'string' && typeof found !== 'number' && typeof found !== 'bigint') {
    throw new TypeError(`Advanced Math argument ${key} must be a rational value.`);
  }
  return parseRational(found);
}

function spr(answer: Rational): MathValidatorResult {
  return { format: 'spr', acceptedAnswers: [formatRational(answer)] };
}

const selectedQuadraticRoot: MathValidator = (input) => {
  const args = record(input);
  const a = value(args, 'a');
  const b = value(args, 'b');
  const c = value(args, 'c');
  const selection = args.selection;
  if (a.numerator === 0n) throw new RangeError('Quadratic coefficient a cannot be zero.');
  if (selection !== 'minimum' && selection !== 'maximum') {
    throw new TypeError('Quadratic root selection must be minimum or maximum.');
  }
  const four = parseRational(4);
  const discriminant = subtractRationals(
    multiplyRationals(b, b),
    multiplyRationals(four, multiplyRationals(a, c)),
  );
  const root = sqrtRationalExact(discriminant);
  if (!root) throw new RangeError('The quadratic discriminant must have an exact rational square root.');
  const denominator = multiplyRationals(parseRational(2), a);
  const center = divideRationals(negateRational(b), denominator);
  const offset = divideRationals(root, denominator);
  const firstRoot = addRationals(center, negateRational(offset));
  const secondRoot = addRationals(center, offset);
  const [minimum, maximum] = compareRationals(firstRoot, secondRoot) <= 0
    ? [firstRoot, secondRoot]
    : [secondRoot, firstRoot];
  return spr(selection === 'minimum' ? minimum : maximum);
};

const evaluatePolynomial: MathValidator = (input) => {
  const args = record(input);
  const coefficients = args.coefficients;
  if (!Array.isArray(coefficients) || coefficients.length === 0) {
    throw new TypeError('Polynomial coefficients must be a non-empty array.');
  }
  const x = value(args, 'x');
  let result = parseRational(0);
  for (let index = coefficients.length - 1; index >= 0; index -= 1) {
    const coefficient = coefficients[index];
    if (typeof coefficient !== 'string' && typeof coefficient !== 'number' && typeof coefficient !== 'bigint') {
      throw new TypeError('Every polynomial coefficient must be a rational value.');
    }
    result = addRationals(multiplyRationals(result, x), parseRational(coefficient));
  }
  return spr(result);
};

export const ADVANCED_MATH_VALIDATORS: Readonly<Record<string, MathValidator>> = Object.freeze({
  'advanced-math.quadratic-roots': selectedQuadraticRoot,
  'advanced-math.polynomial-value': evaluatePolynomial,
});
