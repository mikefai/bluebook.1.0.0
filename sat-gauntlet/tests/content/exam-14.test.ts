import { describe, expect, it } from 'vitest';
import { EXAM_14 } from '../../src/content/exams/14';
import { EXAM_14_MATH_MODULE_1 } from '../../src/content/exams/14/mathModule1';
import { EXAM_14_MATH_MODULE_2 } from '../../src/content/exams/14/mathModule2';
import { EXAM_14_RW_MODULE_1 } from '../../src/content/exams/14/readingWritingModule1';
import { EXAM_14_RW_MODULE_2 } from '../../src/content/exams/14/readingWritingModule2';
import { EXAMS } from '../../src/content/exams';
import { MATH_VALIDATORS } from '../../src/content/math/validatorRegistry';
import { EXAM_14_MATH_VALIDATORS } from '../../src/content/math/validators/exam14';
import { createExamRepository } from '../../src/content/repository';
import { validateExam } from '../../src/domain/validation';
import { findNearDuplicates } from '../../src/domain/similarity';
import { EXAM_11 } from '../../src/content/exams/11';
import { EXAM_12 } from '../../src/content/exams/12';
import { EXAM_13 } from '../../src/content/exams/13';
import { assertMathSection, sortedAnswerCounts, verifyEveryMathQuestion } from './assertions';
import { evaluateSpr } from '../../src/domain/evaluateSpr';

