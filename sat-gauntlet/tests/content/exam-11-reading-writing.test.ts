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

  it('keeps at least 22 substantive very-hard items after excluding the flagged weak items', () => {
    const excluded = new Set(['sat11-rw-m1-24', 'sat11-rw-m2-22']);
    const substantiveVeryHard = questions.filter((question) => isVeryHard(question) && !excluded.has(question.id));
    expect(substantiveVeryHard.length).toBeGreaterThanOrEqual(22);
    expect(questions.every((question) => question.difficulty === 'hard' || question.difficulty === 'very-hard'))
      .toBe(true);
  });

  it('keeps strict longest-choice cues to at most half of the non-conventions items', () => {
    const nonConventions = questions.filter((question) => question.domain !== 'standard-english-conventions');
    expect(nonConventions).toHaveLength(40);

    const wordCount = (text: string) => text.trim().split(/\s+/u).length;
    const longestKeyCount = nonConventions.filter((question) => {
      const correctLength = wordCount(question.choices[question.correctAnswer]);
      const longestDistractorLength = Math.max(
        ...Object.entries(question.choices)
          .filter(([letter]) => letter !== question.correctAnswer)
          .map(([, choice]) => wordCount(choice)),
      );
      return correctLength > longestDistractorLength;
    }).length;
    expect(longestKeyCount).toBeLessThanOrEqual(20);
  });

  it('does not disclose the M1-24 keyed answer phrase in its passage', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m1-24')!;
    expect(question.passage).not.toContain('was revised');
  });

  it('does not disclose the M2-22 keyed answer phrase in its passage', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m2-22')!;
    expect(question.passage).not.toContain(question.choices[question.correctAnswer]);
  });
});
