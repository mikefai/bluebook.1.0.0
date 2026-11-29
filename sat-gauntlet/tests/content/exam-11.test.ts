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
