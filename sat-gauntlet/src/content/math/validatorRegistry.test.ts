import { describe, expect, it } from 'vitest';
import { validMathQuestion, validSprQuestion } from '../../test/fixtures';
import {
  registerMathValidators,
  verifyMathQuestion,
} from './validatorRegistry';
import { ALGEBRA_VALIDATORS } from './validators/algebra';
import { ADVANCED_MATH_VALIDATORS } from './validators/advancedMath';
import { DATA_ANALYSIS_VALIDATORS } from './validators/dataAnalysis';
import { GEOMETRY_VALIDATORS } from './validators/geometry';

const domainValidators = [
  ...Object.entries(ALGEBRA_VALIDATORS),
  ...Object.entries(ADVANCED_MATH_VALIDATORS),
  ...Object.entries(DATA_ANALYSIS_VALIDATORS),
  ...Object.entries(GEOMETRY_VALIDATORS),
] as const;

const registry = () => registerMathValidators(domainValidators);

describe('independent math validator registry', () => {
  it('rejects duplicate validator IDs before registration', () => {
    const solver = () => ({ format: 'spr' as const, acceptedAnswers: ['1'] });
    expect(() => registerMathValidators([
      ['algebra.duplicate', solver],
      ['algebra.duplicate', solver],
    ])).toThrow(/duplicate/i);
  });

  it('reports unknown validator IDs as blocking', () => {
    const question = validMathQuestion({ validatorId: 'unknown.family' });
    expect(verifyMathQuestion(question, registry()).map((issue) => issue.code))
      .toContain('UNKNOWN_MATH_VALIDATOR');
  });

  it('recomputes a multiple-choice answer instead of trusting the stored key', () => {
    const registryWithFixture = registerMathValidators([
      ['fixture.answer-from-args', (args) => ({
        format: 'mc' as const,
        correctAnswer: (args as { readonly recomputedKey: 'A' | 'B' | 'C' | 'D' }).recomputedKey,
      })],
    ]);
    const wrongKey = validMathQuestion({
      validatorId: 'fixture.answer-from-args',
      validatorArgs: { recomputedKey: 'C' },
      correctAnswer: 'D',
    });

    expect(verifyMathQuestion(wrongKey, registryWithFixture).map((issue) => issue.code))
      .toContain('MATH_KEY_MISMATCH');
  });

  it.each([
    ['algebra.linear-equation', 'algebra', { a: '2', b: '3' }, '-3/2'],
    ['algebra.linear-system', 'algebra', { a: '1', b: '1', c: '2', d: '1', e: '-1', f: '0' }, '1'],
    ['advanced-math.quadratic-roots', 'advanced-math', { a: '2', b: '1', c: '-3', selection: 'minimum' }, '-3/2'],
    ['advanced-math.polynomial-value', 'advanced-math', { coefficients: ['1', '1'], x: '2' }, '3'],
    ['data-analysis.simplify-ratio', 'problem-solving-and-data-analysis', { numerator: '8', denominator: '12' }, '2/3'],
    ['data-analysis.weighted-mean', 'problem-solving-and-data-analysis', { values: ['2', '4'], weights: ['1', '2'] }, '10/3'],
    ['geometry.rectangle-area', 'geometry-and-trigonometry', { width: '5/6', height: '3/2' }, '5/4'],
    ['geometry.triangle-area', 'geometry-and-trigonometry', { base: '3/2', height: '4/3' }, '1'],
  ] as const)(
    'solves the exact-rational family %s independently of the stored response',
    (validatorId, domain, validatorArgs, answer) => {
      const mathRegistry = registry();
      const question = validSprQuestion({
        domain,
        validatorId,
        validatorArgs,
        acceptedAnswers: [answer],
      });
      const wrongStoredAnswer = { ...question, acceptedAnswers: ['999'] };

      expect(verifyMathQuestion(question, mathRegistry).map((issue) => issue.code))
        .not.toContain('MATH_KEY_MISMATCH');
      expect(verifyMathQuestion(wrongStoredAnswer, mathRegistry).map((issue) => issue.code))
        .toContain('MATH_KEY_MISMATCH');
    },
  );
});
