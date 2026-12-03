import type { ChoiceLetter } from '../../../domain/types';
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

type Args = Record<string, unknown>;
const LETTERS: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];

function record(input: unknown): Args {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new TypeError('Exam 11 validator arguments must be an object.');
  }
  return input as Args;
}

function rationalArg(args: Args, name: string): Rational {
  const input = args[name];
  if (typeof input !== 'string' && typeof input !== 'number' && typeof input !== 'bigint') {
    throw new TypeError(`Exam 11 argument ${name} must be rational.`);
  }
  return parseRational(input);
}

function optionalRationalArg(args: Args, name: string, fallback: string): Rational {
  return Object.prototype.hasOwnProperty.call(args, name) ? rationalArg(args, name) : parseRational(fallback);
}

function integerArg(args: Args, name: string): bigint {
  const value = rationalArg(args, name);
  if (value.denominator !== 1n) throw new TypeError(`Exam 11 argument ${name} must be an integer.`);
  return value.numerator;
}

function optionMatch(answer: Rational, options: unknown): ChoiceLetter {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError('Exam 11 MC validator requires four numeric optionValues.');
  }
  const values = options as Record<string, unknown>;
  const matches = LETTERS.filter((letter) => {
    const value = values[letter];
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'bigint') return false;
    return compareRationals(parseRational(value), answer) === 0;
  });
  if (matches.length !== 1) throw new RangeError('Exam 11 answer must match exactly one numeric option value.');
  return matches[0]!;
}

function result(answer: Rational, args: Args): MathValidatorResult {
  if (Object.prototype.hasOwnProperty.call(args, 'optionValues')) {
    return { format: 'mc', correctAnswer: optionMatch(answer, args.optionValues) };
  }
  return { format: 'spr', acceptedAnswers: [formatRational(answer)] };
}

function powRational(base: Rational, exponent: bigint): Rational {
  if (exponent < 0n || exponent > 100n) throw new RangeError('Exam 11 exponent must be between 0 and 100.');
  let result = parseRational(1);
  for (let index = 0n; index < exponent; index += 1n) result = multiplyRationals(result, base);
  return result;
}

const solveSystemForX: MathValidator = (input) => {
  const args = record(input);
  const a = rationalArg(args, 'a');
  const b = rationalArg(args, 'b');
  const c = rationalArg(args, 'c');
  const d = rationalArg(args, 'd');
  const e = rationalArg(args, 'e');
  const f = rationalArg(args, 'f');
  const determinant = subtractRationals(multiplyRationals(a, e), multiplyRationals(b, d));
  if (determinant.numerator === 0n) throw new RangeError('Exam 11 system must have a unique solution.');
  const xNumerator = subtractRationals(multiplyRationals(c, e), multiplyRationals(b, f));
  return result(divideRationals(xNumerator, determinant), args);
};

const balanceLinearExpressions: MathValidator = (input) => {
  const args = record(input);
  const leftSlope = rationalArg(args, 'leftSlope');
  const leftShift = rationalArg(args, 'leftShift');
  const leftConstant = rationalArg(args, 'leftConstant');
  const rightSlope = rationalArg(args, 'rightSlope');
  const rightShift = rationalArg(args, 'rightShift');
  const rightConstant = rationalArg(args, 'rightConstant');
  const slopeDifference = subtractRationals(leftSlope, rightSlope);
  if (slopeDifference.numerator === 0n) throw new RangeError('Exam 11 expressions must have different slopes.');
  const leftIntercept = addRationals(multiplyRationals(leftSlope, leftShift), leftConstant);
  const rightIntercept = addRationals(multiplyRationals(rightSlope, rightShift), rightConstant);
  const matchingInput = divideRationals(subtractRationals(rightIntercept, leftIntercept), slopeDifference);
  if (args.answerMode === 'common-value') {
    const commonValue = addRationals(
      multiplyRationals(leftSlope, addRationals(matchingInput, leftShift)),
      leftConstant,
    );
    return result(commonValue, args);
  }
  if (args.answerMode !== undefined && args.answerMode !== 'input') {
    throw new TypeError('Exam 11 balance-expression answer mode must be input or common-value.');
  }
  return result(matchingInput, args);
};

