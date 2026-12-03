import { describe, expect, it } from 'vitest';
import type { AttemptAnswers, Exam } from './types';
import { scoreAttempt } from './scoreAttempt';
import { validMathQuestion, validQuestion, validSprQuestion } from '../test/fixtures';

function partialDiagnosticExam(): Exam {
  return {
    id: 11,
    title: 'Partial scoring diagnostic',
    questions: [
      validQuestion({ id: 'rw-claim', domain: 'craft-and-structure', skill: 'claim-evidence', correctAnswer: 'A' }),
      validQuestion({ id: 'rw-structure', domain: 'craft-and-structure', skill: 'text-structure', correctAnswer: 'C' }),
      validMathQuestion({ id: 'math-linear', domain: 'algebra', skill: 'linear-equations', correctAnswer: 'D' }),
      validSprQuestion({ id: 'math-fraction', domain: 'algebra', skill: 'fraction-equivalence', acceptedAnswers: ['3/4'] }),
      validSprQuestion({ id: 'math-quadratic', domain: 'advanced-math', skill: 'quadratics', acceptedAnswers: ['2'] }),
      validMathQuestion({ id: 'math-circle', domain: 'geometry-and-trigonometry', skill: 'circle-angle', correctAnswer: 'B' }),
    ],
  };
}

