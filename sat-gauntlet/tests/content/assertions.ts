import { expect } from 'vitest';
import { EXAM_BLUEPRINT } from '../../src/domain/blueprint';
import { DEFAULT_SIMILARITY_THRESHOLD, findNearDuplicates, findSimilarTextPairs } from '../../src/domain/similarity';
import { validateQuestion } from '../../src/domain/validation';
import { verifyMathQuestion, type ValidatorRegistry } from '../../src/content/math/validatorRegistry';
import type {
  ChoiceLetter,
  Exam,
  ExamId,
  MathMultipleChoiceQuestion,
  MathSprQuestion,
  MultipleChoiceQuestion,
  Question,
  ReadingWritingMultipleChoiceQuestion,
} from '../../src/domain/types';

const CHOICE_LETTERS: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];

function isReadingWritingMc(question: Question): question is ReadingWritingMultipleChoiceQuestion {
  return question.section === 'reading-writing' && question.format === 'mc';
}

function isMathQuestion(question: Question): question is MathMultipleChoiceQuestion | MathSprQuestion {
  return question.section === 'math';
}

function assertModuleIds(examId: ExamId, moduleId: 1 | 2, questions: readonly Question[]): void {
  const expected = Array.from(
    { length: EXAM_BLUEPRINT.readingWriting.modules[moduleId] },
    (_, index) => `sat${examId}-rw-m${moduleId}-${String(index + 1).padStart(2, '0')}`,
  );
  expect(questions.map((question) => question.id)).toEqual(expected);
}

function assertAnswerSequence(questions: readonly MultipleChoiceQuestion[]): void {
  const keys = questions.map((question) => question.correctAnswer);
  for (let index = 0; index < keys.length; index += 1) {
    let end = index + 1;
    while (end < keys.length && keys[end] === keys[index]) end += 1;
    expect(end - index, `answer-key streak at item ${index + 1}`).toBeLessThanOrEqual(2);
    index = end - 1;
  }

  for (let index = 0; index + 7 < keys.length; index += 1) {
    const repeatedCycle = [0, 1, 2, 3].every(
      (offset) => keys[index + offset] === keys[index + 4 + offset],
    );
    expect(repeatedCycle, `repeated four-letter cycle at item ${index + 1}`).toBe(false);
  }
}

function assertHttpUrl(value: string, questionId: string): void {
  expect(() => new URL(value), `${questionId} source URL`).not.toThrow();
  expect(['http:', 'https:']).toContain(new URL(value).protocol);
}

/** Count the string or numeric value stored at one property across a question set. */
export function countBy<T extends object, Key extends keyof T>(
  items: readonly T[],
  key: Key,
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items) {
    const value = item[key];
    if (typeof value !== 'string' && typeof value !== 'number') continue;
    const label = String(value);
    counts[label] = (counts[label] ?? 0) + 1;
  }
  return counts;
}

export function domainCounts(questions: readonly Question[]): Record<string, number> {
  return countBy(questions.filter(isReadingWritingMc), 'domain');
}

export function subjectCounts(questions: readonly Question[]): Record<string, number> {
  return countBy(questions.filter(isReadingWritingMc), 'subject');
}

export function isVeryHard(question: Question): boolean {
  return question.difficulty === 'very-hard';
}

/** Check source metadata and require URLs for non-synthetic original contexts. */
export function validateSources(questions: readonly Question[]): void {
  for (const question of questions) {
    const { source } = question;
    expect(source.label.trim(), `${question.id} source label`).not.toBe('');

    if (source.kind === 'public-domain') {
      expect(source.title.trim(), `${question.id} public-domain title`).not.toBe('');
      expect(source.author.trim(), `${question.id} public-domain author`).not.toBe('');
      expect(Number.isInteger(source.publicationYear), `${question.id} publication year`).toBe(true);
      assertHttpUrl(source.url, question.id);
      continue;
    }

    if (source.url !== undefined) {
      assertHttpUrl(source.url, question.id);
    } else {
      expect(
        source.label,
        `${question.id} must identify an original passage as synthetic when it has no verification URL`,
      ).toMatch(/synthetic|fictional|invented|hypothetical|constructed|illustrative/iu);
    }
  }
}

export function sortedAnswerCounts(exam: Exam): number[] {
  const counts: Record<ChoiceLetter, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const question of exam.questions) {
    if (question.format === 'mc') counts[question.correctAnswer] += 1;
  }
  return Object.values(counts).sort((left, right) => left - right);
}

export function verifyEveryMathQuestion(exam: Exam, registry: ValidatorRegistry): ReturnType<typeof verifyMathQuestion> {
  return exam.questions.filter(isMathQuestion).flatMap((question) => verifyMathQuestion(question, registry));
}

export function verifyEveryMathQuestionIn(
  exams: readonly Exam[],
  registry: ValidatorRegistry,
): ReturnType<typeof verifyMathQuestion> {
  return exams.flatMap((exam) => verifyEveryMathQuestion(exam, registry));
}

