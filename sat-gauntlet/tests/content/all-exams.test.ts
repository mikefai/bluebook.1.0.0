import { describe, expect, it } from 'vitest';
import { EXAMS } from '../../src/content/exams';
import { MATH_VALIDATORS, verifyMathQuestion } from '../../src/content/math/validatorRegistry';
import { findNearDuplicates } from '../../src/domain/similarity';
import { validateExamSet, validateQuestion } from '../../src/domain/validation';
import type { ChoiceLetter, Exam, MultipleChoiceQuestion, Question } from '../../src/domain/types';
import { createFullAuditReports, findScoreWordingClaims, runAudit } from '../../scripts/audit-content';
import { allMath, allQuestions, allRw, validateSources } from './assertions';

const ANSWER_LETTERS: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];
const CROSS_EXAM_DUPLICATE_THRESHOLD = 0.78;
const SCORE_CLAIM = /\b(?:official(?:ly)?\s+(?:sat\s+)?(?:score|scoring|practice\s+(?:test|exam))|(?:sat|scaled)\s+scores?|score\s+of\s+\d{3,4}|predict(?:s|ed|ing)?\s+(?:your\s+)?(?:sat\s+)?score)\b/iu;
const NUMERIC_SCORE_CONVERSION = /(?=.*\b(?:convert\w*|map\w*|translat\w*|scal\w*)\b)(?=.*\b(?:raw|points?)\b)(?=.*\b(?:score|result|scaled|scale)\b)(?=.*\b\d{3,4}\s*(?:[-–—]|to)\s*\d{3,4}\b)/iu;

function containsScoreClaim(text: string): boolean {
  return SCORE_CLAIM.test(text) || NUMERIC_SCORE_CONVERSION.test(text);
}

function answerDistribution(questions: readonly Question[]): Record<ChoiceLetter, number> {
  const result: Record<ChoiceLetter, number> = { A: 0, B: 0, C: 0, D: 0 };
  for (const question of questions) {
    if (question.format === 'mc') result[question.correctAnswer] += 1;
  }
  return result;
}

function assertNoAnswerPattern(questions: readonly Question[]): void {
  const keys = questions
    .filter((question): question is MultipleChoiceQuestion => question.format === 'mc')
    .map((question) => question.correctAnswer);

  for (let index = 0; index < keys.length; index += 1) {
    let end = index + 1;
    while (end < keys.length && keys[end] === keys[index]) end += 1;
    expect(end - index, `answer key streak at item ${index + 1}`).toBeLessThanOrEqual(2);
    index = end - 1;
  }

  for (let index = 0; index + 7 < keys.length; index += 1) {
    const repeatsFourLetterCycle = [0, 1, 2, 3].every((offset) => keys[index + offset] === keys[index + offset + 4]);
    expect(repeatsFourLetterCycle, `repeated four-letter answer cycle at item ${index + 1}`).toBe(false);
  }
}

function questionCopy(question: Question): string[] {
  const fields = [question.stem, question.solution, question.strategy, ...question.difficultyEvidence];
  if (question.section === 'reading-writing') fields.push(question.passage);
  if (question.format === 'mc') {
    fields.push(...Object.values(question.choices), ...Object.values(question.distractorRationales));
  }
  return fields.filter((value): value is string => typeof value === 'string');
}

function assertBalancedDistribution(exam: Exam): void {
  const counts = Object.values(answerDistribution(exam.questions));
  expect(Math.max(...counts) - Math.min(...counts), `Exam ${exam.id} answer-key balance`).toBeLessThanOrEqual(1);
}

