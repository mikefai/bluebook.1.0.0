import { describe, expect, it } from 'vitest';
import { EXAM_11_RW_MODULE_1 } from '../../src/content/exams/11/readingWritingModule1';
import { EXAM_11_RW_MODULE_2 } from '../../src/content/exams/11/readingWritingModule2';
import { validateQuestion } from '../../src/domain/validation';
import {
  assertReadingWritingSection,
  countBy,
  domainCounts,
  isVeryHard,
  subjectCounts,
} from './assertions';

const questions = [...EXAM_11_RW_MODULE_1, ...EXAM_11_RW_MODULE_2];

describe('Exam 11 Reading and Writing content contract', () => {
  it('contains 27 valid original multiple-choice items in each module', () => {
    expect(EXAM_11_RW_MODULE_1).toHaveLength(27);
    expect(EXAM_11_RW_MODULE_2).toHaveLength(27);
    expect(questions.flatMap((question) => validateQuestion(question))).toEqual([]);
  });

  it('meets the complete two-module Reading and Writing contract', () => {
    assertReadingWritingSection(11, EXAM_11_RW_MODULE_1, EXAM_11_RW_MODULE_2);
  });

  it('meets the exact domain and subject quotas', () => {
    expect(countBy(questions, 'domain')).toEqual({
      'craft-and-structure': 15,
      'information-and-ideas': 14,
      'expression-of-ideas': 11,
      'standard-english-conventions': 14,
    });
    expect(domainCounts(questions)).toEqual({
      'craft-and-structure': 15,
      'information-and-ideas': 14,
      'expression-of-ideas': 11,
      'standard-english-conventions': 14,
    });
    expect(subjectCounts(questions)).toEqual({
      science: 14,
      'history-social-studies': 14,
      humanities: 13,
      literature: 13,
    });
  });

  it('tags at least 22 questions very-hard and labels the remaining items hard', () => {
    expect(questions.filter(isVeryHard).length).toBeGreaterThanOrEqual(22);
    expect(questions.every((question) => question.difficulty === 'hard' || question.difficulty === 'very-hard'))
      .toBe(true);
  });
});