const inequalityBoundary: MathValidator = (input) => {
  const args = record(input);
  const coefficient = rationalArg(args, 'coefficient');
  if (coefficient.numerator === 0n) throw new RangeError('Exam 11 inequality coefficient cannot be zero.');
  const offset = rationalArg(args, 'offset');
  const bound = rationalArg(args, 'bound');
  const innerBoundary = subtractRationals(divideRationals(bound, coefficient), offset);
  const variableMultiplier = optionalRationalArg(args, 'variableMultiplier', '1');
  const variableOffset = optionalRationalArg(args, 'variableOffset', '0');
  if (variableMultiplier.numerator === 0n) throw new RangeError('Exam 11 variable transform cannot have zero scale.');
  const xBoundary = divideRationals(subtractRationals(innerBoundary, variableOffset), variableMultiplier);
  const answerMultiplier = optionalRationalArg(args, 'answerMultiplier', '1');
  const answerOffset = optionalRationalArg(args, 'answerOffset', '0');
  return result(addRationals(multiplyRationals(xBoundary, answerMultiplier), answerOffset), args);
};

const selectedQuadraticRoot: MathValidator = (input) => {
  const args = record(input);
  const a = rationalArg(args, 'a');
  const b = rationalArg(args, 'b');
  const c = rationalArg(args, 'c');
  const selection = args.selection;
  if (a.numerator === 0n) throw new RangeError('Exam 11 quadratic coefficient cannot be zero.');
  if (selection !== 'minimum' && selection !== 'maximum') {
    throw new TypeError('Exam 11 root selection must be minimum or maximum.');
  }
  const discriminant = subtractRationals(
    multiplyRationals(b, b),
    multiplyRationals(parseRational(4), multiplyRationals(a, c)),
  );
  const root = sqrtRationalExact(discriminant);
  if (!root) throw new RangeError('Exam 11 quadratic must have an exact rational square-root discriminant.');
  const denominator = multiplyRationals(parseRational(2), a);
  const center = divideRationals(negateRational(b), denominator);
  const offset = divideRationals(root, denominator);
  const first = addRationals(center, negateRational(offset));
  const second = addRationals(center, offset);
  const [minimum, maximum] = compareRationals(first, second) <= 0 ? [first, second] : [second, first];
  const selectedRoot = selection === 'minimum' ? minimum : maximum;
  const variableMultiplier = optionalRationalArg(args, 'variableMultiplier', '1');
  const variableOffset = optionalRationalArg(args, 'variableOffset', '0');
  if (variableMultiplier.numerator === 0n) throw new RangeError('Exam 11 variable transform cannot have zero scale.');
  const selectedInput = divideRationals(subtractRationals(selectedRoot, variableOffset), variableMultiplier);
  const answerMultiplier = optionalRationalArg(args, 'answerMultiplier', '1');
  const answerOffset = optionalRationalArg(args, 'answerOffset', '0');
  return result(addRationals(multiplyRationals(selectedInput, answerMultiplier), answerOffset), args);
};

const quadraticParameterForRepeatedRoot: MathValidator = (input) => {
  const args = record(input);
  const a = rationalArg(args, 'a');
  const b = rationalArg(args, 'b');
  const constantBase = rationalArg(args, 'constantBase');
  const parameterCoefficient = rationalArg(args, 'parameterCoefficient');
  if (a.numerator === 0n) throw new RangeError('Exam 11 parameterized quadratic must have a nonzero leading coefficient.');
  if (parameterCoefficient.numerator === 0n) throw new RangeError('Exam 11 parameter must affect the constant term.');
  const fourA = multiplyRationals(parseRational(4), a);
  const numerator = subtractRationals(
    multiplyRationals(b, b),
    multiplyRationals(fourA, constantBase),
  );
  const denominator = multiplyRationals(fourA, parameterCoefficient);
  return result(divideRationals(numerator, denominator), args);
};

const quadraticVertexCoordinate: MathValidator = (input) => {
  const args = record(input);
  const a = rationalArg(args, 'a');
  const b = rationalArg(args, 'b');
  const c = rationalArg(args, 'c');
  const coordinate = args.coordinate;
  if (a.numerator === 0n) throw new RangeError('Exam 11 vertex requires a nonzero quadratic coefficient.');
  if (coordinate !== 'x' && coordinate !== 'y') throw new TypeError('Exam 11 coordinate must be x or y.');
  const x = divideRationals(negateRational(b), multiplyRationals(parseRational(2), a));
  if (coordinate === 'x') {
    const multiplier = optionalRationalArg(args, 'outputMultiplier', '1');
    const offset = optionalRationalArg(args, 'outputOffset', '0');
    return result(addRationals(multiplyRationals(x, multiplier), offset), args);
  }
  const y = addRationals(
    addRationals(multiplyRationals(a, multiplyRationals(x, x)), multiplyRationals(b, x)),
    c,
  );
  const multiplier = optionalRationalArg(args, 'outputMultiplier', '1');
  const offset = optionalRationalArg(args, 'outputOffset', '0');
  return result(addRationals(multiplyRationals(y, multiplier), offset), args);
};

