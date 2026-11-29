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
});
