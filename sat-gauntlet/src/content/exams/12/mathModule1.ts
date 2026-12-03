import { buildMcQuestion, buildSprQuestion } from '../../builders';
import type { ChoiceLetter, MathQuestionBase, ModuleId } from '../../../domain/types';

type CommonDraft = Omit<MathQuestionBase, 'id' | 'examId' | 'section' | 'module' | 'source'>;
type McDraft = CommonDraft & {
  readonly options: readonly [string, string, string, string];
  readonly key: ChoiceLetter;
  readonly traps: Readonly<Partial<Record<ChoiceLetter, string>>>;
};
type SprDraft = CommonDraft & { readonly acceptedAnswers: readonly string[] };

const SOURCE = Object.freeze({ kind: 'original' as const, label: 'Original synthetic math item; values and scenario are invented.' });

function authorMc(module: ModuleId, index: number, draft: McDraft) {
  const { options, key, traps, validatorArgs, ...content } = draft;
  const optionValues = { A: options[0], B: options[1], C: options[2], D: options[3] };
  return buildMcQuestion({
    ...content, id: `sat12-math-m${module}-${String(index).padStart(2, '0')}`, examId: 12, section: 'math', module,
    source: SOURCE, validatorArgs: { ...validatorArgs, optionValues }, choices: optionValues,
    correctAnswer: key, distractorRationales: traps,
  });
}

function authorSpr(module: ModuleId, index: number, draft: SprDraft) {
  return buildSprQuestion({
    ...draft, id: `sat12-math-m${module}-${String(index).padStart(2, '0')}`, examId: 12,
    section: 'math', module, source: SOURCE,
  });
}

