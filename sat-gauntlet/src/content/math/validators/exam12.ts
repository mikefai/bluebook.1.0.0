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
const zero = () => parseRational(0);
const two = () => parseRational(2);

function record(input: unknown): Args {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new TypeError('Exam 12 validator arguments must be an object.');
  }
  return input as Args;
}

function rationalArg(args: Args, name: string): Rational {
  const value = args[name];
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'bigint') {
    throw new TypeError(`Exam 12 argument ${name} must be rational.`);
  }
  return parseRational(value);
}

function rationalArray(args: Args, name: string): Rational[] {
  const values = args[name];
  if (!Array.isArray(values) || values.length === 0) throw new TypeError(`Exam 12 argument ${name} must be a non-empty rational array.`);
  return values.map((value) => {
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'bigint') {
      throw new TypeError(`Exam 12 array ${name} contains a non-rational value.`);
    }
    return parseRational(value);
  });
}

function optionMatch(answer: Rational, options: unknown): ChoiceLetter {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError('Exam 12 MC validator requires optionValues.');
  }
  const values = options as Record<string, unknown>;
  const matches = LETTERS.filter((letter) => {
    const value = values[letter];
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'bigint') return false;
    return compareRationals(parseRational(value), answer) === 0;
  });
  if (matches.length !== 1) throw new RangeError('Exam 12 derived result must match exactly one numeric choice.');
  return matches[0]!;
}

function result(answer: Rational, args: Args): MathValidatorResult {
  return Object.prototype.hasOwnProperty.call(args, 'optionValues')
    ? { format: 'mc', correctAnswer: optionMatch(answer, args.optionValues) }
    : { format: 'spr', acceptedAnswers: [formatRational(answer)] };
}

function add(left: Rational, right: Rational): Rational { return addRationals(left, right); }
function sub(left: Rational, right: Rational): Rational { return subtractRationals(left, right); }
function mul(left: Rational, right: Rational): Rational { return multiplyRationals(left, right); }
function div(left: Rational, right: Rational): Rational { return divideRationals(left, right); }
function sum(values: readonly Rational[]): Rational { return values.reduce(add, zero()); }
function absolute(value: Rational): Rational { return value.numerator < 0n ? negateRational(value) : value; }
function unique(values: readonly Rational[]): Rational[] {
  return values.filter((value, index) => values.findIndex((candidate) => compareRationals(candidate, value) === 0) === index);
}

function quadraticRoots(a: Rational, b: Rational, c: Rational): Rational[] {
  if (a.numerator === 0n) throw new RangeError('Exam 12 quadratic must have a nonzero leading coefficient.');
  const discriminant = sub(mul(b, b), mul(parseRational(4), mul(a, c)));
  const root = sqrtRationalExact(discriminant);
  if (!root) throw new RangeError('Exam 12 quadratic must have exact rational roots.');
  const denominator = mul(two(), a);
  return unique([div(add(negateRational(b), root), denominator), div(sub(negateRational(b), root), denominator)]);
}

function affine(value: Rational, multiplier: Rational, offset: Rational): Rational {
  if (multiplier.numerator === 0n) throw new RangeError('Exam 12 affine scale cannot be zero.');
  return div(sub(value, offset), multiplier);
}

const systemCombo: MathValidator = (input) => {
  const a = record(input);
  const determinant = sub(mul(rationalArg(a, 'a'), rationalArg(a, 'e')), mul(rationalArg(a, 'b'), rationalArg(a, 'd')));
  if (determinant.numerator === 0n) throw new RangeError('Exam 12 linear system must have a unique solution.');
  const x = div(sub(mul(rationalArg(a, 'c'), rationalArg(a, 'e')), mul(rationalArg(a, 'b'), rationalArg(a, 'f'))), determinant);
  const y = div(sub(mul(rationalArg(a, 'a'), rationalArg(a, 'f')), mul(rationalArg(a, 'c'), rationalArg(a, 'd'))), determinant);
  const answer = add(add(mul(rationalArg(a, 'xMultiplier'), x), mul(rationalArg(a, 'yMultiplier'), y)), rationalArg(a, 'outputOffset'));
  return result(answer, a);
};

