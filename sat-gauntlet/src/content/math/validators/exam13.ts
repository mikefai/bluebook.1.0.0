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
type Computation = (args: Args) => Rational;
const LETTERS: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];
const add = (left: Rational, right: Rational) => addRationals(left, right);
const sub = (left: Rational, right: Rational) => subtractRationals(left, right);
const mul = (left: Rational, right: Rational) => multiplyRationals(left, right);
const div = (left: Rational, right: Rational) => divideRationals(left, right);
const zero = () => parseRational(0);

function record(input: unknown): Args {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new TypeError('Exam 13 validator arguments must be an object.');
  }
  return input as Args;
}

function rationalArg(args: Args, name: string): Rational {
  const value = args[name];
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'bigint') {
    throw new TypeError(`Exam 13 argument ${name} must be rational.`);
  }
  return parseRational(value);
}

function optionMatch(answer: Rational, options: unknown): ChoiceLetter {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError('Exam 13 MC validator requires optionValues.');
  }
  const values = options as Record<string, unknown>;
  const matches = LETTERS.filter((letter) => {
    const value = values[letter];
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'bigint') return false;
    return compareRationals(parseRational(value), answer) === 0;
  });
  if (matches.length !== 1) throw new RangeError('Exam 13 answer must match exactly one numeric choice.');
  return matches[0]!;
}

function output(answer: Rational, args: Args): MathValidatorResult {
  return Object.prototype.hasOwnProperty.call(args, 'optionValues')
    ? { format: 'mc', correctAnswer: optionMatch(answer, args.optionValues) }
    : { format: 'spr', acceptedAnswers: [formatRational(answer)] };
}

/** Each registered ID gets its own solver closure; no solver reads the stored key. */
function solver(compute: Computation): MathValidator {
  return (input) => {
    const args = record(input);
    return output(compute(args), args);
  };
}

function solveLinearPair(args: Args): { x: Rational; y: Rational } {
  const a = rationalArg(args, 'a');
  const b = rationalArg(args, 'b');
  const c = rationalArg(args, 'c');
  const d = rationalArg(args, 'd');
  const e = rationalArg(args, 'e');
  const f = rationalArg(args, 'f');
  const determinant = sub(mul(a, e), mul(b, d));
  if (determinant.numerator === 0n) throw new RangeError('Exam 13 system must have a unique solution.');
  return {
    x: div(sub(mul(c, e), mul(b, f)), determinant),
    y: div(sub(mul(a, f), mul(c, d)), determinant),
  };
}

function quadraticRoots(a: Rational, b: Rational, c: Rational): Rational[] {
  if (a.numerator === 0n) throw new RangeError('Exam 13 quadratic must have a nonzero leading coefficient.');
  const discriminant = sub(mul(b, b), mul(parseRational(4), mul(a, c)));
  const root = sqrtRationalExact(discriminant);
  if (!root) throw new RangeError('Exam 13 quadratic must have exact rational roots.');
  const denominator = mul(parseRational(2), a);
  return [
    div(add(negateRational(b), root), denominator),
    div(sub(negateRational(b), root), denominator),
  ];
}

function arithmeticSequenceTotal(args: Args): Rational {
  const firstRow = rationalArg(args, 'firstObservedRow');
  const secondRow = rationalArg(args, 'secondObservedRow');
  const rows = rationalArg(args, 'totalRows');
  const rowGap = sub(secondRow, firstRow);
  if (compareRationals(firstRow, zero()) <= 0 || compareRationals(rows, zero()) <= 0 || rowGap.numerator === 0n) {
    throw new RangeError('Exam 13 seating rows require positive row counts and distinct observations.');
  }
  const step = div(sub(rationalArg(args, 'secondObservedSeats'), rationalArg(args, 'firstObservedSeats')), rowGap);
  const firstSeats = sub(rationalArg(args, 'firstObservedSeats'), mul(sub(firstRow, parseRational(1)), step));
  const lastSeats = add(firstSeats, mul(sub(rows, parseRational(1)), step));
  return div(mul(rows, add(firstSeats, lastSeats)), parseRational(2));
}

function threePieceRibbonLength(args: Args): Rational {
  const total = rationalArg(args, 'totalLength');
  const multiplier = rationalArg(args, 'secondMultiplier');
  const secondOffset = rationalArg(args, 'secondOffset');
  const thirdOffset = rationalArg(args, 'thirdOffsetFromSecond');
  const coefficient = add(parseRational(1), mul(parseRational(2), multiplier));
  const constant = add(mul(parseRational(2), secondOffset), thirdOffset);
  return div(sub(total, constant), coefficient);
}

