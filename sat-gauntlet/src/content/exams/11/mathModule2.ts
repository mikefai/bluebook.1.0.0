import { buildMcQuestion, buildSprQuestion } from '../../builders';
import type { ChoiceLetter, MathQuestionBase, ModuleId } from '../../../domain/types';

type CommonDraft = Omit<MathQuestionBase, 'id' | 'examId' | 'section' | 'module' | 'source'>;
type McDraft = CommonDraft & {
  readonly options: readonly [string, string, string, string];
  readonly key: ChoiceLetter;
  readonly traps: Readonly<Partial<Record<ChoiceLetter, string>>>;
};
type SprDraft = CommonDraft & { readonly acceptedAnswers: readonly string[] };

const SOURCE = Object.freeze({
  kind: 'original' as const,
  label: 'Original synthetic math item; values and scenario are invented.',
});

function authorMc(module: ModuleId, index: number, draft: McDraft) {
  const { options, key, traps, validatorArgs, ...content } = draft;
  const optionValues = { A: options[0], B: options[1], C: options[2], D: options[3] };
  return buildMcQuestion({
    ...content,
    id: `sat11-math-m${module}-${String(index).padStart(2, '0')}`,
    examId: 11,
    section: 'math',
    module,
    source: SOURCE,
    validatorArgs: { ...validatorArgs, optionValues },
    choices: optionValues,
    correctAnswer: key,
    distractorRationales: traps,
  });
}

function authorSpr(module: ModuleId, index: number, draft: SprDraft) {
  return buildSprQuestion({
    ...draft,
    id: `sat11-math-m${module}-${String(index).padStart(2, '0')}`,
    examId: 11,
    section: 'math',
    module,
    source: SOURCE,
  });
}

