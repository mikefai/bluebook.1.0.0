import { describe, expect, it } from 'vitest';
import { EXAM_11_RW_MODULE_1 } from '../../src/content/exams/11/readingWritingModule1';
import { EXAM_11_RW_MODULE_2 } from '../../src/content/exams/11/readingWritingModule2';
import { EXAM_12_RW_MODULE_1 } from '../../src/content/exams/12/readingWritingModule1';
import { EXAM_12_RW_MODULE_2 } from '../../src/content/exams/12/readingWritingModule2';
import { EXAM_13_RW_MODULE_1 as m1 } from '../../src/content/exams/13/readingWritingModule1';
import { EXAM_13_RW_MODULE_2 as m2 } from '../../src/content/exams/13/readingWritingModule2';
import { findNearDuplicates } from '../../src/domain/similarity';
import { assertReadingWritingSection, isVeryHard, validateSources } from './assertions';

const all = [...m1, ...m2];
const exam11Rw = [...EXAM_11_RW_MODULE_1, ...EXAM_11_RW_MODULE_2];
const exam12Rw = [...EXAM_12_RW_MODULE_1, ...EXAM_12_RW_MODULE_2];

describe('Exam 13 Reading and Writing content contract', () => {
  it('meets section quotas, rigor, source, and cross-exam uniqueness gates', () => {
    assertReadingWritingSection(13, m1, m2);
    expect(all.filter(isVeryHard).length).toBeGreaterThanOrEqual(22);
    validateSources(all);
    expect(findNearDuplicates([...exam11Rw, ...exam12Rw, ...all], 0.78)).toEqual([]);
  });

  it('does not let answer length reveal most non-SEC keys', () => {
    const nonSec = all.filter((question) => question.domain !== 'standard-english-conventions');
    let correctAtLongest = 0;
    let correctUniquelyLongest = 0;

    for (const question of nonSec) {
      const lengths = Object.entries(question.choices).map(([letter, choice]) => ({
        letter,
        words: choice.trim().split(/\s+/u).length,
      }));
      const longest = Math.max(...lengths.map(({ words }) => words));
      const correctLength = lengths.find(({ letter }) => letter === question.correctAnswer)?.words;
      if (correctLength === longest) correctAtLongest += 1;
      if (correctLength === longest && lengths.filter(({ words }) => words === longest).length === 1) {
        correctUniquelyLongest += 1;
      }
    }
    expect(nonSec).toHaveLength(40);
    expect(correctAtLongest, `Correct answers tied for or were uniquely longest in ${correctAtLongest}/40 non-SEC items.`)
      .toBeLessThanOrEqual(12);
    expect(correctUniquelyLongest, `Correct answers were uniquely longest in ${correctUniquelyLongest}/40 non-SEC items.`)
      .toBeLessThanOrEqual(8);
  });
});