const evaluateComposition: MathValidator = (input) => {
  const args = record(input);
  const coefficients = args.coefficients;
  if (!Array.isArray(coefficients) || coefficients.length === 0) {
    throw new TypeError('Exam 11 composition coefficients must be a non-empty array.');
  }
  const x = rationalArg(args, 'x');
  const inner = addRationals(
    multiplyRationals(rationalArg(args, 'innerMultiplier'), x),
    rationalArg(args, 'innerOffset'),
  );
  const parsed = coefficients.map((coefficient) => {
    if (typeof coefficient !== 'string' && typeof coefficient !== 'number' && typeof coefficient !== 'bigint') {
      throw new TypeError('Exam 11 polynomial coefficients must be rational.');
    }
    return parseRational(coefficient);
  });
  let value = parsed[0]!;
  for (let index = 1; index < parsed.length; index += 1) {
    value = addRationals(multiplyRationals(value, inner), parsed[index]!);
  }
  const multiplier = optionalRationalArg(args, 'outputMultiplier', '1');
  const offset = optionalRationalArg(args, 'outputOffset', '0');
  return result(addRationals(multiplyRationals(value, multiplier), offset), args);
};

const weightedMean: MathValidator = (input) => {
  const args = record(input);
  const observations = args.values;
  const weights = args.weights;
  if (!Array.isArray(observations) || !Array.isArray(weights) || observations.length === 0 || observations.length !== weights.length) {
    throw new TypeError('Exam 11 weighted-mean arrays must be equal-length and non-empty.');
  }
  const products: Rational[] = [];
  const exactWeights: Rational[] = [];
  for (let index = 0; index < observations.length; index += 1) {
    const observation = observations[index];
    const weight = weights[index];
    if (
      (typeof observation !== 'string' && typeof observation !== 'number' && typeof observation !== 'bigint') ||
      (typeof weight !== 'string' && typeof weight !== 'number' && typeof weight !== 'bigint')
    ) throw new TypeError('Exam 11 weighted-mean entries must be rational.');
    products.push(multiplyRationals(parseRational(observation), parseRational(weight)));
    exactWeights.push(parseRational(weight));
  }
  const weightedTotal = products.reduce((sum, value) => addRationals(sum, value), parseRational(0));
  const weightTotal = exactWeights.reduce((sum, value) => addRationals(sum, value), parseRational(0));
  return result(divideRationals(weightedTotal, weightTotal), args);
};

const compoundPercentChange: MathValidator = (input) => {
  const args = record(input);
  const base = rationalArg(args, 'base');
  const rate = rationalArg(args, 'rate');
  const periods = integerArg(args, 'periods');
  const multiplier = addRationals(parseRational(1), rate);
  return result(multiplyRationals(base, powRational(multiplier, periods)), args);
};

const ratioPart: MathValidator = (input) => {
  const args = record(input);
  const total = rationalArg(args, 'total');
  const part = rationalArg(args, 'part');
  const parts = rationalArg(args, 'parts');
  return result(divideRationals(multiplyRationals(total, part), parts), args);
};

const similarFigureArea: MathValidator = (input) => {
  const args = record(input);
  const hasWidth = Object.prototype.hasOwnProperty.call(args, 'width');
  const hasHeight = Object.prototype.hasOwnProperty.call(args, 'height');
  if (hasWidth !== hasHeight) throw new TypeError('Exam 11 rectangle area requires both width and height.');
  const originalArea = hasWidth
    ? multiplyRationals(rationalArg(args, 'width'), rationalArg(args, 'height'))
    : rationalArg(args, 'originalArea');
  const scaleNumerator = rationalArg(args, 'scaleNumerator');
  const scaleDenominator = rationalArg(args, 'scaleDenominator');
  const scale = divideRationals(scaleNumerator, scaleDenominator);
  return result(multiplyRationals(originalArea, multiplyRationals(scale, scale)), args);
};