const transformedQuadraticSum: MathValidator = (input) => {
  const a = record(input);
  const roots = quadraticRoots(rationalArg(a, 'a'), rationalArg(a, 'b'), rationalArg(a, 'c'));
  const multiplier = rationalArg(a, 'variableMultiplier');
  const offset = rationalArg(a, 'variableOffset');
  const transformed = roots.map((root) => affine(root, multiplier, offset));
  return result(sum(transformed), a);
};

const linearEquationTransform: MathValidator = (input) => {
  const a = record(input);
  const leftM = rationalArg(a, 'leftMultiplier');
  const leftC = rationalArg(a, 'leftConstant');
  const rightM = rationalArg(a, 'rightMultiplier');
  const rightC = rationalArg(a, 'rightConstant');
  const x = div(sub(rightC, leftC), sub(leftM, rightM));
  return result(add(mul(rationalArg(a, 'outputMultiplier'), x), rationalArg(a, 'outputOffset')), a);
};

const rationalDomainAndEvaluation: MathValidator = (input) => {
  const a = record(input);
  const nA = rationalArg(a, 'numeratorA');
  const nB = rationalArg(a, 'numeratorB');
  const nC = rationalArg(a, 'numeratorC');
  const dA = rationalArg(a, 'denominatorA');
  const dB = rationalArg(a, 'denominatorB');
  const dC = rationalArg(a, 'denominatorC');
  const roots = quadraticRoots(dA, dB, dC);
  const x = rationalArg(a, 'evaluationInput');
  if (roots.some((root) => compareRationals(x, root) === 0)) throw new RangeError('Exam 12 evaluation input is outside the rational function domain.');
  const numerator = add(add(mul(nA, mul(x, x)), mul(nB, x)), nC);
  const denominator = add(add(mul(dA, mul(x, x)), mul(dB, x)), dC);
  return result(add(sum(roots), div(numerator, denominator)), a);
};

const stagedScaleInverse: MathValidator = (input) => {
  const a = record(input);
  const multiplier = rationalArray(a, 'multipliers').reduce(mul, parseRational(1));
  return result(div(sub(rationalArg(a, 'finalValue'), rationalArg(a, 'addedValue')), multiplier), a);
};

const linearTwoConstraintPrice: MathValidator = (input) => {
  const a = record(input);
  const firstWeight = rationalArg(a, 'firstWeight');
  const secondWeight = rationalArg(a, 'secondWeight');
  const weightSpan = sub(secondWeight, firstWeight);
  if (weightSpan.numerator === 0n) throw new RangeError('Exam 12 two-quote fee model requires distinct weights.');
  const firstQuote = rationalArg(a, 'firstQuote');
  const rate = div(sub(rationalArg(a, 'secondQuote'), firstQuote), weightSpan);
  const fixedCharge = sub(firstQuote, mul(rate, firstWeight));
  const targetFee = add(fixedCharge, mul(rate, rationalArg(a, 'targetWeight')));
  return result(
    sub(mul(targetFee, rationalArg(a, 'surchargeMultiplier')), rationalArg(a, 'fixedCredit')),
    a,
  );
};

const conditionalProbability: MathValidator = (input) => {
  const a = record(input);
  const desiredPassed = mul(
    rationalArg(a, 'desiredAndCondition'),
    div(rationalArg(a, 'desiredPassNumerator'), rationalArg(a, 'desiredPassDenominator')),
  );
  const otherPassed = mul(
    rationalArg(a, 'otherConditionCount'),
    div(rationalArg(a, 'otherPassNumerator'), rationalArg(a, 'otherPassDenominator')),
  );
  return result(div(desiredPassed, add(desiredPassed, otherPassed)), a);
};

