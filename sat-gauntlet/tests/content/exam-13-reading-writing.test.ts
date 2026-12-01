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

  it('keeps M1-18 as an Expression of Ideas report-synthesis task with a two-exposure goal', () => {
    const item = m1.find((question) => question.id === 'sat13-rw-m1-18');

    expect(item).toMatchObject({
      domain: 'expression-of-ideas',
      skill: 'notes-synthesis',
      stem: 'Which sentence best achieves the student’s goal?',
    });
    expect(item?.passage).toContain('The student wants the report to compare the cover’s performance in the two exposure conditions.');
  });

  it('balances correct-answer length ranks across non-SEC items', () => {
    const nonSec = all.filter((question) => question.domain !== 'standard-english-conventions');
    const rankProfile = [0, 0, 0, 0];
    let eligibleForEdgeCueCounts = 0;
    let fourWayEqual = 0;
    let correctAtShortest = 0;
    let correctUniquelyShortest = 0;
    let correctAtLongest = 0;
    let correctUniquelyLongest = 0;

    for (const question of nonSec) {
      const lengths = Object.entries(question.choices).map(([letter, choice]) => ({
        letter,
        words: choice.trim().split(/\s+/u).length,
      }));
      const longest = Math.max(...lengths.map(({ words }) => words));
      const shortest = Math.min(...lengths.map(({ words }) => words));
      const correctLength = lengths.find(({ letter }) => letter === question.correctAnswer)?.words;
      const shortestChoices = lengths.filter(({ words }) => words === shortest).length;
      const longestChoices = lengths.filter(({ words }) => words === longest).length;
      const tiedForCorrect = lengths.filter(({ words }) => words === correctLength).length;
      const shorterThanCorrect = lengths.filter(({ words }) => words < (correctLength ?? 0)).length;

      const averageRank = shorterThanCorrect + (tiedForCorrect + 1) / 2;
      const rankBand = averageRank <= 1.5 ? 0 : averageRank <= 2.5 ? 1 : averageRank <= 3.5 ? 2 : 3;
      rankProfile[rankBand] += 1;

      if (shortestChoices === 4) {
        fourWayEqual += 1;
        continue;
      }

      eligibleForEdgeCueCounts += 1;
      if (correctLength === shortest) correctAtShortest += 1;
      if (correctLength === shortest && shortestChoices === 1) correctUniquelyShortest += 1;
      if (correctLength === longest) correctAtLongest += 1;
      if (correctLength === longest && longestChoices === 1) {
        correctUniquelyLongest += 1;
      }
    }
    expect(nonSec).toHaveLength(40);
    expect(fourWayEqual, 'The two all-equal transition items must be excluded from edge cue counts.').toBe(2);
    expect(eligibleForEdgeCueCounts + fourWayEqual).toBe(nonSec.length);
    expect(correctAtShortest, `Correct answers tied for or were uniquely shortest in ${correctAtShortest}/${eligibleForEdgeCueCounts} eligible non-SEC items.`)
      .toBeLessThanOrEqual(12);
    expect(correctUniquelyShortest, `Correct answers were uniquely shortest in ${correctUniquelyShortest}/${eligibleForEdgeCueCounts} eligible non-SEC items.`)
      .toBeLessThanOrEqual(8);
    expect(correctAtLongest, `Correct answers tied for or were uniquely longest in ${correctAtLongest}/${eligibleForEdgeCueCounts} eligible non-SEC items.`)
      .toBeLessThanOrEqual(12);
    expect(correctUniquelyLongest, `Correct answers were uniquely longest in ${correctUniquelyLongest}/${eligibleForEdgeCueCounts} eligible non-SEC items.`)
      .toBeLessThanOrEqual(8);
    for (const [index, count] of rankProfile.entries()) {
      expect(count, `Average-rank profile was ${rankProfile.join('/')} for ranks shortest to longest; each rank band must contain 8–12 of 40 items.`)
        .toBeGreaterThanOrEqual(8);
      expect(count, `Average-rank profile was ${rankProfile.join('/')} for ranks shortest to longest; each rank band must contain 8–12 of 40 items.`)
        .toBeLessThanOrEqual(12);
    }
  });
});