describe('Exams 11–15 aggregate content acceptance', () => {
  it('certifies all 490 questions, validators, quotas, sources, and score wording', () => {
    const exams = [...EXAMS].sort((left, right) => left.id - right.id);
    const questions = allQuestions(exams);
    const readingWriting = allRw(exams);
    const math = allMath(exams);

    expect(exams.map((exam) => exam.id)).toEqual([11, 12, 13, 14, 15]);
    expect(exams).toHaveLength(5);
    expect(questions).toHaveLength(490);
    expect(new Set(questions.map((question) => question.id)).size).toBe(490);
    expect(readingWriting).toHaveLength(270);
    expect(math).toHaveLength(220);
    expect(questions.filter((question) => question.format === 'mc')).toHaveLength(435);
    expect(questions.filter((question) => question.format === 'spr')).toHaveLength(55);

    expect(questions.flatMap(validateQuestion)).toEqual([]);
    expect(validateExamSet(exams).blocking).toEqual([]);

    const mathValidatorResults = math.flatMap((question) => verifyMathQuestion(question, MATH_VALIDATORS));
    expect(math).toHaveLength(220);
    expect(mathValidatorResults).toEqual([]);

    expect(findNearDuplicates(questions, CROSS_EXAM_DUPLICATE_THRESHOLD)).toEqual([]);
    const veryHard = questions.filter((question) => question.difficulty === 'very-hard');
    expect(veryHard.length).toBeGreaterThanOrEqual(200);
    expect(veryHard.every((question) => question.difficultyEvidence.length >= 2)).toBe(true);
    expect(math.filter((question) => question.isContextual)).toHaveLength(70);

    for (const exam of exams) {
      assertBalancedDistribution(exam);
      assertNoAnswerPattern(exam.questions);
    }

    validateSources(questions);
    expect(questions.every((question) => question.source.label.trim().length > 0)).toBe(true);
    expect(questions.every((question) => question.source.kind !== 'public-domain' || (
      question.source.title.trim().length > 0 &&
      question.source.author.trim().length > 0 &&
      Number.isInteger(question.source.publicationYear) &&
      question.source.url.trim().length > 0
    ))).toBe(true);

    const claims = questions.flatMap((question) => questionCopy(question).map((copy) => ({ id: question.id, copy })))
      .filter(({ copy }) => containsScoreClaim(copy));
    expect(claims, 'practice content must not claim official or scaled SAT scores').toEqual([]);

    const auditResult = runAudit(exams);
    const reports = createFullAuditReports(exams, auditResult);
    const report = JSON.parse(reports['reports/content/full-audit.json']!) as {
      status: string;
      totals: Record<string, number>;
      sourceMetadata: { complete: boolean };
      scoreWordingClaims: readonly unknown[];
      examSummaries: readonly { mathValidatorQuestionCount: number; mathValidatorFindings: readonly unknown[] }[];
    };
    expect(report.status).toBe('passed');
    expect(report.totals).toMatchObject({ exams: 5, questions: 490, uniqueQuestionIds: 490, readingWriting: 270, math: 220, multipleChoice: 435, studentProducedResponse: 55, contextualMath: 70, mathValidatorResults: 220, schemaValidatedQuestions: 490, blockingFindings: 0 });
    expect(report.sourceMetadata.complete).toBe(true);
    expect(report.scoreWordingClaims).toEqual([]);
    expect(report.examSummaries).toHaveLength(5);
    expect(report.examSummaries.every((summary) => summary.mathValidatorQuestionCount === 44 && summary.mathValidatorFindings.length === 0)).toBe(true);
    expect(reports['reports/content/full-audit.md']).toContain('Cross-exam near duplicates at 0.78 | 0');

    const titleClaimExam: Exam = {
      ...exams[0]!,
      title: 'This test converts raw points to a 400–1600 result',
    };
    const contentClaimExam: Exam = {
      ...exams[1]!,
      questions: exams[1]!.questions.map((question, index) => index === 0
        ? { ...question, solution: `${question.solution} This test converts raw points to a 200–800 result.` }
        : question),
    };
    const claimExams = [titleClaimExam, contentClaimExam];
    const claimsFound = findScoreWordingClaims(claimExams);
    expect(claimsFound).toEqual(expect.arrayContaining([
      expect.objectContaining({ examId: 11, field: 'exam-title', text: titleClaimExam.title }),
      expect.objectContaining({ examId: 12, field: 'question-content', text: expect.stringContaining('200–800') }),
    ]));
  }, 20_000);
});