const exponentialTime: MathValidator = (input) => {
  const a = record(input);
  const base = rationalArg(a, 'initialValue');
  const numerator = rationalArg(a, 'decayNumerator');
  const denominator = rationalArg(a, 'decayDenominator');
  const target = rationalArg(a, 'targetValue');
  const period = rationalArg(a, 'period');
  for (let elapsed = 0; elapsed <= 1000; elapsed += 1) {
    const cycles = parseRational(elapsed);
    const scaled = mul(base, (() => {
      let value = parseRational(1);
      for (let i = 0; i < elapsed; i += 1) value = mul(value, div(numerator, denominator));
      return value;
    })());
    if (compareRationals(scaled, target) === 0) return result(mul(cycles, period), a);
  }
  throw new RangeError('Exam 12 exponential target is not reached in the supported exact interval.');
};

const nestedInequalityBoundary: MathValidator = (input) => {
  const a = record(input);
  const inner = div(sub(rationalArg(a, 'bound'), rationalArg(a, 'innerOffset')), rationalArg(a, 'coefficient'));
  const x = affine(inner, rationalArg(a, 'variableMultiplier'), rationalArg(a, 'variableOffset'));
  return result(add(mul(rationalArg(a, 'answerMultiplier'), x), rationalArg(a, 'answerOffset')), a);
};

const radicalEquationTransform: MathValidator = (input) => {
  const a = record(input);
  const coefficient = rationalArg(a, 'radicandMultiplier');
  const constant = rationalArg(a, 'radicandOffset');
  const rhsOffset = rationalArg(a, 'rhsOffset');
  const roots = quadraticRoots(parseRational(1), sub(mul(two(), rhsOffset), coefficient), sub(mul(rhsOffset, rhsOffset), constant));
  const valid = roots.filter((x) => {
    const rhs = add(x, rhsOffset);
    const radicand = add(mul(coefficient, x), constant);
    if (compareRationals(rhs, zero()) < 0 || compareRationals(radicand, zero()) < 0) return false;
    const square = mul(rhs, rhs);
    return compareRationals(square, radicand) === 0;
  });
  if (valid.length !== 1) throw new RangeError('Exam 12 radical equation must have exactly one valid real solution.');
  if (Object.prototype.hasOwnProperty.call(a, 'answerQuadraticA')) {
    const x = valid[0]!;
    const quadratic = mul(rationalArg(a, 'answerQuadraticA'), mul(x, x));
    const linear = mul(rationalArg(a, 'answerLinearB'), x);
    const constant = Object.prototype.hasOwnProperty.call(a, 'answerConstant') ? rationalArg(a, 'answerConstant') : zero();
    return result(add(add(quadratic, linear), constant), a);
  }
  return result(add(mul(rationalArg(a, 'answerMultiplier'), valid[0]!), rationalArg(a, 'answerOffset')), a);
};

const linearBalance: MathValidator = (input) => {
  const a = record(input);
  const x = div(sub(rationalArg(a, 'rightConstant'), rationalArg(a, 'leftConstant')), sub(rationalArg(a, 'leftMultiplier'), rationalArg(a, 'rightMultiplier')));
  const answerMultiplier = Object.prototype.hasOwnProperty.call(a, 'answerMultiplier') ? rationalArg(a, 'answerMultiplier') : parseRational(1);
  const answerOffset = Object.prototype.hasOwnProperty.call(a, 'answerOffset') ? rationalArg(a, 'answerOffset') : zero();
  return result(add(mul(answerMultiplier, x), answerOffset), a);
};

const twoDrawExpectedValue: MathValidator = (input) => {
  const a = record(input);
  const wanted = rationalArg(a, 'wantedCount');
  const other = rationalArg(a, 'otherCount');
  const total = add(wanted, other);
  const denominator = mul(total, sub(total, parseRational(1)));
  const pWW = div(mul(wanted, sub(wanted, parseRational(1))), denominator);
  const pWO = div(mul(parseRational(2), mul(wanted, other)), denominator);
  const pOO = div(mul(other, sub(other, parseRational(1))), denominator);
  const expectation = add(add(mul(pWW, rationalArg(a, 'payoutWW')), mul(pWO, rationalArg(a, 'payoutWO'))), mul(pOO, rationalArg(a, 'payoutOO')));
  return result(expectation, a);
};

