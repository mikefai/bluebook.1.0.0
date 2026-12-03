import { describe, expect, it } from 'vitest';
import { EXAM_13 } from '../../src/content/exams/13';
import { EXAM_13_MATH_MODULE_1 } from '../../src/content/exams/13/mathModule1';
import { EXAM_13_MATH_MODULE_2 } from '../../src/content/exams/13/mathModule2';
import { EXAM_13_RW_MODULE_1 } from '../../src/content/exams/13/readingWritingModule1';
import { EXAM_13_RW_MODULE_2 } from '../../src/content/exams/13/readingWritingModule2';
import { EXAMS } from '../../src/content/exams';
import { MATH_VALIDATORS } from '../../src/content/math/validatorRegistry';
import { EXAM_13_MATH_VALIDATORS } from '../../src/content/math/validators/exam13';
import { createExamRepository } from '../../src/content/repository';
import { validateExam } from '../../src/domain/validation';
import { findNearDuplicates } from '../../src/domain/similarity';
import { EXAM_11 } from '../../src/content/exams/11';
import { EXAM_12 } from '../../src/content/exams/12';
import { assertMathSection, sortedAnswerCounts, verifyEveryMathQuestion } from './assertions';

describe('Exam 13 Math content contract', () => {
  it('independently verifies and assembles the reviewed 98-question form', () => {
    assertMathSection(13, EXAM_13_MATH_MODULE_1, EXAM_13_MATH_MODULE_2, MATH_VALIDATORS);
    expect(verifyEveryMathQuestion(EXAM_13, MATH_VALIDATORS)).toEqual([]);
    expect(validateExam(EXAM_13).blocking).toEqual([]);
    expect(sortedAnswerCounts(EXAM_13)).toEqual([21, 22, 22, 22]);
    expect(EXAM_13.questions).toHaveLength(98);
    expect(EXAM_13.questions.slice(0, 54)).toEqual([...EXAM_13_RW_MODULE_1, ...EXAM_13_RW_MODULE_2]);

    const math = [...EXAM_13_MATH_MODULE_1, ...EXAM_13_MATH_MODULE_2];
    expect({
      algebra: math.filter((question) => question.domain === 'algebra').length,
      advancedMath: math.filter((question) => question.domain === 'advanced-math').length,
      geometry: math.filter((question) => question.domain === 'geometry-and-trigonometry').length,
      problemSolving: math.filter((question) => question.domain === 'problem-solving-and-data-analysis').length,
    }).toEqual({ algebra: 15, advancedMath: 15, geometry: 7, problemSolving: 7 });
    expect(math.filter((question) => question.isContextual).length).toBe(14);

    const keys = EXAM_13.questions.filter((question) => question.format === 'mc').map((question) => question.correctAnswer);
    for (let index = 0; index < keys.length; index += 1) {
      let end = index + 1;
      while (end < keys.length && keys[end] === keys[index]) end += 1;
      expect(end - index, `answer-key streak at item ${index + 1}`).toBeLessThanOrEqual(2);
      index = end - 1;
    }
    for (let index = 0; index + 7 < keys.length; index += 1) {
      const repeatedCycle = [0, 1, 2, 3].every((offset) => keys[index + offset] === keys[index + 4 + offset]);
      expect(repeatedCycle, `repeated four-letter cycle at item ${index + 1}`).toBe(false);
    }
  });

  it('registers each item validator once and publishes Exam 13 through the repository', () => {
    const math = [...EXAM_13_MATH_MODULE_1, ...EXAM_13_MATH_MODULE_2];
    const validatorIds = math.map((question) => question.validatorId);
    const repository = createExamRepository(EXAMS);

    expect(new Set(validatorIds).size).toBe(44);
    expect(Object.keys(EXAM_13_MATH_VALIDATORS).sort()).toEqual([...validatorIds].sort());
    expect(validatorIds.every((id) => MATH_VALIDATORS.has(id))).toBe(true);
    expect(EXAMS).toContain(EXAM_13);
    expect(repository.get(13)).toEqual(EXAM_13);
    expect(repository.get(13)?.questions).toHaveLength(98);
  });

  it('solves the two-radical equation from its sum and radicand difference', () => {
    const question = EXAM_13_MATH_MODULE_1.find((item) => item.id === 'sat13-math-m1-11')!;
    const transform = MATH_VALIDATORS.get(question.validatorId)!;
    expect(transform(question.validatorArgs)).toEqual({ format: 'mc', correctAnswer: question.correctAnswer });
    expect(() => transform({
      firstRadicandOffset: 2, secondRadicandOffset: -1, radicalSum: 1,
      answerQuadratic: 1, answerLinear: 0, answerConstant: 1,
    })).toThrow('nonnegative radical values');
  });

  it('derives discounted rates and conditional denominators from the displayed counts', () => {
    const bike = EXAM_13_MATH_MODULE_2.find((question) => question.id === 'sat13-math-m2-03')!;
    expect(bike.validatorArgs).toMatchObject({
      firstHours: 4, firstQuote: 28, secondHours: 10, secondQuote: 58, discountRate: '0.2', targetAmount: '38.4',
    });
    expect(bike.validatorArgs).not.toHaveProperty('slope');
    expect(MATH_VALIDATORS.get(bike.validatorId)!(bike.validatorArgs)).toEqual({ format: 'spr', acceptedAnswers: ['8'] });

    const conditional = EXAM_13_MATH_MODULE_2.find((question) => question.id === 'sat13-math-m2-08')!;
    const conditionalValidator = MATH_VALIDATORS.get(conditional.validatorId)!;
    expect(conditional.validatorArgs).toMatchObject({ targetGroupResponses: 126, otherGroupResponses: 72 });
    expect(conditional.validatorArgs).not.toHaveProperty('allResponses');
    expect(conditionalValidator(conditional.validatorArgs)).toEqual({ format: 'spr', acceptedAnswers: ['7/11'] });
    expect(conditionalValidator({ ...conditional.validatorArgs, otherGroupResponses: 80 })).toEqual({ format: 'spr', acceptedAnswers: ['63/103'] });

    const surcharge = EXAM_13_MATH_MODULE_2.find((question) => question.id === 'sat13-math-m2-15')!;
    expect(surcharge.validatorArgs).toMatchObject({ finalCharge: '60.96', surchargeRate: '0.12', fixedCredit: 4, laborFee: 18, partCost: 4 });
    expect(surcharge.validatorArgs).not.toHaveProperty('surchargeMultiplier');
    expect(MATH_VALIDATORS.get(surcharge.validatorId)!(surcharge.validatorArgs)).toEqual({ format: 'spr', acceptedAnswers: ['10'] });
  });

  it('derives outputs from the raw parenthetical coefficients shown in stems', () => {
    const inequality = EXAM_13_MATH_MODULE_1.find((question) => question.id === 'sat13-math-m1-06')!;
    const inequalityValidator = MATH_VALIDATORS.get(inequality.validatorId)!;
    expect(inequalityValidator({
      ...inequality.validatorArgs,
      leftOuterMultiplier: 5,
      optionValues: { A: '3', B: '4', C: '5', D: '6' },
    })).toEqual({ format: 'mc', correctAnswer: 'B' });
    expect(() => inequalityValidator({ ...inequality.validatorArgs, leftOuterMultiplier: 1 })).toThrow('positive net variable coefficient');
    expect(() => inequalityValidator({ ...inequality.validatorArgs, leftOuterMultiplier: '3/2' })).toThrow('positive net variable coefficient');

    const calibration = EXAM_13_MATH_MODULE_1.find((question) => question.id === 'sat13-math-m1-08')!;
    expect(MATH_VALIDATORS.get(calibration.validatorId)!({ ...calibration.validatorArgs, outerOffset: 12 })).toEqual({ format: 'spr', acceptedAnswers: ['4'] });

    const equation = EXAM_13_MATH_MODULE_1.find((question) => question.id === 'sat13-math-m1-21')!;
    expect(MATH_VALIDATORS.get(equation.validatorId)!({
      ...equation.validatorArgs,
      rightInnerConstant: 10,
      optionValues: { A: '14/3', B: '13', C: '14', D: '15' },
    })).toEqual({ format: 'mc', correctAnswer: 'C' });

    const equationSpr = EXAM_13_MATH_MODULE_2.find((question) => question.id === 'sat13-math-m2-12')!;
    expect(MATH_VALIDATORS.get(equationSpr.validatorId)!({ ...equationSpr.validatorArgs, leftOuterMultiplier: 5 })).toEqual({ format: 'spr', acceptedAnswers: ['22'] });

    const expressionSpr = EXAM_13_MATH_MODULE_2.find((question) => question.id === 'sat13-math-m2-18')!;
    expect(MATH_VALIDATORS.get(expressionSpr.validatorId)!({ ...expressionSpr.validatorArgs, rightInnerConstant: -2 })).toEqual({ format: 'spr', acceptedAnswers: ['10'] });

    const exponential = EXAM_13_MATH_MODULE_2.find((question) => question.id === 'sat13-math-m2-21')!;
    expect(MATH_VALIDATORS.get(exponential.validatorId)!({
      ...exponential.validatorArgs,
      leftBase: 2,
      rightBase: 16,
      optionValues: { A: '-27/4', B: '0', C: '1', D: '7' },
    })).toEqual({ format: 'mc', correctAnswer: 'A' });
  });

  it('handles stratified weighting, nonmonic roots, rounding, and geometry edge cases', () => {
    const stratified = EXAM_13_MATH_MODULE_1.find((question) => question.id === 'sat13-math-m1-07')!;
    const stratifiedValidator = MATH_VALIDATORS.get(stratified.validatorId)!;
    expect(stratifiedValidator(stratified.validatorArgs)).toEqual({ format: 'mc', correctAnswer: stratified.correctAnswer });
    expect(stratifiedValidator({
      ...stratified.validatorArgs,
      firstPopulationShare: 1,
      secondPopulationShare: 1,
      optionValues: { A: '65', B: '60', C: '70', D: '66' },
    })).toEqual({ format: 'mc', correctAnswer: 'A' });

    const ratio = EXAM_13_MATH_MODULE_2.find((question) => question.id === 'sat13-math-m2-13')!;
    expect(MATH_VALIDATORS.get(ratio.validatorId)!({
      a: 2, b: -16, largerToSmallerRatio: 3,
      optionValues: { A: '24', B: '12', C: '8', D: '6' },
    })).toEqual({ format: 'mc', correctAnswer: 'A' });

    const margin = EXAM_13_MATH_MODULE_2.find((question) => question.id === 'sat13-math-m2-17')!;
    const marginValidator = MATH_VALIDATORS.get(margin.validatorId)!;
    expect(marginValidator(margin.validatorArgs)).toEqual({ format: 'mc', correctAnswer: margin.correctAnswer });
    expect(marginValidator({
      successes: 50, sampleSize: 1000, criticalValue: 2, scale: 100,
      optionValues: { A: '1.4', B: '2', C: '3.8', D: '4' },
    })).toEqual({ format: 'mc', correctAnswer: 'A' });

    const rectangle = EXAM_13_MATH_MODULE_2.find((question) => question.id === 'sat13-math-m2-02')!;
    expect(MATH_VALIDATORS.get(rectangle.validatorId)!({
      perimeter: 10, area: 5,
      optionValues: { A: '20', B: '15', C: '5', D: '25' },
    })).toEqual({ format: 'mc', correctAnswer: 'A' });

    const cubic = EXAM_13_MATH_MODULE_2.find((question) => question.id === 'sat13-math-m2-07')!;
    const cubicValidator = MATH_VALIDATORS.get(cubic.validatorId)!;
    expect(cubicValidator(cubic.validatorArgs)).toEqual({ format: 'mc', correctAnswer: cubic.correctAnswer });
    expect(cubicValidator({
      cubicA: 1, cubicB: -3, cubicC: 2, cubicD: 0, variableMultiplier: -1, variableOffset: 3,
      optionValues: { A: '6', B: '3', C: '1', D: '2' },
    })).toEqual({ format: 'mc', correctAnswer: 'A' });

    const centerDistance = EXAM_13_MATH_MODULE_2.find((question) => question.id === 'sat13-math-m2-16')!;
    expect(MATH_VALIDATORS.get(centerDistance.validatorId)!(centerDistance.validatorArgs)).toEqual({ format: 'mc', correctAnswer: centerDistance.correctAnswer });
  });

  it('avoids copying close question wording from the existing forms', () => {
    expect(findNearDuplicates([...EXAM_11.questions, ...EXAM_12.questions, ...EXAM_13.questions], 0.78)).toEqual([]);
  });
});
