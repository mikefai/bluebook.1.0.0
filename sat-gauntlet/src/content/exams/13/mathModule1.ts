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
const ANSWER_KEYS = 'DDCCABBABCDDCACBA'.split('') as ChoiceLetter[];
let mcOrdinal = 0;

function authorMc(module: ModuleId, index: number, draft: McDraft) {
  const { options, key: authoredKey, traps: authoredTraps, validatorArgs, solution, ...content } = draft;
  const authoredOptions = { A: options[0], B: options[1], C: options[2], D: options[3] };
  const key = ANSWER_KEYS[mcOrdinal++];
  if (!key) throw new RangeError('Exam 13 Module 1 has more MC items than its answer-key sequence.');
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

export const EXAM_13_MATH_MODULE_1 = Object.freeze([
  authorMc(1, 1, {
    domain: 'algebra', skill: 'system-of-two-equations-and-linear-combination', isContextual: false,
    validatorId: 'exam13.algebra.system-output',
    validatorArgs: { a: 4, b: 3, c: 29, d: 1, e: -1, f: 2, xMultiplier: 1, yMultiplier: 2, outputOffset: 0 },
    stem: 'Suppose p and q satisfy 4p+3q=29 and p−q=2. What is the value of p+2q?',
    difficulty: 'hard', difficultyEvidence: [
      'Translate the two equations into a simultaneous linear system and use one to express p in terms of q.',
      'Solve for both variables and use the recovered values to evaluate the requested combination p+2q.',
    ],
    strategy: 'Substitute p=q+2 into 4p+3q=29, solve for both variables, then evaluate p+2q.',
    solution: 'Since p=q+2, the first equation becomes 4(q+2)+3q=29, so q=3 and p=5. Therefore p+2q=5+6=11. The answer is C.',
    options: ['5', '8', '11', '15'], key: 'C', traps: {
      A: 'Trap: report p alone after solving the system instead of evaluating p+2q.',
      B: 'Trap: report p+q rather than the requested weighted combination.',
      D: 'Trap: report 3p, using the coefficient from the first equation as the output multiplier.',
    },
  }),
  authorMc(1, 2, {
    domain: 'advanced-math', skill: 'affine-transformation-of-quadratic-roots', isContextual: false,
    validatorId: 'exam13.advanced-math.affine-root-product',
    validatorArgs: { a: 1, b: -7, c: 10, variableMultiplier: 3, variableOffset: -2 },
    stem: 'The two solutions of u²−7u+10=0 are transformed by t=3u−2. What is the product of the two resulting values of t?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Factor the quadratic or recover its root sum and product from its coefficients.',
      'Apply an affine transformation separately to both roots before multiplying.',
      'The product includes the cross term from the translation, so scaling the original product alone is insufficient.',
    ],
    strategy: 'The roots are 2 and 5; transform them to 4 and 13, then multiply.',
    solution: 'The quadratic factors as (u−2)(u−5)=0. The transformed values are 3(2)−2=4 and 3(5)−2=13, whose product is 52. The answer is A.',
    options: ['52', '90', '20', '28'], key: 'A', traps: {
      B: 'Trap: multiply the original roots by 3 and omit the translations: (3·2)(3·5)=6·15=90.',
      C: 'Trap: transform one root but retain the other original root in the product.',
      D: 'Trap: scale the original product and apply the translation only once.',
    },
  }),
  authorMc(1, 3, {
    domain: 'algebra', skill: 'arithmetic-sequence-seat-total', isContextual: true,
    validatorId: 'exam13.algebra.arithmetic-sequence-total',
    validatorArgs: { firstObservedRow: 3, firstObservedSeats: 26, secondObservedRow: 8, secondObservedSeats: 46, totalRows: 12 },
    stem: 'A theater has rows of seats arranged so that each row contains the same number more seats than the previous row. Row 3 has 26 seats and row 8 has 46 seats. How many seats are in the first 12 rows?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Use two nonconsecutive row counts to determine the constant increase in seats per row.',
      'Work backward to the first row and forward to the twelfth row before totaling the section.',
      'Use the arithmetic-series total rather than multiplying one observed row count by the number of rows.',
    ],
    strategy: 'The row increase is (46−26)/(8−3)=4. Recover 18 seats in row 1 and 62 in row 12, then sum the arithmetic sequence.',
    solution: 'The increase is (46−26)/(8−3)=4 seats per row. Row 1 has 26−2(4)=18 seats, and row 12 has 18+11(4)=62. The total is 12(18+62)/2=480 seats. The answer is D.',
    options: ['418', '72', '62', '480'], key: 'D', traps: {
      A: 'Trap: total only the first 11 rows, omitting the twelfth row.',
      B: 'Trap: add the two observed row counts instead of summing all rows.',
      C: 'Trap: report the number of seats in row 12 rather than the section total.',
    },
  }),
  authorSpr(1, 4, {
    domain: 'algebra', skill: 'linear-relations-and-three-part-total', isContextual: true,
    validatorId: 'exam13.algebra.three-piece-ribbon-length',
    validatorArgs: { totalLength: 49, secondMultiplier: 2, secondOffset: -2, thirdOffsetFromSecond: 3 },
    stem: 'A 49-inch ribbon is cut into three pieces. The second piece is 2 inches less than twice the length of the first, and the third is 3 inches longer than the second. How many inches long is the first piece?',
    difficulty: 'hard', difficultyEvidence: [
      'Translate two dependent piece lengths into expressions in terms of the first piece.',
      'Add all three pieces without losing the fixed offsets and solve the resulting linear equation.',
    ],
    strategy: 'Use x for the first piece; the other lengths are 2x−2 and 2x+1, and their sum is 49.',
    solution: 'Let the first piece be x. The second is 2x−2, and the third is 3 more than that, or 2x+1. Thus x+(2x−2)+(2x+1)=49, so 5x−1=49 and x=10 inches.',
    acceptedAnswers: ['10'],
  }),
  authorMc(1, 5, {
    domain: 'advanced-math', skill: 'factorized-quartic-and-distinct-positive-roots', isContextual: false,
    validatorId: 'exam13.advanced-math.factorized-quartic-positive-root-sum',
    validatorArgs: { firstA: 1, firstB: -3, firstC: -4, secondA: 1, secondB: -7, secondC: 12 },
    stem: 'A polynomial is written as (x²−3x−4)(x²−7x+12). What is the sum of its distinct positive roots?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Factor the two quadratic expressions and solve both equations for their real roots.',
      'Separate positive roots from negative roots after solving each factor.',
      'Recognize that the root 4 occurs in both factors and count it only once in the sum of distinct roots.',
    ],
    strategy: 'The factors have roots −1 and 4, and 3 and 4; sum the distinct positive roots 3 and 4.',
    solution: 'The factors are (x−4)(x+1) and (x−3)(x−4). Their distinct positive roots are 3 and 4; the repeated root 4 is counted once. The sum is 7. The answer is B.',
    options: ['3', '7', '11', '8'], key: 'B', traps: {
      A: 'Trap: subtract the shared root from the positive-root sum instead of counting it once.',
      C: 'Trap: count the shared positive root 4 twice and then add the other positive root.',
      D: 'Trap: include the absolute value of the negative root −1 as though it were a positive root.',
    },
  }),
  authorMc(1, 6, {
    domain: 'algebra', skill: 'nested-linear-inequality-integer-boundary', isContextual: false,
    validatorId: 'exam13.algebra.inequality-integer-boundary',
    validatorArgs: { leftOuterMultiplier: 4, leftInnerMultiplier: 2, leftInnerConstant: -3, leftAdditiveConstant: -5, rightMultiplier: 3, rightConstant: 10 },
    stem: 'What is the greatest integer x that satisfies 4(2x−3)−5≤3x+10?',
    difficulty: 'hard', difficultyEvidence: [
      'Distribute and combine constants before isolating the variable.',
      'Convert the resulting real-number boundary into the greatest integer that still satisfies the inequality.',
    ],
    strategy: 'Simplify to 8x−17≤3x+10, solve the boundary, and take the greatest integer below it.',
    solution: 'Adding 17 and subtracting 3x gives 5x≤27, so x≤27/5=5.4. The greatest integer solution is 5. The answer is C.',
    options: ['5.4', '6', '5', '27'], key: 'C', traps: {
      A: 'Trap: report the real-number boundary 5.4 instead of the greatest integer solution.',
      B: 'Trap: round the boundary 5.4 up instead of choosing an integer that satisfies x≤5.4.',
      D: 'Trap: report the right-hand constant after combining terms rather than the integer boundary.',
    },
  }),
  authorMc(1, 7, {
    domain: 'problem-solving-and-data-analysis', skill: 'stratified-sample-weighted-estimate', isContextual: true,
    validatorId: 'exam13.problem-solving-and-data-analysis.stratified-support-estimate',
    validatorArgs: { firstPopulationShare: '0.4', firstSuccesses: 18, firstSampleSize: 30, secondPopulationShare: '0.6', secondSuccesses: 21, secondSampleSize: 30, scale: 100 },
    stem: 'A district is 40% Grade 9 and 60% Grade 10. A stratified survey samples 30 students from each grade; 18 Grade 9 students and 21 Grade 10 students support a policy. Using the district’s grade proportions, what is the estimated support percentage for all students?',
    difficulty: 'hard', difficultyEvidence: [
      'Recognize that equal sample sizes in the two strata do not match the district’s 40%/60% grade composition.',
      'Calculate a within-grade support rate from each grade’s sample.',
      'Weight those rates by the population proportions instead of pooling the two equally sized samples without weights.',
    ],
    strategy: 'The grade-specific rates are 18/30=60% and 21/30=70%; weight them 40% and 60%.',
    solution: 'The grade-specific support rates are 18/30=60% and 21/30=70%. The district estimate is 0.4(60%)+0.6(70%)=66%. The answer is D.',
    options: ['65', '60', '70', '66'], key: 'D', traps: {
      A: 'Trap: pool the equal-sized samples without population weights: (18+21)/(30+30)=65%.',
      B: 'Trap: report only the Grade 9 support rate.',
      C: 'Trap: report only the Grade 10 support rate.',
    },
  }),
  authorSpr(1, 8, {
    domain: 'algebra', skill: 'invert-affine-calibration-rule', isContextual: true,
    validatorId: 'exam13.algebra.linear-transformation-inverse',
    validatorArgs: { target: 62, outerMultiplier: 5, innerMultiplier: 3, innerOffset: -2, outerOffset: 7, answerMultiplier: 1, answerOffset: 0 },
    stem: 'A calibration device reports y=5(3x−2)+7 for an input x. If the report is 62, what was the input value x?',
    difficulty: 'hard', difficultyEvidence: [
      'Expand or preserve the nested transformations while isolating the input.',
      'Reverse the output operation in the correct order instead of substituting the displayed output for x.',
    ],
    strategy: 'Set 5(3x−2)+7=62, subtract 7, divide by 5, and then undo 3x−2.',
    solution: 'Subtract 7 to get 55, then divide by 5 to get 11=3x−2. Adding 2 and dividing by 3 gives x=13/3.',
    acceptedAnswers: ['13/3'],
  }),
  authorMc(1, 9, {
    domain: 'advanced-math', skill: 'vieta-root-gap-and-sum', isContextual: false,
    validatorId: 'exam13.advanced-math.root-gap-vieta-sum',
    validatorArgs: { rootDifference: 2, rootProduct: 24 },
    stem: 'A quadratic equation has two positive roots whose product is 24 and whose difference is 2. What is their sum?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Translate the product and difference into symmetric root relationships.',
      'Use (r₁+r₂)²=(r₁−r₂)²+4r₁r₂ to obtain the sum without solving the quadratic directly.',
      'Choose the positive square root because the problem specifies two positive roots.',
    ],
    strategy: 'Square the sum using the identity S²=d²+4P, then use positivity to select S.',
    solution: 'If S is the sum, then S²=2²+4(24)=100. Since both roots are positive, S=10. The answer is A.',
    options: ['10', '28', '48', '24'], key: 'A', traps: {
      B: 'Trap: add the squared root difference to the product without taking a square root.',
      C: 'Trap: double the product rather than deriving the root sum.',
      D: 'Trap: report the product of the roots instead of their sum.',
    },
  }),
  authorMc(1, 10, {
    domain: 'algebra', skill: 'absolute-value-inequality-integer-count', isContextual: false,
    validatorId: 'exam13.algebra.absolute-value-integer-count',
    validatorArgs: { multiplier: 2, offset: -3, limit: 9 },
    stem: 'How many integer values of x satisfy |2x−3|<9?',
    difficulty: 'hard', difficultyEvidence: [
      'Rewrite the absolute-value inequality as a strict compound inequality and isolate x on both sides.',
      'Convert the resulting open interval into an integer count, preserving both excluded endpoints.',
    ],
    strategy: 'Write −9<2x−3<9, isolate x, and count the integers in the open interval.',
    solution: 'The inequality is equivalent to −9<2x−3<9, so −6<2x<12 and −3<x<6. The integers are −2 through 5, for a total of 8. The answer is B.',
    options: ['8', '9', '7', '10'], key: 'A', traps: {
      B: 'Trap: include the excluded lower endpoint −3 but not 6, counting −3 through 5 for 9 integers.',
      C: 'Trap: omit the valid endpoint −2 and count only −1 through 5, for 7 integers.',
      D: 'Trap: include both excluded endpoints −3 and 6, counting 10 integers.',
    },
  }),
  authorMc(1, 11, {
    domain: 'advanced-math', skill: 'two-radical-equation-and-expression', isContextual: false,
    validatorId: 'exam13.advanced-math.two-radical-equation-transform',
    validatorArgs: { firstRadicandOffset: 2, secondRadicandOffset: -1, radicalSum: 3, answerQuadratic: 1, answerLinear: 0, answerConstant: 1 },
    stem: 'If √(x+2)+√(x−1)=3, what is the value of x²+1?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Use the difference of the squared radicands to determine the difference between the two nonnegative radical values.',
      'Recover each radical value from their sum and difference before solving for x.',
      'Evaluate the separate quadratic expression only after establishing the valid solution.',
    ],
    strategy: 'Let u=√(x+2), v=√(x−1); use u+v=3 and u²−v²=3 to recover u=2 and x=2.',
    solution: 'Let u=√(x+2) and v=√(x−1). Since u²−v²=3, (u−v)(u+v)=3. With u+v=3, u−v=1, so u=2 and v=1. Thus x+2=4 and x=2; x²+1=5. The answer is C.',
    options: ['3', '9', '5', '2'], key: 'C', traps: {
      A: 'Trap: report the stated sum of the radicals instead of evaluating the requested expression.',
      B: 'Trap: square the radical sum and report 3² without solving for x.',
      D: 'Trap: report x=2 instead of evaluating x²+1.',
    },
  }),
  authorSpr(1, 12, {
    domain: 'problem-solving-and-data-analysis', skill: 'sample-size-and-margin-of-error-scaling', isContextual: true,
    validatorId: 'exam13.problem-solving-and-data-analysis.sample-size-scaling',
    validatorArgs: { currentSample: 196, currentMargin: 3, targetMargin: 1.5 },
    stem: 'A pilot survey of 196 students has a margin of error of 3 percentage points. A follow-up survey will use the same confidence level and population variability. How many students must be sampled to reduce the margin of error to 1.5 percentage points?',
    difficulty: 'hard', difficultyEvidence: [
      'Recognize that, at fixed confidence and variability, margin of error changes in inverse proportion to the square root of sample size.',
      'Halving the margin therefore requires multiplying the sample size by the square of 2.',
    ],
    strategy: 'Use n₂=n₁(M₁/M₂)²: 196(3/1.5)².',
    solution: 'The desired margin is half as large, so the sample size must be 2²=4 times as large: 196×4=784 students.',
    acceptedAnswers: ['784'],
  }),
  authorMc(1, 13, {
    domain: 'geometry-and-trigonometry', skill: 'exact-trigonometric-ratio-from-right-triangle', isContextual: false,
    validatorId: 'exam13.geometry.trigonometric-ratio',
    validatorArgs: { opposite: 5, hypotenuse: 13 },
    stem: 'For an acute angle θ in a right triangle, sin θ=5/13. What is tan θ?',
    difficulty: 'hard', difficultyEvidence: [
      'Interpret sine as the ratio of the opposite leg to the hypotenuse.',
      'Use the Pythagorean theorem to recover the adjacent leg before forming tangent.',
    ],
    strategy: 'With opposite side 5 and hypotenuse 13, the adjacent side is 12; then use opposite/adjacent.',
    solution: 'The adjacent leg is √(13²−5²)=√144=12. Thus tan θ=5/12. The answer is D.',
    options: ['5/13', '12/13', '12/5', '5/12'], key: 'D', traps: {
      A: 'Trap: repeat the given sine ratio instead of computing tangent.',
      B: 'Trap: compute cosine, the adjacent-to-hypotenuse ratio.',
      C: 'Trap: reverse the tangent ratio and divide adjacent by opposite.',
    },
  }),
  authorMc(1, 14, {
    domain: 'advanced-math', skill: 'rational-equation-poles-and-output-transform', isContextual: false,
    validatorId: 'exam13.advanced-math.linear-fraction-equation-transform',
    validatorArgs: {
      leftNumeratorSlope: 1, leftNumeratorOffset: -1, leftDenominatorSlope: 1, leftDenominatorOffset: 2,
      rightNumeratorSlope: 1, rightNumeratorOffset: -4, rightDenominatorSlope: 1, rightDenominatorOffset: -5,
      answerMultiplier: 2, answerOffset: 7,
    },
    stem: 'If (x−1)/(x+2)=(x−4)/(x−5), what is the value of 2x+7?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Cross-multiply the rational expressions and simplify a quadratic equation whose squared terms cancel.',
      'Check that the resulting value does not make either original denominator zero.',
      'Substitute the valid solution into the separate requested expression.',
    ],
    strategy: 'Cross-multiply, solve the resulting linear equation, verify x≠−2 and x≠5, and evaluate 2x+7.',
    solution: 'Cross-multiplication gives (x−1)(x−5)=(x−4)(x+2), which simplifies to −4x+13=0, so x=13/4. This is neither pole −2 nor 5. Then 2x+7=27/2. The answer is A.',
    options: ['27/2', '13/4', '13/2', '41/4'], key: 'A', traps: {
      B: 'Trap: report x=13/4 without evaluating the expression 2x+7.',
      C: 'Trap: evaluate 2x but omit the final addition of 7.',
      D: 'Trap: evaluate x+7 instead of doubling x before adding 7.',
    },
  }),
  authorMc(1, 15, {
    domain: 'geometry-and-trigonometry', skill: 'intersecting-chords-quadratic-and-positive-segments', isContextual: false,
    validatorId: 'exam13.geometry.circle-chord-positive-root-square',
    validatorArgs: { variableFirstSlope: 1, variableFirstOffset: -1, variableSecondSlope: 1, variableSecondOffset: 3, knownFirstSegment: 2, knownSecondSegment: 16 },
    stem: 'Two chords intersect inside a circle. The segment lengths on one chord are x−1 and x+3; the segment lengths on the other chord are 2 and 16. What is x²?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Use the intersecting-chords theorem to form a quadratic equation from the four segment lengths.',
      'Factor the quadratic to obtain both algebraic candidates, then reject the root that makes a segment length negative.',
      'Square the remaining segment parameter to answer the requested quantity.',
    ],
    strategy: 'Set (x−1)(x+3)=2·16, solve the quadratic, and use positive segment lengths to select x.',
    solution: 'The chord products give (x−1)(x+3)=2·16=32, so x²+2x−35=0 and (x+7)(x−5)=0. Since x−1 is a segment length, x must exceed 1; thus x=5, and x²=25. The answer is A.',
    options: ['25', '49', '5', '32'], key: 'A', traps: {
      B: 'Trap: keep the algebraic root x=−7 even though x−1 would be negative, then square it to get 49.',
      C: 'Trap: report the valid parameter x=5 instead of the requested square x².',
      D: 'Trap: report the known chord product 2·16=32 without solving for x.',
    },
  }),
  authorSpr(1, 16, {
    domain: 'advanced-math', skill: 'sum-of-transformed-quadratic-roots', isContextual: false,
    validatorId: 'exam13.advanced-math.quadratic-transform-root-sum',
    validatorArgs: { a: 1, b: -11, c: 24, variableMultiplier: 2, variableOffset: 1 },
    stem: 'The solutions t of t²−11t+24=0 are transformed by u=2t+1. What is the sum of all resulting u-values?',
    difficulty: 'hard', difficultyEvidence: [
      'Use Vieta’s formula to obtain the sum of the two roots.',
      'Apply the affine transformation to both roots, including its constant term twice.',
    ],
    strategy: 'The original roots sum to 11, so the transformed values sum to 2(11)+2.',
    solution: 'The sum of the roots is 11. Transforming both roots multiplies their sum by 2 and adds 1 twice, giving 22+2=24.',
    acceptedAnswers: ['24'],
  }),
  authorMc(1, 17, {
    domain: 'geometry-and-trigonometry', skill: 'pythagorean-length-and-scale-conversion', isContextual: true,
    validatorId: 'exam13.geometry.scaled-right-triangle',
    validatorArgs: { run: 15, rise: 8, scaleNumerator: 1, scaleDenominator: 200, unitsPerMeter: 100 },
    stem: 'A straight access ramp rises 8 meters over a horizontal run of 15 meters. On a plan drawn at a scale of 1:200, how long is the ramp segment in centimeters?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Use the horizontal run and vertical rise as perpendicular legs, not as parts of the ramp itself.',
      'Apply the Pythagorean theorem to find the real ramp length before using the drawing scale.',
      'Convert meters to centimeters after scaling so the requested unit matches the plan measurement.',
    ],
    strategy: 'Find the 17-meter hypotenuse, divide by 200 for the plan length in meters, and convert to centimeters.',
    solution: 'The ramp length is √(15²+8²)=17 meters. At 1:200 the drawing length is 17/200 meters, or 17×100/200=8.5 centimeters. The answer is C.',
    options: ['3.5', '7.5', '8.5', '11.5'], key: 'C', traps: {
      A: 'Trap: subtract the rise from the run before applying the scale, using a difference instead of the hypotenuse.',
      B: 'Trap: scale the horizontal run alone and omit the vertical rise from the actual ramp length.',
      D: 'Trap: add the two perpendicular legs as though the path followed both legs rather than the hypotenuse.',
    },
  }),
  authorSpr(1, 18, {
    domain: 'advanced-math', skill: 'absolute-value-equation-and-root-square-sum', isContextual: false,
    validatorId: 'exam13.advanced-math.absolute-value-root-square-sum',
    validatorArgs: { multiplier: 2, offset: -5, absoluteValue: 7 },
    stem: 'If |2x−5|=7, what is the sum of the squares of all possible values of x?',
    difficulty: 'hard', difficultyEvidence: [
      'Split the absolute-value equation into its positive and negative cases to find every solution.',
      'Square and combine both solutions rather than reporting only one branch or the solution sum.',
    ],
    strategy: 'Solve 2x−5=7 and 2x−5=−7, then square both roots and add.',
    solution: 'The two cases give x=6 and x=−1. Their squares sum to 6²+(−1)²=36+1=37.',
    acceptedAnswers: ['37'],
  }),
  authorMc(1, 19, {
    domain: 'algebra', skill: 'system-consistency-parameter', isContextual: false,
    validatorId: 'exam13.algebra.system-consistency-parameter',
    validatorArgs: { firstXCoefficient: 3, firstYCoefficient: 6, firstConstant: 12, secondYCoefficient: 2, secondConstant: 5 },
    stem: 'For what value of k does the system 3x+6y=12 and kx+2y=5 have no solution?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Use proportional x- and y-coefficients to identify the parameter value that makes the two lines parallel.',
      'Check the constant terms separately to distinguish inconsistent parallel lines from the same line.',
      'Use the system’s consistency condition instead of solving for a point of intersection.',
    ],
    strategy: 'The first equation has coefficient ratio 3/6=1/2; set k/2=1/2, then check the constants are inconsistent.',
    solution: 'For parallel lines, the x- and y-coefficients must be proportional: 3/6=k/2, so k=1. The first equation then simplifies to x+2y=4, while the second simplifies to x+2y=5. They are inconsistent, so k=1. The answer is A.',
    options: ['1', '2', '3', '6'], key: 'A', traps: {
      B: 'Trap: set k equal to the second equation’s y-coefficient without matching the coefficient ratios.',
      C: 'Trap: report the first equation’s x-coefficient instead of solving for k.',
      D: 'Trap: report the first equation’s y-coefficient instead of solving for k.',
    },
  }),
  authorMc(1, 20, {
    domain: 'problem-solving-and-data-analysis', skill: 'rate-difference-and-projected-count', isContextual: true,
    validatorId: 'exam13.problem-solving-and-data-analysis.rate-difference-per500',
    validatorArgs: { firstSuccesses: 189, firstTotal: 270, secondSuccesses: 160, secondTotal: 250, scale: 500 },
    stem: 'In a study, 189 of 270 participants using a new protocol completed a task, compared with 160 of 250 using the current protocol. If separate groups of 500 future participants used each protocol, how many more completions would be expected in the new-protocol group?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Convert each group’s counts to a rate using the correct group-specific denominator.',
      'Find the rate difference before applying it to a projected group of 500 participants.',
      'Interpret the projected difference as an expected count rather than as a percentage-point result.',
    ],
    strategy: 'The rates are 70% and 64%; apply their 0.06 difference to a group of 500.',
    solution: 'The new-protocol rate is 189/270=0.70, while the current rate is 160/250=0.64. The difference is 0.06; 0.06×500=30 additional expected completions. The answer is A.',
    options: ['30', '25', '6', '35'], key: 'A', traps: {
      B: 'Trap: round the 64% comparison rate to 65% before projecting the difference across 500 people.',
      C: 'Trap: report the six-percentage-point difference as a count without applying it to the group size.',
      D: 'Trap: miscompute 189/270 as 71%, subtract 64% to get 7 points, then project 0.07×500=35.',
    },
  }),
  authorMc(1, 21, {
    domain: 'algebra', skill: 'linear-equation-and-expression-after-simplification', isContextual: false,
    validatorId: 'exam13.algebra.linear-equation-output-m1-21',
    validatorArgs: { leftOuterMultiplier: 5, leftInnerMultiplier: 3, leftInnerConstant: -2, rightOuterMultiplier: 2, rightInnerMultiplier: 4, rightInnerConstant: 9, rightExtraMultiplier: 1, rightExtraConstant: 0, answerMultiplier: 3, answerOffset: -1 },
    stem: 'If 5(3x−2)=2(4x+9)+x, what is the value of 3x−1?',
    difficulty: 'hard', difficultyEvidence: [
      'Distribute on both sides, including the variable term outside the right-hand parentheses.',
      'Solve the resulting linear equation and evaluate the requested expression.',
    ],
    strategy: 'Simplify to 15x−10=9x+18, solve, and then compute 3x−1.',
    solution: 'Subtracting 9x and adding 10 gives 6x=28, so x=14/3. Therefore 3x−1=14−1=13. The answer is B.',
    options: ['14/3', '13', '14', '15'], key: 'B', traps: {
      A: 'Trap: report x itself without evaluating the requested expression.',
      C: 'Trap: report 3x=14 without subtracting 1.',
      D: 'Trap: add 1 to 3x instead of subtracting it.',
    },
  }),
  authorMc(1, 22, {
    domain: 'problem-solving-and-data-analysis', skill: 'weighted-mean-and-linear-rescaling', isContextual: false,
    validatorId: 'exam13.problem-solving-and-data-analysis.weighted-mean',
    validatorArgs: { weight1: 3, mean1: 70, weight2: 4, mean2: 80, weight3: 5, mean3: 88, answerMultiplier: 2, answerOffset: -5 },
    stem: 'Let M be the weighted mean of 70, 80, and 88 with respective weights 3, 4, and 5. What is 2M−5?',
    difficulty: 'very-hard', difficultyEvidence: [
      'Weight each value before calculating the combined weighted mean.',
      'Divide by the sum of the weights instead of taking an unweighted mean of the three values.',
      'Apply the affine expression only after the weighted mean has been calculated.',
    ],
    strategy: 'Compute M=(3·70+4·80+5·88)/(3+4+5), then evaluate 2M−5.',
    solution: 'The weighted mean is (3·70+4·80+5·88)/(3+4+5)=970/12=485/6. Thus 2M−5=2(485/6)−5=470/3. The answer is C.',
    options: ['461/3', '485/3', '470/3', '455/3'], key: 'C', traps: {
      A: 'Trap: use the unweighted mean of the three group means before applying the scale change.',
      B: 'Trap: double the pooled mean but omit the final subtraction of 5.',
      D: 'Trap: subtract 5 from the mean before doubling, applying the offset in the wrong order.',
    },
  }),
]);