function stratifiedSupportEstimate(args: Args): Rational {
  const firstWeight = rationalArg(args, 'firstPopulationShare');
  const secondWeight = rationalArg(args, 'secondPopulationShare');
  const firstRate = div(rationalArg(args, 'firstSuccesses'), rationalArg(args, 'firstSampleSize'));
  const secondRate = div(rationalArg(args, 'secondSuccesses'), rationalArg(args, 'secondSampleSize'));
  const weightedRate = div(add(mul(firstWeight, firstRate), mul(secondWeight, secondRate)), add(firstWeight, secondWeight));
  return mul(weightedRate, rationalArg(args, 'scale'));
}

function linearParameterFromKnownSolution(args: Args): Rational {
  const x = rationalArg(args, 'knownSolution');
  const grouped = add(mul(rationalArg(args, 'coefficientVariableMultiplier'), x), rationalArg(args, 'coefficientVariableOffset'));
  const right = add(mul(rationalArg(args, 'rightMultiplier'), add(x, rationalArg(args, 'rightOffset'))), zero());
  return div(sub(sub(right, rationalArg(args, 'leftConstant')), zero()), grouped);
}

function lineInterceptFromPoints(args: Args): Rational {
  const x1 = rationalArg(args, 'x1');
  const y1 = rationalArg(args, 'y1');
  const x2 = rationalArg(args, 'x2');
  const y2 = rationalArg(args, 'y2');
  const run = sub(x2, x1);
  if (run.numerator === 0n) throw new RangeError('Exam 13 line points must have distinct x-coordinates.');
  const slope = div(sub(y2, y1), run);
  return sub(y1, mul(slope, x1));
}

function systemConsistencyParameter(args: Args): Rational {
  const firstX = rationalArg(args, 'firstXCoefficient');
  const firstY = rationalArg(args, 'firstYCoefficient');
  const firstConstant = rationalArg(args, 'firstConstant');
  const secondY = rationalArg(args, 'secondYCoefficient');
  const secondConstant = rationalArg(args, 'secondConstant');
  if (firstY.numerator === 0n) throw new RangeError('Exam 13 consistency system must have a nonzero first y-coefficient.');
  if (compareRationals(mul(firstConstant, secondY), mul(secondConstant, firstY)) === 0) {
    throw new RangeError('Exam 13 parallel equations must have inconsistent constants for the no-solution condition.');
  }
  return div(mul(firstX, secondY), firstY);
}

function affineRepairChargeInverse(args: Args): Rational {
  const subtotal = div(
    add(rationalArg(args, 'finalCharge'), rationalArg(args, 'fixedCredit')),
    add(parseRational(1), rationalArg(args, 'surchargeRate')),
  );
  return div(sub(subtotal, rationalArg(args, 'laborFee')), rationalArg(args, 'partCost'));
}

function twoRadicalEquationTransform(args: Args): Rational {
  const firstOffset = rationalArg(args, 'firstRadicandOffset');
  const secondOffset = rationalArg(args, 'secondRadicandOffset');
  const radicalSum = rationalArg(args, 'radicalSum');
  if (compareRationals(radicalSum, zero()) <= 0) throw new RangeError('Exam 13 radical sum must be positive.');
  const radicalDifference = div(sub(firstOffset, secondOffset), radicalSum);
  const firstRadical = div(add(radicalSum, radicalDifference), parseRational(2));
  const secondRadical = div(sub(radicalSum, radicalDifference), parseRational(2));
  if (compareRationals(firstRadical, zero()) < 0 || compareRationals(secondRadical, zero()) < 0) {
    throw new RangeError('Exam 13 radical equation must have nonnegative radical values.');
  }
  const x = sub(mul(firstRadical, firstRadical), firstOffset);
  if (compareRationals(add(x, secondOffset), mul(secondRadical, secondRadical)) !== 0) {
    throw new RangeError('Exam 13 radical equation arguments are inconsistent.');
  }
  const square = mul(x, x);
  return add(add(mul(rationalArg(args, 'answerQuadratic'), square), mul(rationalArg(args, 'answerLinear'), x)), rationalArg(args, 'answerConstant'));
}

function nestedLeftInequalityIntegerBoundary(args: Args): Rational {
  const leftMultiplier = mul(rationalArg(args, 'leftOuterMultiplier'), rationalArg(args, 'leftInnerMultiplier'));
  const leftConstant = add(
    mul(rationalArg(args, 'leftOuterMultiplier'), rationalArg(args, 'leftInnerConstant')),
    rationalArg(args, 'leftAdditiveConstant'),
  );
  const coefficient = sub(leftMultiplier, rationalArg(args, 'rightMultiplier'));
  if (compareRationals(coefficient, zero()) <= 0) {
    throw new RangeError('Exam 13 inequality must have a positive net variable coefficient to have a greatest integer boundary.');
  }
  const bound = div(sub(rationalArg(args, 'rightConstant'), leftConstant), coefficient);
  return parseRational(floor(bound));
}

