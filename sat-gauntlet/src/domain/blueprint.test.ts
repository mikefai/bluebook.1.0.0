import { describe, expect, expectTypeOf, it } from 'vitest';
import { EXAM_BLUEPRINT, EXAM_CATALOG, EXAM_IDS } from './blueprint';
import type { AttemptAnswers, AttemptResult } from './types';

describe('five-exam blueprint', () => {
  it('defines the exact fixed-form exam catalog and quotas', () => {
    expect(EXAM_IDS).toEqual([11, 12, 13, 14, 15]);
    expect(EXAM_BLUEPRINT.readingWriting).toMatchObject({
      total: 54,
      modules: { 1: 27, 2: 27 },
      domains: {
        'craft-and-structure': 15,
        'information-and-ideas': 14,
        'expression-of-ideas': 11,
        'standard-english-conventions': 14,
      },
    });
    expect(EXAM_BLUEPRINT.math).toMatchObject({
      total: 44,
      modules: { 1: 22, 2: 22 },
      formats: { multipleChoice: 33, spr: 11 },
      contextual: 14,
    });
    expect(EXAM_CATALOG).toHaveLength(5);
    expect(EXAM_CATALOG.map(({ id }) => id)).toEqual(EXAM_IDS);
    expect(new Set(EXAM_CATALOG.map(({ id }) => id)).size).toBe(5);
    expect(
      EXAM_CATALOG.every(({ label }) => label === 'Advanced fixed-form practice.'),
    ).toBe(true);
  });

  it('models sparse answers and preserves them in attempt results', () => {
    const answers: AttemptAnswers = {};
    const omittedResponse = answers['not-submitted'];
    expectTypeOf(omittedResponse).toEqualTypeOf<string | undefined>();

    const result = {
      answers,
      raw: { readingWriting: 0, math: 0, total: 0 },
      omitted: 1,
      domainAccuracy: {},
      skillAccuracy: {},
      pacing: { secondsByQuestion: {}, totalSeconds: 0, averageSeconds: 0 },
    } satisfies AttemptResult;
    expectTypeOf<AttemptResult['answers']>().toEqualTypeOf<AttemptAnswers>();
    expect(result.answers).toBe(answers);
  });
});