export function allQuestions(exams: readonly Exam[]): Question[] {
  return exams.flatMap((exam) => exam.questions);
}

export function allRw(exams: readonly Exam[]): ReadingWritingMultipleChoiceQuestion[] {
  return allQuestions(exams).filter(isReadingWritingMc);
}

export function allMath(exams: readonly Exam[]): (MathMultipleChoiceQuestion | MathSprQuestion)[] {
  return allQuestions(exams).filter(isMathQuestion);
}

/** Assert the shared 54-item Reading and Writing contract for a two-module section. */
export function assertReadingWritingSection(
  examId: ExamId,
  module1: readonly Question[],
  module2: readonly Question[],
): void {
  expect(module1).toHaveLength(EXAM_BLUEPRINT.readingWriting.modules[1]);
  expect(module2).toHaveLength(EXAM_BLUEPRINT.readingWriting.modules[2]);
  assertModuleIds(examId, 1, module1);
  assertModuleIds(examId, 2, module2);

  const combined = [...module1, ...module2];
  expect(combined).toHaveLength(EXAM_BLUEPRINT.readingWriting.total);
  expect(combined.every((question) => question.examId === examId)).toBe(true);
  expect(combined.every(isReadingWritingMc)).toBe(true);

  const questions = combined.filter(isReadingWritingMc);
  expect(new Set(questions.map((question) => question.id)).size).toBe(54);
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

  for (const moduleQuestions of [module1, module2]) {
    const moduleDomains = new Set(
      moduleQuestions.filter(isReadingWritingMc).map((question) => question.domain),
    );
    expect(moduleDomains).toEqual(new Set(Object.keys(EXAM_BLUEPRINT.readingWriting.domains)));
  }

  expect(questions.filter(isVeryHard).length).toBeGreaterThanOrEqual(22);

  for (const question of questions) {
    expect(validateQuestion(question), `${question.id} schema`).toEqual([]);
    expect(question.difficultyEvidence.length, `${question.id} reasoning evidence`).toBeGreaterThanOrEqual(2);
    expect(Object.keys(question.choices).sort()).toEqual(['A', 'B', 'C', 'D']);

    const wrongChoices = CHOICE_LETTERS.filter((letter) => letter !== question.correctAnswer);
    expect(Object.keys(question.distractorRationales).sort()).toEqual(wrongChoices);
    for (const letter of wrongChoices) {
      expect(question.distractorRationales[letter], `${question.id} ${letter} trap`).toMatch(
        /^\s*trap\s*:\s*\S.{12,}/iu,
      );
    }

    const passageWordCount = question.passage.trim().split(/\s+/u).length;
    expect(passageWordCount, `${question.id} passage word count`).toBeGreaterThanOrEqual(25);
    expect(passageWordCount, `${question.id} passage word count`).toBeLessThanOrEqual(150);
  }

  validateSources(questions);
  const keyCounts = countBy(questions, 'correctAnswer');
  expect(Object.values(keyCounts).sort((left, right) => left - right)).toEqual([13, 13, 14, 14]);
  assertAnswerSequence(questions);

  expect(findNearDuplicates(questions)).toEqual([]);
  expect(
    findSimilarTextPairs(
      questions.map(({ id, passage }) => ({ id, text: passage })),
      DEFAULT_SIMILARITY_THRESHOLD,
    ),
  ).toEqual([]);
}

/** Assert Exam's Math module, domain, format, difficulty, source, and solver contracts. */
export function assertMathSection(
  examId: ExamId,
  module1: readonly Question[],
  module2: readonly Question[],
  registry: ValidatorRegistry,
): void {
  expect(module1).toHaveLength(EXAM_BLUEPRINT.math.modules[1]);
  expect(module2).toHaveLength(EXAM_BLUEPRINT.math.modules[2]);
  const questions = [...module1, ...module2];
  expect(questions.every((question) => question.examId === examId && isMathQuestion(question))).toBe(true);
  const mathQuestions = questions.filter(isMathQuestion);
  expect(countBy(mathQuestions, 'domain')).toEqual({
    algebra: 15,
    'advanced-math': 15,
    'problem-solving-and-data-analysis': 7,
    'geometry-and-trigonometry': 7,
  });
  expect(countBy(mathQuestions, 'format')).toEqual({ mc: 33, spr: 11 });
  expect(countBy(module1.filter(isMathQuestion), 'format')).toEqual({ mc: 17, spr: 5 });
  expect(countBy(module2.filter(isMathQuestion), 'format')).toEqual({ mc: 16, spr: 6 });
  expect(mathQuestions.filter((question) => question.isContextual).length).toBe(14);
  expect(mathQuestions.filter(isVeryHard).length).toBeGreaterThanOrEqual(18);
  expect(mathQuestions.flatMap((question) => verifyMathQuestion(question, registry))).toEqual([]);
  validateSources(mathQuestions);
}
