import { describe, expect, it } from 'vitest';
import { EXAM_11_RW_MODULE_1 } from '../../src/content/exams/11/readingWritingModule1';
import { EXAM_11_RW_MODULE_2 } from '../../src/content/exams/11/readingWritingModule2';
import { EXAM_12_RW_MODULE_1 } from '../../src/content/exams/12/readingWritingModule1';
import { EXAM_12_RW_MODULE_2 } from '../../src/content/exams/12/readingWritingModule2';
import { EXAM_13_RW_MODULE_1 } from '../../src/content/exams/13/readingWritingModule1';
import { EXAM_13_RW_MODULE_2 } from '../../src/content/exams/13/readingWritingModule2';
import { EXAM_14_RW_MODULE_1 } from '../../src/content/exams/14/readingWritingModule1';
import { EXAM_14_RW_MODULE_2 } from '../../src/content/exams/14/readingWritingModule2';
import { EXAM_15_RW_MODULE_1 as m1 } from '../../src/content/exams/15/readingWritingModule1';
import { EXAM_15_RW_MODULE_2 as m2 } from '../../src/content/exams/15/readingWritingModule2';
import { findNearDuplicates } from '../../src/domain/similarity';
import { assertReadingWritingSection, domainCounts, isVeryHard, validateSources } from './assertions';

const all = [...m1, ...m2];
const priorRw = [
  ...EXAM_11_RW_MODULE_1, ...EXAM_11_RW_MODULE_2,
  ...EXAM_12_RW_MODULE_1, ...EXAM_12_RW_MODULE_2,
  ...EXAM_13_RW_MODULE_1, ...EXAM_13_RW_MODULE_2,
  ...EXAM_14_RW_MODULE_1, ...EXAM_14_RW_MODULE_2,
];

describe('Exam 15 Reading and Writing content contract', () => {
  it('meets exact quotas, rigor, source, and all-prior originality gates', () => {
    assertReadingWritingSection(15, m1, m2);
    expect(all).toHaveLength(54);
    expect(domainCounts(all)).toEqual({
      'craft-and-structure': 15,
      'information-and-ideas': 14,
      'expression-of-ideas': 11,
      'standard-english-conventions': 14,
    });
    expect(all.every((item) => item.difficulty === 'hard' || item.difficulty === 'very-hard')).toBe(true);
    expect(all.filter(isVeryHard).length).toBeGreaterThanOrEqual(22);
    validateSources(all);
    expect(findNearDuplicates([...priorRw, ...all], 0.78)).toEqual([]);
  });

  it('keeps the repaired conventions items uniquely keyed', () => {
    const get = (id: string) => all.find((item) => item.id === id)!;
    const expected = new Map([
      ['sat15-rw-m1-21', 'collected'],
      ['sat15-rw-m1-24', 'whose leaves showed a silver band,'],
      ['sat15-rw-m2-20', ','],
      ['sat15-rw-m2-09', 'The original valley had 252 households in 1880, 12 more than in 1870; the records do not isolate the original valley’s enrollment change.'],
      ['sat15-rw-m2-24', 'office’s'],
      ['sat15-rw-m2-25', 'a dialogue between two sisters,'],
    ]);

    for (const [id, answer] of expected) {
      const item = get(id);
      expect(item.choices[item.correctAnswer]).toBe(answer);
      expect(Object.values(item.choices).filter((choice) => choice === answer)).toHaveLength(1);
      expect(Object.keys(item.distractorRationales)).toHaveLength(3);
    }
    expect(get('sat15-rw-m2-20').stem).toMatch(/Although[\s\S]*____/u);
    expect(get('sat15-rw-m1-24').stem).toMatch(/vine, ____ was moved/u);
    expect(get('sat15-rw-m2-25').stem).toMatch(/poem, ____ closes/u);
  });
});
