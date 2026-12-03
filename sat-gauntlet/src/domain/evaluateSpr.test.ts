import { describe, expect, it } from 'vitest';
import { evaluateSpr } from './evaluateSpr';

describe('evaluateSpr', () => {
  it('compares integers and signed values', () => {
    expect(evaluateSpr('0', ['0']).correct).toBe(true);
    expect(evaluateSpr('-12', ['-12']).correct).toBe(true);
    expect(evaluateSpr('+3', ['3']).correct).toBe(true);
    expect(evaluateSpr(' \t+3 \n', [' 3 ']).correct).toBe(true);
    expect(evaluateSpr('-3', ['3']).correct).toBe(false);
  });

  it('compares leading-dot decimals and equivalent reduced or unreduced fractions', () => {
    expect(evaluateSpr('.5', ['1/2']).correct).toBe(true);
    expect(evaluateSpr('6/8', ['3/4']).correct).toBe(true);
    expect(evaluateSpr('3/4', ['6/8']).correct).toBe(true);
    expect(evaluateSpr('9/12', ['3/4']).correct).toBe(true);
    expect(evaluateSpr('-.25', ['-1/4']).correct).toBe(true);
  });

  it('allows three- and four-digit rounding for repeating rational values', () => {
    expect(evaluateSpr('0.333', ['1/3']).correct).toBe(true);
    expect(evaluateSpr('.3333', ['1/3']).correct).toBe(true);
    expect(evaluateSpr('0.167', ['1/6']).correct).toBe(true);
    expect(evaluateSpr('0.1667', ['1/6']).correct).toBe(true);
    expect(evaluateSpr('0.33333', ['1/3']).correct).toBe(false);
  });

  it('enforces exact rounding boundaries and exact large-integer comparison', () => {
    expect(evaluateSpr('.3334', ['1/3']).correct).toBe(false);
    expect(evaluateSpr('-.166', ['-1/6']).correct).toBe(false);
    expect(evaluateSpr('.333', ['2667/8000']).correct).toBe(false);
    expect(evaluateSpr('-.167', ['-1/6']).correct).toBe(true);
    expect(evaluateSpr('-.1667', ['-1/6']).correct).toBe(true);

    expect(evaluateSpr('9007199254740993', ['9007199254740993']).correct).toBe(true);
    expect(evaluateSpr('9007199254740992', ['9007199254740993']).correct).toBe(false);
  });

  it('accepts any one of multiple accepted values', () => {
    expect(evaluateSpr('2', ['1/2', '7/4', '2']).correct).toBe(true);
    expect(evaluateSpr('4', ['1/2', '7/4', '2']).correct).toBe(false);
  });

  it.each([
    ['an empty response', '', ['0']],
    ['a whitespace-only response', '   ', ['0']],
    ['a fraction with a zero denominator', '1/0', ['0']],
    ['a fraction with a signed denominator', '1/-2', ['-1/2']],
    ['a scientific-notation value', '1e3', ['1000']],
    ['a mixed number', '3 1/2', ['7/2']],
    ['a decimal-over-decimal fraction', '1.5/0.5', ['3']],
    ['a value with a variable symbol', '2π', ['2']],
    ['a value with a radical symbol', '√9', ['3']],
    ['a currency symbol', '$5', ['5']],
    ['Infinity', 'Infinity', ['Infinity']],
    ['NaN', 'NaN', ['NaN']],
  ] as const)('rejects %s', (_description, input, acceptedAnswers) => {
    expect(evaluateSpr(input, acceptedAnswers).correct).toBe(false);
  });
});
