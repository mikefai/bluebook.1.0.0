import { evaluateSpr } from './evaluateSpr';
import type {
  AccuracySummary,
  AttemptAnswers,
  AttemptResult,
  DomainId,
  Exam,
  Question,
} from './types';

interface AccuracyCounts {
  correct: number;
  total: number;
}

function addAccuracy(
  countsByKey: Map<string, AccuracyCounts>,
  key: string,
  isCorrect: boolean,
): void {
  const counts = countsByKey.get(key) ?? { correct: 0, total: 0 };
  counts.total += 1;
  if (isCorrect) counts.correct += 1;
  countsByKey.set(key, counts);
}

function summarizeAccuracy(counts: AccuracyCounts): AccuracySummary {
  return {
    correct: counts.correct,
    total: counts.total,
    percentage: counts.total === 0 ? 0 : (counts.correct / counts.total) * 100,
  };
}

function responseIsCorrect(question: Question, response: string): boolean {
  if (question.format === 'mc') {
    return response.trim().toUpperCase() === question.correctAnswer;
  }
  return evaluateSpr(response, question.acceptedAnswers).correct;
}

function safePacing(
  exam: Exam,
  submittedSeconds: Readonly<Record<string, number>>,
): AttemptResult['pacing'] {
  const entries: Array<[string, number]> = [];
  let totalSeconds = 0;
  let averageSeconds = 0;

  for (const question of exam.questions) {
    if (
      submittedSeconds == null ||
      !Object.prototype.hasOwnProperty.call(submittedSeconds, question.id)
    ) {
      continue;
    }
    const seconds = submittedSeconds?.[question.id];
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) continue;

    const normalizedSeconds = seconds === 0 ? 0 : seconds;
    entries.push([question.id, normalizedSeconds]);
    const nextTotal = totalSeconds + normalizedSeconds;
    totalSeconds = Number.isFinite(nextTotal) ? nextTotal : Number.MAX_VALUE;
    averageSeconds += (normalizedSeconds - averageSeconds) / entries.length;
  }

  const secondsByQuestion = Object.fromEntries(entries) as Record<string, number>;

  return { secondsByQuestion, totalSeconds, averageSeconds };
}

export function scoreAttempt(
  exam: Exam,
  answers: AttemptAnswers,
  secondsByQuestion: Readonly<Record<string, number>>,
): AttemptResult {
  let readingWritingCorrect = 0;
  let mathCorrect = 0;
  let omitted = 0;
  const domainCounts = new Map<string, AccuracyCounts>();
  const skillCounts = new Map<string, AccuracyCounts>();

  for (const question of exam.questions) {
    const hasOwnAnswer = answers != null && Object.prototype.hasOwnProperty.call(answers, question.id);
    const response = hasOwnAnswer ? answers[question.id] : undefined;
    const hasResponse = typeof response === 'string' && response.trim().length > 0;
    const isCorrect = hasResponse && responseIsCorrect(question, response);

    if (!hasResponse) omitted += 1;
    if (isCorrect) {
      if (question.section === 'reading-writing') readingWritingCorrect += 1;
      else mathCorrect += 1;
    }

    addAccuracy(domainCounts, question.domain, isCorrect);
    addAccuracy(skillCounts, question.skill, isCorrect);
  }

  const domainAccuracy = Object.fromEntries(
    [...domainCounts].map(([domain, counts]) => [domain, summarizeAccuracy(counts)]),
  ) as Readonly<Partial<Record<DomainId, AccuracySummary>>>;
  const skillAccuracy = Object.fromEntries(
    [...skillCounts].map(([skill, counts]) => [skill, summarizeAccuracy(counts)]),
  ) as Readonly<Record<string, AccuracySummary>>;
  const preservedAnswers = Object.freeze(Object.fromEntries(Object.entries(answers ?? {}))) as AttemptAnswers;

  return {
    answers: preservedAnswers,
    raw: {
      readingWriting: readingWritingCorrect,
      math: mathCorrect,
      total: readingWritingCorrect + mathCorrect,
    },
    omitted,
    domainAccuracy,
    skillAccuracy,
    pacing: safePacing(exam, secondsByQuestion),
  };
}
