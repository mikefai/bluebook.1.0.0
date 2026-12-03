import type { ChoiceLetter } from '../../../domain/types';
import type { MathValidator, MathValidatorResult } from '../validatorRegistry';

type Args = Record<string, unknown>;
const LETTERS: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];
function record(input: unknown): Args {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) throw new TypeError('Exam 14 arguments must be an object.');
  return input as Args;
}
function n(args: Args, key: string): number {
  const value = args[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError(`Exam 14 ${key} must be finite.`);
  return value;
}
function fraction(numerator: number, denominator: number): string {
  let x = Math.abs(numerator);
  let y = Math.abs(denominator);
  while (y !== 0) [x, y] = [y, x % y];
  const divisor = x || 1;
  const sign = Math.sign(numerator) * Math.sign(denominator) < 0 ? '-' : '';
  return `${sign}${Math.abs(numerator) / divisor}/${Math.abs(denominator) / divisor}`;
}
function solve(method: string, a: number, b: number, c: number, d: number, args: Args): number {
  switch (method) {
    case 'linear': return (c - b) / a;
    case 'ratio-change-count': return a * c / (b - a) + d;
    case 'two-sided-linear': return (d - b) / (a - c);
    case 'break-even': return (d - b) / (a - c);
    case 'delayed-rate-total': return a * b + c * (b - d);
    case 'consecutive-multiples-largest': return a / c + b * (c - 1) / 2;
    case 'linear-rational-equation': return (n(args, 'e') * c - b * n(args, 'f')) / (a * n(args, 'f') - d * c);
    case 'scaled-linear-equation': return (n(args, 'e') - d) * c / a + b;
    case 'system-x': {
      const determinant = a * n(args, 'e') - b * d;
      return (c * n(args, 'e') - b * n(args, 'f')) / determinant;
    }
    case 'system': return (a * d + b * c) / (a + b);
    case 'linear-model': return b + ((d - b) / (c - a)) * (n(args, 'e') - a);
    case 'system-output': {
      const determinant = a * n(args, 'e') - b * d;
      const x = (c * n(args, 'e') - b * n(args, 'f')) / determinant;
      const y = (a * n(args, 'f') - c * d) / determinant;
      return x + y;
    }
    case 'parameterized-system': {
      const determinant = a * n(args, 'e') - b * d;
      const x = (c * n(args, 'e') - b * n(args, 'f')) / determinant;
      const y = (a * n(args, 'f') - c * d) / determinant;
      return n(args, 'g') * x + n(args, 'h') * y + n(args, 'i');
    }
    case 'sequence': return c * (2 * a + (c - 1) * b) / 2;
    case 'sequence-observed': {
      const count = n(args, 'e');
      const increment = (d - b) / (c - a);
      const first = b - (a - 1) * increment;
      return count * (2 * first + (count - 1) * increment) / 2;
    }
    case 'discount': return a * (1 - b) + c;
    case 'discount-tax': return (a * (1 - b) + c) * (1 + d);
    case 'compound-discount': return a * (1 - b) * (1 - c) + d;
    case 'roots-sum': return -b / a;
    case 'roots-product': return c / a;
    case 'quadratic-double-root-constant': return b * b / (4 * a);
    case 'factored-quadratic-value': return a * (d - b) * (d - c);
    case 'quadratic-root-difference': return Math.sqrt(b * b - 4 * a * c) / Math.abs(a);
    case 'quadratic-vertex-equation': return b + Math.sqrt((d - c) / a);
    case 'rational-hole-parameter': return -(a * b * b + c) / b;
    case 'transformed-root-product': {
      const rootSum = -b / a;
      const rootProduct = c / a;
      const multiplier = n(args, 'd');
      const offset = n(args, 'e');
      return multiplier * multiplier * rootProduct + multiplier * offset * rootSum + offset * offset;
    }
    case 'transformed-root-sum': return -b / a * c + 2 * d;
    case 'compose': return a * (b * c + d) + c;
    case 'rational': return (a * c + b) / d;
    case 'weighted': return (a * b + c * d) / (b + d);
    case 'weighted-mean-inverse': return (d * (a + c) - a * b) / c;
    case 'rate': return (c - a) / (d - b);
    case 'proportion': return a / (a + b);
    case 'conditional-proportion': return a / (b - c);
    case 'two-draw-probability': {
      const total = a + b + c;
      return a / total * b / (total - 1);
    }
    case 'percent': return a * b / 100;
    case 'compound-percent': return a * (1 - b / 100) * (1 - c / 100) + d;
    case 'pythagorean': return Math.sqrt(a * a + b * b);
    case 'area-scale': return a * b * b;
    case 'circle': return a * b * b * c * c;
    case 'trig': return a / b;
    case 'trig-side': return a / b * c * d;
    case 'area-scale-dimensions': return a * b * c * c;
    case 'area-growth': return a * b * b - a;
    case 'rectangle-area-perimeter': {
      const width = (a / 2 - c) / (b + 1);
      return width * (b * width + c);
    }
    case 'annulus-area': return a * (b * b - c * c);
    case 'scaled-right-triangle-area': {
      const originalHypotenuse = Math.sqrt(a * a + b * b);
      const scale = c / originalHypotenuse;
      return 0.5 * a * b * scale * scale;
    }
    case 'volume': return a * b * b * b;
    case 'scaled-volume': return a * b * b * b / c;
    case 'quadratic-value': return a * c * c + b * c + d;
    case 'quadratic-composed': {
      const input = n(args, 'e') * n(args, 'f') + n(args, 'g');
      return a * input * input + b * input + c;
    }
    case 'quadratic-composition-inverse-less-than': {
      const target = n(args, 'f');
      const vertex = n(args, 'b');
      const radicand = (target - c) / a;
      if (radicand < 0) throw new RangeError('The displayed quadratic target has no real preimage.');
      const root = Math.sqrt(radicand);
      const candidates = [vertex - root, vertex + root].map((y) => (y - n(args, 'e')) / n(args, 'd')).filter((x) => x < n(args, 'g'));
      if (candidates.length !== 1) throw new RangeError('The displayed restriction must select exactly one input.');
      return candidates[0]!;
    }
    case 'quadratic-composition-inverse-positive': {
      const target = n(args, 'f');
      const discriminant = b * b - 4 * a * (c - target);
      if (discriminant < 0) throw new RangeError('The displayed composite has no real input.');
      const ys = [(-b - Math.sqrt(discriminant)) / (2 * a), (-b + Math.sqrt(discriminant)) / (2 * a)];
      const candidates = ys.map((y) => (y - n(args, 'e')) / n(args, 'd')).filter((x) => x > n(args, 'g'));
      if (candidates.length !== 1) throw new RangeError('The displayed domain must select exactly one input.');
      return candidates[0]!;
    }
    case 'nested-quadratic-interval-branch': {
      const firstFactor = n(args, 'a');
      const secondFactor = n(args, 'b');
      const target = n(args, 'c');
      const lowerBound = n(args, 'd');
      const upperBound = n(args, 'e');
      if (target < 0) throw new RangeError('The displayed outer square target cannot be negative.');
      if (lowerBound >= upperBound) throw new RangeError('The displayed open interval must have increasing bounds.');
      const innerTargets = target === 0 ? [0] : [-Math.sqrt(target), Math.sqrt(target)];
      const roots = innerTargets.flatMap((innerTarget) => {
        const linear = secondFactor - firstFactor;
        const constant = -firstFactor * secondFactor - innerTarget;
        const discriminant = linear * linear - 4 * constant;
        if (discriminant < 0) return [];
        const radical = Math.sqrt(discriminant);
        return [(-linear - radical) / 2, (-linear + radical) / 2];
      });
      const candidates = roots.filter((x) => x > lowerBound && x < upperBound);
      if (candidates.length !== 1) throw new RangeError('The interval must select exactly one nested-quadratic branch.');
      return candidates[0]!;
    }
    case 'factored-composition-target-root-positive': {
      if (n(args, 'e') !== d) throw new RangeError('This factor-root validator requires the target to equal the displayed constant.');
      const roots = [0, b, c].filter((x) => x > 0);
      if (roots.length !== 1) throw new RangeError('The positive-input restriction must select exactly one factor root.');
      return roots[0]!;
    }
    case 'restricted-rational-quadratic': {
      const target = b;
      const radicand = target * target - 4 * a;
      if (radicand < 0) throw new RangeError('The displayed rational equation has no real solution.');
      const candidates = [(target - Math.sqrt(radicand)) / 2 - 2, (target + Math.sqrt(radicand)) / 2 - 2].filter((x) => x > c && x !== 2 && x !== -2);
      if (candidates.length !== 1) throw new RangeError('The domain restriction must select exactly one allowed solution.');
      return candidates[0]!;
    }
    case 'difference-squares-inverse': return (d / a + c) / b;
    case 'quadratic-discriminant-parameter': {
      const candidates = [a, a + b].filter((k) => k > c);
      if (candidates.length !== 1) throw new RangeError('The parameter restriction must select exactly one discriminant root.');
      return candidates[0]!;
    }
    case 'linear-model-inverse': return a + (n(args, 'e') - b) * (c - a) / (d - b);
    case 'linear-models-intersection': {
      const firstSlope = (n(args, 'd') - b) / (c - a);
      const firstIntercept = b - firstSlope * a;
      const secondSlope = (n(args, 'h') - n(args, 'f')) / (n(args, 'g') - n(args, 'e'));
      const secondIntercept = n(args, 'f') - secondSlope * n(args, 'e');
      if (firstSlope === secondSlope) throw new RangeError('The displayed linear models do not have a unique intersection.');
      return (secondIntercept - firstIntercept) / (firstSlope - secondSlope);
    }
    case 'quadratic-linear-intersection': {
      const lineSlope = n(args, 'd');
      const lineIntercept = n(args, 'e');
      const bound = n(args, 'f');
      const linear = -2 * a * b - lineSlope;
      const constant = a * b * b + c - lineIntercept;
      const discriminant = linear * linear - 4 * a * constant;
      if (discriminant < 0) throw new RangeError('The displayed line and quadratic do not intersect in real inputs.');
      const roots = [(-linear - Math.sqrt(discriminant)) / (2 * a), (-linear + Math.sqrt(discriminant)) / (2 * a)].filter((x) => x > bound);
      if (roots.length !== 1) throw new RangeError('The displayed bound must select exactly one intersection.');
      return roots[0]!;
    }
    case 'weighted-size-inverse': return a * (d - b) / (c - d);
    case 'compound-percent-inverse': return (a - d) / ((1 - b / 100) * (1 - c / 100));
    case 'compound-unit-rate-inverse': return d * 1000 * c / (a * b * 60);
    case 'cylindrical-bottle-count-from-output': return d * 1000 / (30 * a * a * b * c);
    case 'scaled-diagonal-missing-leg': return Math.sqrt((b * d / c) ** 2 - a * a);
    case 'scaled-rectangle-diagonal-area': return (((a * c / b) ** 2) - d * d) / 2;
    case 'rectangle-quadratic-side-area': {
      const halfPerimeter = a / 2;
      const constant = b - halfPerimeter;
      const discriminant = 1 - 4 * constant;
      const width = (-1 + Math.sqrt(discriminant)) / 2;
      if (width <= 0) throw new RangeError('The displayed perimeter gives no positive width.');
      return width * (width * width + b);
    }
    case 'annulus-inner-radius-inverse': return Math.sqrt(b * b - d / (a * c * c));
    case 'trig-hypotenuse-from-model-side': return c * b / (a * d);
    case 'volume-original-from-scaled': return a * c / (b * b * b);
    case 'difference-squares': return (a - b) * (a + b);
    case 'combined-difference-squares': return c * (a - b) * (a + b) - d * (a - b);
    case 'mean': return (a + b + c) / 3;
    case 'unit-rate': return a * b / c;
    case 'probability': return a / (a + b + c);
    case 'probability-exclusive-multiples': {
      const gcd = (left: number, right: number): number => right === 0 ? Math.abs(left) : gcd(right, left % right);
      const lcm = (left: number, right: number): number => left * right / gcd(left, right);
      const lcmAB = lcm(b, c);
      const lcmAC = lcm(b, d);
      const lcmBC = lcm(c, d);
      const lcmABC = lcm(lcmAB, d);
      const exactlyOne = Math.floor(a / b) + Math.floor(a / c) + Math.floor(a / d)
        - 2 * (Math.floor(a / lcmAB) + Math.floor(a / lcmAC) + Math.floor(a / lcmBC))
        + 3 * Math.floor(a / lcmABC);
      return exactlyOne / a;
    }
    case 'compound-unit-rate': return a * b * c * 60 / (d * 1000);
    case 'parameter-system': return (c - b * d) / a;
    case 'restricted-rational': {
      if (c === d) throw new RangeError('The evaluated input is excluded from the displayed denominator.');
      return (a * c + b) / (c - d);
    }
    case 'factor-cancel': {
      if (a === b) throw new RangeError('The input equals the excluded denominator root.');
      return a + b;
    }
    case 'factor-three': {
      if (a === b) throw new RangeError('The input equals the excluded denominator root.');
      return 3 * (a + b);
    }
    case 'function-model': return a * (b * c + d) + c;
    case 'factored-cubic-composition': {
      const input = n(args, 'e');
      const inner = a * (input - b) * (input - c);
      return input * inner + d;
    }
    case 'annulus-scaled-area': return a * (b * b - c * c) * d * d;
    case 'compound-units': return a * b / (c * d);
    case 'geometry-synthesis': return Math.sqrt(a * a + b * b) * c / d;
    case 'triangle-area-scaled': return 0.5 * a * b * c * d * d;
    default: throw new RangeError(`Unknown Exam 14 calculation ${method}.`);
  }
}
function result(argsInput: unknown, method: string): MathValidatorResult {
  const args = record(argsInput);
  const answer = solve(method, n(args, 'a'), n(args, 'b'), n(args, 'c'), n(args, 'd'), args);
  if (!Number.isFinite(answer)) throw new RangeError('Exam 14 calculation is not finite.');
  if (args.format === 'spr') {
    if (method === 'linear-rational-equation') {
      const numerator = n(args, 'e') * n(args, 'c') - n(args, 'b') * n(args, 'f');
      const denominator = n(args, 'a') * n(args, 'f') - n(args, 'd') * n(args, 'c');
      return { format: 'spr', acceptedAnswers: [fraction(numerator, denominator)] };
    }
    if (method === 'conditional-proportion') return { format: 'spr', acceptedAnswers: [fraction(n(args, 'a'), n(args, 'b') - n(args, 'c'))] };
    if (method === 'two-draw-probability') {
      const total = n(args, 'a') + n(args, 'b') + n(args, 'c');
      return { format: 'spr', acceptedAnswers: [fraction(n(args, 'a') * n(args, 'b'), total * (total - 1))] };
    }
    return { format: 'spr', acceptedAnswers: [Number(answer.toPrecision(12)).toString()] };
  }
  const options = args.optionValues;
  if (typeof options !== 'object' || options === null || Array.isArray(options)) throw new TypeError('Exam 14 MC options are required.');
  const entries = options as Record<string, unknown>;
  const key = LETTERS.find((letter) => Number(entries[letter]) === Number(answer.toPrecision(12)));
  if (!key) throw new RangeError(`Exam 14 computed answer ${answer} is absent from the options.`);
  return { format: 'mc', correctAnswer: key };
}
const validator = (method: string): MathValidator => (args) => result(args, method);

export const EXAM_14_MATH_VALIDATORS: Readonly<Record<string, MathValidator>> = Object.freeze({
  'exam14.algebra.linear-output-01': validator('linear'),
  'exam14.algebra.fixed-rate-02': validator('linear-model'),
  'exam14.problem-solving-and-data-analysis.ratio-update-03': validator('ratio-change-count'),
  'exam14.advanced-math.quadratic-composition-inverse-04': validator('quadratic-composition-inverse-less-than'),
  'exam14.algebra.rational-equation-05': validator('linear-rational-equation'),
  'exam14.algebra.two-sided-linear-06': validator('two-sided-linear'),
  'exam14.algebra.break-even-07': validator('break-even'),
  'exam14.algebra.discounted-fee-08': validator('discount'),
  'exam14.algebra.delayed-rate-09': validator('delayed-rate-total'),
  'exam14.algebra.sequence-total-10': validator('sequence-observed'),
  'exam14.algebra.linear-equation-11': validator('linear'),
  'exam14.algebra.consecutive-multiples-12': validator('consecutive-multiples-largest'),
  'exam14.algebra.scaled-linear-13': validator('scaled-linear-equation'),
  'exam14.algebra.system-combination-14': validator('system-output'),
  'exam14.algebra.system-x-15': validator('system-x'),
  'exam14.advanced-math.roots-product-16': validator('roots-product'),
  'exam14.advanced-math.rational-hole-17': validator('rational-hole-parameter'),
  'exam14.advanced-math.factored-composition-root-18': validator('nested-quadratic-interval-branch'),
  'exam14.advanced-math.rational-restriction-equation-19': validator('restricted-rational-quadratic'),
  'exam14.advanced-math.quadratic-composition-inverse-20': validator('quadratic-composition-inverse-positive'),
  'exam14.advanced-math.difference-squares-inverse-21': validator('difference-squares-inverse'),
  'exam14.advanced-math.double-root-parameter-22': validator('quadratic-discriminant-parameter'),
  'exam14.advanced-math.transformed-root-product-23': validator('transformed-root-product'),
  'exam14.advanced-math.factored-quadratic-24': validator('factored-quadratic-value'),
  'exam14.advanced-math.quadratic-value-25': validator('quadratic-value'),
  'exam14.advanced-math.roots-sum-26': validator('roots-sum'),
  'exam14.algebra.linear-model-inverse-27': validator('linear-models-intersection'),
  'exam14.advanced-math.root-difference-28': validator('quadratic-root-difference'),
  'exam14.advanced-math.quadratic-linear-intersection-29': validator('quadratic-linear-intersection'),
  'exam14.algebra.linear-30': validator('linear'),
  'exam14.problem-solving-and-data-analysis.weighted-size-inverse-31': validator('weighted-size-inverse'),
  'exam14.advanced-math.average-rate-32': validator('rate'),
  'exam14.problem-solving-and-data-analysis.proportion-33': validator('conditional-proportion'),
  'exam14.problem-solving-and-data-analysis.percent-inverse-34': validator('compound-percent-inverse'),
  'exam14.problem-solving-and-data-analysis.exclusive-multiples-35': validator('probability-exclusive-multiples'),
  'exam14.problem-solving-and-data-analysis.compound-unit-rate-inverse-36': validator('cylindrical-bottle-count-from-output'),
  'exam14.problem-solving-and-data-analysis.probability-37': validator('two-draw-probability'),
  'exam14.geometry.scaled-diagonal-missing-leg-38': validator('scaled-rectangle-diagonal-area'),
  'exam14.geometry.quadratic-side-rectangle-area-39': validator('rectangle-quadratic-side-area'),
  'exam14.geometry.annulus-inner-radius-inverse-40': validator('annulus-inner-radius-inverse'),
  'exam14.geometry.trig-side-inverse-41': validator('trig-hypotenuse-from-model-side'),
  'exam14.geometry.volume-inverse-42': validator('volume-original-from-scaled'),
  'exam14.geometry.pythagorean-43': validator('triangle-area-scaled'),
  'exam14.geometry.scaled-right-triangle-area-44': validator('scaled-right-triangle-area'),
});

export const EXAM_14_VALIDATOR_IDS = Object.freeze(Object.keys(EXAM_14_MATH_VALIDATORS));