const absoluteEquationRootSum: MathValidator = (input) => {
  const a = record(input);
  const slope = rationalArg(a, 'absoluteSlope');
  const offset = rationalArg(a, 'absoluteOffset');
  const rhsSlope = rationalArg(a, 'rhsSlope');
  const rhsOffset = rationalArg(a, 'rhsOffset');
  const candidates = [
    div(sub(rhsOffset, offset), sub(slope, rhsSlope)),
    div(sub(rhsOffset, negateRational(offset)), sub(negateRational(slope), rhsSlope)),
  ];
  const valid = candidates.filter((x, index) => {
    const inner = add(mul(slope, x), offset);
    const rhs = add(mul(rhsSlope, x), rhsOffset);
    return compareRationals(rhs, zero()) >= 0 && (index === 0 ? compareRationals(inner, zero()) >= 0 : compareRationals(inner, zero()) <= 0);
  });
  if (valid.length === 0) throw new RangeError('Exam 12 absolute-value equation has no valid solution.');
  return result(sum(valid), a);
};

const quadraticLevelTransformSum: MathValidator = (input) => {
  const a = record(input);
  const roots = quadraticRoots(parseRational(1), zero(), sub(rationalArg(a, 'constant'), rationalArg(a, 'target')));
  const xRoots = roots.map((root) => affine(root, rationalArg(a, 'variableMultiplier'), rationalArg(a, 'variableOffset')));
  return result(sum(xRoots), a);
};

const rightTriangleArea: MathValidator = (input) => {
  const a = record(input);
  const base = rationalArg(a, 'base');
  const hypotenuse = rationalArg(a, 'hypotenuse');
  const height = sqrtRationalExact(sub(mul(hypotenuse, hypotenuse), mul(base, base)));
  if (!height) throw new RangeError('Exam 12 triangle height must be an exact rational length.');
  return result(div(mul(base, height), two()), a);
};

const affineFunctionEvaluation: MathValidator = (input) => {
  const a = record(input);
  const slope = div(sub(rationalArg(a, 'y2'), rationalArg(a, 'y1')), sub(rationalArg(a, 'x2'), rationalArg(a, 'x1')));
  const intercept = sub(rationalArg(a, 'y1'), mul(slope, rationalArg(a, 'x1')));
  const sensorValue = add(mul(slope, rationalArg(a, 'targetX')), intercept);
  const outputMultiplier = Object.prototype.hasOwnProperty.call(a, 'outputMultiplier') ? rationalArg(a, 'outputMultiplier') : parseRational(1);
  const outputOffset = Object.prototype.hasOwnProperty.call(a, 'outputOffset') ? rationalArg(a, 'outputOffset') : zero();
  return result(add(mul(outputMultiplier, sensorValue), outputOffset), a);
};

const transformedDistanceSquared: MathValidator = (input) => {
  const a = record(input);
  const dx = sub(rationalArg(a, 'x2'), rationalArg(a, 'x1'));
  const dy = sub(rationalArg(a, 'y2'), rationalArg(a, 'y1'));
  const tx = add(mul(rationalArg(a, 'm11'), dx), mul(rationalArg(a, 'm12'), dy));
  const ty = add(mul(rationalArg(a, 'm21'), dx), mul(rationalArg(a, 'm22'), dy));
  return result(add(mul(tx, tx), mul(ty, ty)), a);
};

