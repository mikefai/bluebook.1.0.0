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

export const EXAM_12_MATH_MODULE_2 = Object.freeze([
  authorMc(2, 1, {
    domain: 'algebra', skill: 'linear-two-constraint-cost-model-and-sequential-adjustment', isContextual: true,
    validatorId: 'exam12.algebra.linear-two-constraint-price',
    validatorArgs: { firstWeight: 3, firstQuote: 29, secondWeight: 8, secondQuote: 49, targetWeight: 6, surchargeMultiplier: '1.1', fixedCredit: 3 },
    stem: 'A courier’s pre-surcharge delivery fee is modeled by F(w)=b+rw dollars, where w is package mass in kilograms. A 3-kg parcel has a pre-surcharge fee of $29, and an 8-kg parcel has a pre-surcharge fee of $49. A 6-kg parcel is then charged a 10% fuel surcharge and receives a $3 account credit. What is the final charge in dollars?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Translate two measured package fees into simultaneous linear constraints, eliminate the fixed charge, and recover the per-kilogram rate and fixed charge.',
      'Apply the recovered linear model to a third package weight that is not one of the quoted observations.',
      'Apply the 10% surcharge and fixed account credit in the stated order to get the final amount.',
    ],
    strategy: 'Solve the two fee equations for b and r, evaluate F(6), and apply the surcharge and credit.',
    solution: 'The quotes give b+3r=29 and b+8r=49. Subtracting gives 5r=20, so r=4 and b=17. The 6-kg pre-surcharge fee is 17+6(4)=41. After the 10% surcharge it is 41(1.1)=45.1; subtracting the $3 credit gives $42.10.',
    options: ['41', '42.1', '45.1', '38'], key: 'B', traps: {
      A: 'Trap: report the 6-kg model fee of $41 before applying either the surcharge or account credit.',
      C: 'Trap: add the 10% surcharge to $41 to get $45.10, but forget to subtract the $3 credit.',
      D: 'Trap: subtract the $3 credit from $41 but omit the 10% surcharge, giving $38.',
    },
  }),
  authorMc(2, 2, {
    domain: 'advanced-math', skill: 'cubic-roots-through-affine-input-and-condition', isContextual: false,
    validatorId: 'exam12.advanced-math.affine-cubic-roots',
    validatorArgs: { polynomialRoots: [-2, 1, 5], variableMultiplier: -2, variableOffset: 3 },
    stem: 'Let u=3−2x. The equation (u+2)(u−1)(u−5)=0 has three roots in u. What is the sum of the positive x-values corresponding to those roots?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Identify all three roots of the factored cubic in its intermediate variable.',
      'Invert a decreasing affine transformation for each root, taking care that its sign reverses the order.',
      'Apply the positive-x condition and sum only the qualifying transformed roots.',
    ],
    strategy: 'Find u=−2, 1, 5, convert with x=(3−u)/2, discard nonpositive x, and add the rest.',
    solution: 'The roots give x=5/2, 1, and −1. The positive values sum to 5/2+1=7/2.',
    options: ['7/2', '5/2', '1', '-1'], key: 'A', traps: {
      B: 'Trap: keep only the largest positive transformed root and omit the other qualifying value.',
      C: 'Trap: include only the middle cubic root’s x-value, overlooking the separate positive value from u=−2.',
      D: 'Trap: include the negative transformed value rather than applying the stated positivity restriction.',
    },
  }),
  authorMc(2, 3, {
    domain: 'problem-solving-and-data-analysis', skill: 'compare-rates-from-data-table', isContextual: false,
    validatorId: 'exam12.problem-solving-and-data-analysis.table-rate-difference',
    validatorArgs: { firstSuccesses: 45, firstTotal: 75, secondSuccesses: 56, secondTotal: 80 },
    stem: 'A data table lists outcome counts of 45 successes from 75 trials in Group I and 56 successes from 80 trials in Group II. By how many percentage points is Group II’s success rate greater?',
    difficulty: 'hard', difficultyEvidence: [
      'Convert each success-to-trial ratio into a percentage using its own denominator.',
      'Subtract the rates in the requested order and express the difference in percentage points.',
    ],
    strategy: 'Compute 56/80 and 45/75 as percentages, then take Group II minus Group I.',
    solution: 'Group I has a 60% rate and Group II has a 70% rate, so Group II is higher by 10 percentage points.',
    options: ['60', '11', '10', '5'], key: 'C', traps: {
      A: 'Trap: report Group I’s 45/75=60% success rate instead of comparing the groups.',
      B: 'Trap: subtract raw success counts, 56−45=11, rather than converting both groups to rates.',
      D: 'Trap: subtract trial totals, 80−75=5, instead of comparing success percentages.',
    },
  }),
  authorMc(2, 4, {
    domain: 'algebra', skill: 'piecewise-function-inverse-with-branch-check', isContextual: false,
    validatorId: 'exam12.algebra.piecewise-inverse',
    validatorArgs: { leftSlope: 4, leftOffset: 7, threshold: 10, rightSlope: 3, rightOffset: 17, target: 65 },
    stem: 'A piecewise function is f(x)=4x+7 for x≤10 and f(x)=3x+17 for x>10. What value of x satisfies f(x)=65?',
    difficulty: 'hard', difficultyEvidence: [
      'Invert each linear branch to obtain its candidate input.',
      'Check each candidate against the branch condition rather than accepting an algebraic solution automatically.',
    ],
    strategy: 'Solve 4x+7=65 and 3x+17=65 separately, then retain the candidate that meets its interval.',
    solution: 'The left branch gives x=14.5, which does not satisfy x≤10. The right branch gives x=16, which satisfies x>10.',
    options: ['10', '12', '15', '16'], key: 'D', traps: {
      A: 'Trap: report the branch boundary without evaluating either expression at the target output.',
      B: 'Trap: subtract 17 and divide by 4, mixing the right branch’s constant with the left branch’s slope.',
      C: 'Trap: round the invalid left-branch candidate 14.5 to the nearby integer 15.',
    },
  }),
  authorSpr(2, 5, {
    domain: 'advanced-math', skill: 'rational-equation-and-excluded-values', isContextual: false,
    validatorId: 'exam12.advanced-math.rational-equation-selected-root',
    validatorArgs: {
      leftNumeratorSlope: 1, leftNumeratorOffset: 2, leftDenominatorSlope: 1, leftDenominatorOffset: -1,
      rightNumeratorSlope: 3, rightNumeratorOffset: -2, rightDenominatorSlope: 1, rightDenominatorOffset: 1,
      selection: 'maximum', answerMultiplier: 2, answerOffset: 1,
    },
    stem: 'Solve (x+2)/(x−1)=(3x−2)/(x+1). Among the solutions allowed by the original denominators, use the larger solution to find 2x+1.',
    difficulty: 'very-hard', difficultyEvidence: [
      'Cross-multiply to derive a quadratic equation from the two rational expressions.',
      'Solve for both candidate roots and compare them after factoring or using the quadratic formula.',
      'Exclude any candidate forbidden by the original denominators before selecting the larger root and transforming it.',
    ],
    strategy: 'Cross-multiply while recording x≠1 and x≠−1, solve the quadratic, select the larger permitted root, and evaluate 2x+1.',
    solution: 'Cross-multiplication gives x²+3x+2=3x²−5x+2, so −2x²+8x=0. Thus x=0 or 4; neither is excluded. The larger is 4, so 2x+1=9.',
    acceptedAnswers: ['9'],
  }),
  authorMc(2, 6, {
    domain: 'geometry-and-trigonometry', skill: 'triangular-prism-volume', isContextual: true,
    validatorId: 'exam12.geometry-and-trigonometry.triangular-prism-volume',
    validatorArgs: { leg1: 5, leg2: 12, length: 8 },
    stem: 'A display stand is a right-triangular prism. Its triangular end has perpendicular sides 5 inches and 12 inches, and the prism is 8 inches long. What is its volume in cubic inches?',
    difficulty: 'hard', difficultyEvidence: [
      'Use the perpendicular sides to find the area of the triangular cross-section.',
      'Multiply that area by the prism length rather than by a triangular side or the perimeter.',
    ],
    strategy: 'Find the triangular area and multiply by the length of the prism.',
    solution: 'The cross-section area is (5·12)/2=30 square inches. The volume is 30·8=240 cubic inches.',
    options: ['240', '480', '120', '136'], key: 'A', traps: {
      B: 'Trap: multiply both legs and the length but omit the one-half factor in the triangular base area.',
      C: 'Trap: halve the length as well as the triangular cross-section, dividing the correct volume by two.',
      D: 'Trap: add the perpendicular side lengths and multiply by prism length, using 17·8 instead of the triangular area.',
    },
  }),
  authorMc(2, 7, {
    domain: 'advanced-math', skill: 'radical-equation-with-domain-and-quadratic-output', isContextual: false,
    validatorId: 'exam12.advanced-math.radical-domain-equation',
    validatorArgs: { radicandMultiplier: 1, radicandOffset: 6, rhsOffset: 0, answerQuadraticA: 1, answerLinearB: 2, answerConstant: 1 },
    stem: 'The equation √(x+6)=x has one real solution. What is the value of x²+2x+1?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Square both sides to form a quadratic equation and find its candidate roots.',
      'Apply the original radical equation’s domain and nonnegative-right-side restriction to remove an extraneous root.',
      'Evaluate the requested shifted quadratic at the surviving solution rather than stopping at x or reporting x².',
    ],
    strategy: 'Solve x+6=x², reject the negative candidate using the original equation, then evaluate (x+1)².',
    solution: 'Squaring gives x²−x−6=0, so x=3 or −2. The negative candidate fails the original equation, leaving x=3. Then x²+2x+1=9+6+1=16.',
    options: ['9', '16', '1', '3'], key: 'B', traps: {
      A: 'Trap: report x²=9 at the valid root but omit the requested +2x+1 terms.',
      C: 'Trap: substitute the extraneous root −2 into (x+1)², obtaining 1, without checking it in the original radical equation.',
      D: 'Trap: report the solved input x=3 rather than evaluate the requested expression.',
    },
  }),
  authorMc(2, 8, {
    domain: 'algebra', skill: 'ratio-total-and-difference', isContextual: true,
    validatorId: 'exam12.algebra.ratio-difference',
    validatorArgs: { total: 84, leftParts: 7, rightParts: 5 },
    stem: 'A landscaping crew divides an 84-square-foot planting bed between two seed mixes in a 7:5 area ratio. How many more square feet are assigned to the larger allocation than the smaller one?',
    difficulty: 'hard', difficultyEvidence: [
      'Translate the ratio into a total of 12 equal parts and determine one part from the given sum.',
      'Use the difference of two parts rather than reporting either quantity or the total.',
    ],
    strategy: 'Divide 84 by 7+5 to find one part, then multiply by 7−5.',
    solution: 'One part is 84/12=7. The quantities are 49 and 35, so their difference is 14.',
    options: ['12', '35', '14', '49'], key: 'C', traps: {
      A: 'Trap: report the total number of ratio parts instead of scaling the two-part difference.',
      B: 'Trap: calculate the smaller quantity, 5·7=35, instead of the difference.',
      D: 'Trap: calculate the larger quantity, 7·7=49, instead of the difference.',
    },
  }),
  authorSpr(2, 9, {
    domain: 'problem-solving-and-data-analysis', skill: 'without-replacement-exactly-one-event', isContextual: true,
    validatorId: 'exam12.problem-solving-and-data-analysis.exactly-one-red',
    validatorArgs: { redCount: 5, blueCount: 3 },
    stem: 'A deck contains 5 red and 3 blue cards. Two cards are drawn successively without replacement. What is the probability that exactly one of the two cards is red?',
    difficulty: 'hard', difficultyEvidence: [
      'Recognize the two disjoint orders: red then blue, or blue then red.',
      'Use updated counts after the first draw and add the two order probabilities.',
    ],
    strategy: 'Compute 5/8·3/7 for red-blue and 3/8·5/7 for blue-red, then add.',
    solution: 'The probability is (5/8)(3/7)+(3/8)(5/7)=15/56+15/56=30/56=15/28.',
    acceptedAnswers: ['15/28'],
  }),
  authorMc(2, 10, {
    domain: 'advanced-math', skill: 'composed-quadratic-level-set-and-root-sum', isContextual: false,
    validatorId: 'exam12.advanced-math.composed-quadratic-level-sum',
    validatorArgs: { target: 26, outputOffset: 2, outputMultiplier: 3, innerConstant: -1, innerMultiplier: 1, innerOffset: -2 },
    stem: 'Let h(x)=3((x−2)²−1)+2. What is the sum of all real x-values for which h(x)=26?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Undo the outer multiplier and offset to isolate the inner quadratic level.',
      'Solve for both signs of the square root after accounting for the internal subtraction.',
      'Translate both inner-variable roots back to x and sum the resulting solutions.',
    ],
    strategy: 'Isolate (x−2)², find both x-roots, and add them.',
    solution: 'Subtract 2 and divide by 3: (x−2)²−1=8, so (x−2)²=9. Hence x=−1 or 5, and their sum is 4.',
    options: ['2', '6', '8', '4'], key: 'D', traps: {
      A: 'Trap: report the center of the quadratic before accounting for the two symmetric solutions.',
      B: 'Trap: report the difference between the roots, 5−(−1)=6, instead of their sum.',
      C: 'Trap: stop after undoing the outer calibration and multiplier, reporting the intermediate value (x−2)²−1=8.',
    },
  }),
  authorMc(2, 11, {
    domain: 'algebra', skill: 'linear-equation-and-output-scale', isContextual: false,
    validatorId: 'exam12.algebra.linear-equation',
    validatorArgs: { leftMultiplier: 2, leftConstant: 4, rightMultiplier: 5, rightConstant: -3, outputMultiplier: 7, outputOffset: 0 },
    stem: 'The equation 2x+4=5x−3 has a unique solution. What is the value of 7x?',
    difficulty: 'hard', difficultyEvidence: [
      'Move variable and constant terms across the equality to find x.',
      'Apply the requested output multiplier after solving rather than returning x.',
    ],
    strategy: 'Solve 2x+4=5x−3 for x, then multiply the result by 7.',
    solution: 'Adding 3 and subtracting 2x gives 7=3x, so x=7/3 and 7x=49/3.',
    options: ['49/3', '7', '14/3', '21'], key: 'A', traps: {
      B: 'Trap: report the constant difference 7 as x without dividing by the coefficient 3.',
      C: 'Trap: evaluate 2x at x=7/3 rather than the requested 7x.',
      D: 'Trap: report 3x, the intermediate expression equal to 7, then scale it by 3.',
    },
  }),
  authorSpr(2, 12, {
    domain: 'advanced-math', skill: 'quadratic-discriminant-parameter-constraint', isContextual: false,
    validatorId: 'exam12.advanced-math.discriminant-parameter-sum',
    validatorArgs: { parameterCoefficient: 1, parameterOffset: -4, constant: 1 },
    stem: 'For what two values of k does x²+(k−4)x+1=0 have exactly one real solution? What is the sum of those k-values?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Translate the one-real-root condition into a zero discriminant.',
      'Solve the resulting parameter equation with both positive and negative square-root cases.',
      'Add the two parameter values rather than confusing them with the repeated x-root.',
    ],
    strategy: 'Set (k−4)²−4=0, solve both branches, and sum the resulting k-values.',
    solution: 'The discriminant condition gives (k−4)²=4, so k=2 or k=6. Their sum is 8.',
    acceptedAnswers: ['8'],
  }),
  authorMc(2, 13, {
    domain: 'geometry-and-trigonometry', skill: 'coordinate-distance-from-floor-plan', isContextual: true,
    validatorId: 'exam12.geometry-and-trigonometry.coordinate-distance',
    validatorArgs: { x1: 1, y1: 2, x2: 9, y2: 8 },
    stem: 'On a rectangular floor plan, two opposite sensor locations have coordinates (1,2) and (9,8), in meters. What is the straight-line distance between them?',
    difficulty: 'hard', difficultyEvidence: [
      'Find the horizontal and vertical coordinate differences between the two locations.',
      'Combine the perpendicular differences with the distance formula and simplify the exact radical.',
    ],
    strategy: 'Use the coordinate distance formula and simplify √(8²+6²).',
    solution: 'The differences are 8 and 6. The distance is √(64+36)=√100=10 meters.',
    options: ['8', '14', '10', '6'], key: 'C', traps: {
      A: 'Trap: report only the horizontal separation and omit the vertical difference.',
      B: 'Trap: add the horizontal and vertical separations to get the Manhattan distance instead of the diagonal.',
      D: 'Trap: report only the vertical separation and omit the horizontal difference.',
    },
  }),
  authorMc(2, 14, {
    domain: 'algebra', skill: 'piecewise-rate-model-and-stage-duration', isContextual: true,
    validatorId: 'exam12.algebra.staged-pump-time',
    validatorArgs: { targetVolume: 120, firstRate: 12, firstMinutes: 4, combinedRate: 20 },
    stem: 'During a transfer, 120 liters must be delivered into a tank. Pump A supplies water at 12 liters per minute for 4 minutes. Then Pump B joins, and together the pumps continue at 20 liters per minute until the 120-liter transfer is complete. How many minutes do both pumps run together?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Find the volume delivered during the first time interval before the second pump starts.',
      'Subtract that staged contribution from the total to determine the remaining volume.',
      'Use the combined rate for the second interval rather than continuing at Pump A’s individual rate.',
    ],
    strategy: 'Subtract Pump A’s first-stage delivery from 120 liters, then divide the remainder by 20 liters per minute.',
    solution: 'The first stage delivers 12·4=48 liters. The remaining 72 liters arrive at 20 liters per minute, so the pumps run together for 72/20=18/5 minutes.',
    options: ['4', '18/5', '72', '6'], key: 'B', traps: {
      A: 'Trap: report the first-stage duration instead of computing the time for the remaining volume.',
      C: 'Trap: report the remaining 72 liters as though the question asked for volume rather than time.',
      D: 'Trap: divide all 120 liters by the combined rate and ignore the volume already delivered.',
    },
  }),
  authorMc(2, 15, {
    domain: 'advanced-math', skill: 'parabola-line-intersections-and-function-value', isContextual: false,
    validatorId: 'exam12.advanced-math.parabola-line-average',
    validatorArgs: { quadraticA: 1, quadraticB: -6, quadraticC: 5, lineSlope: 2, lineOffset: -7 },
    stem: 'The graphs y=x²−6x+5 and y=2x−7 intersect at two x-values. Let m be the average of those x-values. What is the value of the quadratic function at m?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Set the quadratic and linear expressions equal and solve the resulting intersection equation.',
      'Find the average of the two distinct intersection inputs rather than choosing either intersection.',
      'Evaluate the original quadratic at that average input, not the line or the common intersection output.',
    ],
    strategy: 'Solve the intersection quadratic, average its roots, then substitute the midpoint into x²−6x+5.',
    solution: 'Equating gives x²−8x+12=0, with roots 2 and 6. Their average is m=4, and the quadratic value is 16−24+5=−3.',
    options: ['-8', '1', '5', '-3'], key: 'D', traps: {
      A: 'Trap: evaluate x²−6x at m=4 but omit the final +5 constant, producing −8.',
      B: 'Trap: evaluate the line at the midpoint, yielding 2(4)−7=1, instead of evaluating the quadratic.',
      C: 'Trap: substitute the larger intersection x=6 into the quadratic instead of evaluating at the average input.',
    },
  }),
  authorSpr(2, 16, {
    domain: 'problem-solving-and-data-analysis', skill: 'sample-standard-deviation-from-data', isContextual: false,
    validatorId: 'exam12.problem-solving-and-data-analysis.sample-standard-deviation',
    validatorArgs: { values: [3, 7, 11] },
    stem: 'For the sample of values 3, 7, and 11, what is the sample standard deviation?',
    difficulty: 'hard', difficultyEvidence: [
      'Compute deviations from the sample mean and square each deviation.',
      'Divide the squared-deviation sum by n−1, not n, before taking the square root.',
    ],
    strategy: 'Find the mean 7, calculate the sample variance 32/2, and take its square root.',
    solution: 'The mean is 7. The squared deviations sum to 16+0+16=32; dividing by n−1=2 gives variance 16, so the sample standard deviation is 4.',
    acceptedAnswers: ['4'],
  }),
  authorMc(2, 17, {
    domain: 'advanced-math', skill: 'exponential-equation-base-conversion', isContextual: false,
    validatorId: 'exam12.advanced-math.exponential-equation-transform',
    validatorArgs: { leftExponentMultiplier: 1, leftExponentOffset: 1, baseExponent: 4, rightExponentOffset: -2, answerQuadraticA: 0, answerLinearB: 3, answerConstant: 2 },
    stem: 'Solve 2^(x+1)=16^(x−2). What is the value of 3x+2?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Rewrite 16 as a power of 2 so both sides have the same exponential base.',
      'Equate exponents and solve the resulting linear equation for x.',
      'Evaluate the separate linear output expression after finding x instead of reporting the exponent solution.',
    ],
    strategy: 'Use 16=2⁴, equate x+1=4(x−2), solve for x, then evaluate 3x+2.',
    solution: 'The exponents satisfy x+1=4x−8, so x=3. Then 3x+2=9+2=11.',
    options: ['11', '1', '6', '9'], key: 'A', traps: {
      B: 'Trap: solve for x correctly but report x−2=1 instead of evaluating 3x+2.',
      C: 'Trap: calculate 2x=6 and omit the additional x term and constant 2.',
      D: 'Trap: report x²=9 at x=3 instead of evaluating the requested linear expression.',
    },
  }),
  authorSpr(2, 18, {
    domain: 'algebra', skill: 'decimal-linear-balance-after-distribution', isContextual: false,
    validatorId: 'exam12.algebra.affine-equation',
    validatorArgs: { leftMultiplier: '1.5', leftConstant: -1, rightMultiplier: '0.5', rightConstant: 8 },
    stem: 'Solve 0.75(2x−8)+5=0.5x+8. What is x?',
    difficulty: 'hard', difficultyEvidence: [
      'Distribute 0.75 across both terms in the left-hand parentheses.',
      'Combine the constant shift before collecting x-terms and dividing.',
    ],
    strategy: 'Expand the left side to 1.5x−1, then solve the resulting linear equality.',
    solution: 'The equation is 1.5x−1=0.5x+8, so x=9.',
    acceptedAnswers: ['9'],
  }),
  authorMc(2, 19, {
    domain: 'geometry-and-trigonometry', skill: 'annular-sector-area-coefficient', isContextual: false,
    validatorId: 'exam12.geometry-and-trigonometry.annular-sector-coefficient',
    validatorArgs: { angleDegrees: 120, outerRadius: 6, innerRadius: 3 },
    stem: 'A ring-shaped sector has central angle 120°, outer radius 6 centimeters, and inner radius 3 centimeters. Its area is cπ square centimeters. What is c?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Use the same angle fraction for the outer sector and inner sector.',
      'Subtract squared radii to account for the removed inner sector before applying the angle fraction.',
      'Report the resulting coefficient of π rather than a decimal area.',
    ],
    strategy: 'Compute (120/360)(6²−3²) as the coefficient of π.',
    solution: 'The coefficient is (1/3)(36−9)=9, so the area is 9π square centimeters.',
    options: ['12', '9', '15', '3'], key: 'B', traps: {
      A: 'Trap: use only the outer sector area coefficient (1/3)·36 and forget to subtract the inner sector.',
      C: 'Trap: add the inner-sector coefficient instead of subtracting it: (1/3)(36+9)=15.',
      D: 'Trap: report only the inner sector coefficient (1/3)·3² instead of subtracting it from the outer sector.',
    },
  }),
  authorSpr(2, 20, {
    domain: 'advanced-math', skill: 'rational-equation-root-sum-with-restriction', isContextual: false,
    validatorId: 'exam12.advanced-math.rational-equation-root-sum',
    validatorArgs: { numeratorA: 1, numeratorB: -4, numeratorC: 4, denominatorSlope: 1, denominatorOffset: 1, rightValue: 4 },
    stem: 'Solve (x−2)²/(x+1)=4. What is the sum of the solutions allowed by the original denominator?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Clear the denominator and expand to derive a quadratic equation.',
      'Solve both roots and keep the original restriction x≠−1 in view.',
      'Sum only roots that remain valid in the rational equation.',
    ],
    strategy: 'Multiply by x+1, simplify to x²−8x=0, then check the roots against x≠−1.',
    solution: 'Multiplying gives (x−2)²=4(x+1), which simplifies to x²−8x=0. The roots 0 and 8 are both allowed, so their sum is 8.',
    acceptedAnswers: ['8'],
  }),
  authorMc(2, 21, {
    domain: 'algebra', skill: 'fixed-and-hourly-cost-model', isContextual: true,
    validatorId: 'exam12.algebra.technician-cost',
    validatorArgs: { knownCost: 128, hourlyRate: 45, knownHours: 2, targetHours: 5 },
    stem: 'A technician charges a fixed call-out fee plus $45 per hour. A 2-hour visit costs $128. What would a 5-hour visit cost at the same rates?',
    difficulty: 'hard', difficultyEvidence: [
      'Use the known visit to separate the fixed fee from the hourly portion.',
      'Apply the recovered fixed fee and hourly rate to a different service duration.',
    ],
    strategy: 'Subtract two hourly charges from $128 to find the fee, then add five hourly charges.',
    solution: 'The call-out fee is 128−2(45)=$38. For 5 hours, the cost is 38+5(45)=$263.',
    options: ['225', '218', '263', '308'], key: 'C', traps: {
      A: 'Trap: multiply the hourly rate by five, 5·45=$225, and omit the fixed call-out fee.',
      B: 'Trap: add only four hourly charges to the fixed fee: 38+4·45=$218.',
      D: 'Trap: add six hourly charges to the fixed fee: 38+6·45=$308.',
    },
  }),
  authorMc(2, 22, {
    domain: 'geometry-and-trigonometry', skill: 'linear-transformation-area-scale', isContextual: false,
    validatorId: 'exam12.geometry-and-trigonometry.linear-map-area',
    validatorArgs: { m11: 2, m12: 1, m21: 1, m22: 2, originalArea: 20 },
    stem: 'A linear map sends each vector (x,y) to (2x+y, x+2y). A parallelogram has area 20 square units before the map. What is its area after the transformation?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Read the two coordinate formulas as the rows of a transformation matrix.',
      'Compute the determinant to determine the area scale factor, including its magnitude.',
      'Apply that scale factor to the original parallelogram area.',
    ],
    strategy: 'Find the absolute determinant of [[2,1],[1,2]], then multiply it by 20.',
    solution: 'The determinant is 2·2−1·1=3. Areas scale by its absolute value, so the image area is 3·20=60 square units.',
    options: ['40', '20', '80', '60'], key: 'D', traps: {
      A: 'Trap: use only the leading diagonal scale 2, overlooking the off-diagonal terms, so 2·20=40.',
      B: 'Trap: leave the area unchanged and overlook the transformation’s area scale factor.',
      C: 'Trap: multiply only the diagonal entries, 2·2=4, and ignore the off-diagonal determinant contribution.',
    },
  }),
]);