function nestedAffineInverse(args: Args): Rational {
  const slope = mul(rationalArg(args, 'outerMultiplier'), rationalArg(args, 'innerMultiplier'));
  const offset = add(mul(rationalArg(args, 'outerMultiplier'), rationalArg(args, 'innerOffset')), rationalArg(args, 'outerOffset'));
  const input = div(sub(rationalArg(args, 'target'), offset), slope);
  return add(mul(rationalArg(args, 'answerMultiplier'), input), rationalArg(args, 'answerOffset'));
}

function nestedLinearEquationM1(args: Args): Rational {
  const leftMultiplier = mul(rationalArg(args, 'leftOuterMultiplier'), rationalArg(args, 'leftInnerMultiplier'));
  const leftConstant = mul(rationalArg(args, 'leftOuterMultiplier'), rationalArg(args, 'leftInnerConstant'));
  const rightMultiplier = add(
    mul(rationalArg(args, 'rightOuterMultiplier'), rationalArg(args, 'rightInnerMultiplier')),
    rationalArg(args, 'rightExtraMultiplier'),
  );
  const rightConstant = add(
    mul(rationalArg(args, 'rightOuterMultiplier'), rationalArg(args, 'rightInnerConstant')),
    rationalArg(args, 'rightExtraConstant'),
  );
  const x = div(sub(rightConstant, leftConstant), sub(leftMultiplier, rightMultiplier));
  return add(mul(rationalArg(args, 'answerMultiplier'), x), rationalArg(args, 'answerOffset'));
}

function nestedLinearEquationM2(args: Args): Rational {
  const leftMultiplier = mul(rationalArg(args, 'leftOuterMultiplier'), rationalArg(args, 'leftInnerMultiplier'));
  const leftConstant = add(
    mul(rationalArg(args, 'leftOuterMultiplier'), rationalArg(args, 'leftInnerConstant')),
    rationalArg(args, 'leftAdditiveConstant'),
  );
  const x = div(sub(rationalArg(args, 'rightConstant'), leftConstant), sub(leftMultiplier, rationalArg(args, 'rightMultiplier')));
  return add(mul(rationalArg(args, 'answerMultiplier'), x), rationalArg(args, 'answerOffset'));
}

function nestedLinearExpressionOutput(args: Args): Rational {
  const coefficient = add(
    mul(rationalArg(args, 'leftOuterMultiplier'), rationalArg(args, 'leftInnerMultiplier')),
    mul(rationalArg(args, 'rightOuterMultiplier'), rationalArg(args, 'rightInnerMultiplier')),
  );
  const constant = add(
    mul(rationalArg(args, 'leftOuterMultiplier'), rationalArg(args, 'leftInnerConstant')),
    mul(rationalArg(args, 'rightOuterMultiplier'), rationalArg(args, 'rightInnerConstant')),
  );
  return add(mul(rationalArg(args, 'answerMultiplier'), coefficient), add(constant, rationalArg(args, 'answerOffset')));
}

function strictSquareBandIntegerCount(args: Args): Rational {
  const lowerRadius = sqrtRationalExact(rationalArg(args, 'lowerSquare'));
  const upperRadius = sqrtRationalExact(rationalArg(args, 'upperSquare'));
  const center = rationalArg(args, 'center');
  if (!lowerRadius || !upperRadius || compareRationals(lowerRadius, zero()) < 0 || compareRationals(upperRadius, lowerRadius) <= 0) {
    throw new RangeError('Exam 13 square band requires ordered exact square bounds.');
  }
  const outerFirst = floor(sub(center, upperRadius)) + 1n;
  const outerLast = ceil(add(center, upperRadius)) - 1n;
  const innerFirst = ceil(sub(center, lowerRadius));
  const innerLast = floor(add(center, lowerRadius));
  const outerCount = outerLast < outerFirst ? 0n : outerLast - outerFirst + 1n;
  const innerCount = innerLast < innerFirst ? 0n : innerLast - innerFirst + 1n;
  return parseRational(outerCount - innerCount);
}

function triangleInradius(args: Args): Rational {
  const a = rationalArg(args, 'sideA');
  const b = rationalArg(args, 'sideB');
  const c = rationalArg(args, 'sideC');
  const semiperimeter = div(add(add(a, b), c), parseRational(2));
  const areaSquared = mul(mul(mul(semiperimeter, sub(semiperimeter, a)), sub(semiperimeter, b)), sub(semiperimeter, c));
  const area = sqrtRationalExact(areaSquared);
  if (!area) throw new RangeError('Exam 13 triangle area must be an exact rational value.');
  return div(area, semiperimeter);
}

