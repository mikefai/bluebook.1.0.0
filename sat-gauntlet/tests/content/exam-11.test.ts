import { describe, expect, it } from 'vitest';
import { EXAM_11 } from '../../src/content/exams/11';
import { EXAM_11_MATH_MODULE_1 } from '../../src/content/exams/11/mathModule1';
import { EXAM_11_MATH_MODULE_2 } from '../../src/content/exams/11/mathModule2';
import { EXAMS } from '../../src/content/exams';
import { MATH_VALIDATORS } from '../../src/content/math/validatorRegistry';
import { createExamRepository } from '../../src/content/repository';
import { validateExam } from '../../src/domain/validation';
import { assertMathSection, countBy, sortedAnswerCounts } from './assertions';

const math = [...EXAM_11_MATH_MODULE_1, ...EXAM_11_MATH_MODULE_2];

describe('Exam 11 Math content contract', () => {
  it('meets the complete two-module Math section contract', () => {
    assertMathSection(11, EXAM_11_MATH_MODULE_1, EXAM_11_MATH_MODULE_2, MATH_VALIDATORS);
  });

  it('meets the exact domain, format, context, and difficulty quotas', () => {
    expect(countBy(math, 'domain')).toEqual({
      algebra: 15,
      'advanced-math': 15,
      'problem-solving-and-data-analysis': 7,
      'geometry-and-trigonometry': 7,
    });
    expect(math.filter((question) => question.format === 'mc')).toHaveLength(33);
    expect(math.filter((question) => question.format === 'spr')).toHaveLength(11);
    expect(math.filter((question) => question.isContextual)).toHaveLength(14);
    expect(math.filter((question) => question.difficulty === 'very-hard').length).toBeGreaterThanOrEqual(18);
  });

  it('keeps the contextual flags aligned with the actual word-problem set', () => {
    const contextualIds = math.filter((question) => question.isContextual).map((question) => question.id).sort();

    expect(contextualIds).toEqual([
      'sat11-math-m1-01', 'sat11-math-m1-03', 'sat11-math-m1-04', 'sat11-math-m1-05',
      'sat11-math-m1-11', 'sat11-math-m1-14', 'sat11-math-m1-16',
      'sat11-math-m2-01', 'sat11-math-m2-04', 'sat11-math-m2-07', 'sat11-math-m2-10',
      'sat11-math-m2-17', 'sat11-math-m2-20', 'sat11-math-m2-22',
    ]);
  });

  it('re-solves the revised affine and composition items without consulting their stored keys', () => {
    const byId = new Map(math.map((question) => [question.id, question]));
    const m1_02 = byId.get('sat11-math-m1-02')!;
    const m1_08 = byId.get('sat11-math-m1-08')!;
    const m1_17 = byId.get('sat11-math-m1-17')!;
    const m1_18 = byId.get('sat11-math-m1-18')!;
    const m1_20 = byId.get('sat11-math-m1-20')!;
    const m1_14 = byId.get('sat11-math-m1-14')!;
    const m2_14 = byId.get('sat11-math-m2-14')!;
    const m2_19 = byId.get('sat11-math-m2-19')!;
    const m2_05 = byId.get('sat11-math-m2-05')!;
    const m2_09 = byId.get('sat11-math-m2-09')!;
    const m2_10 = byId.get('sat11-math-m2-10')!;
    const m2_21 = byId.get('sat11-math-m2-21')!;
    const solve = (question: typeof m1_02) => MATH_VALIDATORS.get(question.validatorId)!(question.validatorArgs);

    expect(m1_20.stem).toContain('calibrated output g(x) = 2p(u(x)) − 4');
    expect(solve(m1_02)).toEqual({ format: 'mc', correctAnswer: 'C' });
    expect(solve(m1_08)).toEqual({ format: 'mc', correctAnswer: 'C' });
    expect(solve(m1_17)).toEqual({ format: 'mc', correctAnswer: 'A' });
    expect(solve(m1_18)).toEqual({ format: 'mc', correctAnswer: 'B' });
    expect(solve(m1_20)).toEqual({ format: 'mc', correctAnswer: 'D' });
    expect(solve(m1_14)).toEqual({ format: 'mc', correctAnswer: 'D' });
    expect(solve(m2_05)).toEqual({ format: 'mc', correctAnswer: 'B' });
    expect(solve(m2_09)).toEqual({ format: 'mc', correctAnswer: 'D' });
    expect(MATH_VALIDATORS.get(m2_14.validatorId)!(m2_14.validatorArgs)).toEqual({
      format: 'spr', acceptedAnswers: ['2'],
    });
    expect(MATH_VALIDATORS.get(m2_19.validatorId)!(m2_19.validatorArgs)).toEqual({
      format: 'mc', correctAnswer: 'D',
    });
    expect(MATH_VALIDATORS.get(m2_10.validatorId)!(m2_10.validatorArgs)).toEqual({
      format: 'spr', acceptedAnswers: ['2'],
    });
    expect(MATH_VALIDATORS.get(m2_21.validatorId)!(m2_21.validatorArgs)).toEqual({
      format: 'spr', acceptedAnswers: ['12'],
    });
  });

  it('requires the reviewed difficulty transformations and similarity condition in the stems', () => {
    const byId = new Map(math.map((question) => [question.id, question]));
    const veryHardIds = [
      'sat11-math-m1-01', 'sat11-math-m1-02', 'sat11-math-m1-04', 'sat11-math-m1-05',
      'sat11-math-m1-08', 'sat11-math-m1-09', 'sat11-math-m1-15', 'sat11-math-m1-18',
      'sat11-math-m1-20', 'sat11-math-m2-01', 'sat11-math-m2-02', 'sat11-math-m2-04',
      'sat11-math-m2-05', 'sat11-math-m2-07', 'sat11-math-m2-09', 'sat11-math-m2-14',
      'sat11-math-m2-18', 'sat11-math-m2-21',
    ];

    for (const id of veryHardIds) expect(byId.get(id)?.difficulty).toBe('very-hard');
    expect(veryHardIds).toHaveLength(18);
    const requiredSolutionSteps: Readonly<Record<string, readonly [string, string, string]>> = {
      'sat11-math-m1-01': ['2x + 3(x - 2) = 19', '5x = 25', 'x = 5 kilograms'],
      'sat11-math-m1-02': ['greater u-root is 4', '4 = 2x − 2', 'x = 3'],
      'sat11-math-m1-04': ['6·9 = 54', '(5/3)² = 25/9', '54·25/9 = 6·25 = 150'],
      'sat11-math-m1-05': ['3x + 10', '3x + 10 = 2x + 15', 'x = 5'],
      'sat11-math-m1-08': ['z + 3 = 8', 'z = 5', 'x = 4'],
      'sat11-math-m1-09': ['u(1) = 2(1) + 1 = 3', 'p(3) = 9 − 12 + 1 = −2', 'g(1) = 6'],
      'sat11-math-m1-15': ['4x + 14', '3x + 22', 'x = 8; each expression then equals 46'],
      'sat11-math-m1-18': ['w = −5', 'x = −3', 'x < −3'],
      'sat11-math-m1-20': ['u(3) = 2', 'p(2) = 2³ − 2(2) + 2 = 8 − 4 + 2 = 6', 'g(3) = 2(6) − 4 = 8'],
      'sat11-math-m2-01': ['4x + 23 and 2x + 35', 'x = 6', 'each charge is 47 credits'],
      'sat11-math-m2-02': ['Dividing by 3 gives', 'The roots are 1 and 3', 'the smaller is 1'],
      'sat11-math-m2-04': ['length + width = 45', 'length is 30 and the width is 15', 'area is 30·15 = 450'],
      'sat11-math-m2-05': ['t − 5 = −14 and t = −9', 'x = −5', 'x ≤ −5'],
      'sat11-math-m2-07': ['retains 1 − 0.20 = 0.80', '250(0.8)² = 250(0.64)', '160 milligrams remain'],
      'sat11-math-m2-09': ['q(2) = 6 − 2 = 4', 'p(4) = 2(16) + 3(4) − 5 = 32 + 12 − 5 = 39', 'g(2) = 39 + 4 = 43'],
      'sat11-math-m2-14': ['t − 9 = −4', 't = 5', 'x = 2'],
      'sat11-math-m2-18': ['s(0) = 3', 'r(3) = 9 − 15 + 7 = 1', 'R(0) = 2(1) + 5 = 7'],
      'sat11-math-m2-21': ['1 + 2 = 3', 'p(3) = 2(9) − 3 − 7 = 8', 'R(1) = 2(8) − 4 = 12'],
    };
    for (const [id, steps] of Object.entries(requiredSolutionSteps)) {
      const solution = byId.get(id)?.solution ?? '';
      for (const step of steps) expect(solution).toContain(step);
    }
    expect(byId.get('sat11-math-m1-17')?.difficulty).toBe('hard');
    expect(byId.get('sat11-math-m1-04')?.solution).toContain('6·9 = 54');
    expect(byId.get('sat11-math-m1-02')?.solution).toContain('greater u-root is 4');
    expect(byId.get('sat11-math-m1-08')?.solution).toContain('z = 5');
    expect(byId.get('sat11-math-m1-18')?.solution).toContain('w = −5');
    expect(byId.get('sat11-math-m1-18')?.difficultyEvidence[2]).toContain('w = 2x + 1');
    expect(byId.get('sat11-math-m1-17')?.solution).toContain('−18/(2·−3) = 3');
    expect(byId.get('sat11-math-m1-20')?.solution).toContain('g(3) = 2(6) − 4 = 8');
    expect(byId.get('sat11-math-m2-05')?.solution).toContain('t = −9');
    expect(byId.get('sat11-math-m2-09')?.solution).toContain('p(4) =');
    expect(byId.get('sat11-math-m2-21')?.solution).toContain('R(1) = 2(8) − 4 = 12');
    expect(byId.get('sat11-math-m2-16')?.stem.toLowerCase()).toContain('similar');
    expect(byId.get('sat11-math-m2-19')?.skill).toBe('quadratic-parameter-constraint');
    expect(byId.get('sat11-math-m1-14')?.solution).toContain('41 − 4² = 25');
    expect(byId.get('sat11-math-m2-10')?.stem).toContain('A new triangular park is designed');
  });

  it('derives geometry answers from the displayed dimensions and constraints', () => {
    const byId = new Map(math.map((question) => [question.id, question]));
    const m1_04 = byId.get('sat11-math-m1-04')!;
    const m2_04 = byId.get('sat11-math-m2-04')!;
    const m1_14 = byId.get('sat11-math-m1-14')!;
    const withoutOptions = (args: Readonly<Record<string, unknown>>) => {
      const copy = { ...args };
      delete copy.optionValues;
      return copy;
    };
    const m1Area = MATH_VALIDATORS.get(m1_04.validatorId)!;
    const m2Area = MATH_VALIDATORS.get(m2_04.validatorId)!;

    expect(m1_04.stem).toContain('6 centimeters by 9 centimeters');
    expect(m1_04.validatorArgs.width).toBe(6);
    expect(m1_04.validatorArgs.height).toBe(9);
    expect(m1Area(withoutOptions(m1_04.validatorArgs))).toEqual({ format: 'spr', acceptedAnswers: ['150'] });
    expect(m1Area({ ...withoutOptions(m1_04.validatorArgs), width: 7 })).toEqual({
      format: 'spr', acceptedAnswers: ['175'],
    });

    expect(m2_04.stem).toContain('perimeter is 90 centimeters');
    expect(m2_04.stem).toContain('15 centimeters longer');
    expect(m2_04.validatorArgs.perimeter).toBe(90);
    expect(m2_04.validatorArgs.lengthDifference).toBe(15);
    expect(m2Area(m2_04.validatorArgs)).toEqual({ format: 'mc', correctAnswer: 'A' });
    expect(m2Area(withoutOptions(m2_04.validatorArgs))).toEqual({ format: 'spr', acceptedAnswers: ['450'] });
    expect(m2Area({ ...withoutOptions(m2_04.validatorArgs), perimeter: 94 })).toEqual({
      format: 'spr', acceptedAnswers: ['496'],
    });

    expect(m1_14.stem).toContain('square of its hypotenuse length is 41');
    expect(m1_14.validatorArgs.base).toBe(4);
    expect(m1_14.validatorArgs.hypotenuseSquared).toBe(41);
  });

  it('uses the prescribed sequential Math item IDs and assembles 98 questions', () => {
    const expectedIds = (module: 1 | 2) => Array.from(
      { length: 22 },
      (_, index) => `sat11-math-m${module}-${String(index + 1).padStart(2, '0')}`,
    );

    expect(EXAM_11_MATH_MODULE_1.map((question) => question.id)).toEqual(expectedIds(1));
    expect(EXAM_11_MATH_MODULE_2.map((question) => question.id)).toEqual(expectedIds(2));
    expect(EXAM_11.questions).toHaveLength(98);
  });

  it('validates the complete Exam 11 form and balanced answer keys', () => {
    expect(validateExam(EXAM_11).blocking).toEqual([]);
    expect(sortedAnswerCounts(EXAM_11)).toEqual([21, 22, 22, 22]);
  });

  it('publishes Exam 11 through the registered content repository', () => {
    const repository = createExamRepository(EXAMS);

    expect(EXAMS).toContain(EXAM_11);
    expect(repository.list().map((summary) => summary.id)).toContain(11);
    expect(repository.get(11)?.questions).toHaveLength(98);
  });
});
