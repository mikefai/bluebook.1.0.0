import { describe, expect, it } from 'vitest';
import { findNearDuplicates, tokenTrigramJaccard } from './similarity';
import { validQuestion } from '../test/fixtures';

function trigramBoundaryPair(
  sharedTrigrams: number,
  leftOnlyTrigrams: number,
  rightOnlyTrigrams: number,
): readonly [string, string] {
  const tokens = (prefix: string, count: number) =>
    Array.from({ length: count }, (_, index) => `${prefix}${index}`);
  const shared = tokens('sharedtoken', sharedTrigrams + 2);
  const left = [...tokens('lefttoken', leftOnlyTrigrams), ...shared].join(' ');
  const right = [...shared, ...tokens('righttoken', rightOnlyTrigrams)].join(' ');
  return [left, right];
}

function questionWithPassage(id: string, passage: string) {
  return validQuestion({ id, passage, stem: '' });
}

describe('token-trigram similarity and blocking threshold', () => {
  it('normalizes case, punctuation, and whitespace before comparing token trigrams', () => {
    expect(tokenTrigramJaccard('The SAT question,  has a claim.', 'the sat question has a claim'))
      .toBe(1);
  });

  it('removes common SAT stem boilerplate before comparing item text', () => {
    expect(
      tokenTrigramJaccard(
        'Which choice best supports the claim? The new result changed the model.',
        'The new result changed the model.',
      ),
    ).toBe(1);
  });

  it('keeps a 0.7799 pair below the 0.78 blocking threshold', () => {
    const [leftText, rightText] = trigramBoundaryPair(7_799, 1_100, 1_101);
    const left = questionWithPassage('boundary-7799-a', leftText);
    const right = questionWithPassage('boundary-7799-b', rightText);

    expect(tokenTrigramJaccard(leftText, rightText)).toBeCloseTo(0.7799, 12);
    expect(findNearDuplicates([left, right], 0.78)).toHaveLength(0);
  });

  it('includes a pair at exactly 0.78 because the blocking boundary is inclusive', () => {
    const [leftText, rightText] = trigramBoundaryPair(78, 11, 11);
    const left = questionWithPassage('boundary-078-a', leftText);
    const right = questionWithPassage('boundary-078-b', rightText);

    expect(tokenTrigramJaccard(leftText, rightText)).toBeCloseTo(0.78, 12);
    const findings = findNearDuplicates([left, right], 0.78);
    expect(findings).toHaveLength(1);
    expect(findings[0]?.severity).toBe('blocking');
  });

  it('reports an exact normalized-content duplicate at the default threshold', () => {
    const first = questionWithPassage('exact-a', 'A distinct and carefully measured river current shifts.');
    const second = questionWithPassage('exact-b', 'a DISTINCT and carefully measured river current shifts');

    expect(findNearDuplicates([first, second])).toHaveLength(1);
  });
});
