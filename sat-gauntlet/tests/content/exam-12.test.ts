import { describe, expect, it } from 'vitest';
import { EXAM_11 } from '../../src/content/exams/11';
import { EXAM_12 } from '../../src/content/exams/12';
import { EXAM_12_MATH_MODULE_1 } from '../../src/content/exams/12/mathModule1';
import { EXAM_12_MATH_MODULE_2 } from '../../src/content/exams/12/mathModule2';
import { EXAMS } from '../../src/content/exams';
import { MATH_VALIDATORS } from '../../src/content/math/validatorRegistry';
import { createExamRepository } from '../../src/content/repository';
import { validateExam } from '../../src/domain/validation';
import { findNearDuplicates } from '../../src/domain/similarity';
import { assertMathSection, sortedAnswerCounts, verifyEveryMathQuestion } from './assertions';

describe('Exam 12 Math content contract', () => {
  it('assembles an independently solved, valid Math section without cross-exam duplicates', () => {
    assertMathSection(12, EXAM_12_MATH_MODULE_1, EXAM_12_MATH_MODULE_2, MATH_VALIDATORS);
    expect(validateExam(EXAM_12).blocking).toEqual([]);
    expect(sortedAnswerCounts(EXAM_12)).toEqual([21, 22, 22, 22]);
    expect(verifyEveryMathQuestion(EXAM_12, MATH_VALIDATORS)).toEqual([]);
    expect(findNearDuplicates([...EXAM_11.questions, ...EXAM_12.questions], 0.78)).toEqual([]);
  });

  it('publishes the assembled 98-question form through the shared exam repository', () => {
    const repository = createExamRepository(EXAMS);

    expect(EXAMS).toContain(EXAM_12);
    expect(repository.list().map((summary) => summary.id)).toContain(12);
    expect(repository.get(12)).toEqual(EXAM_12);
    expect(repository.get(12)?.questions).toHaveLength(98);
  });
});
