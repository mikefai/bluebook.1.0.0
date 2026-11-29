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
    const m2_14 = byId.get('sat11-math-m2-14')!;
    const m2_19 = byId.get('sat11-math-m2-19')!;
    const solve = (question: typeof m1_02) => MATH_VALIDATORS.get(question.validatorId)!(question.validatorArgs);

    expect(m1_20.stem).toContain('First compute u(3), then evaluate p at that result');
    expect(solve(m1_02)).toEqual({ format: 'mc', correctAnswer: 'C' });
    expect(solve(m1_08)).toEqual({ format: 'mc', correctAnswer: 'C' });
    expect(solve(m1_17)).toEqual({ format: 'mc', correctAnswer: 'A' });
    expect(solve(m1_18)).toEqual({ format: 'mc', correctAnswer: 'B' });
    expect(solve(m1_20)).toEqual({ format: 'mc', correctAnswer: 'D' });
    expect(MATH_VALIDATORS.get(m2_14.validatorId)!(m2_14.validatorArgs)).toEqual({
      format: 'spr', acceptedAnswers: ['2'],
    });
    expect(MATH_VALIDATORS.get(m2_19.validatorId)!(m2_19.validatorArgs)).toEqual({
      format: 'mc', correctAnswer: 'D',
    });
  });

  it('requires the reviewed difficulty transformations and similarity condition in the stems', () => {
    const byId = new Map(math.map((question) => [question.id, question]));
    const veryHardIds = [
      'sat11-math-m1-02', 'sat11-math-m1-04', 'sat11-math-m1-08', 'sat11-math-m1-18',
      'sat11-math-m2-04', 'sat11-math-m2-14',
    ];

    for (const id of veryHardIds) expect(byId.get(id)?.difficulty).toBe('very-hard');
    expect(byId.get('sat11-math-m1-17')?.difficulty).toBe('hard');
    expect(byId.get('sat11-math-m1-04')?.solution).toContain('6·9 = 54');
    expect(byId.get('sat11-math-m2-04')?.solution).toContain('8·9 = 72');
    expect(byId.get('sat11-math-m2-16')?.stem.toLowerCase()).toContain('similar');
    expect(byId.get('sat11-math-m2-19')?.skill).toBe('quadratic-parameter-constraint');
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
