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
      ['fixture.product-choice', (input) => {
        const args = input as {
          readonly left: number;
          readonly right: number;
          readonly choices: Readonly<Record<'A' | 'B' | 'C' | 'D', string>>;
        };
        const result = args.left * args.right;
        const match = Object.entries(args.choices).find(([, choice]) => Number(choice) === result);
        if (!match) throw new Error('No choice matches the computed product.');
        return { format: 'mc' as const, correctAnswer: match[0] as 'A' | 'B' | 'C' | 'D' };
      }],
    ]);
    const question = validMathQuestion({
      validatorId: 'fixture.product-choice',
      validatorArgs: {
        left: 7,
        right: 6,
        choices: { A: '40', B: '42', C: '48', D: '54' },
      },
      choices: { A: '40', B: '42', C: '48', D: '54' },
      correctAnswer: 'B',
    });
    const wrongKey = { ...question, correctAnswer: 'C' as const };

    expect(verifyMathQuestion(question, registryWithFixture).map((issue) => issue.code))
      .not.toContain('MATH_KEY_MISMATCH');
    expect(verifyMathQuestion(wrongKey, registryWithFixture).map((issue) => issue.code))
      .toContain('MATH_KEY_MISMATCH');
  });

  it.each([
    ['minimum', '-1'],
    ['maximum', '1'],
  ] as const)('orders quadratic roots numerically for %s with a negative leading coefficient', (selection, answer) => {
    const question = validSprQuestion({
      domain: 'advanced-math',
      validatorId: 'advanced-math.quadratic-roots',
      validatorArgs: { a: -1, b: 0, c: 1, selection },
      acceptedAnswers: [answer],
    });

    expect(verifyMathQuestion(question, registry()).map((issue) => issue.code))
      .not.toContain('MATH_KEY_MISMATCH');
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
