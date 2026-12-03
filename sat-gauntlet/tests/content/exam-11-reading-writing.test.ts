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
    const longestKeyIds = nonConventions.filter((question) => {
      const correctLength = wordCount(question.choices[question.correctAnswer]);
      const longestDistractorLength = Math.max(
        ...Object.entries(question.choices)
          .filter(([letter]) => letter !== question.correctAnswer)
          .map(([, choice]) => wordCount(choice)),
      );
      return correctLength > longestDistractorLength;
    }).map((question) => question.id);
    expect(longestKeyIds.length, `Strictly longest correct choices: ${longestKeyIds.join(', ')}`)
      .toBeLessThanOrEqual(20);
  });

  it('does not disclose the M1-24 keyed answer phrase in its passage', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m1-24')!;
    expect(question.passage).not.toContain('was revised');
  });

  it('does not disclose the M2-22 keyed answer phrase in its passage', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m2-22')!;
    expect(question.passage).not.toContain(question.choices[question.correctAnswer]);
  });

  it('renders M2-26 with a visible blank followed by a main-clause remainder', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m2-26')!;
    const sentence = question.stem.match(/[“"]([^”"]*____[^”"]*)[”"]/u)?.[1] ?? '';
    const remainder = sentence.split('____')[1]?.replace(/^[,\s]+/u, '') ?? '';

    expect(sentence).toContain('____');
    expect(remainder).toMatch(
      /^(?:(?:the|a|an|this|that|these|those)\s+)?[a-z][\w’'-]*\s+(?:[a-z]+s|[a-z]+ed|is|are|was|were|has|have|had|will|can|could|would|should|may|might|must|does|do|did)\b/iu,
    );
  });

  it('keys M1-08 to the initial stillness and the later rain-driven movement', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m1-08')!;
    const answer = question.choices[question.correctAnswer];

    expect(answer).toMatch(/(?:first|initial).{0,60}(?:still|stable|unmoved|unchanged|no (?:stake )?movement|did not move|remained in place)/iu);
    expect(answer).toMatch(/(?:later|after|following).{0,60}rain/iu);
    expect(answer).toMatch(/(?:two|both|pair)/iu);
    expect(answer).toMatch(/lower/iu);
    expect(answer).toMatch(/(?:stake|marker)/iu);
    expect(answer).toMatch(/(?:shift|move|displace)/iu);
  });

  it('keys M1-13 to chronology and the unknown adoption outcome', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m1-13')!;
    const answer = question.choices[question.correctAnswer];

    expect(answer).toMatch(/resident.{0,80}(?:before|ahead of|preced\w*|came first).{0,80}official/iu);
    expect(answer).toMatch(
      /(?:(?:not|neither|does not|do not|cannot|unknown|unreported|unclear).{0,80}(?:adopt|choose|select|decision|outcome|final)\w*|(?:adopt|choose|select|decision|outcome|final)\w*.{0,80}(?:not|neither|unknown|unreported|unclear))/iu,
    );
  });

  it('keys M2-08 to a causal limitation rather than only restating the observations', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m2-08')!;
    const answer = question.choices[question.correctAnswer];

    expect(answer).toMatch(/(?:not|no|cannot|can’t|does not|do not|without|unresolved|unclear|insufficient)/iu);
    expect(answer).toMatch(/(?:caus\w*|attribut\w*|isolat\w*|effect)/iu);
  });

  it('completes M2-26 with exactly one comma at the blank boundary', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m2-26')!;
    const sentence = question.stem.match(/[“"]([^”"]*____[^”"]*)[”"]/u)?.[1] ?? '';
    const answer = question.choices[question.correctAnswer];
    const suffix = sentence.split('____')[1] ?? '';
    const boundary = `${answer}${suffix}`;

    expect(sentence).toContain('____');
    expect(boundary.match(/,/gu) ?? []).toHaveLength(1);
  });

  it('states that M1-08 stakes shifted after the rain without making rain the cause', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m1-08')!;
    const answer = question.choices[question.correctAnswer];

    expect(answer).toMatch(
      /(?:(?:after|following).{0,30}rain.{0,60}(?:two|both).{0,30}(?:lower\s+)?(?:stakes?|markers?).{0,40}(?:shift|move|displace)|(?:two|both).{0,30}(?:lower\s+)?(?:stakes?|markers?).{0,40}(?:shift|move|displace).{0,60}(?:after|following).{0,30}rain)/iu,
    );
    expect(answer).not.toMatch(/\brain\s+(?:shift\w*|mov\w*|displac\w*)/iu);
  });

  it('requires M1-21 to resolve at least two punctuation boundaries', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m1-21')!;
    const blanks = question.stem.match(/____/gu) ?? [];
    const answer = question.choices[question.correctAnswer];

    expect(blanks.length).toBeGreaterThanOrEqual(2);
    expect(answer.match(/[,:;.]/gu) ?? []).toHaveLength(2);
  });

  it('keys M2-05 to both the measured comparison and its test scope', () => {
    const question = questions.find((item) => item.id === 'sat11-rw-m2-05')!;
    const answer = question.choices[question.correctAnswer];

    expect(answer).toMatch(/new.{0,30}filter.{0,80}more.{0,30}dye/iu);
    expect(answer).toMatch(/four\s+trials?/iu);
    expect(answer).toMatch(/(?:one\s+batch|(?:other|different)\s+grain\s+sizes?)/iu);
  });
});
