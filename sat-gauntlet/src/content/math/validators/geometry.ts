import type { MathValidator, MathValidatorResult } from '../validatorRegistry';
import {
  divideRationals,
  formatRational,
  multiplyRationals,
  parseRational,
  type Rational,
} from '../rational';

function record(args: unknown): Record<string, unknown> {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) {
    throw new TypeError('Geometry validator arguments must be an object.');
  }
  return args as Record<string, unknown>;
}

function value(args: Record<string, unknown>, key: string): Rational {
  const found = args[key];
  if (typeof found !== 'string' && typeof found !== 'number' && typeof found !== 'bigint') {
    throw new TypeError(`Geometry argument ${key} must be a rational value.`);
  }
  return parseRational(found);
}

function spr(answer: Rational): MathValidatorResult {
  return { format: 'spr', acceptedAnswers: [formatRational(answer)] };
}

const rectangleArea: MathValidator = (input) => {
  const args = record(input);
  return spr(multiplyRationals(value(args, 'width'), value(args, 'height')));
};

const triangleArea: MathValidator = (input) => {
  const args = record(input);
  const product = multiplyRationals(value(args, 'base'), value(args, 'height'));
  return spr(divideRationals(product, parseRational(2)));
};

export const GEOMETRY_VALIDATORS: Readonly<Record<string, MathValidator>> = Object.freeze({
  'geometry.rectangle-area': rectangleArea,
  'geometry.triangle-area': triangleArea,
});
