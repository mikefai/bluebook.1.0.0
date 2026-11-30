import { describe, expect, it } from 'vitest';
import { EXAM_11_RW_MODULE_1 } from '../../src/content/exams/11/readingWritingModule1';
import { EXAM_11_RW_MODULE_2 } from '../../src/content/exams/11/readingWritingModule2';
import { EXAM_12_RW_MODULE_1 } from '../../src/content/exams/12/readingWritingModule1';
import { EXAM_12_RW_MODULE_2 } from '../../src/content/exams/12/readingWritingModule2';
import { findNearDuplicates } from '../../src/domain/similarity';
import {
  assertReadingWritingSection,
  domainCounts,
  isVeryHard,
  subjectCounts,
} from './assertions';

const all = [...EXAM_12_RW_MODULE_1, ...EXAM_12_RW_MODULE_2];
const exam11Rw = [...EXAM_11_RW_MODULE_1, ...EXAM_11_RW_MODULE_2];

function wordCount(text: string): number {
  return text.trim().split(/\s+/).length;
}

function keyLengthProfile(question: (typeof all)[number]): { readonly rank: number; readonly tied: boolean } {
  const lengths = Object.entries(question.choices).map(([letter, text]) => ({
    letter,
    length: wordCount(text),
  }));
  const keyLength = lengths.find(({ letter }) => letter === question.correctAnswer)!.length;
  return {
    rank: 1 + lengths.filter(({ length }) => length > keyLength).length,
    tied: lengths.filter(({ length }) => length === keyLength).length > 1,
  };
}

describe('Exam 12 Reading and Writing content contract', () => {
  it('meets the section, quota, difficulty, and cross-exam duplicate gates', () => {
    assertReadingWritingSection(12, EXAM_12_RW_MODULE_1, EXAM_12_RW_MODULE_2);
    expect(domainCounts(all)).toEqual({
      'craft-and-structure': 15,
      'information-and-ideas': 14,
      'expression-of-ideas': 11,
      'standard-english-conventions': 14,
    });
    expect(subjectCounts(all)).toEqual({
      science: 14,
      'history-social-studies': 14,
      humanities: 13,
      literature: 13,
    });
    expect(all.filter(isVeryHard).length).toBeGreaterThanOrEqual(22);
    expect(findNearDuplicates([...exam11Rw, ...all], 0.78)).toEqual([]);
  });

  it('balances the key word-count rank across the opening non-vocabulary items', () => {
    const excluded = new Set([
      'sat12-rw-m1-01', 'sat12-rw-m1-07', 'sat12-rw-m1-17',
      'sat12-rw-m2-03', 'sat12-rw-m2-07', 'sat12-rw-m2-16', 'sat12-rw-m2-19',
    ]);
    const openingItems = all.filter((question) => {
      const itemNumber = Number(question.id.slice(-2));
      return itemNumber <= 20 && !excluded.has(question.id);
    });
    const profiles = openingItems.map(keyLengthProfile);
    const buckets = {
      uniqueLongest: profiles.filter(({ rank, tied }) => rank === 1 && !tied).length,
      uniqueSecond: profiles.filter(({ rank, tied }) => rank === 2 && !tied).length,
      uniqueThird: profiles.filter(({ rank, tied }) => rank === 3 && !tied).length,
      uniqueShortest: profiles.filter(({ rank, tied }) => rank === 4 && !tied).length,
      tied: profiles.filter(({ tied }) => tied).length,
    };

    expect(openingItems).toHaveLength(33);
    for (const count of Object.values(buckets)) {
      expect(count).toBeGreaterThanOrEqual(4);
      expect(count).toBeLessThanOrEqual(10);
    }
  });
});