const linearFractionEquation: MathValidator = (input) => {
  const a = record(input);
  const leftScale = rationalArg(a, 'leftScale');
  const leftShift = rationalArg(a, 'leftShift');
  const leftDenominator = rationalArg(a, 'leftDenominator');
  const rightScale = rationalArg(a, 'rightScale');
  const rightShift = rationalArg(a, 'rightShift');
  const rightDenominator = rationalArg(a, 'rightDenominator');
  const leftCoefficient = mul(leftScale, rightDenominator);
  const rightCoefficient = mul(leftDenominator, rightScale);
  const x = div(
    add(mul(leftCoefficient, leftShift), mul(leftDenominator, rightShift)),
    sub(leftCoefficient, rightCoefficient),
  );
  return result(x, a);
};

const ratioDifference: MathValidator = (input) => {
  const a = record(input);
  const total = rationalArg(a, 'total');
  const leftParts = rationalArg(a, 'leftParts');
  const rightParts = rationalArg(a, 'rightParts');
  return result(absolute(div(mul(sub(leftParts, rightParts), total), add(leftParts, rightParts))), a);
};

const circleSectorPiCoefficient: MathValidator = (input) => {
  const a = record(input);
  const angle = rationalArg(a, 'angleDegrees');
  const outer = rationalArg(a, 'outerRadius');
  const inner = rationalArg(a, 'innerRadius');
  const radiusDifference = sub(mul(outer, outer), mul(inner, inner));
  return result(div(mul(angle, radiusDifference), parseRational(360)), a);
};

const affineCubicRoots: MathValidator = (input) => {
  const a = record(input);
  const roots = rationalArray(a, 'polynomialRoots');
  const multiplier = rationalArg(a, 'variableMultiplier');
  const offset = rationalArg(a, 'variableOffset');
  const transformed = roots.map((root) => affine(root, multiplier, offset));
  const positive = transformed.filter((x) => compareRationals(x, zero()) > 0);
  return result(sum(positive), a);
};

const rateDifferencePercentPoints: MathValidator = (input) => {
  const a = record(input);
  const first = mul(div(rationalArg(a, 'firstSuccesses'), rationalArg(a, 'firstTotal')), parseRational(100));
  const second = mul(div(rationalArg(a, 'secondSuccesses'), rationalArg(a, 'secondTotal')), parseRational(100));
  return result(a.direction === 'first-minus-second' ? sub(first, second) : sub(second, first), a);
};

const piecewiseInverse: MathValidator = (input) => {
  const a = record(input);
  const target = rationalArg(a, 'target');
  const threshold = rationalArg(a, 'threshold');
  const left = div(sub(target, rationalArg(a, 'leftOffset')), rationalArg(a, 'leftSlope'));
  const right = div(sub(target, rationalArg(a, 'rightOffset')), rationalArg(a, 'rightSlope'));
  const valid = unique([left, right].filter((x) =>
    (compareRationals(x, threshold) <= 0 && compareRationals(add(mul(rationalArg(a, 'leftSlope'), x), rationalArg(a, 'leftOffset')), target) === 0)
    || (compareRationals(x, threshold) > 0 && compareRationals(add(mul(rationalArg(a, 'rightSlope'), x), rationalArg(a, 'rightOffset')), target) === 0)));
  if (valid.length !== 1) throw new RangeError('Exam 12 piecewise equation must have exactly one branch-consistent solution.');
  return result(valid[0]!, a);
};

