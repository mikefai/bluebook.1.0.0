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

  it('keeps at least 18 substantive very-hard Math items after review', () => {
    const math = [...EXAM_12_MATH_MODULE_1, ...EXAM_12_MATH_MODULE_2];
    const substantiveVeryHardIds = [
      'sat12-math-m1-02', 'sat12-math-m1-04', 'sat12-math-m1-06', 'sat12-math-m1-08',
      'sat12-math-m1-09', 'sat12-math-m1-11', 'sat12-math-m1-13', 'sat12-math-m1-15',
      'sat12-math-m1-18', 'sat12-math-m1-20', 'sat12-math-m1-21',
      'sat12-math-m2-01', 'sat12-math-m2-02', 'sat12-math-m2-05', 'sat12-math-m2-07',
      'sat12-math-m2-10', 'sat12-math-m2-12', 'sat12-math-m2-14', 'sat12-math-m2-15',
      'sat12-math-m2-17', 'sat12-math-m2-19', 'sat12-math-m2-20', 'sat12-math-m2-22',
    ];

    expect(substantiveVeryHardIds.length).toBeGreaterThanOrEqual(18);
    for (const id of substantiveVeryHardIds) {
      const question = math.find((item) => item.id === id);
      expect(question?.difficulty, id).toBe('very-hard');
      expect(question?.difficultyEvidence.length, id).toBeGreaterThanOrEqual(3);
    }
  });

  it('independently resolves rational, area, repeated-root, piecewise, and ratio edge mutations', () => {
    const rationalQuestion = EXAM_12_MATH_MODULE_1.find((question) => question.id === 'sat12-math-m1-04')!;
    const rationalValidator = MATH_VALIDATORS.get(rationalQuestion.validatorId)!;
    expect(rationalValidator({
      ...rationalQuestion.validatorArgs,
      denominatorA: 2,
      denominatorB: -2,
      denominatorC: -12,
    })).toEqual({ format: 'spr', acceptedAnswers: ['9/4'] });

    const areaValidator = MATH_VALIDATORS.get('exam12.geometry-and-trigonometry.linear-map-area')!;
    expect(areaValidator({ m11: -1, m12: 0, m21: 0, m22: 1, originalArea: 20 })).toEqual({
      format: 'spr', acceptedAnswers: ['20'],
    });

    const transformedQuadratic = MATH_VALIDATORS.get('exam12.advanced-math.transformed-quadratic-sum')!;
    expect(transformedQuadratic({ a: 1, b: -2, c: 1, variableMultiplier: 1, variableOffset: 0 })).toEqual({
      format: 'spr', acceptedAnswers: ['1'],
    });

    const piecewise = MATH_VALIDATORS.get('exam12.algebra.piecewise-inverse')!;
    expect(piecewise({ leftSlope: 4, leftOffset: 7, threshold: 10, rightSlope: 3, rightOffset: 17, target: 47 })).toEqual({
      format: 'spr', acceptedAnswers: ['10'],
    });

    const ratio = MATH_VALIDATORS.get('exam12.algebra.ratio-difference')!;
    expect(ratio({ total: 84, leftParts: 5, rightParts: 7 })).toEqual({ format: 'spr', acceptedAnswers: ['14'] });

    const largerRootItem = EXAM_12_MATH_MODULE_2.find((question) => question.id === 'sat12-math-m2-05')!;
    expect(largerRootItem.stem).toContain('larger solution');
    expect(MATH_VALIDATORS.get(largerRootItem.validatorId)!(largerRootItem.validatorArgs)).toEqual({
      format: 'spr', acceptedAnswers: ['9'],
    });
  });

  it('handles repeated polynomial roots without losing domain multiplicity or inventing an intersection pair', () => {
    const rational = MATH_VALIDATORS.get('exam12.advanced-math.rational-domain-evaluation')!;
    expect(rational({
      numeratorA: 1, numeratorB: 0, numeratorC: -1,
      denominatorA: 1, denominatorB: -2, denominatorC: 1,
      evaluationInput: 4,
    })).toEqual({ format: 'spr', acceptedAnswers: ['8/3'] });

    const parabolaLine = MATH_VALIDATORS.get('exam12.advanced-math.parabola-line-average')!;
    expect(() => parabolaLine({
      quadraticA: 1, quadraticB: 0, quadraticC: 0,
      lineSlope: 2, lineOffset: -1,
    })).toThrowError('Exam 12 parabola-line average requires two distinct intersections.');
  });

  it('uses a linear two-constraint Algebra model for M2-01 and verifies its adjusted price', () => {
    const question = EXAM_12_MATH_MODULE_2.find((item) => item.id === 'sat12-math-m2-01')!;

    expect(question.domain).toBe('algebra');
    expect(question.skill).toBe('linear-two-constraint-cost-model-and-sequential-adjustment');
    expect(question.validatorId).toBe('exam12.algebra.linear-two-constraint-price');
    expect(question.correctAnswer).toBe('B');
    expect(question.choices.B).toBe('42.1');
    expect(MATH_VALIDATORS.get(question.validatorId)!(question.validatorArgs)).toEqual({
      format: 'mc', correctAnswer: 'B',
    });
    expect(question.difficulty).toBe('very-hard');
    expect(question.difficultyEvidence.length).toBeGreaterThanOrEqual(3);
    expect(question.stem).toContain('10% fuel surcharge');
    expect(question.solution).toContain('42.1');
  });
});