function exactIntegerPowerExponent(base: Rational, value: Rational): Rational {
  if (base.denominator !== 1n || value.denominator !== 1n || base.numerator <= 1n || value.numerator <= 0n) {
    throw new RangeError('Exam 13 exponential bases must be positive integers and the shared base must exceed 1.');
  }
  let power = 1n;
  let exponent = 0n;
  while (power < value.numerator) {
    power *= base.numerator;
    exponent += 1n;
  }
  if (power !== value.numerator) throw new RangeError('Exam 13 right base must be an exact integer power of the left base.');
  return parseRational(exponent);
}

function integerSquareRoot(value: bigint): bigint {
  if (value < 0n) throw new RangeError('Integer square root requires a nonnegative value.');
  if (value < 2n) return value;
  let current = value;
  let next = (current + 1n) >> 1n;
  while (next < current) {
    current = next;
    next = (current + value / current) >> 1n;
  }
  return current;
}

function roundScaledSquareRootToNearestTenth(variance: Rational, criticalValue: Rational, scale: Rational): Rational {
  if (compareRationals(variance, zero()) < 0 || compareRationals(criticalValue, zero()) < 0 || compareRationals(scale, zero()) < 0) {
    throw new RangeError('Exam 13 margin-of-error inputs must be nonnegative.');
  }
  const factor = mul(criticalValue, scale);
  const tenthsSquared = mul(mul(mul(factor, factor), variance), parseRational(100));
  const floorSquared = tenthsSquared.numerator / tenthsSquared.denominator;
  const floorRoot = integerSquareRoot(floorSquared);
  const halfThresholdSquared = (2n * floorRoot + 1n) ** 2n;
  const roundsUp = 4n * tenthsSquared.numerator >= halfThresholdSquared * tenthsSquared.denominator;
  return div(parseRational(floorRoot + (roundsUp ? 1n : 0n)), parseRational(10));
}

function absoluteValueIntegerCount(args: Args): Rational {
  const multiplier = rationalArg(args, 'multiplier');
  const offset = rationalArg(args, 'offset');
  const limit = rationalArg(args, 'limit');
  if (multiplier.numerator === 0n || compareRationals(limit, zero()) <= 0) {
    throw new RangeError('Exam 13 absolute-value inequality must have a nonzero slope and positive limit.');
  }
  const firstBound = div(sub(negateRational(limit), offset), multiplier);
  const secondBound = div(sub(limit, offset), multiplier);
  const lower = compareRationals(firstBound, secondBound) < 0 ? firstBound : secondBound;
  const upper = compareRationals(firstBound, secondBound) < 0 ? secondBound : firstBound;
  const firstInteger = floor(lower) + 1n;
  const lastInteger = ceil(upper) - 1n;
  const count = lastInteger < firstInteger ? 0n : lastInteger - firstInteger + 1n;
  return parseRational(count);
}

function absoluteValueRootSquareSum(args: Args): Rational {
  const multiplier = rationalArg(args, 'multiplier');
  const offset = rationalArg(args, 'offset');
  const absoluteValue = rationalArg(args, 'absoluteValue');
  if (multiplier.numerator === 0n || compareRationals(absoluteValue, zero()) < 0) {
    throw new RangeError('Exam 13 absolute-value equation must have a nonzero slope and nonnegative value.');
  }
  const candidates = [
    div(sub(absoluteValue, offset), multiplier),
    div(sub(negateRational(absoluteValue), offset), multiplier),
  ];
  const roots = candidates.filter((root, index) => candidates.findIndex((other) => compareRationals(root, other) === 0) === index);
  return sum(roots.map((root) => mul(root, root)));
}

function sampleSize(args: Args): Rational {
  const ratio = div(rationalArg(args, 'currentMargin'), rationalArg(args, 'targetMargin'));
  return mul(rationalArg(args, 'currentSample'), mul(ratio, ratio));
}

function rateDifference(args: Args): Rational {
  const firstRate = div(rationalArg(args, 'firstSuccesses'), rationalArg(args, 'firstTotal'));
  const secondRate = div(rationalArg(args, 'secondSuccesses'), rationalArg(args, 'secondTotal'));
  const orientation = args.direction === 'second-minus-first' ? sub(secondRate, firstRate) : sub(firstRate, secondRate);
  return mul(orientation, rationalArg(args, 'scale'));
}