const rationalEquationSelectedRoot: MathValidator = (input) => {
  const a = record(input);
  const leftNumeratorSlope = rationalArg(a, 'leftNumeratorSlope');
  const leftNumeratorOffset = rationalArg(a, 'leftNumeratorOffset');
  const leftDenominatorSlope = rationalArg(a, 'leftDenominatorSlope');
  const leftDenominatorOffset = rationalArg(a, 'leftDenominatorOffset');
  const rightNumeratorSlope = rationalArg(a, 'rightNumeratorSlope');
  const rightNumeratorOffset = rationalArg(a, 'rightNumeratorOffset');
  const rightDenominatorSlope = rationalArg(a, 'rightDenominatorSlope');
  const rightDenominatorOffset = rationalArg(a, 'rightDenominatorOffset');
  const aCoefficient = sub(mul(leftNumeratorSlope, rightDenominatorSlope), mul(rightNumeratorSlope, leftDenominatorSlope));
  const bCoefficient = sub(
    add(mul(leftNumeratorSlope, rightDenominatorOffset), mul(leftNumeratorOffset, rightDenominatorSlope)),
    add(mul(rightNumeratorSlope, leftDenominatorOffset), mul(rightNumeratorOffset, leftDenominatorSlope)),
  );
  const cCoefficient = sub(mul(leftNumeratorOffset, rightDenominatorOffset), mul(rightNumeratorOffset, leftDenominatorOffset));
  const roots = quadraticRoots(aCoefficient, bCoefficient, cCoefficient);
  const poles = [
    div(negateRational(leftDenominatorOffset), leftDenominatorSlope),
    div(negateRational(rightDenominatorOffset), rightDenominatorSlope),
  ];
  const valid = roots.filter((root) => !poles.some((pole) => compareRationals(root, pole) === 0));
  if (valid.length === 0) throw new RangeError('Exam 12 rational equation has no allowed solution.');
  const selected = a.selection === 'maximum'
    ? valid.reduce((x, y) => compareRationals(x, y) >= 0 ? x : y)
    : valid.reduce((x, y) => compareRationals(x, y) <= 0 ? x : y);
  return result(add(mul(rationalArg(a, 'answerMultiplier'), selected), rationalArg(a, 'answerOffset')), a);
};

const prismVolume: MathValidator = (input) => {
  const a = record(input);
  const triangleArea = div(mul(rationalArg(a, 'leg1'), rationalArg(a, 'leg2')), two());
  return result(mul(triangleArea, rationalArg(a, 'length')), a);
};

const oneRedCardProbability: MathValidator = (input) => {
  const a = record(input);
  const red = rationalArg(a, 'redCount');
  const blue = rationalArg(a, 'blueCount');
  return result(div(mul(two(), mul(red, blue)), mul(add(red, blue), sub(add(red, blue), parseRational(1)))), a);
};

const composedQuadraticLevelSum: MathValidator = (input) => {
  const a = record(input);
  const level = div(sub(rationalArg(a, 'target'), rationalArg(a, 'outputOffset')), rationalArg(a, 'outputMultiplier'));
  const innerRoots = quadraticRoots(parseRational(1), zero(), sub(rationalArg(a, 'innerConstant'), level));
  const xRoots = innerRoots.map((root) => affine(root, rationalArg(a, 'innerMultiplier'), rationalArg(a, 'innerOffset')));
  const selectedRoots = a.positiveOnly === true ? xRoots.filter((x) => compareRationals(x, zero()) > 0) : xRoots;
  if (selectedRoots.length === 0) throw new RangeError('Exam 12 composition condition excludes every root.');
  return result(sum(selectedRoots), a);
};

const discriminantParameterSum: MathValidator = (input) => {
  const a = record(input);
  const bCoefficient = rationalArg(a, 'parameterCoefficient');
  const bOffset = rationalArg(a, 'parameterOffset');
  const c = rationalArg(a, 'constant');
  const discriminant = mul(parseRational(4), c);
  const root = sqrtRationalExact(discriminant);
  if (!root || bCoefficient.numerator === 0n) throw new RangeError('Exam 12 discriminant condition must have exact parameter roots.');
  const root1 = div(sub(root, bOffset), bCoefficient);
  const root2 = div(sub(negateRational(root), bOffset), bCoefficient);
  return result(add(root1, root2), a);
};

const coordinateDistance: MathValidator = (input) => {
  const a = record(input);
  const dx = sub(rationalArg(a, 'x2'), rationalArg(a, 'x1'));
  const dy = sub(rationalArg(a, 'y2'), rationalArg(a, 'y1'));
  const distance = sqrtRationalExact(add(mul(dx, dx), mul(dy, dy)));
  if (!distance) throw new RangeError('Exam 12 coordinate distance must be an exact rational value.');
  return result(distance, a);
};