export const EXAM_11_MATH_MODULE_2 = Object.freeze([
  authorMc(2, 1, {
    domain: 'algebra', skill: 'parameterized-linear-models', isContextual: true,
    validatorId: 'exam11.algebra.balance-expressions',
    validatorArgs: { leftSlope: 4, leftShift: 5, leftConstant: 3, rightSlope: 2, rightShift: 15, rightConstant: 5, answerMode: 'common-value' },
    stem: 'A studio compares two equipment-use charges: 4(x + 5) + 3 credits and 2(x + 15) + 5 credits. At the input where the charges match, what is their common charge, in credits?',
    difficulty: 'very-hard',
    difficultyEvidence: [
      'The two shifted expressions must be distributed and their constants combined.',
      'The coefficient difference determines the solution only after the intercepts are compared.',
      'After finding the matching input, either original charge must be evaluated to determine the requested common amount.',
    ],
    strategy: 'Expand each charge, solve for the matching input, then substitute it into either original charge.',
    solution: 'The charges simplify to 4x + 23 and 2x + 35. Equality gives 2x = 12, so x = 6. Substituting into either plan gives 4(6 + 5) + 3 = 47 credits, the common charge.',
    options: ['47', '6', '43', '50'], key: 'A',
    traps: {
      B: 'Trap: report the matching input x = 6 instead of substituting it to find the common charge.',
      C: 'Trap: use the left shift x = 5 as the input: 4(5) + 23 = 43.',
      D: 'Trap: miscompute 4·5 as 23 while expanding the left charge, then evaluate 4·6 + 23 + 3 = 50.',
    },
  }),
  authorMc(2, 2, {
    domain: 'advanced-math', skill: 'select-a-quadratic-root', isContextual: false,
    validatorId: 'exam11.advanced-math.quadratic-root',
    validatorArgs: { a: 3, b: -12, c: 9, selection: 'minimum', answerMultiplier: 3, answerOffset: 2 },
    stem: 'The equation 3x² − 12x + 9 = 0 has two real solutions. If r is the smaller solution, what is 3r + 2?',
    difficulty: 'very-hard',
    difficultyEvidence: [
      'The common factor must be removed without changing either root.',
      'The remaining quadratic must be factored or solved before its roots are compared.',
      'After selecting the smaller root, the requested affine expression must be evaluated at that root.',
    ],
    strategy: 'Divide by the common factor, solve for both roots, select the smaller one, then evaluate 3r + 2.',
    solution: 'Dividing by 3 gives x² − 4x + 3 = 0 = (x − 1)(x − 3), so the roots are 1 and 3. The smaller root is r = 1, so 3r + 2 = 3(1) + 2 = 5.',
    options: ['1', '3', '5', '4'], key: 'C',
    traps: {
      A: 'Trap: report the smaller root r = 1 without evaluating 3r + 2.',
      B: 'Trap: select the greater root r = 3 but report that root without evaluating the expression.',
      D: 'Trap: evaluate 3r + 1 instead of 3r + 2: 3(1) + 1 = 4.',
    },
  }),
  authorMc(2, 3, {
    domain: 'problem-solving-and-data-analysis', skill: 'weighted-mean-from-frequency-table', isContextual: false,
    validatorId: 'exam11.problem-solving-and-data-analysis.weighted-mean',
    validatorArgs: { values: [12, 16, 25], weights: [1, 2, 3] },
    stem: 'A data set contains values 12, 16, and 25 with frequencies 1, 2, and 3, respectively. What is the exact mean of the data set?',
    difficulty: 'hard',
    difficultyEvidence: [
      'Each value must be weighted by its frequency before the products are added.',
      'The weighted sum must be divided by all six observations rather than by three categories.',
    ],
    strategy: 'Use the frequency-weighted sum divided by the sum of the frequencies.',
    solution: 'The weighted sum is 12(1) + 16(2) + 25(3) = 119, and the total frequency is 1 + 2 + 3 = 6. The exact mean is 119/6.',
    options: ['18', '20', '21', '119/6'], key: 'D',
    traps: {
      A: 'Trap: average the three category values without frequencies: (12 + 16 + 25)/3 ≈ 17.67, rounded to 18.',
      B: 'Trap: round the exact weighted mean 119/6 ≈ 19.83 to 20 even though the question asks for the exact mean.',
      C: 'Trap: average only the two largest category values: (16 + 25)/2 = 20.5, rounded to 21.',
    },
  }),
  authorMc(2, 4, {
    domain: 'geometry-and-trigonometry', skill: 'rectangle-area-from-perimeter-and-difference', isContextual: true,
    validatorId: 'exam11.geometry-and-trigonometry.rectangle-area',
    validatorArgs: { perimeter: 90, lengthDifference: 15 },
    stem: 'An exhibit board is rectangular. Its perimeter is 90 centimeters, and its longer side is 15 centimeters longer than its shorter side. What is the board’s area in square centimeters?',
    difficulty: 'very-hard',
    difficultyEvidence: [
      'The perimeter must be converted into the sum of the length and width.',
      'The sum and difference relationships must be combined to find both dimensions.',
      'The derived length and width must then be multiplied to find area.',
    ],
    strategy: 'Use the perimeter and side difference to solve for both side lengths, then multiply them.',
    solution: 'Half the perimeter gives length + width = 45. The difference is length − width = 15. Adding these equations gives twice the length as 60, so the length is 30 and the width is 15. The area is 30·15 = 450 square centimeters.',
    options: ['450', '675', '1350', '2025'], key: 'A',
    traps: {
      B: 'Trap: use a triangle-style perimeter-difference product: 90·15/2 = 675.',
      C: 'Trap: multiply the two given measurements directly and call 90·15 = 1350 an area.',
      D: 'Trap: treat the half-perimeter 45 as both side lengths and compute 45² = 2025.',
    },
  }),
  authorMc(2, 5, {
    domain: 'algebra', skill: 'linear-inequality-boundary', isContextual: false,
    validatorId: 'exam11.algebra.inequality-boundary',
    validatorArgs: { coefficient: '-5/2', offset: -5, bound: 35, variableMultiplier: 2, variableOffset: 1 },
    stem: 'Let t = 2x + 1. For the inequality −(5/2)(t − 5) ≥ 35, what x-value is the boundary of the solution set?',
    difficulty: 'very-hard',
    difficultyEvidence: [
      'The equality boundary must be solved for t by dividing by a negative coefficient.',
      'The internal shift of 5 must be removed to obtain the boundary t-value.',
      'The t-boundary must then be inverted through t = 2x + 1 to find x.',
    ],
    strategy: 'Set the expression equal to 35, solve for t, then invert t = 2x + 1.',
    solution: 'At the boundary, −(5/2)(t − 5) = 35, so t − 5 = −14 and t = −9. Then 2x + 1 = −9, giving x = −5. The inequality holds for x ≤ −5.',
    options: ['-7', '-5', '5', '7'], key: 'B',
    traps: {
      A: 'Trap: mistake the coefficient for −5, compute 35/(−5) = −7, and report it as x.',
      C: 'Trap: compute the correct x-boundary −5 but lose its sign and report 5.',
      D: 'Trap: use only 35/5 = 7, dropping the coefficient sign, its factor 1/2, and the variable conversion.',
    },
  }),
  authorMc(2, 6, {
    domain: 'advanced-math', skill: 'quadratic-vertex-value', isContextual: false,
    validatorId: 'exam11.advanced-math.vertex-coordinate',
    validatorArgs: { a: 1, b: -6, c: 4, coordinate: 'y' },
    stem: 'The graph of f(x) = x² − 6x + 4 has a minimum. What is the minimum y-value?',
    difficulty: 'hard',
    difficultyEvidence: [
      'The vertex input must be calculated from the coefficient pair before evaluating f.',
      'The squared and linear terms must be evaluated at that input and combined with the constant.',
    ],
    strategy: 'Find the vertex x-coordinate and substitute it into f(x).',
    solution: 'The vertex is at x = 6/2 = 3. Then f(3) = 9 − 18 + 4 = −5, which is the minimum because the parabola opens upward.',
    options: ['4', '-9', '-5', '9'], key: 'C',
    traps: {
      A: 'Trap: reporting the y-intercept rather than the vertex value.',
      B: 'Trap: calculate −b²/(4a) = −36/4 = −9 and omit the constant +4.',
      D: 'Trap: report only the squared term at the vertex, 3² = 9.',
    },
  }),
  authorSpr(2, 7, {
    domain: 'problem-solving-and-data-analysis', skill: 'compound-percent-change', isContextual: true,
    validatorId: 'exam11.problem-solving-and-data-analysis.compound-percent-change',
    validatorArgs: { base: 250, rate: '-1/5', periods: 2 },
    stem: 'A water sample contains 250 milligrams of a substance. The amount falls by 20% after each treatment cycle. How many milligrams remain after two cycles?',
    difficulty: 'very-hard',
    difficultyEvidence: [
      'A 20% decrease must be converted into the remaining multiplier of 0.8.',
      'The second decrease applies to the first cycle’s remainder, requiring repeated multiplication.',
      'The final amount must be reported rather than the amount removed.',
    ],
    strategy: 'Multiply 250 by the remaining fraction 4/5 once per cycle.',
    solution: 'Each cycle retains 1 − 0.20 = 0.80 of the amount. After two cycles, 250(0.8)² = 250(0.64) = 160 milligrams remain.',
    acceptedAnswers: ['160', '160.0'],
  }),
  authorMc(2, 8, {
    domain: 'algebra', skill: 'linear-system-elimination', isContextual: false,
    validatorId: 'exam11.algebra.system-x',
    validatorArgs: { a: 3, b: -1, c: 11, d: 2, e: 5, f: 13 },
    stem: 'For the system 3x − y = 11 and 2x + 5y = 13, what is the value of x?',
    difficulty: 'hard',
    difficultyEvidence: [
      'One equation must be rearranged or combined with the other to eliminate y.',
      'The solved value must be checked against both equations rather than just one.',
    ],
    strategy: 'Use the first equation to write y in terms of x, substitute into the second, then verify.',
    solution: 'The first equation gives y = 3x − 11. Substitution into 2x + 5y = 13 gives 2x + 15x − 55 = 13, so x = 4.',
    options: ['4', '3', '5', '6'], key: 'A',
    traps: {
      B: 'Trap: report the x-coefficient 3 from the first equation as x.',
      C: 'Trap: report the sum x + y = 4 + 1 = 5 rather than x alone.',
      D: 'Trap: report the combined expression x + 2y = 4 + 2(1) = 6 instead of x alone.',
    },
  }),
  authorMc(2, 9, {
    domain: 'advanced-math', skill: 'function-composition-evaluation', isContextual: false,
    validatorId: 'exam11.advanced-math.polynomial-composition',
    validatorArgs: { coefficients: [2, 3, -5], innerMultiplier: 3, innerOffset: -2, x: 2, outputOffset: 4 },
    stem: 'Let p(t) = 2t² + 3t − 5 and q(x) = 3x − 2. A calibrated output is g(x) = p(q(x)) + 4. What is g(2)?',
    difficulty: 'very-hard',
    difficultyEvidence: [
      'The linear function must be evaluated first to determine the polynomial’s input.',
      'The squared, linear, and constant terms must be combined to determine p(q(2)).',
      'The separate calibration offset must then be applied to the composition result.',
    ],
    strategy: 'Evaluate q(2), calculate the polynomial output, then apply the calibration.',
    solution: 'First q(2) = 6 − 2 = 4. Then p(4) = 2(16) + 3(4) − 5 = 32 + 12 − 5 = 39. Thus g(2) = 39 + 4 = 43.',
    options: ['35', '39', '47', '43'], key: 'D',
    traps: {
      A: 'Trap: undercount 3(4) as 8, giving p(4) = 2(4²) + 8 − 5 = 35, then omit the final +4 calibration.',
      B: 'Trap: report the intermediate polynomial value p(4) = 39 and omit the +4 calibration.',
      C: 'Trap: apply the +4 calibration twice: 39 + 4 + 4 = 47.',
    },
  }),
  authorSpr(2, 10, {
    domain: 'geometry-and-trigonometry', skill: 'linear-scale-from-similar-areas', isContextual: true,
    validatorId: 'exam11.geometry-and-trigonometry.linear-scale-from-areas',
    validatorArgs: { largerArea: 60, smallerArea: 15 },
    stem: 'A new triangular park is designed to be similar to an existing park. The existing park has area 60 square meters and the new park has area 15 square meters. By what factor is each corresponding side of the existing park longer than a side of the new park?',
    difficulty: 'hard',
    difficultyEvidence: [
      'The ratio of the larger and smaller areas must be calculated first.',
      'The square root of that area ratio gives the corresponding linear scale factor.',
    ],
    strategy: 'Divide the areas, then take the positive square root to recover the length factor.',
    solution: 'The area ratio is 60/15 = 4. Corresponding lengths scale by the square root of the area ratio, so √4 = 2. The existing park’s corresponding sides are twice as long.',
    acceptedAnswers: ['2'],
  }),
  authorMc(2, 11, {
    domain: 'algebra', skill: 'parameterized-linear-models', isContextual: false,
    validatorId: 'exam11.algebra.balance-expressions',
    validatorArgs: { leftSlope: 3, leftShift: -4, leftConstant: 5, rightSlope: 5, rightShift: -4, rightConstant: 1 },
    stem: 'For what value of x are 3(x − 4) + 5 and 5(x − 4) + 1 equal?',
    difficulty: 'hard',
    difficultyEvidence: [
      'Both shifted expressions must be expanded while preserving the negative shift.',
      'The unequal slopes must be compared after the intercepts are simplified.',
    ],
    strategy: 'Expand both sides and solve the resulting one-variable equation.',
    solution: 'The expressions become 3x − 7 and 5x − 19. Setting them equal gives 12 = 2x, so x = 6.',
    options: ['4', '6', '8', '9'], key: 'B',
    traps: {
      A: 'Trap: using the magnitude of the shared shift as the answer.',
      C: 'Trap: double the magnitude 4 of the shared shift, giving 2·4 = 8, instead of solving for the equality input.',
      D: 'Trap: add the right slope 5 to the magnitude 4 of the common shift: 5 + 4 = 9.',
    },
  }),
  authorMc(2, 12, {
    domain: 'advanced-math', skill: 'select-a-quadratic-root', isContextual: false,
    validatorId: 'exam11.advanced-math.quadratic-root',
    validatorArgs: { a: 1, b: 2, c: -8, selection: 'maximum' },
    stem: 'The roots of x² + 2x − 8 = 0 are real. What is the greater root?',
    difficulty: 'hard',
    difficultyEvidence: [
      'The quadratic must be factored or solved rather than evaluated at a convenient input.',
      'The negative root must be compared with the positive root to identify the greater one.',
    ],
    strategy: 'Factor the trinomial and select the greater of its two zeros.',
    solution: 'The equation factors as (x + 4)(x − 2) = 0, so the roots are −4 and 2. The greater root is 2.',
    options: ['-4', '0', '2', '4'], key: 'C',
    traps: {
      A: 'Trap: selecting the smaller root because it appears first in the factorization.',
      B: 'Trap: omit the constant −8, solve x² + 2x = 0, and report the resulting root x = 0.',
      D: 'Trap: report the absolute value of the smaller root, |−4| = 4.',
    },
  }),
  authorSpr(2, 13, {
    domain: 'problem-solving-and-data-analysis', skill: 'ratio-part-of-a-total', isContextual: false,
    validatorId: 'exam11.problem-solving-and-data-analysis.ratio-part',
    validatorArgs: { total: 84, part: 5, parts: 12 },
    stem: 'A quantity of 84 is divided in the ratio 5:7. What amount corresponds to the part represented by 5?',
    difficulty: 'hard',
    difficultyEvidence: [
      'The requested share must be related to all 12 ratio parts.',
      'The 5-part fraction must be applied to the total quantity.',
    ],
    strategy: 'Divide by the full ratio total and multiply by the requested part count.',
    solution: 'The full ratio has 5 + 7 = 12 parts. The requested amount is 84(5/12) = 35.',
    acceptedAnswers: ['35'],
  }),
  authorSpr(2, 14, {
    domain: 'algebra', skill: 'linear-inequality-boundary', isContextual: false,
    validatorId: 'exam11.algebra.inequality-boundary',
    validatorArgs: { coefficient: '3/2', offset: -9, bound: -6, variableMultiplier: 2, variableOffset: 1 },
    stem: 'Let t = 2x + 1. For the inequality (3/2)(t − 9) < −6, what is the exact x-value at its boundary?',
    difficulty: 'very-hard',
    difficultyEvidence: [
      'The strict inequality boundary must first be solved for t from its equality equation.',
      'The resulting t value must be inverted through t = 2x + 1 to solve for x.',
      'The requested boundary value must be distinguished from the strict interval direction.',
    ],
    strategy: 'Set the sides equal, solve for t, then invert t = 2x + 1.',
    solution: 'At the boundary, (3/2)(t − 9) = −6. Dividing by 3/2 gives t − 9 = −4, so t = 5. Then 2x + 1 = 5, hence x = 2; the strict solution is x < 2.',
    acceptedAnswers: ['2', '2/1'],
  }),
  authorSpr(2, 15, {
    domain: 'advanced-math', skill: 'quadratic-vertex-value', isContextual: false,
    validatorId: 'exam11.advanced-math.vertex-coordinate',
    validatorArgs: { a: 3, b: 12, c: 7, coordinate: 'y' },
    stem: 'What is the minimum value of h(x) = 3x² + 12x + 7?',
    difficulty: 'very-hard',
    difficultyEvidence: [
      'The vertex x-coordinate must be found from both leading coefficients.',
      'The resulting negative input must be substituted into the quadratic.',
      'The upward opening confirms that the vertex value is a minimum.',
    ],
    strategy: 'Compute −b/(2a), evaluate h there, and use a > 0 to identify the minimum.',
    solution: 'The vertex occurs at x = −12/6 = −2. Then h(−2) = 3(4) + 12(−2) + 7 = 12 − 24 + 7 = −5.',
    acceptedAnswers: ['-5'],
  }),
  authorMc(2, 16, {
    domain: 'geometry-and-trigonometry', skill: 'similar-figure-area-scale', isContextual: false,
    validatorId: 'exam11.geometry-and-trigonometry.similar-area',
    validatorArgs: { originalArea: 64, scaleNumerator: 3, scaleDenominator: 4 },
    stem: 'A figure is dilated by a scale factor of 3/4, so the new figure is similar to the original. If the original area is 64 square units, what is the new area?',
    difficulty: 'hard',
    difficultyEvidence: [
      'A reduction in linear dimensions must be squared to obtain the area ratio.',
      'The resulting factor must be multiplied by the original area.',
    ],
    strategy: 'Multiply 64 by the square of 3/4.',
    solution: 'The area factor is (3/4)² = 9/16. Therefore the new area is 64(9/16) = 4(9) = 36 square units.',
    options: ['16', '32', '48', '36'], key: 'D',
    traps: {
      A: 'Trap: use a 1/4 area factor instead of squaring 3/4: 64(1/4) = 16.',
      B: 'Trap: assume the reduction halves the area and calculate 64(1/2) = 32.',
      C: 'Trap: multiplying by 3/4 once rather than squaring the side ratio.',
    },
  }),
  authorMc(2, 17, {
    domain: 'problem-solving-and-data-analysis', skill: 'weighted-mean-from-frequency-table', isContextual: true,
    validatorId: 'exam11.problem-solving-and-data-analysis.weighted-mean',
    validatorArgs: { values: [4, 10, 16], weights: [4, 4, 1] },
    stem: 'A sensor recorded values 4, 10, and 16 on 4, 4, and 1 separate readings. What is the mean across all nine readings?',
    difficulty: 'hard',
    difficultyEvidence: [
      'Repeated readings must be represented by their frequencies rather than treated as three equally weighted values.',
      'The weighted sum and the total reading count must both be computed.',
    ],
    strategy: 'Multiply each recorded value by its count, sum those products, then divide by nine.',
    solution: 'The total is 4(4) + 10(4) + 16(1) = 72. Dividing by 4 + 4 + 1 = 9 readings gives a mean of 8.',
    options: ['8', '7', '9', '10'], key: 'A',
    traps: {
      B: 'Trap: omit the final reading group and round (4·4 + 10·4)/(4 + 4) = 56/8 = 7.',
      C: 'Trap: keep the weighted sum 72 but omit one reading from the denominator, then truncate 72/8 = 9.',
      D: 'Trap: use the unweighted mean of the three values: (4 + 10 + 16)/3 = 10.',
    },
  }),
  authorMc(2, 18, {
    domain: 'advanced-math', skill: 'function-composition-evaluation', isContextual: false,
    validatorId: 'exam11.advanced-math.polynomial-composition',
    validatorArgs: { coefficients: [1, -5, 7], innerMultiplier: 2, innerOffset: 3, x: 0, outputMultiplier: 2, outputOffset: 5 },
    stem: 'Let r(t) = t² − 5t + 7 and s(x) = 2x + 3. A second representation defines calibrated output R(x) = 2r(s(x)) + 5. What is R(0)?',
    difficulty: 'very-hard',
    difficultyEvidence: [
      'The linear representation s must be evaluated at the given input before using the quadratic representation r.',
      'The substituted value must be used in the squared and linear terms of r.',
      'The polynomial result must then be multiplied by 2 and shifted by 5 to obtain the calibrated representation.',
    ],
    strategy: 'Evaluate s(0), substitute into r, then apply the output scale and offset.',
    solution: 'The inner value is s(0) = 3. Thus r(3) = 9 − 15 + 7 = 1, and R(0) = 2(1) + 5 = 7.',
    options: ['1', '7', '5', '9'], key: 'B',
    traps: {
      A: 'Trap: report the raw polynomial value r(3) = 1 and omit the calibration.',
      C: 'Trap: report only the calibration offset, 5, without evaluating r(s(0)).',
      D: 'Trap: miscompute 5·3 as 14, so r(3) = 9 − 14 + 7 = 2 and R(0) = 2(2) + 5 = 9.',
    },
  }),
  authorMc(2, 19, {
    domain: 'advanced-math', skill: 'quadratic-parameter-constraint', isContextual: false,
    validatorId: 'exam11.advanced-math.quadratic-parameter',
    validatorArgs: { a: 1, b: -2, constantBase: 0, parameterCoefficient: 1 },
    stem: 'For what value of k does the equation x² − 2x + k = 0 have exactly one real solution?',
    difficulty: 'hard',
    difficultyEvidence: [
      'Exactly one real solution requires the quadratic discriminant to equal zero.',
      'The parameter must be isolated from the resulting discriminant equation.',
    ],
    strategy: 'Set b² − 4ac equal to zero and solve the resulting equation for k.',
    solution: 'A repeated real root requires (−2)² − 4(1)(k) = 0. Thus 4 − 4k = 0 and k = 1.',
    options: ['0', '2', '4', '1'], key: 'D',
    traps: {
      A: 'Trap: omit k and use x² − 2x = 0, incorrectly reporting its zero constant as k = 0.',
      B: 'Trap: double the repeated root 1 and report 2 as the parameter.',
      C: 'Trap: set k equal to b² = (−2)² = 4, omitting the 4a factor in the discriminant.',
    },
  }),
  authorMc(2, 20, {
    domain: 'algebra', skill: 'linear-inequality-boundary', isContextual: true,
    validatorId: 'exam11.algebra.inequality-boundary',
    validatorArgs: { coefficient: 7, offset: -1, bound: 42 },
    stem: 'A rack has 7 crates on each usable shelf; one shelf is blocked, and the rack holds at most 42 crates. If x is the total number of shelves, then 7(x − 1) ≤ 42. At what value of x is the storage boundary?',
    difficulty: 'hard',
    difficultyEvidence: [
      'The grouped term must be isolated by dividing the bound by the coefficient.',
      'The subtraction inside the parentheses must be undone to find x.',
    ],
    strategy: 'Set the expression equal to 42, divide by 7, then add 1.',
    solution: 'The boundary equation is 7(x − 1) = 42. Dividing gives x − 1 = 6, so x = 7.',
    options: ['4', '6', '7', '8'], key: 'C',
    traps: {
      A: 'Trap: after dividing to get x − 1 = 6, subtract 2 rather than add 1, giving 4.',
      B: 'Trap: stop at x − 1 = 6 and report the intermediate value 6.',
      D: 'Trap: add 2 instead of 1 to the intermediate 6, giving 8.',
    },
  }),
  authorSpr(2, 21, {
    domain: 'advanced-math', skill: 'function-composition-evaluation', isContextual: false,
    validatorId: 'exam11.advanced-math.polynomial-composition',
    validatorArgs: { coefficients: [2, -1, -7], innerMultiplier: 1, innerOffset: 2, x: 1, outputMultiplier: 2, outputOffset: -4 },
    stem: 'A function maps x to x + 2 and evaluates p(t) = 2t² − t − 7. A calibrated output is R(x) = 2p(x + 2) − 4. What is R(1)?',
    difficulty: 'very-hard',
    difficultyEvidence: [
      'The input must first be shifted from 1 to 3.',
      'The quadratic, linear, and constant terms must be combined to obtain p(3).',
      'The intermediate result must then be doubled and shifted by 4 to obtain R(1).',
    ],
    strategy: 'Compute the shifted input, evaluate p, then apply the calibration scale and offset.',
    solution: 'The inner value is 1 + 2 = 3. Then p(3) = 2(9) − 3 − 7 = 8. Thus R(1) = 2(8) − 4 = 12.',
    acceptedAnswers: ['12'],
  }),
  authorMc(2, 22, {
    domain: 'algebra', skill: 'linear-system-elimination', isContextual: true,
    validatorId: 'exam11.algebra.system-x',
    validatorArgs: { a: 4, b: 3, c: 26, d: 1, e: -1, f: 3 },
    stem: 'A museum packs two kinds of objects, X and Y. Four X objects and three Y objects fill 26 storage units; one X object exceeds one Y object by 3 units. How many units does one X object occupy?',
    difficulty: 'hard',
    difficultyEvidence: [
      'The total-capacity and difference statements must be translated into simultaneous equations.',
      'The second relationship must be substituted into the first to isolate the requested X quantity.',
    ],
    strategy: 'Let x and y be the storage units per object, substitute y = x − 3 into the total equation, and solve.',
    solution: 'The statements give 4x + 3y = 26 and x − y = 3. Thus y = x − 3, so 4x + 3(x − 3) = 26; 7x = 35 and x = 5 units.',
    options: ['3', '4', '5', '7'], key: 'C',
    traps: {
      A: 'Trap: report the stated difference x − y = 3 instead of x.',
      B: 'Trap: report the coefficient 4 on x in the total equation as the requested quantity.',
      D: 'Trap: report the sum x + y = 5 + 2 = 7 instead of x alone.',
    },
  }),
]);