function fractionEquationAnswer(args: Args): Rational {
  const a = rationalArg(args, 'leftNumeratorSlope');
  const b = rationalArg(args, 'leftNumeratorOffset');
  const c = rationalArg(args, 'leftDenominatorSlope');
  const d = rationalArg(args, 'leftDenominatorOffset');
  const e = rationalArg(args, 'rightNumeratorSlope');
  const f = rationalArg(args, 'rightNumeratorOffset');
  const g = rationalArg(args, 'rightDenominatorSlope');
  const h = rationalArg(args, 'rightDenominatorOffset');
  const quadraticA = sub(mul(a, g), mul(e, c));
  const quadraticB = sub(add(mul(a, h), mul(b, g)), add(mul(e, d), mul(f, c)));
  const quadraticC = sub(mul(b, h), mul(f, d));
  const roots = quadraticA.numerator === 0n
    ? [div(negateRational(quadraticC), quadraticB)]
    : quadraticRoots(quadraticA, quadraticB, quadraticC);
  const poles = [div(negateRational(d), c), div(negateRational(h), g)];
  const valid = roots.filter((root) => !poles.some((pole) => compareRationals(root, pole) === 0));
  if (valid.length !== 1) throw new RangeError('Exam 13 rational equation must have exactly one non-pole solution.');
  return add(mul(rationalArg(args, 'answerMultiplier'), valid[0]!), rationalArg(args, 'answerOffset'));
}

function sum(values: readonly Rational[]): Rational {
  return values.reduce(add, zero());
}

function integerDivisors(value: bigint): bigint[] {
  const absolute = value < 0n ? -value : value;
  if (absolute === 0n) return [];
  const divisors: bigint[] = [];
  for (let divisor = 1n; divisor * divisor <= absolute; divisor += 1n) {
    if (absolute % divisor !== 0n) continue;
    divisors.push(divisor);
    if (divisor * divisor !== absolute) divisors.push(absolute / divisor);
  }
  return divisors;
}

function evaluateCubic(a: Rational, b: Rational, c: Rational, d: Rational, x: Rational): Rational {
  return add(mul(add(mul(add(mul(a, x), b), x), c), x), d);
}

function rationalCubicRoots(args: Args): Rational[] {
  const a = rationalArg(args, 'cubicA');
  const b = rationalArg(args, 'cubicB');
  const c = rationalArg(args, 'cubicC');
  const d = rationalArg(args, 'cubicD');
  if (a.numerator === 0n || [a, b, c, d].some((coefficient) => coefficient.denominator !== 1n)) {
    throw new RangeError('Exam 13 cubic root search requires nonzero integer coefficients.');
  }
  const candidates: Rational[] = d.numerator === 0n ? [zero(), ...quadraticRoots(a, b, c)] : [];
  if (d.numerator !== 0n) {
    const numerators = integerDivisors(d.numerator);
    const denominators = integerDivisors(a.numerator);
    for (const numerator of numerators) {
      for (const denominator of denominators) {
        for (const sign of [-1n, 1n]) {
          const candidate = parseRational(`${sign * numerator}/${denominator}`);
          if (compareRationals(evaluateCubic(a, b, c, d, candidate), zero()) !== 0) continue;
          if (!candidates.some((root) => compareRationals(root, candidate) === 0)) candidates.push(candidate);
        }
      }
    }
  }
  const distinct = candidates.filter((root, index) => candidates.findIndex((other) => compareRationals(root, other) === 0) === index);
  if (distinct.length !== 3) throw new RangeError('Exam 13 cubic must have three distinct rational roots.');
  return distinct;
}

function floor(value: Rational): bigint {
  const quotient = value.numerator / value.denominator;
  return value.numerator < 0n && value.numerator % value.denominator !== 0n ? quotient - 1n : quotient;
}

function ceil(value: Rational): bigint {
  return -floor(negateRational(value));
}