const stagedPumpTime: MathValidator = (input) => {
  const a = record(input);
  const remaining = sub(rationalArg(a, 'targetVolume'), mul(rationalArg(a, 'firstRate'), rationalArg(a, 'firstMinutes')));
  return result(div(remaining, rationalArg(a, 'combinedRate')), a);
};

const parabolaLineAverageEvaluation: MathValidator = (input) => {
  const a = record(input);
  const roots = quadraticRoots(rationalArg(a, 'quadraticA'), sub(rationalArg(a, 'quadraticB'), rationalArg(a, 'lineSlope')), sub(rationalArg(a, 'quadraticC'), rationalArg(a, 'lineOffset')));
  // The item asks for the average of two distinct intersection x-values; a tangent has no such pair.
  if (roots.length !== 2) throw new RangeError('Exam 12 parabola-line average requires two distinct intersections.');
  const midpoint = div(add(roots[0]!, roots[1]!), two());
  const y = add(add(mul(rationalArg(a, 'quadraticA'), mul(midpoint, midpoint)), mul(rationalArg(a, 'quadraticB'), midpoint)), rationalArg(a, 'quadraticC'));
  return result(y, a);
};

const sampleStandardDeviation: MathValidator = (input) => {
  const a = record(input);
  const values = rationalArray(a, 'values');
  const mean = div(sum(values), parseRational(values.length));
  const squaredDeviations = values.map((value) => {
    const deviation = sub(value, mean);
    return mul(deviation, deviation);
  });
  const sampleVariance = div(sum(squaredDeviations), parseRational(values.length - 1));
  const sd = sqrtRationalExact(sampleVariance);
  if (!sd) throw new RangeError('Exam 12 sample standard deviation must be exact.');
  return result(sd, a);
};

const exponentialEquationTransform: MathValidator = (input) => {
  const a = record(input);
  const x = div(
    sub(mul(rationalArg(a, 'baseExponent'), rationalArg(a, 'rightExponentOffset')), rationalArg(a, 'leftExponentOffset')),
    sub(rationalArg(a, 'leftExponentMultiplier'), rationalArg(a, 'baseExponent')),
  );
  const quadratic = mul(rationalArg(a, 'answerQuadraticA'), mul(x, x));
  const linear = mul(rationalArg(a, 'answerLinearB'), x);
  const constant = Object.prototype.hasOwnProperty.call(a, 'answerConstant') ? rationalArg(a, 'answerConstant') : zero();
  return result(add(add(quadratic, linear), constant), a);
};

const sectorCoefficient: MathValidator = circleSectorPiCoefficient;

const rationalEquationRootSum: MathValidator = (input) => {
  const a = record(input);
  const numeratorA = rationalArg(a, 'numeratorA');
  const numeratorB = rationalArg(a, 'numeratorB');
  const numeratorC = rationalArg(a, 'numeratorC');
  const denominatorSlope = rationalArg(a, 'denominatorSlope');
  const denominatorOffset = rationalArg(a, 'denominatorOffset');
  const rhs = rationalArg(a, 'rightValue');
  const roots = quadraticRoots(
    numeratorA,
    sub(numeratorB, mul(rhs, denominatorSlope)),
    sub(numeratorC, mul(rhs, denominatorOffset)),
  );
  const denominatorRoots = [div(negateRational(denominatorOffset), denominatorSlope)];
  const valid = roots.filter((root) => !denominatorRoots.some((pole) => compareRationals(root, pole) === 0));
  return result(sum(valid), a);
};

const technicianCost: MathValidator = (input) => {
  const a = record(input);
  const base = sub(rationalArg(a, 'knownCost'), mul(rationalArg(a, 'hourlyRate'), rationalArg(a, 'knownHours')));
  return result(add(base, mul(rationalArg(a, 'hourlyRate'), rationalArg(a, 'targetHours'))), a);
};