const triangleAreaFromAltitude: MathValidator = (input) => {
  const args = record(input);
  const base = rationalArg(args, 'base');
  let height: Rational;
  if (Object.prototype.hasOwnProperty.call(args, 'hypotenuseSquared')) {
    const heightSquared = subtractRationals(
      rationalArg(args, 'hypotenuseSquared'),
      multiplyRationals(base, base),
    );
    const exactHeight = sqrtRationalExact(heightSquared);
    if (!exactHeight) throw new RangeError('Exam 11 right-triangle height must be an exact rational length.');
    height = exactHeight;
  } else {
    height = rationalArg(args, 'height');
  }
  return result(divideRationals(multiplyRationals(base, height), parseRational(2)), args);
};

const rectangleAreaFromPerimeterAndDifference: MathValidator = (input) => {
  const args = record(input);
  const perimeter = rationalArg(args, 'perimeter');
  const difference = rationalArg(args, 'lengthDifference');
  const semiperimeter = divideRationals(perimeter, parseRational(2));
  if (
    compareRationals(perimeter, parseRational(0)) <= 0 ||
    compareRationals(difference, parseRational(0)) < 0 ||
    compareRationals(semiperimeter, difference) <= 0
  ) throw new RangeError('Exam 11 rectangle dimensions must be positive.');
  const width = divideRationals(subtractRationals(semiperimeter, difference), parseRational(2));
  const length = divideRationals(addRationals(semiperimeter, difference), parseRational(2));
  return result(multiplyRationals(width, length), args);
};

const linearScaleFromSimilarAreas: MathValidator = (input) => {
  const args = record(input);
  const largerArea = rationalArg(args, 'largerArea');
  const smallerArea = rationalArg(args, 'smallerArea');
  if (
    compareRationals(smallerArea, parseRational(0)) <= 0 ||
    compareRationals(largerArea, smallerArea) <= 0
  ) throw new RangeError('Exam 11 similar areas must be positive and the larger area must be greater.');
  const areaRatio = divideRationals(largerArea, smallerArea);
  const linearScale = sqrtRationalExact(areaRatio);
  if (!linearScale) throw new RangeError('Exam 11 similar-area ratio must have an exact rational square root.');
  return result(linearScale, args);
};

const coordinateDistance: MathValidator = (input) => {
  const args = record(input);
  const dx = subtractRationals(rationalArg(args, 'x2'), rationalArg(args, 'x1'));
  const dy = subtractRationals(rationalArg(args, 'y2'), rationalArg(args, 'y1'));
  const square = addRationals(multiplyRationals(dx, dx), multiplyRationals(dy, dy));
  const distance = sqrtRationalExact(square);
  if (!distance) throw new RangeError('Exam 11 coordinate distance must be an exact rational length.');
  return result(distance, args);
};

export const EXAM_11_MATH_VALIDATORS: Readonly<Record<string, MathValidator>> = Object.freeze({
  'exam11.algebra.system-x': solveSystemForX,
  'exam11.algebra.balance-expressions': balanceLinearExpressions,
  'exam11.algebra.inequality-boundary': inequalityBoundary,
  'exam11.advanced-math.quadratic-root': selectedQuadraticRoot,
  'exam11.advanced-math.quadratic-parameter': quadraticParameterForRepeatedRoot,
  'exam11.advanced-math.vertex-coordinate': quadraticVertexCoordinate,
  'exam11.advanced-math.polynomial-composition': evaluateComposition,
  'exam11.problem-solving-and-data-analysis.weighted-mean': weightedMean,
  'exam11.problem-solving-and-data-analysis.compound-percent-change': compoundPercentChange,
  'exam11.problem-solving-and-data-analysis.ratio-part': ratioPart,
  'exam11.geometry-and-trigonometry.similar-area': similarFigureArea,
  'exam11.geometry-and-trigonometry.rectangle-area': rectangleAreaFromPerimeterAndDifference,
  'exam11.geometry-and-trigonometry.linear-scale-from-areas': linearScaleFromSimilarAreas,
  'exam11.geometry-and-trigonometry.triangle-area': triangleAreaFromAltitude,
  'exam11.geometry-and-trigonometry.coordinate-distance': coordinateDistance,
});