export const EXAM_13_MATH_VALIDATORS: Readonly<Record<string, MathValidator>> = Object.freeze({
  'exam13.algebra.system-output': solver((args) => {
    const { x, y } = solveLinearPair(args);
    return add(add(mul(rationalArg(args, 'xMultiplier'), x), mul(rationalArg(args, 'yMultiplier'), y)), rationalArg(args, 'outputOffset'));
  }),
  'exam13.advanced-math.affine-root-product': solver((args) => {
    const roots = quadraticRoots(rationalArg(args, 'a'), rationalArg(args, 'b'), rationalArg(args, 'c'));
    const transformed = roots.map((root) => add(mul(rationalArg(args, 'variableMultiplier'), root), rationalArg(args, 'variableOffset')));
    return mul(transformed[0]!, transformed[1]!);
  }),
  'exam13.algebra.arithmetic-sequence-total': solver(arithmeticSequenceTotal),
  'exam13.algebra.three-piece-ribbon-length': solver(threePieceRibbonLength),
  'exam13.advanced-math.factorized-quartic-positive-root-sum': solver((args) => {
    const roots = [
      ...quadraticRoots(rationalArg(args, 'firstA'), rationalArg(args, 'firstB'), rationalArg(args, 'firstC')),
      ...quadraticRoots(rationalArg(args, 'secondA'), rationalArg(args, 'secondB'), rationalArg(args, 'secondC')),
    ];
    const positive = roots.filter((root) => compareRationals(root, zero()) > 0);
    const distinct = positive.filter((root, index) => positive.findIndex((other) => compareRationals(other, root) === 0) === index);
    return sum(distinct);
  }),
  'exam13.algebra.inequality-integer-boundary': solver(nestedLeftInequalityIntegerBoundary),
  'exam13.algebra.absolute-value-integer-count': solver(absoluteValueIntegerCount),
  'exam13.advanced-math.absolute-value-root-square-sum': solver(absoluteValueRootSquareSum),
  'exam13.problem-solving-and-data-analysis.stratified-support-estimate': solver(stratifiedSupportEstimate),
  'exam13.algebra.linear-transformation-inverse': solver(nestedAffineInverse),
  'exam13.advanced-math.root-gap-vieta-sum': solver((args) => {
    const radicand = add(mul(rationalArg(args, 'rootDifference'), rationalArg(args, 'rootDifference')), mul(parseRational(4), rationalArg(args, 'rootProduct')));
    const rootSum = sqrtRationalExact(radicand);
    if (!rootSum) throw new RangeError('Exam 13 Vieta root-sum condition must be exact.');
    return rootSum;
  }),
  'exam13.algebra.linear-equation-output-m1-21': solver(nestedLinearEquationM1),
  'exam13.advanced-math.two-radical-equation-transform': solver(twoRadicalEquationTransform),
  'exam13.problem-solving-and-data-analysis.sample-size-scaling': solver(sampleSize),
  'exam13.geometry.trigonometric-ratio': solver((args) => {
    const opposite = rationalArg(args, 'opposite');
    const hypotenuse = rationalArg(args, 'hypotenuse');
    const adjacent = sqrtRationalExact(sub(mul(hypotenuse, hypotenuse), mul(opposite, opposite)));
    if (!adjacent) throw new RangeError('Exam 13 triangle must have an exact rational adjacent side.');
    return div(opposite, adjacent);
  }),
  'exam13.advanced-math.linear-fraction-equation-transform': solver(fractionEquationAnswer),
  'exam13.geometry.circle-chord-positive-root-square': solver((args) => {
    const firstSlope = rationalArg(args, 'variableFirstSlope');
    const firstOffset = rationalArg(args, 'variableFirstOffset');
    const secondSlope = rationalArg(args, 'variableSecondSlope');
    const secondOffset = rationalArg(args, 'variableSecondOffset');
    const knownProduct = mul(rationalArg(args, 'knownFirstSegment'), rationalArg(args, 'knownSecondSegment'));
    const quadraticA = mul(firstSlope, secondSlope);
    const quadraticB = add(mul(firstSlope, secondOffset), mul(firstOffset, secondSlope));
    const quadraticC = sub(mul(firstOffset, secondOffset), knownProduct);
    const roots = quadraticRoots(quadraticA, quadraticB, quadraticC);
    const valid = roots.filter((root) =>
      compareRationals(add(mul(firstSlope, root), firstOffset), zero()) > 0
      && compareRationals(add(mul(secondSlope, root), secondOffset), zero()) > 0,
    );
    const distinct = valid.filter((root, index) => valid.findIndex((other) => compareRationals(other, root) === 0) === index);
    if (distinct.length !== 1) throw new RangeError('Exam 13 chord equation must have exactly one positive-segment solution.');
    return mul(distinct[0]!, distinct[0]!);
  }),
  'exam13.advanced-math.quadratic-transform-root-sum': solver((args) => {
    const roots = quadraticRoots(rationalArg(args, 'a'), rationalArg(args, 'b'), rationalArg(args, 'c'));
    return sum(roots.map((root) => add(mul(rationalArg(args, 'variableMultiplier'), root), rationalArg(args, 'variableOffset'))));
  }),
  'exam13.geometry.scaled-right-triangle': solver((args) => {
    const run = rationalArg(args, 'run');
    const rise = rationalArg(args, 'rise');
    const hypotenuse = sqrtRationalExact(add(mul(run, run), mul(rise, rise)));
    if (!hypotenuse) throw new RangeError('Exam 13 right triangle must have an exact rational hypotenuse.');
    return div(mul(mul(hypotenuse, rationalArg(args, 'scaleNumerator')), rationalArg(args, 'unitsPerMeter')), rationalArg(args, 'scaleDenominator'));
  }),
  'exam13.algebra.system-consistency-parameter': solver(systemConsistencyParameter),
  'exam13.problem-solving-and-data-analysis.rate-difference-per500': solver(rateDifference),
  'exam13.problem-solving-and-data-analysis.weighted-mean': solver((args) => {
    let weightedTotal = zero();
    let weightTotal = zero();
    for (let index = 1; index <= 3; index += 1) {
      const weight = rationalArg(args, `weight${index}`);
      weightedTotal = add(weightedTotal, mul(weight, rationalArg(args, `mean${index}`)));
      weightTotal = add(weightTotal, weight);
    }
    const mean = div(weightedTotal, weightTotal);
    return add(mul(rationalArg(args, 'answerMultiplier'), mean), rationalArg(args, 'answerOffset'));
  }),
  'exam13.algebra.linear-parameter-from-solution': solver(linearParameterFromKnownSolution),
  'exam13.advanced-math.nonlinear-system-squares': solver((args) => {
    const total = div(rationalArg(args, 'perimeter'), parseRational(2));
    const product = rationalArg(args, 'area');
    const discriminant = sub(mul(total, total), mul(parseRational(4), product));
    if (compareRationals(discriminant, zero()) < 0 || compareRationals(total, zero()) <= 0 || compareRationals(product, zero()) <= 0) {
      throw new RangeError('Exam 13 rectangle dimensions must be positive real values.');
    }
    return sub(mul(parseRational(2), mul(total, total)), mul(parseRational(6), product));
  }),
  'exam13.algebra.discounted-rate-inverse-m2-03': solver((args) => {
    const firstHours = rationalArg(args, 'firstHours');
    const secondHours = rationalArg(args, 'secondHours');
    const rate = div(sub(rationalArg(args, 'secondQuote'), rationalArg(args, 'firstQuote')), sub(secondHours, firstHours));
    const fixedFee = sub(rationalArg(args, 'firstQuote'), mul(rate, firstHours));
    const discount = rationalArg(args, 'discountRate');
    const undiscountedTotal = div(rationalArg(args, 'targetAmount'), sub(parseRational(1), discount));
    const input = div(sub(undiscountedTotal, fixedFee), rate);
    return add(mul(rationalArg(args, 'answerMultiplier'), input), rationalArg(args, 'answerOffset'));
  }),
  'exam13.advanced-math.quadratic-root-diagonal-square': solver((args) => {
    const roots = quadraticRoots(rationalArg(args, 'a'), rationalArg(args, 'b'), rationalArg(args, 'c'));
    return add(mul(roots[0]!, roots[0]!), mul(roots[1]!, roots[1]!));
  }),
  'exam13.advanced-math.quadratic-root-square-sum': solver((args) => {
    const roots = quadraticRoots(rationalArg(args, 'a'), rationalArg(args, 'b'), rationalArg(args, 'c'));
    return add(mul(roots[0]!, roots[0]!), mul(roots[1]!, roots[1]!));
  }),
  'exam13.algebra.concentration-mixture': solver((args) => {
    const volume = rationalArg(args, 'baseVolume');
    const base = rationalArg(args, 'baseConcentration');
    const added = rationalArg(args, 'addedConcentration');
    const target = rationalArg(args, 'targetConcentration');
    return div(mul(volume, sub(target, base)), sub(added, target));
  }),
  'exam13.advanced-math.affine-cubic-positive-sum': solver((args) => {
    const roots = rationalCubicRoots(args);
    const multiplier = rationalArg(args, 'variableMultiplier');
    const offset = rationalArg(args, 'variableOffset');
    const positive = roots.map((root) => add(mul(multiplier, root), offset)).filter((value) => compareRationals(value, zero()) > 0);
    return sum(positive);
  }),
  'exam13.problem-solving-and-data-analysis.conditional-response': solver((args) => {
    const target = rationalArg(args, 'targetGroupResponses');
    return div(target, add(target, rationalArg(args, 'otherGroupResponses')));
  }),
  'exam13.algebra.line-intercept-from-points': solver(lineInterceptFromPoints),
  'exam13.advanced-math.composed-quadratic-positive-root': solver((args) => {
    const level = div(sub(rationalArg(args, 'target'), rationalArg(args, 'outerOffset')), rationalArg(args, 'outerMultiplier'));
    const quadraticLevel = add(level, rationalArg(args, 'quadraticOffset'));
    const innerRoots = quadraticRoots(rationalArg(args, 'quadraticA'), rationalArg(args, 'quadraticB'), sub(rationalArg(args, 'quadraticC'), quadraticLevel));
    const xRoots = innerRoots.map((root) => div(sub(root, rationalArg(args, 'innerOffset')), rationalArg(args, 'innerMultiplier')));
    const selected = xRoots.filter((x) => compareRationals(x, zero()) > 0);
    if (selected.length !== 1) throw new RangeError('Exam 13 composition condition must select exactly one positive root.');
    return add(mul(rationalArg(args, 'answerMultiplier'), selected[0]!), rationalArg(args, 'answerOffset'));
  }),
  'exam13.problem-solving-and-data-analysis.confidence-interval-lower-endpoint': solver((args) => {
    const firstRate = div(rationalArg(args, 'firstSuccesses'), rationalArg(args, 'firstTotal'));
    const secondRate = div(rationalArg(args, 'secondSuccesses'), rationalArg(args, 'secondTotal'));
    const firstVariance = div(mul(firstRate, sub(parseRational(1), firstRate)), rationalArg(args, 'firstTotal'));
    const secondVariance = div(mul(secondRate, sub(parseRational(1), secondRate)), rationalArg(args, 'secondTotal'));
    const standardError = sqrtRationalExact(add(firstVariance, secondVariance));
    if (!standardError) throw new RangeError('Exam 13 two-proportion standard error must be exact.');
    const estimate = sub(firstRate, secondRate);
    const margin = mul(rationalArg(args, 'criticalValue'), standardError);
    return mul(sub(estimate, margin), rationalArg(args, 'scale'));
  }),
  'exam13.algebra.linear-equation-spr-m2-12': solver(nestedLinearEquationM2),
  'exam13.advanced-math.quadratic-root-ratio-product': solver((args) => {
    const leading = rationalArg(args, 'a');
    const rootSum = div(negateRational(rationalArg(args, 'b')), leading);
    const ratio = rationalArg(args, 'largerToSmallerRatio');
    if (compareRationals(ratio, parseRational(1)) <= 0) throw new RangeError('Exam 13 root ratio must exceed 1.');
    const smaller = div(rootSum, add(parseRational(1), ratio));
    const larger = mul(ratio, smaller);
    if (compareRationals(smaller, zero()) <= 0 || compareRationals(larger, zero()) <= 0) {
      throw new RangeError('Exam 13 quadratic roots must both be positive.');
    }
    return mul(leading, mul(smaller, larger));
  }),
  'exam13.geometry.transformed-coordinate-distance': solver((args) => {
    const dx = sub(rationalArg(args, 'x2'), rationalArg(args, 'x1'));
    const dy = sub(rationalArg(args, 'y2'), rationalArg(args, 'y1'));
    const tx = add(mul(rationalArg(args, 'm11'), dx), mul(rationalArg(args, 'm12'), dy));
    const ty = add(mul(rationalArg(args, 'm21'), dx), mul(rationalArg(args, 'm22'), dy));
    const distance = sqrtRationalExact(add(mul(tx, tx), mul(ty, ty)));
    if (!distance) throw new RangeError('Exam 13 transformed distance must be rational.');
    return distance;
  }),
  'exam13.algebra.affine-repair-charge-inverse': solver(affineRepairChargeInverse),
  'exam13.geometry.secant-tangent-center-distance': solver((args) => {
    const tangentSquared = mul(rationalArg(args, 'externalSecant'), add(rationalArg(args, 'externalSecant'), rationalArg(args, 'internalSecant')));
    const tangent = sqrtRationalExact(tangentSquared);
    if (!tangent) throw new RangeError('Exam 13 tangent length must be rational.');
    const radius = rationalArg(args, 'radius');
    const centerDistance = sqrtRationalExact(add(mul(tangent, tangent), mul(radius, radius)));
    if (!centerDistance) throw new RangeError('Exam 13 center distance must be rational.');
    return centerDistance;
  }),
  'exam13.problem-solving-and-data-analysis.proportion-margin-of-error': solver((args) => {
    const proportion = div(rationalArg(args, 'successes'), rationalArg(args, 'sampleSize'));
    const variance = div(mul(proportion, sub(parseRational(1), proportion)), rationalArg(args, 'sampleSize'));
    return roundScaledSquareRootToNearestTenth(variance, rationalArg(args, 'criticalValue'), rationalArg(args, 'scale'));
  }),
  'exam13.algebra.nested-linear-expression-output': solver(nestedLinearExpressionOutput),
  'exam13.advanced-math.strict-square-band-integer-count': solver(strictSquareBandIntegerCount),
  'exam13.geometry.triangle-inradius-heron': solver(triangleInradius),
  'exam13.advanced-math.exponential-exponent-transform': solver((args) => {
    const basePower = exactIntegerPowerExponent(rationalArg(args, 'leftBase'), rationalArg(args, 'rightBase'));
    const numerator = sub(mul(basePower, rationalArg(args, 'rightOffset')), rationalArg(args, 'leftOffset'));
    const denominator = sub(rationalArg(args, 'leftMultiplier'), mul(basePower, rationalArg(args, 'rightMultiplier')));
    const x = div(numerator, denominator);
    const square = mul(rationalArg(args, 'answerQuadratic'), mul(x, x));
    return add(add(square, mul(rationalArg(args, 'answerLinear'), x)), rationalArg(args, 'answerConstant'));
  }),
  'exam13.geometry.similar-prism-volume': solver((args) => {
    const baseArea = div(mul(rationalArg(args, 'leg1'), rationalArg(args, 'leg2')), parseRational(2));
    const originalVolume = mul(baseArea, rationalArg(args, 'length'));
    const scale = rationalArg(args, 'linearScale');
    return mul(originalVolume, mul(mul(scale, scale), scale));
  }),
});