const linearMapArea: MathValidator = (input) => {
  const a = record(input);
  const determinant = sub(mul(rationalArg(a, 'm11'), rationalArg(a, 'm22')), mul(rationalArg(a, 'm12'), rationalArg(a, 'm21')));
  return result(mul(rationalArg(a, 'originalArea'), absolute(determinant)), a);
};

export const EXAM_12_MATH_VALIDATORS: Readonly<Record<string, MathValidator>> = Object.freeze({
  'exam12.algebra.system-combination': systemCombo,
  'exam12.advanced-math.transformed-quadratic-sum': transformedQuadraticSum,
  'exam12.algebra.linear-equation-transform': linearEquationTransform,
  'exam12.advanced-math.rational-domain-evaluation': rationalDomainAndEvaluation,
  'exam12.algebra.staged-scale-inverse': stagedScaleInverse,
  'exam12.problem-solving-and-data-analysis.conditional-probability': conditionalProbability,
  'exam12.advanced-math.exponential-time': exponentialTime,
  'exam12.algebra.nested-inequality-boundary': nestedInequalityBoundary,
  'exam12.advanced-math.radical-equation-transform': radicalEquationTransform,
  'exam12.algebra.linear-balance': linearBalance,
  'exam12.problem-solving-and-data-analysis.two-draw-expectation': twoDrawExpectedValue,
  'exam12.algebra.absolute-equation-root-sum': absoluteEquationRootSum,
  'exam12.advanced-math.quadratic-level-transform-sum': quadraticLevelTransformSum,
  'exam12.geometry-and-trigonometry.right-triangle-area': rightTriangleArea,
  'exam12.problem-solving-and-data-analysis.affine-function-evaluation': affineFunctionEvaluation,
  'exam12.geometry-and-trigonometry.transformed-distance-squared': transformedDistanceSquared,
  'exam12.algebra.linear-fraction-equation': linearFractionEquation,
  'exam12.algebra.decimal-linear-balance': linearBalance,
  'exam12.problem-solving-and-data-analysis.rate-difference': rateDifferencePercentPoints,
  'exam12.advanced-math.composition-root-condition': composedQuadraticLevelSum,
  'exam12.geometry-and-trigonometry.sector-pi-coefficient': sectorCoefficient,
  'exam12.algebra.linear-two-constraint-price': linearTwoConstraintPrice,
  'exam12.advanced-math.affine-cubic-roots': affineCubicRoots,
  'exam12.problem-solving-and-data-analysis.table-rate-difference': rateDifferencePercentPoints,
  'exam12.algebra.piecewise-inverse': piecewiseInverse,
  'exam12.advanced-math.rational-equation-selected-root': rationalEquationSelectedRoot,
  'exam12.geometry-and-trigonometry.triangular-prism-volume': prismVolume,
  'exam12.advanced-math.radical-domain-equation': radicalEquationTransform,
  'exam12.algebra.ratio-difference': ratioDifference,
  'exam12.problem-solving-and-data-analysis.exactly-one-red': oneRedCardProbability,
  'exam12.advanced-math.composed-quadratic-level-sum': composedQuadraticLevelSum,
  'exam12.algebra.linear-equation': linearEquationTransform,
  'exam12.advanced-math.discriminant-parameter-sum': discriminantParameterSum,
  'exam12.geometry-and-trigonometry.coordinate-distance': coordinateDistance,
  'exam12.algebra.staged-pump-time': stagedPumpTime,
  'exam12.advanced-math.parabola-line-average': parabolaLineAverageEvaluation,
  'exam12.problem-solving-and-data-analysis.sample-standard-deviation': sampleStandardDeviation,
  'exam12.algebra.affine-equation': linearBalance,
  'exam12.advanced-math.exponential-equation-transform': exponentialEquationTransform,
  'exam12.geometry-and-trigonometry.annular-sector-coefficient': sectorCoefficient,
  'exam12.advanced-math.rational-equation-root-sum': rationalEquationRootSum,
  'exam12.algebra.technician-cost': technicianCost,
  'exam12.geometry-and-trigonometry.linear-map-area': linearMapArea,
});
