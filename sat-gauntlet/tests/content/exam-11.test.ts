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

  it('preserves the reviewed 18-item very-hard quota and difficulty assignments', () => {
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
    expect(byId.get('sat11-math-m1-17')?.difficulty).toBe('hard');
    expect(byId.get('sat11-math-m2-16')?.stem.toLowerCase()).toContain('similar');
    expect(byId.get('sat11-math-m2-19')?.skill).toBe('quadratic-parameter-constraint');
    expect(byId.get('sat11-math-m1-14')?.difficulty).toBe('hard');
    expect(byId.get('sat11-math-m2-10')?.difficulty).toBe('hard');
  });

  it('makes the previously shortcuttable work necessary to answer the revised questions', () => {
    const byId = new Map(math.map((question) => [question.id, question]));
    const m1_08 = byId.get('sat11-math-m1-08')!;
    const m1_18 = byId.get('sat11-math-m1-18')!;
    const m1_15 = byId.get('sat11-math-m1-15')!;
    const m2_01 = byId.get('sat11-math-m2-01')!;
    const m2_02 = byId.get('sat11-math-m2-02')!;
    const withoutOptions = (args: Readonly<Record<string, unknown>>) => {
      const copy = { ...args };
      delete copy.optionValues;
      return copy;
    };

    expect(m1_08.stem).toContain('Let z = 3x − 4');
    expect(m1_08.stem).toContain('what value of x');
    const solveInequality = MATH_VALIDATORS.get(m1_08.validatorId)!;
    expect(solveInequality(m1_08.validatorArgs)).toEqual({ format: 'mc', correctAnswer: 'C' });
    expect(solveInequality(withoutOptions(m1_08.validatorArgs))).toEqual({ format: 'spr', acceptedAnswers: ['3'] });
    expect(solveInequality({ ...withoutOptions(m1_08.validatorArgs), variableOffset: -5 })).toEqual({
      format: 'spr', acceptedAnswers: ['10/3'],
    });

    expect(m1_18.stem).toContain('what is the value of 2x − 1');
    const solveTransformedBoundary = MATH_VALIDATORS.get(m1_18.validatorId)!;
    expect(solveTransformedBoundary(m1_18.validatorArgs)).toEqual({ format: 'mc', correctAnswer: 'B' });
    expect(solveTransformedBoundary(withoutOptions(m1_18.validatorArgs))).toEqual({
      format: 'spr', acceptedAnswers: ['-7'],
    });
    expect(solveTransformedBoundary({ ...withoutOptions(m1_18.validatorArgs), answerOffset: 0 })).toEqual({
      format: 'spr', acceptedAnswers: ['-6'],
    });

    expect(m1_15.stem).toContain('What is that shared output?');
    const solveSharedOutput = MATH_VALIDATORS.get(m1_15.validatorId)!;
    expect(solveSharedOutput(withoutOptions(m1_15.validatorArgs))).toEqual({
      format: 'spr', acceptedAnswers: ['46'],
    });
    expect(solveSharedOutput({ ...withoutOptions(m1_15.validatorArgs), answerMode: 'input' })).toEqual({
      format: 'spr', acceptedAnswers: ['8'],
    });

    expect(m2_01.stem).toContain('what is their common charge');
    const solveMatchingCharges = MATH_VALIDATORS.get(m2_01.validatorId)!;
    expect(solveMatchingCharges(m2_01.validatorArgs)).toEqual({ format: 'mc', correctAnswer: 'A' });
    expect(solveMatchingCharges(withoutOptions(m2_01.validatorArgs))).toEqual({
      format: 'spr', acceptedAnswers: ['47'],
    });
    expect(solveMatchingCharges({ ...withoutOptions(m2_01.validatorArgs), answerMode: 'input' })).toEqual({
      format: 'spr', acceptedAnswers: ['6'],
    });

    expect(m2_02.stem).toContain('what is 3r + 2');
    const solveTransformedRoot = MATH_VALIDATORS.get(m2_02.validatorId)!;
    expect(solveTransformedRoot(m2_02.validatorArgs)).toEqual({ format: 'mc', correctAnswer: 'C' });
    expect(solveTransformedRoot(withoutOptions(m2_02.validatorArgs))).toEqual({
      format: 'spr', acceptedAnswers: ['5'],
    });
    expect(solveTransformedRoot({ ...withoutOptions(m2_02.validatorArgs), answerOffset: 1 })).toEqual({
      format: 'spr', acceptedAnswers: ['4'],
    });

    const m2_09 = byId.get('sat11-math-m2-09')!;
    expect(m2_09.distractorRationales.A).toContain('then omit the final +4 calibration');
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