export const EXAM_12_MATH_MODULE_1 = Object.freeze([
  authorMc(1, 1, {
    domain: 'algebra', skill: 'system-model-and-linear-combination', isContextual: true,
    validatorId: 'exam12.algebra.system-combination',
    validatorArgs: { a: 3, b: 2, c: 26, d: 1, e: 1, f: 10, xMultiplier: 2, yMultiplier: -1, outputOffset: 0 },
    stem: 'A batch of metal tags uses two designs, X and Y. Three X tags and two Y tags have a combined mass of 26 grams, and one tag of each design has a combined mass of 10 grams. How many grams heavier are two X tags than one Y tag?',
    difficulty: 'hard', difficultyEvidence: [
      'Translate two distinct mass statements into a simultaneous system before calculating either unknown.',
      'Solve the coupled equations rather than treating either total as a single-tag measurement.',
      'Substitute back to recover both individual tag masses after eliminating one variable.',
      'Form the requested signed combination only after solving for both masses; it is not either displayed total.',
    ],
    strategy: 'Let x and y be the tag masses; subtract twice x+y=10 from 3x+2y=26, then solve for y and evaluate 2x−y.',
    solution: 'Subtracting 2(x+y=10) from 3x+2y=26 gives x=6. Then y=10−6=4, so 2x−y=12−4=8 grams.',
    options: ['6', '8', '16', '4'], key: 'B', traps: {
      A: 'Trap: report the solved mass of one X tag instead of calculating the requested two-X-minus-one-Y difference.',
      C: 'Trap: subtract the displayed totals 26−10=16, which corresponds to 2x+y rather than the requested 2x−y.',
      D: 'Trap: report the solved mass of one Y tag rather than the requested difference.',
    },
  }),
  authorMc(1, 2, {
    domain: 'advanced-math', skill: 'quadratic-roots-through-affine-variable', isContextual: false,
    validatorId: 'exam12.advanced-math.transformed-quadratic-sum',
    validatorArgs: { a: 1, b: -5, c: 4, variableMultiplier: 2, variableOffset: -1 },
    stem: 'Let u = 2t − 1. If u² − 5u + 4 = 0, what is the sum of all values of t that satisfy the equation?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Factor or solve a quadratic to obtain both possible u-values.',
      'Invert the affine definition separately for each root instead of reporting the u-roots.',
      'Combine the two resulting t-values only after applying the transformation.',
    ],
    strategy: 'Find both roots in u, convert each with t=(u+1)/2, and add the converted values.',
    solution: 'The roots are u=1 and u=4. They give t=1 and t=5/2, whose sum is 7/2.',
    options: ['7/2', '5', '3/2', '5/2'], key: 'A', traps: {
      B: 'Trap: add the two roots of the intermediate variable u and omit the required conversion to t.',
      C: 'Trap: take half the difference between the u-roots rather than summing the transformed roots.',
      D: 'Trap: convert only the greater u-root and fail to include the second solution.',
    },
  }),
  authorMc(1, 3, {
    domain: 'algebra', skill: 'linear-equation-output-transform', isContextual: false,
    validatorId: 'exam12.algebra.linear-equation-transform',
    validatorArgs: { leftMultiplier: 6, leftConstant: -3, rightMultiplier: 3, rightConstant: 11, outputMultiplier: 3, outputOffset: -4 },
    stem: 'The equation 6p − 3 = 3p + 11 determines p. What is the value of 3p − 4?',
    difficulty: 'hard', difficultyEvidence: [
      'Collect variable terms and constants on opposite sides to solve for p.',
      'Substitute the solved value into the separate expression asked for in the question.',
    ],
    strategy: 'Solve the equality for p, then evaluate the requested linear expression.',
    solution: 'Subtract 3p and add 3 to get 3p=14, so p=14/3. Then 3p−4=14−4=10.',
    options: ['8', '10', '14', '2/3'], key: 'B', traps: {
      A: 'Trap: subtract 6 from the right-hand constant 14 after solving instead of evaluating 3p−4.',
      C: 'Trap: report 3p=14, the intermediate product, without applying the requested minus 4.',
      D: 'Trap: substitute p into p−4 instead of 3p−4, giving 14/3−4=2/3.',
    },
  }),
  authorSpr(1, 4, {
    domain: 'advanced-math', skill: 'rational-expression-domain-and-evaluation', isContextual: false,
    validatorId: 'exam12.advanced-math.rational-domain-evaluation',
    validatorArgs: { numeratorA: 1, numeratorB: 0, numeratorC: -1, denominatorA: 1, denominatorB: -1, denominatorC: -6, evaluationInput: 4 },
    stem: 'For R(x) = (x² − 1)/(x² − x − 6), add the excluded x-values from the domain to R(4). What is the result?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Factor the denominator to identify both values excluded by the original rational expression.',
      'Keep the original domain restrictions even if algebraic simplification might cancel a factor.',
      'Evaluate the rational expression at 4 and combine it with the sum of the two excluded values.',
    ],
    strategy: 'Factor the denominator, sum its roots, evaluate the numerator and denominator at 4, then add.',
    solution: 'The denominator factors as (x−3)(x+2), so the excluded values are 3 and −2, with sum 1. R(4)=15/6=5/2, so the requested result is 1+5/2=7/2.',
    acceptedAnswers: ['7/2'],
  }),
  authorMc(1, 5, {
    domain: 'algebra', skill: 'successive-multipliers-and-inverse-model', isContextual: true,
    validatorId: 'exam12.algebra.staged-scale-inverse',
    validatorArgs: { multipliers: ['1.2', '0.75'], finalValue: 81, addedValue: -9 },
    stem: 'A price is first increased by 20%, then reduced by 25%. After both changes, a $9 credit is applied and the displayed price is $81. What was the original price?',
    difficulty: 'hard', difficultyEvidence: [
      'Represent an increase and a decrease as successive multipliers rather than adding their percentages.',
      'Undo the later fixed credit before reversing the compounded percentage changes.',
    ],
    strategy: 'Undo the credit, divide by the product of the two percentage multipliers, and check forward.',
    solution: 'The multiplier product is 1.2·0.75=0.9. Before the credit the value was 81+9=90, so the original was 90/0.9=$100.',
    options: ['120', '75', '100', '81'], key: 'C', traps: {
      A: 'Trap: undo only the 25% reduction by dividing 90 by 0.75, ignoring the earlier increase.',
      B: 'Trap: undo only the 20% increase by dividing 90 by 1.2, ignoring the later reduction.',
      D: 'Trap: report the displayed amount without reversing the credit or either percentage change.',
    },
  }),
  authorMc(1, 6, {
    domain: 'problem-solving-and-data-analysis', skill: 'conditional-probability-from-joint-counts', isContextual: true,
    validatorId: 'exam12.problem-solving-and-data-analysis.conditional-probability',
    validatorArgs: {
      desiredAndCondition: 36, otherConditionCount: 24,
      desiredPassNumerator: 3, desiredPassDenominator: 4,
      otherPassNumerator: 1, otherPassDenominator: 3,
    },
    stem: 'A quality-control batch contains 108 items: 36 are both type A and flagged, 24 other items are flagged, and 48 are unflagged. A second screen passes 3/4 of the type-A flagged items and 1/3 of the other flagged items. If one item that passes both the flag and second screen is selected, what is the probability it is type A?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Identify the flagged items as the restricted sample space after the condition is given.',
      'Combine the two disjoint flagged groups to find the conditional denominator.',
      'Apply each group’s separate second-screen pass rate to find how many flagged items survive the additional screen.',
      'Recompute the conditional sample space using only items that pass both filters, then divide its type-A count by that filtered total.',
    ],
    strategy: 'Apply each second-screen rate to its flagged subgroup, then divide surviving type-A items by all survivors.',
    solution: 'The screen passes 36(3/4)=27 type-A flagged items and 24(1/3)=8 other flagged items. Among the 35 items passing both stages, 27 are type A, so the probability is 27/35.',
    options: ['3/5', '3/4', '8/35', '27/35'], key: 'D', traps: {
      A: 'Trap: use the original flagged counts, 36/(36+24)=3/5, and ignore the second-screen rates.',
      B: 'Trap: report the screen pass rate for type A rather than the probability of type A given a pass.',
      C: 'Trap: divide the 8 surviving non-A items by all 35 survivors, giving the complementary conditional probability.',
    },
  }),
  authorSpr(1, 7, {
    domain: 'advanced-math', skill: 'exponential-decay-time-reversal', isContextual: false,
    validatorId: 'exam12.advanced-math.exponential-time',
    validatorArgs: { initialValue: 640, decayNumerator: 1, decayDenominator: 2, targetValue: 80, period: 4 },
    stem: 'A quantity is modeled by Q(t)=640(1/2)^(t/4). At what value of t does Q(t)=80?',
    difficulty: 'hard', difficultyEvidence: [
      'Rewrite the target as a fraction of the starting amount to identify the required number of halvings.',
      'Translate the exponent count back through the time divisor of 4.',
    ],
    strategy: 'Determine how many factor-of-two reductions turn 640 into 80, then multiply by 4.',
    solution: 'Since 80/640=1/8=(1/2)³, t/4=3 and t=12.',
    acceptedAnswers: ['12'],
  }),
  authorMc(1, 8, {
    domain: 'algebra', skill: 'nested-inequality-under-variable-transformation', isContextual: false,
    validatorId: 'exam12.algebra.nested-inequality-boundary',
    validatorArgs: { coefficient: -6, innerOffset: 9, bound: 3, variableMultiplier: 4, variableOffset: -1, answerMultiplier: 1, answerOffset: 0 },
    stem: 'Let z=4x−1. At what value of x does 7−2(3z−1)<3 reach its equality boundary?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Distribute the negative coefficient and isolate z at the equality boundary.',
      'Keep track of the nested constant shift inside 3z−1 while solving for z.',
      'Invert z=4x−1 to report x rather than the intermediate boundary value.',
    ],
    strategy: 'Set the inequality to equality, solve for z, and substitute into the affine definition of z.',
    solution: 'The left side is 9−6z, so 9−6z=3 gives z=1. Then 4x−1=1, so x=1/2.',
    options: ['1/2', '1', '0', '2'], key: 'A', traps: {
      B: 'Trap: report the equality boundary z=1 without converting it back to x.',
      C: 'Trap: reverse the sign and obtain z=−1, then convert that mistaken boundary through 4x−1=−1 to get x=0.',
      D: 'Trap: add the transform offset twice and report 2 instead of solving 4x−1=1.',
    },
  }),
  authorMc(1, 9, {
    domain: 'advanced-math', skill: 'radical-equation-domain-and-output-transform', isContextual: false,
    validatorId: 'exam12.advanced-math.radical-equation-transform',
    validatorArgs: { radicandMultiplier: 3, radicandOffset: 13, rhsOffset: 1, answerMultiplier: 2, answerOffset: 1 },
    stem: 'The equation √(3x+13)=x+1 has a real solution. What is the value of 2x+1?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Square both sides to obtain a quadratic candidate equation.',
      'Reject any candidate that violates the original radical equation’s nonnegative right side.',
      'Substitute the surviving x-value into the separate requested expression.',
    ],
    strategy: 'Square carefully, solve the resulting quadratic, check each candidate in the original equation, then transform.',
    solution: 'Squaring gives 3x+13=(x+1)², so x²−x−12=0 and x=4 or −3. The value −3 makes x+1 negative, so it is extraneous. At x=4, 2x+1=9.',
    options: ['7', '9', '8', '10'], key: 'B', traps: {
      A: 'Trap: evaluate 2x−1 at the valid root rather than the requested expression 2x+1.',
      C: 'Trap: compute 2x at x=4 and omit the final +1.',
      D: 'Trap: use x=4 but evaluate 2x+2, carrying the radical equation’s +1 into the output.',
    },
  }),
  authorSpr(1, 10, {
    domain: 'algebra', skill: 'decimal-linear-model-solution', isContextual: false,
    validatorId: 'exam12.algebra.decimal-linear-balance',
    validatorArgs: { leftMultiplier: 2, leftConstant: '3.2', rightMultiplier: 0, rightConstant: '35.2' },
    stem: 'Solve 0.8(2.5x+4)=35.2. What is x?',
    difficulty: 'hard', difficultyEvidence: [
      'Distribute the decimal factor across both terms in the parentheses.',
      'Undo the resulting constant before dividing by the coefficient of x.',
    ],
    strategy: 'Expand the left side, subtract its constant, and divide by the remaining coefficient.',
    solution: 'The equation becomes 2x+3.2=35.2, so 2x=32 and x=16.',
    acceptedAnswers: ['16'],
  }),
  authorMc(1, 11, {
    domain: 'problem-solving-and-data-analysis', skill: 'expected-value-without-replacement', isContextual: true,
    validatorId: 'exam12.problem-solving-and-data-analysis.two-draw-expectation',
    validatorArgs: { wantedCount: 3, otherCount: 2, payoutWW: 20, payoutWO: 5, payoutOO: 0 },
    stem: 'A pouch contains 3 green and 2 yellow tiles. Two tiles are drawn without replacement. A green-green pair earns $20, a mixed-color pair earns $5, and a yellow-yellow pair earns $0. What is the expected payout?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Find the three mutually exclusive two-draw outcomes using combinations or ordered probabilities without replacement.',
      'Account for both possible orders in the mixed-color outcome.',
      'Weight each stated payout by its event probability and add the expected contributions.',
    ],
    strategy: 'Compute the probabilities of GG, one of each, and YY, then form the payout-weighted sum.',
    solution: 'The probabilities are 3/10 for GG, 6/10 for a mixed pair, and 1/10 for YY. The expectation is 20(3/10)+5(6/10)+0(1/10)=$9.',
    options: ['6', '15/2', '9', '48/5'], key: 'C', traps: {
      A: 'Trap: count only the green-green payout contribution and ignore the mixed-color outcomes.',
      B: 'Trap: count only one of the two mixed-color draw orders, giving 20(3/10)+5(3/10)=15/2.',
      D: 'Trap: calculate as if the first tile were replaced, producing 20(9/25)+5(12/25)=48/5.',
    },
  }),
  authorMc(1, 12, {
    domain: 'algebra', skill: 'absolute-value-equation-sum-of-roots', isContextual: false,
    validatorId: 'exam12.algebra.absolute-equation-root-sum',
    validatorArgs: { absoluteSlope: 3, absoluteOffset: -5, rhsSlope: 2, rhsOffset: 1 },
    stem: 'The equation |3x−5|=2x+1 has two real solutions. What is their sum?',
    difficulty: 'hard', difficultyEvidence: [
      'Split the absolute-value equation into its positive and negative cases.',
      'Check both candidate roots against the sign condition and the original right side before summing.',
    ],
    strategy: 'Solve 3x−5=2x+1 and −(3x−5)=2x+1, then check both cases.',
    solution: 'The first case gives x=6; the second gives x=4/5. Both satisfy the equation, so the sum is 34/5.',
    options: ['34/5', '6', '4/5', '26/5'], key: 'A', traps: {
      B: 'Trap: report only the solution from the branch where the expression inside the absolute value is positive.',
      C: 'Trap: report only the solution from the negative branch and overlook the other valid root.',
      D: 'Trap: subtract the two roots instead of adding them as requested.',
    },
  }),
  authorMc(1, 13, {
    domain: 'advanced-math', skill: 'quadratic-level-set-through-affine-input', isContextual: false,
    validatorId: 'exam12.advanced-math.quadratic-level-transform-sum',
    validatorArgs: { constant: -1, target: 3, variableMultiplier: -2, variableOffset: 5 },
    stem: 'Define f(u)=u²−1 and u=5−2x. What is the sum of the x-values for which f(u)=3?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Undo the outer subtraction in the function equation to find the required squared value.',
      'Account for both positive and negative inner-variable solutions.',
      'Invert the decreasing affine input transformation for both values before summing x.',
    ],
    strategy: 'Solve u²−1=3, convert u=±2 through u=5−2x, and add the two x-values.',
    solution: 'The level equation gives u²=4, so u=2 or −2. These correspond to x=3/2 and x=7/2, whose sum is 5.',
    options: ['0', '3/2', '7/2', '5'], key: 'D', traps: {
      A: 'Trap: assume the transformed roots are opposites and their sum cancels, overlooking the nonzero affine offset.',
      B: 'Trap: convert only u=2 and omit the second solution u=−2.',
      C: 'Trap: convert only u=−2 and omit the second solution u=2.',
    },
  }),
  authorMc(1, 14, {
    domain: 'geometry-and-trigonometry', skill: 'right-triangle-area-from-hypotenuse', isContextual: true,
    validatorId: 'exam12.geometry-and-trigonometry.right-triangle-area',
    validatorArgs: { base: 12, hypotenuse: 13 },
    stem: 'A temporary accessibility ramp forms a right triangle with a horizontal base of 12 feet and a sloping side of 13 feet. What is the triangular area, in square feet?',
    difficulty: 'hard', difficultyEvidence: [
      'Derive the perpendicular height from the two displayed side lengths with the Pythagorean theorem.',
      'Use the derived height in the triangle-area formula and distinguish area from side length.',
    ],
    strategy: 'Find the missing leg from 12²+h²=13², then compute half of base times height.',
    solution: 'The height is √(169−144)=5 feet. The area is (12·5)/2=30 square feet.',
    options: ['60', '30', '78', '13'], key: 'B', traps: {
      A: 'Trap: multiply the base and height but omit the factor of one-half for a triangle.',
      C: 'Trap: use the sloping hypotenuse as the perpendicular height, giving (12·13)/2 = 78.',
      D: 'Trap: report the hypotenuse length as though it were the requested area.',
    },
  }),
  authorSpr(1, 15, {
    domain: 'advanced-math', skill: 'radical-equation-domain-and-linear-output', isContextual: false,
    validatorId: 'exam12.advanced-math.radical-equation-transform',
    validatorArgs: { radicandMultiplier: 3, radicandOffset: 34, rhsOffset: 2, answerMultiplier: 3, answerOffset: -7 },
    stem: 'The equation √(3x+34)=x+2 has a real solution. What is the value of 3x−7?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Square the equation and collect terms into a quadratic rather than approximating the radical.',
      'Check the candidate roots in the unsquared equation, including the sign of x+2.',
      'Apply the final affine expression only after the valid x-value is established.',
    ],
    strategy: 'Square, solve the resulting quadratic, test both candidates against the original radical, then calculate 3x−7.',
    solution: 'Squaring gives 3x+34=(x+2)², or x²+x−30=0, with roots 5 and −6. The negative root makes x+2<0, so x=5. Then 3x−7=8.',
    acceptedAnswers: ['8'],
  }),
  authorMc(1, 16, {
    domain: 'algebra', skill: 'linear-fraction-equation', isContextual: false,
    validatorId: 'exam12.algebra.linear-fraction-equation',
    validatorArgs: { leftScale: 5, leftShift: 2, leftDenominator: 3, rightScale: 2, rightShift: 1, rightDenominator: 2 },
    stem: 'Solve 5(x−2)/3=(2x+1)/2. What is x?',
    difficulty: 'hard', difficultyEvidence: [
      'Clear both denominators while preserving each expression’s grouped numerator.',
      'Collect the resulting linear terms and constants without dropping the negative shift.',
    ],
    strategy: 'Cross-multiply to obtain 10(x−2)=3(2x+1), then isolate x.',
    solution: 'Expanding gives 10x−20=6x+3, so 4x=23 and x=23/4.',
    options: ['11/3', '21/4', '23/4', '5'], key: 'C', traps: {
      A: 'Trap: cancel the denominators instead of cross-multiplying, then solve 5(x−2)=2x+1.',
      B: 'Trap: clear denominators but fail to multiply the right-hand constant 1 by 3, producing 10(x−2)=6x+1.',
      D: 'Trap: cross-multiply the variable terms but omit the +1 in the right numerator, producing 10(x−2)=6x.',
    },
  }),
  authorMc(1, 17, {
    domain: 'problem-solving-and-data-analysis', skill: 'compare-rates-in-percentage-points', isContextual: true,
    validatorId: 'exam12.problem-solving-and-data-analysis.rate-difference',
    validatorArgs: { firstSuccesses: 18, firstTotal: 40, secondSuccesses: 24, secondTotal: 60, direction: 'first-minus-second' },
    stem: 'In two separate trial groups, 18 of 40 participants and 24 of 60 participants completed a task. By how many percentage points does the first group’s completion rate exceed the second group’s rate?',
    difficulty: 'hard', difficultyEvidence: [
      'Convert each ratio to its own percentage before making a comparison.',
      'Subtract percentages as percentage points rather than using a relative percent change.',
    ],
    strategy: 'Compute 18/40 and 24/60 as percentages, then subtract the second rate from the first.',
    solution: 'The rates are 45% and 40%, so the first exceeds the second by 5 percentage points.',
    options: ['6', '10', '40', '5'], key: 'D', traps: {
      A: 'Trap: subtract the raw success counts 24−18 instead of comparing the two percentages.',
      B: 'Trap: compare the percentage numerators 45 and 40 with an extra factor of two.',
      C: 'Trap: report the second group’s 40% rate instead of the difference between rates.',
    },
  }),
  authorMc(1, 18, {
    domain: 'geometry-and-trigonometry', skill: 'linear-map-distance-squared', isContextual: false,
    validatorId: 'exam12.geometry-and-trigonometry.transformed-distance-squared',
    validatorArgs: { x1: -2, y1: 1, x2: 4, y2: 5, m11: 2, m12: 0, m21: 0, m22: -1 },
    stem: 'A coordinate transformation sends (x,y) to (2x+3, −y+4). What is the square of the distance between the images of A(−2,1) and B(4,5)?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Apply both components of the affine map to both points while preserving the sign in the second coordinate.',
      'Find the horizontal and vertical differences between the transformed points.',
      'Square and add those differences as requested, without taking a final square root.',
    ],
    strategy: 'Transform each point, subtract the image coordinates, then compute the squared distance.',
    solution: 'The images are A′(−1,3) and B′(11,−1). Their differences are 12 and −4, so the squared distance is 12²+(-4)²=160.',
    options: ['160', '80', '144', '16'], key: 'A', traps: {
      B: 'Trap: divide the squared distance by two even though the distance formula has no area factor.',
      C: 'Trap: square only the horizontal difference and omit the vertical contribution.',
      D: 'Trap: square only the vertical difference and omit the horizontal contribution.',
    },
  }),
  authorSpr(1, 19, {
    domain: 'algebra', skill: 'decimal-equation-with-distribution', isContextual: false,
    validatorId: 'exam12.algebra.decimal-linear-balance',
    validatorArgs: { leftMultiplier: '1.2', leftConstant: 9, rightMultiplier: 1, rightConstant: 13 },
    stem: 'Solve 0.4(3m+5)+7=0.2(5m+10)+11. What is m?',
    difficulty: 'hard', difficultyEvidence: [
      'Distribute each decimal coefficient across its entire parenthetical expression.',
      'Combine constants on both sides before isolating the variable.',
    ],
    strategy: 'Expand both sides, compare the resulting linear coefficients, and solve.',
    solution: 'The equation becomes 1.2m+9=1.0m+13, so 0.2m=4 and m=20.',
    acceptedAnswers: ['20'],
  }),
  authorMc(1, 20, {
    domain: 'advanced-math', skill: 'composition-with-domain-condition', isContextual: false,
    validatorId: 'exam12.advanced-math.composition-root-condition',
    validatorArgs: { target: 11, outputOffset: 2, outputMultiplier: 1, innerConstant: 0, innerMultiplier: 3, innerOffset: -3, positiveOnly: true },
    stem: 'Let f(u)=u², u=3x−3, and g(x)=f(u)+2. If g(x)=11 and x>0, what is x?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Undo the outer calibration to determine the possible values of the inner quadratic input.',
      'Solve both branches of the square equation and invert the affine definition of u.',
      'Use the stated x>0 condition to select one of the two mathematically possible inputs.',
    ],
    strategy: 'Solve (3x−3)²=9, obtain both roots, then apply x>0.',
    solution: 'The equation gives (3x−3)²=9, so 3x−3=±3. Thus x=2 or 0; the condition x>0 selects x=2.',
    options: ['0', '2', '3', '-2'], key: 'B', traps: {
      A: 'Trap: select the excluded equality case x=0 even though the question requires x>0.',
      C: 'Trap: report u=3 as x without inverting u=3x−3.',
      D: 'Trap: reverse the sign when solving the negative branch and overlook the positive-domain condition.',
    },
  }),
  authorMc(1, 21, {
    domain: 'problem-solving-and-data-analysis', skill: 'linear-trend-extrapolation', isContextual: true,
    validatorId: 'exam12.problem-solving-and-data-analysis.affine-function-evaluation',
    validatorArgs: { x1: 2, y1: 11, x2: 4, y2: 17, targetX: 9, outputMultiplier: '1/2', outputOffset: 4 },
    stem: 'A machine records readings of 11, 17, and 23 at control inputs 2, 4, and 6, respectively, following an affine pattern. A dashboard reports one-half of the machine reading plus 4. What dashboard reading corresponds to control input 9?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Infer the sensor’s rate of change from the input-reading pairs rather than using a rate supplied by the stem.',
      'Recover the sensor’s additive offset and extrapolate its affine model to input 9.',
      'Apply the dashboard’s separate scale and offset only after finding the extrapolated sensor reading.',
    ],
    strategy: 'Find the sensor slope and intercept, predict its reading at 9, then apply the dashboard conversion.',
    solution: 'The sensor slope is (17−11)/(4−2)=3, and its intercept is 11−3(2)=5. At input 9 the sensor reads 3(9)+5=32. The dashboard reports 32/2+4=20.',
    options: ['35/2', '16', '20', '32'], key: 'C', traps: {
      A: 'Trap: omit the sensor intercept, use 3·9=27, then apply the dashboard conversion: 27/2+4=35/2.',
      B: 'Trap: find the correct sensor reading 32 and apply the one-half scale but omit the dashboard’s +4 offset.',
      D: 'Trap: report the extrapolated sensor reading 32 before applying the dashboard conversion.',
    },
  }),
  authorMc(1, 22, {
    domain: 'geometry-and-trigonometry', skill: 'sector-area-pi-coefficient', isContextual: false,
    validatorId: 'exam12.geometry-and-trigonometry.sector-pi-coefficient',
    validatorArgs: { angleDegrees: 80, outerRadius: 9, innerRadius: 0 },
    stem: 'A sector of a circle has radius 9 and central angle 80°. Its area is cπ. What is c?',
    difficulty: 'hard', difficultyEvidence: [
      'Use the central angle as a fraction of a full 360° circle.',
      'Multiply that fraction by the squared radius and report only the coefficient of π.',
    ],
    strategy: 'Compute (80/360)·9² and simplify the coefficient.',
    solution: 'The coefficient is (80/360)·81=(2/9)·81=18, so the area is 18π.',
    options: ['12', '9', '27', '18'], key: 'D', traps: {
      A: 'Trap: use the radius 9 as the area factor and multiply by 80/60 instead of squaring and using 360 degrees.',
      B: 'Trap: report the radius as the coefficient, omitting the sector fraction and square.',
      C: 'Trap: use three times the radius squared divided by 9, applying an incorrect angle fraction.',
    },
  }),
]);
