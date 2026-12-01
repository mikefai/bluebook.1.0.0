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
const ANSWER_KEYS = 'ABACDDBDDBDBCACC'.split('') as ChoiceLetter[];
let mcOrdinal = 0;

function authorMc(module: ModuleId, index: number, draft: McDraft) {
  const { options, key: authoredKey, traps: authoredTraps, validatorArgs, solution, ...content } = draft;
  const authoredOptions = { A: options[0], B: options[1], C: options[2], D: options[3] };
  const key = ANSWER_KEYS[mcOrdinal++];
  if (!key) throw new RangeError('Exam 13 Module 2 has more MC items than its answer-key sequence.');
  const optionValues = {} as Record<ChoiceLetter, string>;
  const distractorRationales = {} as Record<ChoiceLetter, string>;
  const wrongChoices = (['A', 'B', 'C', 'D'] as const)
    .filter((letter) => letter !== authoredKey)
    .map((letter) => ({ value: authoredOptions[letter], rationale: authoredTraps[letter]! }));
  let wrongOrdinal = 0;
  for (const letter of ['A', 'B', 'C', 'D'] as const) {
    if (letter === key) {
      optionValues[letter] = authoredOptions[authoredKey];
    } else {
      const wrong = wrongChoices[wrongOrdinal++]!;
      optionValues[letter] = wrong.value;
      distractorRationales[letter] = wrong.rationale;
    }
  }
  return buildMcQuestion({
    ...content, id: `sat13-math-m${module}-${String(index).padStart(2, '0')}`, examId: 13, section: 'math', module,
    source: SOURCE, validatorArgs: { ...validatorArgs, optionValues }, choices: optionValues,
    solution: solution.replace(/\s*The answer is [A-D]\.$/u, ''),
    correctAnswer: key, distractorRationales,
  });
}

function authorSpr(module: ModuleId, index: number, draft: SprDraft) {
  return buildSprQuestion({
    ...draft, id: `sat13-math-m${module}-${String(index).padStart(2, '0')}`, examId: 13,
    section: 'math', module, source: SOURCE,
  });
}

