import { describe, expect, it } from 'vitest';
import {
  addRationals,
  divideRationals,
  formatRational,
  multiplyRationals,
  parseRational,
} from './rational';

describe('exact rational arithmetic', () => {
  it('reduces fractions and performs decimal arithmetic without floating-point loss', () => {
    const oneThird = parseRational('1/3');
    const decimalApproximation = parseRational('0.1666666666666666666666666666666667');

    expect(formatRational(parseRational('8/12'))).toBe('2/3');
    expect(formatRational(parseRational('0.125'))).toBe('1/8');
    expect(formatRational(addRationals(oneThird, parseRational('1/6')))).toBe('1/2');
    expect(formatRational(multiplyRationals(parseRational('5/6'), parseRational('3/2')))).toBe('5/4');
    expect(formatRational(divideRationals(parseRational('10/3'), parseRational('2')))).toBe('5/3');
    expect(formatRational(decimalApproximation)).toBe('1666666666666666666666666666666667/10000000000000000000000000000000000');
    expect(formatRational(oneThird)).toBe('1/3');
    expect(formatRational(parseRational('9007199254740993'))).toBe('9007199254740993');
    expect(() => parseRational('1/0')).toThrow(/zero/i);
  });
});