describe('scoreAttempt', () => {
  it('scores partial MC and SPR results with raw totals, accuracy, omissions, pacing, and submitted answers', () => {
    const exam = partialDiagnosticExam();
    const answers: AttemptAnswers = {
      'rw-claim': ' a ',
      'rw-structure': 'B',
      'math-linear': 'D',
      'math-fraction': '6/8',
    };
    const secondsByQuestion = {
      'rw-claim': 30,
      'rw-structure': 40,
      'math-linear': 50,
      'math-fraction': 60,
      'math-quadratic': 70,
      'math-circle': 80,
    };

    // Missing keys in this sparse AttemptAnswers record are unanswered questions.
    expect(Object.keys(answers)).toHaveLength(4);

    const result = scoreAttempt(exam, answers, secondsByQuestion);

    expect(result).toMatchObject({
      raw: { readingWriting: 1, math: 2, total: 3 },
      omitted: 2,
      domainAccuracy: {
        'craft-and-structure': { correct: 1, total: 2, percentage: 50 },
        algebra: { correct: 2, total: 2, percentage: 100 },
        'advanced-math': { correct: 0, total: 1, percentage: 0 },
        'geometry-and-trigonometry': { correct: 0, total: 1, percentage: 0 },
      },
      skillAccuracy: {
        'claim-evidence': { correct: 1, total: 1, percentage: 100 },
        'text-structure': { correct: 0, total: 1, percentage: 0 },
        'linear-equations': { correct: 1, total: 1, percentage: 100 },
        'fraction-equivalence': { correct: 1, total: 1, percentage: 100 },
        quadratics: { correct: 0, total: 1, percentage: 0 },
        'circle-angle': { correct: 0, total: 1, percentage: 0 },
      },
      pacing: { secondsByQuestion, totalSeconds: 330, averageSeconds: 55 },
    });
    expect(result.answers).toEqual(answers);
    expect(result.answers).not.toBe(answers);
    expect(Object.isFrozen(result.answers)).toBe(true);
    expect(result.answers).not.toHaveProperty('math-quadratic');
    expect(result.answers).not.toHaveProperty('math-circle');
    expect(result).not.toHaveProperty('scaledScore');
    expect(result).not.toHaveProperty('composite');
    expect(result).not.toHaveProperty('percentile');
  });

  it('returns a zero raw score when every submitted response is incorrect', () => {
    const exam: Exam = {
      id: 11,
      title: 'Zero score diagnostic',
      questions: [
        validQuestion({ id: 'zero-rw', correctAnswer: 'A' }),
        validSprQuestion({ id: 'zero-math', acceptedAnswers: ['2'] }),
      ],
    };

    const result = scoreAttempt(exam, { 'zero-rw': 'D', 'zero-math': '3' }, { 'zero-rw': 20, 'zero-math': 40 });

    expect(result.raw).toEqual({ readingWriting: 0, math: 0, total: 0 });
    expect(result.omitted).toBe(0);
  });

  it('counts explicit undefined and blank responses as omitted without throwing', () => {
    const exam: Exam = {
      id: 11,
      title: 'Omission diagnostic',
      questions: [
        validQuestion({ id: 'omitted-rw', correctAnswer: 'A' }),
        validSprQuestion({ id: 'omitted-math', acceptedAnswers: ['2'] }),
      ],
    };
    const answers: AttemptAnswers = { 'omitted-rw': undefined, 'omitted-math': '   ' };

    const result = scoreAttempt(exam, answers, { 'omitted-rw': 10, 'omitted-math': 20 });

    expect(result.raw).toEqual({ readingWriting: 0, math: 0, total: 0 });
    expect(result.omitted).toBe(2);
    expect(result.answers).toEqual(answers);
  });

  it('ignores inherited answer and pacing values for sparse submissions', () => {
    const exam: Exam = {
      id: 11,
      title: 'Inherited-property diagnostic',
      questions: [validQuestion({ id: 'q1', correctAnswer: 'A' })],
    };
    const answers = Object.create({ q1: 'A' }) as AttemptAnswers;
    const secondsByQuestion = Object.create({ q1: 4 }) as Readonly<Record<string, number>>;

    expect(Object.hasOwn(answers, 'q1')).toBe(false);
    expect(Object.hasOwn(secondsByQuestion, 'q1')).toBe(false);

    const result = scoreAttempt(exam, answers, secondsByQuestion);

    expect(result.raw).toEqual({ readingWriting: 0, math: 0, total: 0 });
    expect(result.omitted).toBe(1);
    expect(Object.keys(result.answers)).toEqual([]);
    expect(Object.hasOwn(result.answers, 'q1')).toBe(false);
    expect(result.pacing).toEqual({ secondsByQuestion: {}, totalSeconds: 0, averageSeconds: 0 });
  });

  it('keeps pacing entries and aggregates finite and nonnegative', () => {
    const exam: Exam = {
      id: 11,
      title: 'Pacing validation diagnostic',
      questions: [
        validQuestion({ id: 'pace-negative' }),
        validQuestion({ id: 'pace-infinity' }),
        validQuestion({ id: 'pace-nan' }),
      ],
    };

    const result = scoreAttempt(
      exam,
      { 'pace-negative': 'B', 'pace-infinity': 'B', 'pace-nan': 'B' },
      { 'pace-negative': -1, 'pace-infinity': Number.POSITIVE_INFINITY, 'pace-nan': Number.NaN, unrelated: 50 },
    );

    expect(result.pacing).toEqual({ secondsByQuestion: {}, totalSeconds: 0, averageSeconds: 0 });
    expect(Number.isFinite(result.pacing.totalSeconds)).toBe(true);
    expect(Number.isFinite(result.pacing.averageSeconds)).toBe(true);
    expect(result.pacing.totalSeconds).toBeGreaterThanOrEqual(0);
    expect(result.pacing.averageSeconds).toBeGreaterThanOrEqual(0);
  });

  it('keeps pacing aggregates finite when valid durations would overflow their sum', () => {
    const exam: Exam = {
      id: 11,
      title: 'Large pacing diagnostic',
      questions: [
        validQuestion({ id: 'pace-large-one' }),
        validQuestion({ id: 'pace-large-two' }),
      ],
    };
    const maximumDuration = Number.MAX_VALUE;

    const result = scoreAttempt(exam, {}, {
      'pace-large-one': maximumDuration,
      'pace-large-two': maximumDuration,
    });

    expect(result.pacing.totalSeconds).toBe(maximumDuration);
    expect(result.pacing.averageSeconds).toBe(maximumDuration);
    expect(Number.isFinite(result.pacing.totalSeconds)).toBe(true);
    expect(Number.isFinite(result.pacing.averageSeconds)).toBe(true);
  });

  it('returns a perfect raw score when every MC and SPR response is correct', () => {
    const exam: Exam = {
      id: 11,
      title: 'Perfect score diagnostic',
      questions: [
        validQuestion({ id: 'perfect-rw', correctAnswer: 'B' }),
        validSprQuestion({ id: 'perfect-math', acceptedAnswers: ['1/2'] }),
      ],
    };

    const result = scoreAttempt(exam, { 'perfect-rw': 'B', 'perfect-math': '0.5' }, { 'perfect-rw': 25, 'perfect-math': 35 });

    expect(result.raw).toEqual({ readingWriting: 1, math: 1, total: 2 });
    expect(result.omitted).toBe(0);
  });
});