export const EXAM_13_MATH_MODULE_2 = Object.freeze([
  authorMc(2, 1, {
    domain: 'algebra', skill: 'polynomial-remainder-theorem', isContextual: false,
    validatorId: 'exam13.algebra.linear-parameter-from-solution',
    validatorArgs: { knownSolution: 4, coefficientVariableMultiplier: 2, coefficientVariableOffset: -3, leftConstant: 4, rightMultiplier: 5, rightOffset: 1 },
    stem: 'The equation a(2x−3)+4=5(x+1) has solution x=4. What is the value of a?',
    difficulty: 'hard', difficultyEvidence: [
      'Substitute the stated solution into both sides before isolating the unknown coefficient.',
      'Evaluate the parenthetical linear expression and preserve its multiplier when solving for a.',
    ],
    strategy: 'Substitute x=4 to get 5a+4=25, then solve for a.',
    solution: 'At x=4, 2x−3=5 and 5(x+1)=25. Thus 5a+4=25, so 5a=21 and a=21/5. The answer is B.',
    options: ['21', '21/5', '5', '25'], key: 'B', traps: {
      A: 'Trap: isolate 5a=21 but omit dividing by 5 to solve for a.',
      C: 'Trap: report the value of 2x−3 instead of solving for the coefficient a.',
      D: 'Trap: report the right-hand side value at x=4 before solving for a.',
    },
  }),
  authorMc(2, 2, {
    domain: 'advanced-math', skill: 'nonlinear-system-and-symmetric-polynomial', isContextual: true,
    validatorId: 'exam13.advanced-math.nonlinear-system-squares',
    validatorArgs: { perimeter: 30, area: 54 },
    stem: 'An engineer is sizing a rectangular access panel with perimeter 30 inches and area 54 square inches. If its side lengths are x and y and its diagonal is d, what is the installation index d²+(x−y)², in square inches?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Translate perimeter and area into the sum and product of the two side lengths.',
      'Form and solve the quadratic whose roots are the side lengths, then use them in the Pythagorean theorem.',
      'Combine the diagonal squared with the squared difference between the panel dimensions.',
    ],
    strategy: 'The perimeter gives x+y=15; solve t²−15t+54=0, then compute d²+(x−y)².',
    solution: 'The side lengths sum to 30/2=15 and multiply to 54, so they are the roots of t²−15t+54=(t−6)(t−9). Thus the sides are 6 and 9. The diagonal squared is 6²+9²=117, and (x−y)²=9. The index is 117+9=126. The answer is C.',
    options: ['117', '108', '126', '225'], key: 'C', traps: {
      A: 'Trap: calculate the squared diagonal 6²+9²=117 but omit the squared side-length difference.',
      B: 'Trap: report 2xy=2(54)=108 instead of the requested diagonal-and-difference total.',
      D: 'Trap: report (x+y)²=15²=225 instead of calculating the diagonal and dimension difference separately.',
    },
  }),
  authorSpr(2, 3, {
    domain: 'algebra', skill: 'discounted-linear-rate-inverse', isContextual: true,
    validatorId: 'exam13.algebra.discounted-rate-inverse-m2-03',
    validatorArgs: { firstHours: 4, firstQuote: 28, secondHours: 10, secondQuote: 58, discountRate: '0.2', targetAmount: '38.4', answerMultiplier: 1, answerOffset: 0 },
    stem: 'Before discounts, a bike-hire service charges a fixed fee plus the same constant rate for every hour rented, so its price follows a linear model. A 4-hour rental costs $28 and a 10-hour rental costs $58. A customer receives a 20% discount and pays $38.40. How many hours was the bike rented?',
    difficulty: 'hard', difficultyEvidence: [
      'Use two quoted rentals to infer the hourly rate and fixed start fee.',
      'Undo the 20% discount before solving the linear charge model for the rental duration.',
    ],
    strategy: 'Find the $5 hourly rate and $8 fixed fee from the quotes, undo the discount, and solve for the duration.',
    solution: 'The rate is ($58−$28)/(10−4)=$5 per hour, and the fixed fee is $28−4($5)=$8. Before the discount the total was $38.40/0.8=$48, so 8 hours of rental accounts for the remaining $40.',
    acceptedAnswers: ['8'],
  }),
  authorMc(2, 4, {
    domain: 'advanced-math', skill: 'quadratic-roots-and-pythagorean-combination', isContextual: false,
    validatorId: 'exam13.advanced-math.quadratic-root-diagonal-square',
    validatorArgs: { a: 1, b: -9, c: 20 },
    stem: 'The two solutions of x²−9x+20=0 are the leg lengths of a right triangle. What is the square of the triangle’s hypotenuse?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Factor the quadratic and identify both positive solutions as the two leg lengths.',
      'Use the Pythagorean theorem rather than adding the side lengths or multiplying them.',
      'Report the square of the hypotenuse, so the final sum of squared legs is already the requested value.',
    ],
    strategy: 'The roots are 4 and 5; the square of the hypotenuse is 4²+5².',
    solution: 'The quadratic factors as (x−4)(x−5)=0, so the leg lengths are 4 and 5. By the Pythagorean theorem, the hypotenuse squared is 4²+5²=41. The answer is A.',
    options: ['41', '25', '20', '81'], key: 'A', traps: {
      B: 'Trap: square only the longer leg and omit the shorter leg’s contribution.',
      C: 'Trap: multiply the two legs instead of adding their squares.',
      D: 'Trap: square the sum of the leg lengths rather than adding their individual squares.',
    },
  }),
  authorMc(2, 5, {
    domain: 'advanced-math', skill: 'quadratic-roots-and-sum-of-squares', isContextual: false,
    validatorId: 'exam13.advanced-math.quadratic-root-square-sum',
    validatorArgs: { a: 1, b: -1, c: -30 },
    stem: 'If r and s are the solutions of x²−x−30=0, what is r²+s²?',
    difficulty: 'hard', difficultyEvidence: [
      'Find the two roots or use Vieta’s formulas to obtain their sum and product.',
      'Use r²+s²=(r+s)²−2rs rather than squaring only one root.',
    ],
    strategy: 'The roots are 6 and −5; square each and add.',
    solution: 'The quadratic factors as (x−6)(x+5)=0, so r and s are 6 and −5. Their squares sum to 36+25=61. The answer is B.',
    options: ['30', '61', '25', '36'], key: 'B', traps: {
      A: 'Trap: report the product magnitude 30 rather than the sum of the squares.',
      C: 'Trap: square only the negative root’s magnitude and omit the positive root.',
      D: 'Trap: square only the positive root and omit the other solution.',
    },
  }),
  authorSpr(2, 6, {
    domain: 'algebra', skill: 'concentration-mixture-equation', isContextual: true,
    validatorId: 'exam13.algebra.concentration-mixture',
    validatorArgs: { baseVolume: 10, baseConcentration: '0.12', addedConcentration: '0.3', targetConcentration: '0.2' },
    stem: 'A lab has 10 liters of a solution that is 12% salt. How many liters of a 30% salt solution must be added to produce a mixture that is 20% salt?',
    difficulty: 'hard', difficultyEvidence: [
      'Track the amount of salt rather than averaging the two percentage labels directly.',
      'Include the added volume in the final mixture volume as well as its salt contribution.',
    ],
    strategy: 'Set 0.12(10)+0.30v=0.20(10+v) and solve for v.',
    solution: 'The salt equation is 1.2+0.30v=2+0.20v. Subtracting 0.20v and 1.2 gives 0.10v=0.8, so v=8 liters.',
    acceptedAnswers: ['8'],
  }),
  authorMc(2, 7, {
    domain: 'advanced-math', skill: 'cubic-roots-affine-sign-filter', isContextual: false,
    validatorId: 'exam13.advanced-math.affine-cubic-positive-sum',
    validatorArgs: { cubicA: 1, cubicB: -10, cubicC: 17, cubicD: 28, variableMultiplier: -1, variableOffset: 5 },
    stem: 'The roots of x³−10x²+17x+28=0 are transformed by t=−x+5. What is the sum of all positive transformed values of t?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Factor the cubic or otherwise recover its three roots before applying the transformation.',
      'Apply the negative-slope affine rule to each root, tracking how it reverses their order and signs.',
      'Filter by positivity after transformation and include every positive transformed value.',
    ],
    strategy: 'Factor the cubic to get roots −1, 4, and 7; transform all three and sum the positive outputs.',
    solution: 'The cubic factors as (x+1)(x−4)(x−7), so the roots are −1, 4, and 7. Their transformed values are 6, 1, and −2. Both positive values count, and their sum is 7. The answer is C.',
    options: ['5', '-1', '7', '25'], key: 'C', traps: {
      A: 'Trap: sum all transformed values, 6+1−2=5, instead of keeping only positive values.',
      B: 'Trap: select the positive original roots 4 and 7, then sum their transformed values 1+(−2)=−1.',
      D: 'Trap: use t=x+5 instead of t=−x+5; the transformed values would sum to 25.',
    },
  }),
  authorSpr(2, 8, {
    domain: 'problem-solving-and-data-analysis', skill: 'conditional-probability-from-study-table', isContextual: true,
    validatorId: 'exam13.problem-solving-and-data-analysis.conditional-response',
    validatorArgs: { targetGroupResponses: 126, otherGroupResponses: 72 },
    stem: 'In a study, 126 of 180 participants who received a reminder responded, and 72 of 120 participants who did not receive a reminder responded. Among all participants who responded, what fraction had received a reminder?',
    difficulty: 'hard', difficultyEvidence: [
      'Use the count of responding participants in the reminder group as the desired conditional group.',
      'Form the denominator from responses in both groups rather than all participants enrolled.',
    ],
    strategy: 'There were 126+72=198 responses; 126 of them came from the reminder group.',
    solution: 'Among responders, the reminder group contributes 126 of 126+72=198 people. The fraction is 126/198=7/11.',
    acceptedAnswers: ['7/11'],
  }),
  authorMc(2, 9, {
    domain: 'algebra', skill: 'linear-function-from-two-points', isContextual: false,
    validatorId: 'exam13.algebra.line-intercept-from-points',
    validatorArgs: { x1: -2, y1: 5, x2: 4, y2: -7 },
    stem: 'A line passes through (−2,5) and (4,−7). What is its y-intercept?',
    difficulty: 'hard', difficultyEvidence: [
      'Use the two coordinates to determine the line’s slope.',
      'Substitute a point into y=mx+b and isolate the intercept.',
      'Distinguish the y-intercept from the slope and the supplied point coordinates.',
    ],
    strategy: 'The slope is (−7−5)/(4−(−2))=−2; use either point to find b=1.',
    solution: 'The slope is (−7−5)/(4+2)=−2. Substituting (−2,5) into y=mx+b gives 5=(−2)(−2)+b, so b=1. The answer is A.',
    options: ['1', '-2', '5', '-7'], key: 'A', traps: {
      B: 'Trap: report the slope instead of the y-intercept.',
      C: 'Trap: report the y-coordinate of the first listed point.',
      D: 'Trap: report the y-coordinate of the second listed point.',
    },
  }),
  authorMc(2, 10, {
    domain: 'advanced-math', skill: 'composed-functions-and-domain-condition', isContextual: false,
    validatorId: 'exam13.advanced-math.composed-quadratic-positive-root',
    validatorArgs: {
      target: -5, outerMultiplier: 2, outerOffset: -5,
      quadraticA: 1, quadraticB: 0, quadraticC: -9, quadraticOffset: 0,
      innerMultiplier: 3, innerOffset: 1, answerMultiplier: 5, answerOffset: -2,
    },
    stem: 'Let g(x)=3x+1, f(t)=t²−9, and h(y)=2y−5. If h(f(g(x)))=−5 and x>0, what is the value of 5x−2?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Undo the outer linear function before solving the quadratic-level equation.',
      'Translate both roots of the inner quadratic through g and apply the condition x>0 to select one.',
      'Evaluate a final affine expression at the selected input.',
    ],
    strategy: 'The equation reduces to (3x+1)²=9; select x=2/3 using x>0, then compute 5x−2.',
    solution: 'Undoing h gives f(g(x))=0, so (3x+1)²−9=0. Thus 3x+1=3 or −3, giving x=2/3 or −4/3. Only 2/3 is positive, and 5(2/3)−2=4/3. The answer is C.',
    options: ['-26/3', '2/3', '4/3', '10/3'], key: 'C', traps: {
      A: 'Trap: use x=−4/3 even though the stem requires x>0.',
      B: 'Trap: report the selected x value instead of evaluating 5x−2.',
      D: 'Trap: calculate 5x but omit the final subtraction of 2.',
    },
  }),
  authorMc(2, 11, {
    domain: 'problem-solving-and-data-analysis', skill: 'confidence-interval-for-rate-difference', isContextual: true,
    validatorId: 'exam13.problem-solving-and-data-analysis.confidence-interval-lower-endpoint',
    validatorArgs: { firstSuccesses: 60, firstTotal: 100, secondSuccesses: 50, secondTotal: 100, criticalValue: 2, scale: 100 },
    stem: 'In a randomized study, 60 of 100 participants using a new protocol completed a task, compared with 50 of 100 using the current protocol. For the estimated difference (new minus current), use SE=√(p₁(1−p₁)/n₁+p₂(1−p₂)/n₂) and a critical value of 2. What is the approximate lower endpoint of the interval, in percentage points?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Compute each sample proportion from its own numerator and denominator, then form the new-minus-current difference.',
      'Combine the two sampling variances under the square root and multiply the resulting standard error by the critical value.',
      'Subtract that margin from the estimated difference and convert the endpoint to percentage points.',
    ],
    strategy: 'The estimate is 0.60−0.50; compute the two-proportion standard error, double it, and subtract.',
    solution: 'The estimated difference is 0.60−0.50=0.10. The standard error is √(0.6·0.4/100+0.5·0.5/100)=√0.0049=0.07, so the margin is 2(0.07)=0.14. The lower endpoint is 0.10−0.14=−0.04, or −4 percentage points. The answer is A.',
    options: ['-4', '3', '14', '24'], key: 'A', traps: {
      B: 'Trap: subtract one standard error, 7 percentage points, from the 10-point estimate instead of using the stated critical value of 2.',
      C: 'Trap: report only the margin 0.14 as 14 percentage points.',
      D: 'Trap: add the 14-point margin to the 10-point estimate to obtain the upper endpoint 24.',
    },
  }),
  authorSpr(2, 12, {
    domain: 'algebra', skill: 'linear-equation-and-output-expression', isContextual: false,
    validatorId: 'exam13.algebra.linear-equation-spr-m2-12',
    validatorArgs: { leftOuterMultiplier: 6, leftInnerMultiplier: 1, leftInnerConstant: 3, leftAdditiveConstant: -5, rightMultiplier: 4, rightConstant: 15, answerMultiplier: 3, answerOffset: 7 },
    stem: 'If 6(x+3)−5=4x+15, what is the value of 3x+7?',
    difficulty: 'hard', difficultyEvidence: [
      'Distribute before collecting variable and constant terms.',
      'Evaluate a new expression after solving for x.',
    ],
    strategy: 'Simplify to 6x+13=4x+15, solve, and evaluate 3x+7.',
    solution: 'Subtracting 4x and 13 gives 2x=2, so x=1. Therefore 3x+7=10.',
    acceptedAnswers: ['10'],
  }),
  authorMc(2, 13, {
    domain: 'advanced-math', skill: 'quadratic-root-ratio-and-product', isContextual: false,
    validatorId: 'exam13.advanced-math.quadratic-root-ratio-product',
    validatorArgs: { a: 1, b: -8, largerToSmallerRatio: 3 },
    stem: 'The quadratic equation x²−8x+k=0 has two positive roots, and the larger root is three times the smaller root. What is k?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Use the coefficient sum to relate the two unknown roots through Vieta’s formula.',
      'Translate the three-to-one root relationship into a second equation and solve for both roots.',
      'Use their product to determine the constant term k, while checking that both roots are positive.',
    ],
    strategy: 'If the smaller root is r, the larger is 3r; use r+3r=8 and then k=2r(3r).',
    solution: 'Let the smaller root be r. The larger is 3r, and their sum is 8, so 4r=8 and r=2. The roots are 2 and 6. Since the equation is monic, k=2·6=12. The answer is C.',
    options: ['8', '2', '12', '6'], key: 'C', traps: {
      A: 'Trap: report the roots’ sum 8 instead of their product k.',
      B: 'Trap: report the smaller root 2 instead of the product.',
      D: 'Trap: report the larger root 6 instead of the product.',
    },
  }),
  authorMc(2, 14, {
    domain: 'geometry-and-trigonometry', skill: 'coordinate-transformation-and-distance', isContextual: false,
    validatorId: 'exam13.geometry.transformed-coordinate-distance',
    validatorArgs: { x1: -2, y1: 1, x2: 4, y2: 9, m11: '3/5', m12: '-4/5', m21: '4/5', m22: '3/5' },
    stem: 'Points A(−2,1) and B(4,9) are both transformed by x′=3x/5−4y/5 and y′=4x/5+3y/5. What is the distance between the transformed points?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Find the coordinate difference before applying the same linear transformation to both points.',
      'Apply both matrix rows to the difference vector, preserving the signed components.',
      'Use the distance formula on the transformed vector and simplify the exact result.',
    ],
    strategy: 'The difference vector is (6,8); transform it to (−14/5,48/5) and find its length.',
    solution: 'The original difference is (6,8). Its transformed components are 18/5−32/5=−14/5 and 24/5+24/5=48/5. The distance is √((196+2304)/25)=√100=10. The answer is C.',
    options: ['8', '6', '10', '14'], key: 'C', traps: {
      A: 'Trap: report the original vertical coordinate difference instead of the point-to-point distance.',
      B: 'Trap: report the original horizontal coordinate difference instead of the point-to-point distance.',
      D: 'Trap: add the original horizontal and vertical differences rather than using the distance formula.',
    },
  }),
  authorSpr(2, 15, {
    domain: 'algebra', skill: 'affine-labor-parts-model-and-adjustments', isContextual: true,
    validatorId: 'exam13.algebra.affine-repair-charge-inverse',
    validatorArgs: { finalCharge: '60.96', surchargeRate: '0.12', fixedCredit: 4, laborFee: 18, partCost: 4 },
    stem: 'A repair shop models an invoice subtotal as S=18+4n dollars, where $18 is the labor fee and n replacement parts cost $4 each. The shop applies a 12% surcharge to S first, then subtracts a $4 customer credit. If the final charge is $60.96, how many replacement parts were used?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Reverse the fixed credit before undoing the percentage surcharge.',
      'Recover the pre-adjustment subtotal from the two ordered adjustments.',
      'Solve the affine labor-plus-parts model for the integer number of replacement parts.',
    ],
    strategy: 'Add back the $4 credit, divide by 1.12 to recover S=$58, then solve 18+4n=58.',
    solution: 'Before the credit, the amount was $60.96+$4=$64.96. Dividing by 1.12 gives a subtotal of $58. Solving 18+4n=58 gives n=10 replacement parts.',
    acceptedAnswers: ['10'],
  }),
  authorMc(2, 16, {
    domain: 'geometry-and-trigonometry', skill: 'secant-tangent-theorem-and-right-triangle', isContextual: false,
    validatorId: 'exam13.geometry.secant-tangent-center-distance',
    validatorArgs: { externalSecant: 9, internalSecant: 16, radius: 36 },
    stem: 'From an external point P, a secant has an external segment of length 9 and an internal segment of length 16. A tangent from P touches a circle of radius 36. What is the distance from P to the circle’s center?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Add the external and internal secant segments before using the secant-tangent power relation.',
      'Take the exact square root of the resulting tangent-length square, then combine it with the radius.',
      'Use the perpendicular radius and tangent to form a right triangle and find the center distance.',
    ],
    strategy: 'The whole secant is 25, so the tangent length is √(9·25)=15; combine 15 and radius 36.',
    solution: 'The whole secant is 9+16=25. The secant-tangent theorem gives tangent²=9·25=225, so the tangent is 15. Since the radius is perpendicular to the tangent, the center distance is √(15²+36²)=39.',
    options: ['15', '39', '51', '25'], key: 'B', traps: {
      A: 'Trap: report the tangent length √225=15 instead of the center distance.',
      C: 'Trap: add the tangent and radius lengths, 15+36=51, instead of using the Pythagorean theorem.',
      D: 'Trap: report the whole secant length 9+16=25 instead of using both the tangent and radius in a right triangle.',
    },
  }),
  authorMc(2, 17, {
    domain: 'problem-solving-and-data-analysis', skill: 'one-proportion-margin-of-error', isContextual: true,
    validatorId: 'exam13.problem-solving-and-data-analysis.proportion-margin-of-error',
    validatorArgs: { successes: 225, sampleSize: 625, criticalValue: 2, scale: 100 },
    stem: 'In a random sample of 625 residents, 225 support a proposal. Let p̂=225/625 and compute the standard error as √(p̂(1−p̂)/625). Using a critical value of 2, multiply this standard error by 2 and round the margin of error to the nearest tenth of a percentage point. What is the approximate margin of error?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Calculate the sample proportion and its complementary proportion from the survey count.',
      'Use the standard error formula √(p(1−p)/n) and multiply by the stated critical value.',
      'Convert the resulting proportion-scale margin to percentage points.',
    ],
    strategy: 'Use p=225/625=0.36 and compute 2√(0.36·0.64/625)×100, then round to a tenth.',
    solution: 'The sample proportion is 0.36. The margin is 2√(0.36·0.64/625)=2√0.00036864=2(0.0192)=0.0384, or 3.84 percentage points. Rounded to the nearest tenth, the margin is 3.8 percentage points. The answer is D.',
    options: ['1.9', '4', '7.7', '3.8'], key: 'D', traps: {
      A: 'Trap: use the standard error without multiplying it by the stated critical value.',
      B: 'Trap: round the unrounded margin to the nearest whole percentage point instead of to a tenth.',
      C: 'Trap: multiply the computed margin by the critical value twice.',
    },
  }),
  authorSpr(2, 18, {
    domain: 'algebra', skill: 'nested-linear-expression-coefficients', isContextual: false,
    validatorId: 'exam13.algebra.nested-linear-expression-output',
    validatorArgs: { leftOuterMultiplier: 5, leftInnerMultiplier: 1, leftInnerConstant: 3, rightOuterMultiplier: -2, rightInnerMultiplier: 4, rightInnerConstant: -1, answerMultiplier: 3, answerOffset: 0 },
    stem: 'When E(x)=5(x+3)−2(4x−1) is written as mx+b, what is the value of 3m+b?',
    difficulty: 'hard', difficultyEvidence: [
      'Distribute both outside coefficients across their parenthetical expressions, including the negative multiplier.',
      'Identify the resulting coefficient and constant before evaluating the requested combination.',
    ],
    strategy: 'Expand to E(x)=−3x+17, then calculate 3(−3)+17.',
    solution: 'Distributing gives E(x)=5x+15−8x+2=−3x+17, so m=−3 and b=17. Therefore 3m+b=3(−3)+17=8.',
    acceptedAnswers: ['8'],
  }),
  authorMc(2, 19, {
    domain: 'advanced-math', skill: 'strict-quadratic-band-and-integer-count', isContextual: false,
    validatorId: 'exam13.advanced-math.strict-square-band-integer-count',
    validatorArgs: { center: 3, lowerSquare: 1, upperSquare: 36 },
    stem: 'How many integer values of x satisfy 1<(x−3)²<36?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Translate the upper and lower strict bounds on a square into two separate restrictions on distance from 3.',
      'Intersect the resulting integer intervals, retaining strictness at both pairs of endpoints.',
      'Count all integers in the remaining intervals without including values where the squared distance is 1 or 36.',
    ],
    strategy: 'The outer bound gives −3<x<9, while the inner bound excludes x=2, 3, and 4.',
    solution: 'The inequality (x−3)²<36 gives −3<x<9, so the integer candidates are −2 through 8. The lower bound (x−3)²>1 excludes 2, 3, and 4. Eight integers remain. The answer is B.',
    options: ['11', '8', '10', '6'], key: 'B', traps: {
      A: 'Trap: apply only the upper bound and keep all integers from −2 through 8, including 2, 3, and 4.',
      C: 'Trap: exclude x=3 but include x=2 and x=4, even though the lower bound is strict.',
      D: 'Trap: omit the valid outer-edge integers −2 and 8, which have squared distance 25<36.',
    },
  }),
  authorMc(2, 20, {
    domain: 'geometry-and-trigonometry', skill: 'inradius-from-heron-area', isContextual: false,
    validatorId: 'exam13.geometry.triangle-inradius-heron',
    validatorArgs: { sideA: 13, sideB: 14, sideC: 15 },
    stem: 'A triangle has side lengths 13, 14, and 15 units. What is the radius of its largest inscribed circle?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Use Heron’s formula to determine the triangle’s area from its three side lengths.',
      'Relate the area to the inradius through area=semiperimeter×inradius.',
      'Keep the side-length sum, semiperimeter, area, and radius calculations distinct.',
    ],
    strategy: 'The semiperimeter is 21; Heron’s formula gives area √(21·8·7·6)=84, so the inradius is 4.',
    solution: 'The semiperimeter is (13+14+15)/2=21. By Heron’s formula, the area is √(21·8·7·6)=84. Since area=semiperimeter×inradius, the inradius is 84/21=4 units. The answer is C.',
    options: ['2', '84', '4', '21'], key: 'C', traps: {
      A: 'Trap: divide the area 84 by the full perimeter 42 instead of the semiperimeter.',
      B: 'Trap: report the area instead of dividing it by the semiperimeter.',
      D: 'Trap: report the semiperimeter instead of using the area relation to find the inradius.',
    },
  }),
  authorMc(2, 21, {
    domain: 'advanced-math', skill: 'exponential-equation-and-quadratic-output', isContextual: false,
    validatorId: 'exam13.advanced-math.exponential-exponent-transform',
    validatorArgs: { leftBase: 3, rightBase: 27, leftMultiplier: 2, leftOffset: 1, rightMultiplier: 1, rightOffset: -2, answerQuadratic: 1, answerLinear: -6, answerConstant: 0 },
    stem: 'If 3^(2x+1)=27^(x−2), what is the value of x²−6x?',
    difficulty: 'hard', difficultyEvidence: [
      'Rewrite 27 as a power of 3 so both sides have the same base.',
      'Equate exponents to solve for x, then evaluate the requested quadratic expression.',
    ],
    strategy: 'Rewrite the right side as 3^(3x−6), solve 2x+1=3x−6, and substitute.',
    solution: 'Since 27=3³, the equation gives 2x+1=3x−6 and x=7. Then x²−6x=49−42=7. The answer is D.',
    options: ['0', '27', '1', '7'], key: 'D', traps: {
      A: 'Trap: omit the +1 in the left exponent, giving x=6 and then x²−6x=0.',
      B: 'Trap: equate 2x+1 to x−2 without multiplying the right exponent by 3, which gives x=−3.',
      C: 'Trap: evaluate (x−6)² instead of x²−6x.',
    },
  }),
  authorMc(2, 22, {
    domain: 'geometry-and-trigonometry', skill: 'triangular-prism-volume-and-similarity-scale', isContextual: false,
    validatorId: 'exam13.geometry.similar-prism-volume',
    validatorArgs: { leg1: 9, leg2: 12, length: 10, linearScale: '3/2' },
    stem: 'A right triangular prism has triangular base legs 9 and 12 and length 10. A similar prism is enlarged by a linear scale factor of 3/2. What is the enlarged prism’s volume?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Find the right-triangle base area from its perpendicular legs.',
      'Use the base area and prism length to find the original volume.',
      'Scale volume by the cube of the linear scale factor rather than by the factor itself or its square.',
    ],
    strategy: 'The original volume is (9·12/2)·10=540; multiply by (3/2)³.',
    solution: 'The triangular base area is 54, so the original volume is 54·10=540. Similar solids scale volume by (3/2)³=27/8. The enlarged volume is 540·27/8=3645/2 cubic units. The answer is B.',
    options: ['1620', '3645/2', '1215', '810'], key: 'B', traps: {
      A: 'Trap: scale the original volume by 3 rather than cubing the linear factor 3/2.',
      C: 'Trap: scale volume by the square of the linear factor instead of its cube.',
      D: 'Trap: scale volume by the linear factor alone instead of its cube.',
    },
  }),
]);