describe('Exam 14 Math content contract', () => {
  it('independently verifies and assembles the reviewed 98-question form', () => {
    assertMathSection(14, EXAM_14_MATH_MODULE_1, EXAM_14_MATH_MODULE_2, MATH_VALIDATORS);
    expect(verifyEveryMathQuestion(EXAM_14, MATH_VALIDATORS)).toEqual([]);
    expect(validateExam(EXAM_14).blocking).toEqual([]);
    expect(sortedAnswerCounts(EXAM_14)).toEqual([21, 22, 22, 22]);
    expect(EXAM_14.questions).toHaveLength(98);
    expect(EXAM_14.questions.slice(0, 54)).toEqual([...EXAM_14_RW_MODULE_1, ...EXAM_14_RW_MODULE_2]);

    const math = [...EXAM_14_MATH_MODULE_1, ...EXAM_14_MATH_MODULE_2];
    expect({
      algebra: math.filter((question) => question.domain === 'algebra').length,
      advancedMath: math.filter((question) => question.domain === 'advanced-math').length,
      geometry: math.filter((question) => question.domain === 'geometry-and-trigonometry').length,
      problemSolving: math.filter((question) => question.domain === 'problem-solving-and-data-analysis').length,
    }).toEqual({ algebra: 15, advancedMath: 15, geometry: 7, problemSolving: 7 });
    expect(math.filter((question) => question.isContextual).length).toBe(14);

    const keys = EXAM_14.questions.filter((question) => question.format === 'mc').map((question) => question.correctAnswer);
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

  it('registers each item validator once and publishes Exam 14 through the complete repository', () => {
    const math = [...EXAM_14_MATH_MODULE_1, ...EXAM_14_MATH_MODULE_2];
    const validatorIds = math.map((question) => question.validatorId);
    const repository = createExamRepository(EXAMS);

    expect(new Set(validatorIds).size).toBe(44);
    expect(Object.keys(EXAM_14_MATH_VALIDATORS).sort()).toEqual([...validatorIds].sort());
    expect(validatorIds.every((id) => MATH_VALIDATORS.has(id))).toBe(true);
    expect(EXAMS).toContain(EXAM_14);
    expect(repository.list().map((summary) => summary.id)).toEqual([11, 12, 13, 14, 15]);
    expect(repository.get(14)).toEqual(EXAM_14);
    expect(repository.get(14)?.questions).toHaveLength(98);
  });

  it('avoids copying close question wording from Exams 11–13', () => {
    expect(findNearDuplicates([...EXAM_11.questions, ...EXAM_12.questions, ...EXAM_13.questions, ...EXAM_14.questions], 0.78)).toEqual([]);
  });

  it('scores exact fractional responses and computes probability from displayed counts', () => {
    const m2 = EXAM_14_MATH_MODULE_2;
    const nonresponse = m2.find((question) => question.id === 'sat14-math-m2-11');
    const bag = m2.find((question) => question.id === 'sat14-math-m2-15');
    expect(nonresponse?.format === 'spr' && evaluateSpr('1/3', nonresponse.acceptedAnswers).correct).toBe(true);
    expect(nonresponse?.format === 'spr' && evaluateSpr('2/6', nonresponse.acceptedAnswers).correct).toBe(true);
    expect(bag?.format === 'spr' && evaluateSpr('7/76', bag.acceptedAnswers).correct).toBe(true);
    expect(bag?.format === 'spr' && evaluateSpr('14/152', bag.acceptedAnswers).correct).toBe(true);
    expect(bag?.validatorArgs).not.toHaveProperty('c', 20);
    expect(bag?.validatorArgs).toMatchObject({ a: 5, b: 7, c: 8 });
  });

  it('preserves exact root-sum display and item-specific distractor arithmetic', () => {
    const rootSum = EXAM_14_MATH_MODULE_2.find((question) => question.id === 'sat14-math-m2-04');
    const ratioUpdate = EXAM_14_MATH_MODULE_1.find((question) => question.id === 'sat14-math-m1-03');
    const rootDifference = EXAM_14_MATH_MODULE_2.find((question) => question.id === 'sat14-math-m2-06');
    const exactDifference = EXAM_14_MATH_MODULE_1.find((question) => question.id === 'sat14-math-m1-21');

    expect(rootSum?.format === 'mc' && rootSum.choices.C).toBe('-5/3');
    expect(rootSum?.validatorArgs).toMatchObject({ method: 'roots-sum', optionValues: { C: Number((-5 / 3).toPrecision(12)) } });
    expect(ratioUpdate?.format === 'mc' && ratioUpdate.distractorRationales.C).toContain('7(8)=56');
    expect(rootDifference?.format === 'mc' && rootDifference.distractorRationales.A).toContain('sqrt(56)');
    expect(rootDifference?.format === 'mc' && rootDifference.distractorRationales.C).toContain('square of the root difference');
    expect(exactDifference?.format === 'mc' && exactDifference.choices.D).toBe('96/5');
    expect(exactDifference?.validatorArgs).toMatchObject({ method: 'difference-squares-inverse', a: 6, b: 5, c: 3, d: 558, optionValues: { D: 19.2 } });
  });

  it('keeps at least 18 evidence-backed Very Hard Math items and validates branch and geometry synthesis from displayed givens', () => {
    const math = [...EXAM_14_MATH_MODULE_1, ...EXAM_14_MATH_MODULE_2];
    const priceComposition = math.find((question) => question.id === 'sat14-math-m1-04');
    const nestedComposition = math.find((question) => question.id === 'sat14-math-m1-18');
    const radicalSeparation = math.find((question) => question.id === 'sat14-math-m2-06');
    const exactlyOne = math.find((question) => question.id === 'sat14-math-m2-13');
    const scaledAnnulus = math.find((question) => question.id === 'sat14-math-m2-18');
    const sensorInverse = math.find((question) => question.id === 'sat14-math-m1-04');
    const nestedBranches = math.find((question) => question.id === 'sat14-math-m1-18');
    const branchQuadratic = math.find((question) => question.id === 'sat14-math-m1-20');
    const rectangleSynthesis = math.find((question) => question.id === 'sat14-math-m2-16');
    const cylindricalRate = math.find((question) => question.id === 'sat14-math-m2-14');

    expect(math.filter((question) => question.difficulty === 'very-hard').length).toBe(18);
    expect(sensorInverse?.format).toBe('mc');
    expect(sensorInverse?.format === 'mc' && sensorInverse.choices.B).toBe('0');
    expect(sensorInverse?.format === 'mc' && sensorInverse.choices.C).toBe('1');
    expect(nestedBranches?.validatorArgs).toMatchObject({ method: 'nested-quadratic-interval-branch' });
    expect(nestedBranches?.validatorArgs).toMatchObject({ a: 3, b: 2, c: 9, d: -2.6, e: -1.5 });
    if (nestedBranches?.format === 'mc') {
      const optionValues = nestedBranches.validatorArgs.optionValues as Record<string, number>;
      expect(nestedBranches.choices).toEqual({
        A: ((1 - Math.sqrt(13)) / 2).toString(),
        B: '-2',
        C: '(1 − √37)/2',
        D: '-2.5',
      });
      expect(nestedBranches.correctAnswer).toBe('C');
      expect(Object.values(optionValues).filter((value) => value > -2.6 && value < -1.5)).toHaveLength(3);
      expect(nestedBranches.distractorRationales.A).toContain('q=−3');
      expect(nestedBranches.distractorRationales.B).toContain('h(−2)=−9');
      expect(nestedBranches.distractorRationales.D).toContain('√37 as 6');
    }
    const nestedBranchValidator = MATH_VALIDATORS.get(nestedBranches?.validatorId ?? '');
    expect(nestedBranchValidator?.({
      a: 2,
      b: 1,
      c: 4,
      d: -1.7,
      e: -1.5,
      format: 'mc',
      optionValues: { A: -1.6, B: Number(((1 - Math.sqrt(17)) / 2).toPrecision(12)), C: -1.55, D: -1.5 },
    })).toEqual({ format: 'mc', correctAnswer: 'B' });
    expect(nestedBranchValidator?.({
      a: 3,
      b: 2,
      c: 9,
      d: 3.5,
      e: 3.6,
      format: 'mc',
      optionValues: { A: 3.4, B: 3.45, C: 3.5, D: Number(((1 + Math.sqrt(37)) / 2).toPrecision(12)) },
    })).toEqual({ format: 'mc', correctAnswer: 'D' });
    expect(branchQuadratic?.solution).toContain('−7/2');
    expect(branchQuadratic?.solution).toContain('−5/6');
    expect(rectangleSynthesis?.validatorArgs).toMatchObject({ method: 'scaled-rectangle-diagonal-area', a: 20, b: 4, c: 5, d: 5 });
    expect(cylindricalRate?.validatorArgs).toMatchObject({ method: 'cylindrical-bottle-count-from-output', a: 3, b: 10, c: 5, d: 162 });
    expect(priceComposition?.validatorArgs).toMatchObject({ method: 'quadratic-composition-inverse-less-than', a: 2, b: 4, c: 1, d: 3, e: -2, f: 19, g: 2 });
    expect(math.find((question) => question.id === 'sat14-math-m2-05')?.validatorArgs).toMatchObject({ method: 'linear-models-intersection' });
    expect(nestedComposition?.validatorArgs).toMatchObject({ method: 'nested-quadratic-interval-branch' });
    expect(radicalSeparation?.format === 'mc' && radicalSeparation.choices.D).toBe('√14');
    expect(radicalSeparation?.validatorArgs).toMatchObject({ method: 'quadratic-root-difference', optionValues: { D: Number(Math.sqrt(14).toPrecision(12)) } });
    expect(exactlyOne?.format === 'mc' && exactlyOne.choices.C).toBe('7/30');
    expect(exactlyOne?.validatorArgs).toMatchObject({ method: 'probability-exclusive-multiples', a: 120, b: 4, c: 6, d: 10 });
    expect(scaledAnnulus?.validatorArgs).toMatchObject({ method: 'annulus-inner-radius-inverse', a: 3.14, b: 8, c: 3, d: 1102.14 });
    expect(math.find((question) => question.id === 'sat14-math-m2-09')?.difficulty).toBe('hard');
    expect(math.find((question) => question.id === 'sat14-math-m2-12')?.difficulty).toBe('hard');
    expect(math.find((question) => question.id === 'sat14-math-m2-19')?.difficulty).toBe('hard');
    expect(math.find((question) => question.id === 'sat14-math-m2-20')?.difficulty).toBe('hard');
  });

  it('requires authored, distinct choices and a rationale for every Exam 14 Math distractor', () => {
    const letters = ['A', 'B', 'C', 'D'] as const;
    const questions = [...EXAM_14_MATH_MODULE_1, ...EXAM_14_MATH_MODULE_2];

    for (const question of questions) {
      if (question.format !== 'mc') continue;
      expect(new Set(Object.values(question.choices)).size, question.id).toBe(4);
      for (const letter of letters) {
        if (letter === question.correctAnswer) continue;
        expect(question.distractorRationales[letter]?.trim().length, `${question.id} ${letter}`).toBeGreaterThan(20);
      }
    }
  });
});
