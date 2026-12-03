import type { MathValidator, MathValidatorResult } from '../validatorRegistry';
import {
  addRationals,
  divideRationals,
  formatRational,
  multiplyRationals,
  parseRational,
  type Rational,
} from '../rational';

function record(args: unknown): Record<string, unknown> {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) {
    throw new TypeError('Data Analysis validator arguments must be an object.');
  }
  return args as Record<string, unknown>;
}

function value(args: Record<string, unknown>, key: string): Rational {
  const found = args[key];
  if (typeof found !== 'string' && typeof found !== 'number' && typeof found !== 'bigint') {
    throw new TypeError(`Data Analysis argument ${key} must be a rational value.`);
  }
  return parseRational(found);
}

function spr(answer: Rational): MathValidatorResult {
  return { format: 'spr', acceptedAnswers: [formatRational(answer)] };
}

const simplifyRatio: MathValidator = (input) => {
  const args = record(input);
  return spr(divideRationals(value(args, 'numerator'), value(args, 'denominator')));
};

const weightedMean: MathValidator = (input) => {
  const args = record(input);
  const values = args.values;
  const weights = args.weights;
  if (!Array.isArray(values) || !Array.isArray(weights) || values.length === 0 || values.length !== weights.length) {
    throw new TypeError('Weighted mean values and weights must be equal-length non-empty arrays.');
  }

  let weightedTotal = parseRational(0);
  let weightTotal = parseRational(0);
  for (let index = 0; index < values.length; index += 1) {
    const observation = values[index];
    const weight = weights[index];
    if (
      (typeof observation !== 'string' && typeof observation !== 'number' && typeof observation !== 'bigint') ||
      (typeof weight !== 'string' && typeof weight !== 'number' && typeof weight !== 'bigint')
    ) throw new TypeError('Weighted mean entries must be rational values.');
    const exactWeight = parseRational(weight);
    weightedTotal = addRationals(weightedTotal, multiplyRationals(parseRational(observation), exactWeight));
    weightTotal = addRationals(weightTotal, exactWeight);
  }
  return spr(divideRationals(weightedTotal, weightTotal));
};

export const DATA_ANALYSIS_VALIDATORS: Readonly<Record<string, MathValidator>> = Object.freeze({
  'data-analysis.simplify-ratio': simplifyRatio,
  'data-analysis.weighted-mean': weightedMean,
});
