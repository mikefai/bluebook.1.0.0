import type {
  AccuracySummary,
  AttemptAnswers,
  AttemptResult,
  ChoiceLetter,
  DomainId,
  ExamId,
} from '../domain/types';
import {
  isValidHighlightRanges,
  parseGauntletQuestionId,
  type ModuleStage,
  type SessionMode,
  type SessionStage,
  type SessionState,
} from '../session/sessionReducer';

export const GAUNTLET_STORAGE_KEY = 'SAT_GAUNTLET_11_15_STATE_V1';
export const MAX_NOTES_AND_HIGHLIGHTS_BYTES = 5 * 1024 * 1024;

export interface CompletedAttempt {
  readonly attemptId: string;
  readonly examId: ExamId;
  readonly mode: SessionMode;
  readonly completedAtMs: number;
  readonly result: AttemptResult;
}

export interface PersistedState {
  readonly version: 1;
  readonly activeSession: SessionState | null;
  readonly completedAttempts: readonly CompletedAttempt[];
}

type UnknownRecord = Record<string, unknown>;

const SESSION_STAGES: readonly SessionStage[] = [
  'rw-m1',
  'rw-m2',
  'break',
  'math-m1',
  'math-m2',
  'complete',
];
const MODULE_STAGES: readonly ModuleStage[] = ['rw-m1', 'rw-m2', 'math-m1', 'math-m2'];
const DOMAINS: readonly DomainId[] = [
  'craft-and-structure',
  'information-and-ideas',
  'expression-of-ideas',
  'standard-english-conventions',
  'algebra',
  'advanced-math',
  'problem-solving-and-data-analysis',
  'geometry-and-trigonometry',
];
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MINUTE_MS = 60_000;
const MODULE_DURATIONS_MS: Readonly<Record<ModuleStage, number>> = {
  'rw-m1': 32 * MINUTE_MS,
  'rw-m2': 32 * MINUTE_MS,
  'math-m1': 35 * MINUTE_MS,
  'math-m2': 35 * MINUTE_MS,
};
const BREAK_DURATION_MS = 10 * MINUTE_MS;
const EXPECTED_SUBMISSIONS: Readonly<Record<SessionStage, readonly ModuleStage[]>> = {
  'rw-m1': [],
  'rw-m2': ['rw-m1'],
  break: ['rw-m1', 'rw-m2'],
  'math-m1': ['rw-m1', 'rw-m2'],
  'math-m2': ['rw-m1', 'rw-m2', 'math-m1'],
  complete: ['rw-m1', 'rw-m2', 'math-m1', 'math-m2'],
};
const READING_WRITING_DOMAINS = new Set<DomainId>([
  'craft-and-structure',
  'information-and-ideas',
  'expression-of-ideas',
  'standard-english-conventions',
]);

function emptyPersistedState(): PersistedState {
  return { version: 1, activeSession: null, completedAttempts: [] };
}

function isExamId(value: unknown): value is ExamId {
  return value === 11 || value === 12 || value === 13 || value === 14 || value === 15;
}

function isMode(value: unknown): value is SessionMode {
  return value === 'timed' || value === 'practice';
}

function isFiniteNonnegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isNonnegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function isSafeIdentifier(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 200 &&
    value.trim().length > 0 &&
    !UNSAFE_KEYS.has(value)
  );
}

/** Accept ordinary data records or null-prototype dictionaries, never custom prototypes/accessors. */
function isSafeRecord(value: unknown): value is UnknownRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;

  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== 'string' || UNSAFE_KEYS.has(key)) return false;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !('value' in descriptor)) return false;
  }
  return true;
}

function hasExactKeys(value: unknown, expected: readonly string[]): value is UnknownRecord {
  if (!isSafeRecord(value)) return false;
  const keys = Object.keys(value);
  return keys.length === expected.length && expected.every((key) => Object.hasOwn(value, key));
}

function isDenseArray(value: unknown): value is unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) return false;
  const ownKeys = Reflect.ownKeys(value);
  if (ownKeys.length !== value.length + 1 || !ownKeys.includes('length')) return false;
  for (let index = 0; index < value.length; index += 1) {
    const key = String(index);
    if (!Object.hasOwn(value, key)) return false;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !('value' in descriptor)) return false;
  }
  return true;
}

function isStringRecord(value: unknown, allowUndefined: true): value is Record<string, string | undefined>;
function isStringRecord(value: unknown, allowUndefined?: false): value is Record<string, string>;
function isStringRecord(
  value: unknown,
  allowUndefined = false,
): value is Record<string, string | undefined> {
  if (!isSafeRecord(value)) return false;
  return Object.entries(value).every(
    ([key, item]) => isSafeIdentifier(key) && (typeof item === 'string' || (allowUndefined && item === undefined)),
  );
}

function isExpectedStage(value: unknown): value is SessionStage {
  return SESSION_STAGES.includes(value as SessionStage);
}

function isExpectedModuleStage(value: unknown): value is ModuleStage {
  return MODULE_STAGES.includes(value as ModuleStage);
}

function isQuestionIdForExam(questionId: string, examId: ExamId): boolean {
  return parseGauntletQuestionId(questionId)?.examId === examId;
}

function isQuestionIdInSessionScope(questionId: string, examId: ExamId, stage: SessionStage): boolean {
  const location = parseGauntletQuestionId(questionId);
  if (!location || location.examId !== examId) return false;
  const questionStageIndex =
    location.section === 'rw'
      ? location.module - 1
      : location.module + 1;
  const activeStageIndex: Readonly<Record<SessionStage, number>> = {
    'rw-m1': 0,
    'rw-m2': 1,
    break: 1,
    'math-m1': 2,
    'math-m2': 3,
    complete: 3,
  };
  return questionStageIndex <= activeStageIndex[stage];
}

function isQuestionAnswerRecord(
  value: unknown,
  examId: ExamId,
  stage: SessionStage,
): value is AttemptAnswers {
  return (
    isStringRecord(value, true) &&
    Object.keys(value).every((questionId) => isQuestionIdInSessionScope(questionId, examId, stage))
  );
}

function isQuestionStringRecord(
  value: unknown,
  examId: ExamId,
  stage: SessionStage,
): value is Record<string, string> {
  return (
    isStringRecord(value) &&
    Object.keys(value).every((questionId) => isQuestionIdInSessionScope(questionId, examId, stage))
  );
}

function isQuestionNumberRecord(
  value: unknown,
  examId: ExamId,
  stage?: SessionStage,
): value is Record<string, number> {
  return (
    isSafeRecord(value) &&
    Object.entries(value).every(
      ([questionId, seconds]) =>
        (stage === undefined
          ? isQuestionIdForExam(questionId, examId)
          : isQuestionIdInSessionScope(questionId, examId, stage)) && isFiniteNonnegative(seconds),
    )
  );
}

function isHighlightsRecord(value: unknown, examId: ExamId, stage: SessionStage): boolean {
  if (!isSafeRecord(value)) return false;
  return Object.entries(value).every(
    ([questionId, ranges]) =>
      isQuestionIdInSessionScope(questionId, examId, stage) && isValidHighlightRanges(ranges),
  );
}

function isFlagList(value: unknown, examId: ExamId, stage: SessionStage): value is string[] {
  if (!isDenseArray(value)) return false;
  const seen = new Set<string>();
  for (const questionId of value) {
    if (
      !isSafeIdentifier(questionId) ||
      !isQuestionIdInSessionScope(questionId, examId, stage) ||
      seen.has(questionId)
    ) {
      return false;
    }
    seen.add(questionId);
  }
  return true;
}

function isEliminatedOptionsRecord(value: unknown, examId: ExamId, stage: SessionStage): boolean {
  if (!isSafeRecord(value)) return false;
  const validChoices: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];
  return Object.entries(value).every(([questionId, choices]) => {
    if (!isQuestionIdInSessionScope(questionId, examId, stage) || !isDenseArray(choices) || choices.length === 0) {
      return false;
    }
    const seen = new Set<string>();
    for (const choice of choices) {
      if (typeof choice !== 'string' || !validChoices.includes(choice as ChoiceLetter) || seen.has(choice)) return false;
      seen.add(choice);
    }
    return true;
  });
}

function expectedDeadline(mode: SessionMode, stage: SessionStage, stageStartedAtMs: number): number | null {
  if (mode === 'practice' || stage === 'complete') return null;
  const duration = stage === 'break' ? BREAK_DURATION_MS : MODULE_DURATIONS_MS[stage];
  const deadline = stageStartedAtMs + duration;
  return Number.isFinite(deadline) ? deadline : null;
}

function isSessionState(value: unknown): value is SessionState {
  if (
    !hasExactKeys(value, [
      'attemptId',
      'revision',
      'examId',
      'mode',
      'stage',
      'stageStartedAtMs',
      'deadlineMs',
      'currentQuestionIndex',
      'answers',
      'notes',
      'highlights',
      'eliminatedOptionsByQuestion',
      'secondsByQuestion',
      'flaggedQuestionIds',
      'submittedStages',
    ])
  ) {
    return false;
  }

  const session = value;
  if (
    !isSafeIdentifier(session.attemptId) ||
    !isNonnegativeInteger(session.revision) ||
    !isExamId(session.examId) ||
    !isMode(session.mode) ||
    !isExpectedStage(session.stage) ||
    !isFiniteNonnegative(session.stageStartedAtMs) ||
    !isNonnegativeInteger(session.currentQuestionIndex)
  ) {
    return false;
  }
  const examId = session.examId;
  if (
    !isQuestionAnswerRecord(session.answers, examId, session.stage) ||
    !isQuestionStringRecord(session.notes, examId, session.stage) ||
    !isHighlightsRecord(session.highlights, examId, session.stage) ||
    !isEliminatedOptionsRecord(session.eliminatedOptionsByQuestion, examId, session.stage) ||
    !isQuestionNumberRecord(session.secondsByQuestion, examId, session.stage) ||
    !isFlagList(session.flaggedQuestionIds, examId, session.stage) ||
    !isDenseArray(session.submittedStages)
  ) {
    return false;
  }

  const submittedStages = session.submittedStages;
  if (!isDenseArray(submittedStages) || !submittedStages.every(isExpectedModuleStage)) return false;
  const expectedSubmissions = EXPECTED_SUBMISSIONS[session.stage];
  if (
    submittedStages.length !== expectedSubmissions.length ||
    !expectedSubmissions.every((stage, index) => submittedStages[index] === stage)
  ) {
    return false;
  }

  if (session.mode === 'practice' || session.stage === 'complete') {
    if (session.deadlineMs !== null) return false;
  } else {
    const expected = expectedDeadline(session.mode, session.stage, session.stageStartedAtMs);
    if (
      expected === null ||
      !isFiniteNonnegative(session.deadlineMs) ||
      session.deadlineMs !== expected
    ) {
      return false;
    }
  }

  const questionCount = session.stage.startsWith('rw-') ? 27 : session.stage.startsWith('math-') ? 22 : 0;
  if (questionCount === 0) return session.currentQuestionIndex === 0;
  return session.currentQuestionIndex < questionCount;
}

/** Strictly validates the exact V1 session shape used in durable attempt snapshots. */
export function isValidSessionSnapshot(value: unknown): value is SessionState {
  return isSessionState(value);
}

function isAccuracySummary(value: unknown): value is AccuracySummary {
  if (!hasExactKeys(value, ['correct', 'total', 'percentage'])) return false;
  const summary = value;
  if (
    !isNonnegativeInteger(summary.correct) ||
    !isNonnegativeInteger(summary.total) ||
    summary.correct > summary.total ||
    !isFiniteNonnegative(summary.percentage) ||
    summary.percentage > 100
  ) {
    return false;
  }
  const expectedPercentage = summary.total === 0 ? 0 : (summary.correct / summary.total) * 100;
  return summary.percentage === expectedPercentage;
}

function isAccuracyRecord(value: unknown, allowedKeys?: readonly string[]): boolean {
  if (!isSafeRecord(value)) return false;
  return Object.entries(value).every(
    ([key, summary]) =>
      isSafeIdentifier(key) && (!allowedKeys || allowedKeys.includes(key)) && isAccuracySummary(summary),
  );
}

interface AccuracyRollup {
  readonly total: number;
  readonly correct: number;
  readonly readingWritingTotal: number;
  readonly readingWritingCorrect: number;
  readonly mathTotal: number;
  readonly mathCorrect: number;
}

function rollupAccuracy(value: unknown, isDomain: boolean): AccuracyRollup | null {
  if (!isSafeRecord(value)) return null;
  let total = 0;
  let correct = 0;
  let readingWritingTotal = 0;
  let readingWritingCorrect = 0;
  let mathTotal = 0;
  let mathCorrect = 0;

  for (const [key, rawSummary] of Object.entries(value)) {
    if (!isAccuracySummary(rawSummary)) return null;
    const summary = rawSummary;
    total += summary.total;
    correct += summary.correct;
    if (isDomain && READING_WRITING_DOMAINS.has(key as DomainId)) {
      readingWritingTotal += summary.total;
      readingWritingCorrect += summary.correct;
    } else if (isDomain) {
      mathTotal += summary.total;
      mathCorrect += summary.correct;
    }
    if (!Number.isSafeInteger(total) || !Number.isSafeInteger(correct) || total > 98) return null;
  }

  return { total, correct, readingWritingTotal, readingWritingCorrect, mathTotal, mathCorrect };
}

interface AnswerRollup {
  readonly nonblank: number;
  readonly readingWriting: number;
  readonly math: number;
}

function rollupAnswers(value: unknown, examId: ExamId): AnswerRollup | null {
  if (
    !isStringRecord(value, true) ||
    !Object.keys(value).every((questionId) => isQuestionIdForExam(questionId, examId))
  ) {
    return null;
  }
  let nonblank = 0;
  let readingWriting = 0;
  let math = 0;
  for (const [questionId, answer] of Object.entries(value)) {
    if (typeof answer !== 'string' || answer.trim().length === 0) continue;
    const location = parseGauntletQuestionId(questionId);
    if (!location) return null;
    nonblank += 1;
    if (location.section === 'rw') readingWriting += 1;
    else math += 1;
  }
  return { nonblank, readingWriting, math };
}

function isPacingConsistent(
  value: unknown,
  examId: ExamId,
  questionTotal: number,
  readingWritingTotal: number,
  mathTotal: number,
): boolean {
  if (!hasExactKeys(value, ['secondsByQuestion', 'totalSeconds', 'averageSeconds'])) return false;
  const pacing = value;
  if (
    !isQuestionNumberRecord(pacing.secondsByQuestion, examId) ||
    !isFiniteNonnegative(pacing.totalSeconds) ||
    !isFiniteNonnegative(pacing.averageSeconds)
  ) {
    return false;
  }

  let totalSeconds = 0;
  let averageSeconds = 0;
  let count = 0;
  let readingWritingCount = 0;
  let mathCount = 0;
  for (const [questionId, seconds] of Object.entries(pacing.secondsByQuestion)) {
    if (count >= questionTotal) return false;
    const location = parseGauntletQuestionId(questionId);
    if (!location) return false;
    if (location.section === 'rw') readingWritingCount += 1;
    else mathCount += 1;
    if (readingWritingCount > readingWritingTotal || mathCount > mathTotal) return false;
    const normalizedSeconds = seconds === 0 ? 0 : seconds;
    count += 1;
    const nextTotal = totalSeconds + normalizedSeconds;
    totalSeconds = Number.isFinite(nextTotal) ? nextTotal : Number.MAX_VALUE;
    averageSeconds += (normalizedSeconds - averageSeconds) / count;
  }
  return pacing.totalSeconds === totalSeconds && pacing.averageSeconds === averageSeconds;
}

function isDistinctQuestionIdUnionWithinSectionTotals(
  answers: unknown,
  secondsByQuestion: unknown,
  examId: ExamId,
  readingWritingTotal: number,
  mathTotal: number,
): boolean {
  if (!isStringRecord(answers, true) || !isQuestionNumberRecord(secondsByQuestion, examId)) return false;
  const readingWritingIds = new Set<string>();
  const mathIds = new Set<string>();
  const addId = (questionId: string): boolean => {
    const location = parseGauntletQuestionId(questionId);
    if (!location || location.examId !== examId) return false;
    (location.section === 'rw' ? readingWritingIds : mathIds).add(questionId);
    return true;
  };

  for (const [questionId, answer] of Object.entries(answers)) {
    if (typeof answer === 'string' && answer.trim().length > 0 && !addId(questionId)) return false;
  }
  for (const questionId of Object.keys(secondsByQuestion)) {
    if (!addId(questionId)) return false;
  }
  return readingWritingIds.size <= readingWritingTotal && mathIds.size <= mathTotal;
}

function isAttemptResult(value: unknown, examId: ExamId): value is AttemptResult {
  if (!hasExactKeys(value, ['answers', 'raw', 'omitted', 'domainAccuracy', 'skillAccuracy', 'pacing'])) {
    return false;
  }
  const result = value;
  if (
    !hasExactKeys(result.raw, ['readingWriting', 'math', 'total']) ||
    !isNonnegativeInteger(result.raw.readingWriting) ||
    result.raw.readingWriting > 54 ||
    !isNonnegativeInteger(result.raw.math) ||
    result.raw.math > 44 ||
    !isNonnegativeInteger(result.raw.total) ||
    result.raw.total !== result.raw.readingWriting + result.raw.math ||
    !isNonnegativeInteger(result.omitted) ||
    result.omitted > 98 ||
    !isAccuracyRecord(result.domainAccuracy, DOMAINS) ||
    !isAccuracyRecord(result.skillAccuracy)
  ) {
    return false;
  }

  const domainTotals = rollupAccuracy(result.domainAccuracy, true);
  const skillTotals = rollupAccuracy(result.skillAccuracy, false);
  const answerTotals = rollupAnswers(result.answers, examId);
  if (!domainTotals || !skillTotals || !answerTotals) return false;

  const questionTotal = domainTotals.total;
  if (
    questionTotal !== skillTotals.total ||
    domainTotals.readingWritingTotal + domainTotals.mathTotal !== questionTotal ||
    domainTotals.readingWritingTotal > 54 ||
    domainTotals.mathTotal > 44 ||
    domainTotals.correct !== result.raw.total ||
    skillTotals.correct !== result.raw.total ||
    domainTotals.readingWritingCorrect !== result.raw.readingWriting ||
    domainTotals.mathCorrect !== result.raw.math ||
    result.omitted !== questionTotal - answerTotals.nonblank ||
    result.raw.total > answerTotals.nonblank ||
    answerTotals.readingWriting > domainTotals.readingWritingTotal ||
    answerTotals.math > domainTotals.mathTotal ||
    result.raw.readingWriting > answerTotals.readingWriting ||
    result.raw.math > answerTotals.math
  ) {
    return false;
  }

  const pacingIsConsistent = isPacingConsistent(
    result.pacing,
    examId,
    questionTotal,
    domainTotals.readingWritingTotal,
    domainTotals.mathTotal,
  );
  if (!pacingIsConsistent || !hasExactKeys(result.pacing, ['secondsByQuestion', 'totalSeconds', 'averageSeconds'])) {
    return false;
  }
  return (
    isDistinctQuestionIdUnionWithinSectionTotals(
      result.answers,
      result.pacing.secondsByQuestion,
      examId,
      domainTotals.readingWritingTotal,
      domainTotals.mathTotal,
    )
  );
}

function isCompletedAttempt(value: unknown): value is CompletedAttempt {
  if (!hasExactKeys(value, ['attemptId', 'examId', 'mode', 'completedAtMs', 'result'])) return false;
  return (
    isSafeIdentifier(value.attemptId) &&
    isExamId(value.examId) &&
    isMode(value.mode) &&
    isFiniteNonnegative(value.completedAtMs) &&
    isAttemptResult(value.result, value.examId)
  );
}

export function isWithinNotesAndHighlightsBudget(
  session: Pick<SessionState, 'notes' | 'highlights'>,
): boolean {
  try {
    const content = JSON.stringify({ notes: session.notes, highlights: session.highlights });
    if (typeof content !== 'string') return false;
    return new TextEncoder().encode(content).byteLength <= MAX_NOTES_AND_HIGHLIGHTS_BYTES;
  } catch {
    return false;
  }
}

function notesAndHighlightsWithinLimit(session: SessionState): boolean {
  return isWithinNotesAndHighlightsBudget(session);
}

function isPersistedState(value: unknown): value is PersistedState {
  if (!hasExactKeys(value, ['version', 'activeSession', 'completedAttempts'])) return false;
  if (value.version !== 1 || !isDenseArray(value.completedAttempts)) return false;
  if (value.activeSession !== null && !isSessionState(value.activeSession)) return false;
  if (!value.completedAttempts.every(isCompletedAttempt)) return false;
  if (value.activeSession !== null && !notesAndHighlightsWithinLimit(value.activeSession)) return false;
  return true;
}

const LEGACY_SESSION_KEYS = [
  'examId',
  'mode',
  'stage',
  'stageStartedAtMs',
  'deadlineMs',
  'currentQuestionIndex',
  'answers',
  'notes',
  'highlights',
  'eliminatedOptionsByQuestion',
  'flaggedQuestionIds',
  'submittedStages',
] as const;

const PREVIOUS_SESSION_KEYS = [
  'examId',
  'mode',
  'stage',
  'stageStartedAtMs',
  'deadlineMs',
  'currentQuestionIndex',
  'answers',
  'notes',
  'highlights',
  'eliminatedOptionsByQuestion',
  'secondsByQuestion',
  'flaggedQuestionIds',
  'submittedStages',
] as const;

const PRE_ELIMINATION_LEGACY_SESSION_KEYS = LEGACY_SESSION_KEYS.filter(
  (key) => key !== 'eliminatedOptionsByQuestion',
);
const PRE_ELIMINATION_PREVIOUS_SESSION_KEYS = PREVIOUS_SESSION_KEYS.filter(
  (key) => key !== 'eliminatedOptionsByQuestion',
);
const PRE_ELIMINATION_CURRENT_SESSION_KEYS = [
  'attemptId',
  'revision',
  'examId',
  'mode',
  'stage',
  'stageStartedAtMs',
  'deadlineMs',
  'currentQuestionIndex',
  'answers',
  'notes',
  'highlights',
  'secondsByQuestion',
  'flaggedQuestionIds',
  'submittedStages',
] as const;

/** Add identity and revision to valid V1 session shapes written before conflict-safe saves. */
function normalizePreviousV1Session(value: unknown): unknown {
  if (!hasExactKeys(value, ['version', 'activeSession', 'completedAttempts'])) return value;
  if (value.version !== 1 || value.activeSession === null) return value;
  const active = value.activeSession;
  const missingTiming = hasExactKeys(active, PRE_ELIMINATION_LEGACY_SESSION_KEYS) || hasExactKeys(active, LEGACY_SESSION_KEYS);
  const missingIdentity = hasExactKeys(active, PRE_ELIMINATION_PREVIOUS_SESSION_KEYS) || hasExactKeys(active, PREVIOUS_SESSION_KEYS);
  const missingEliminations =
    hasExactKeys(active, PRE_ELIMINATION_CURRENT_SESSION_KEYS) || missingTiming || missingIdentity;
  if (!missingTiming && !missingIdentity && !missingEliminations) return value;

  const examId = (active as UnknownRecord).examId;
  const mode = (active as UnknownRecord).mode;
  const stageStartedAtMs = (active as UnknownRecord).stageStartedAtMs;
  if (
    !isExamId(examId) ||
    !isMode(mode) ||
    !isFiniteNonnegative(stageStartedAtMs)
  ) return value;
  const needsIdentity = missingTiming || missingIdentity;
  const attemptId = `legacy-${examId}-${mode}-${stageStartedAtMs.toString(36)}`;

  return {
    version: value.version,
    activeSession: {
      ...(active as UnknownRecord),
      ...(missingTiming ? { secondsByQuestion: {} } : {}),
      ...(missingEliminations ? { eliminatedOptionsByQuestion: {} } : {}),
      ...(needsIdentity ? { attemptId, revision: 0 } : {}),
    },
    completedAttempts: value.completedAttempts,
  };
}

export function loadPersistedState(storage: Storage): PersistedState {
  try {
    const serialized = storage.getItem(GAUNTLET_STORAGE_KEY);
    if (serialized === null) return emptyPersistedState();
    const parsed: unknown = normalizePreviousV1Session(JSON.parse(serialized));
    if (!isPersistedState(parsed)) return emptyPersistedState();
    return parsed;
  } catch {
    return emptyPersistedState();
  }
}

export function savePersistedState(storage: Storage, state: PersistedState): boolean {
  try {
    if (!isPersistedState(state)) return false;
    const serialized = JSON.stringify(state);
    if (typeof serialized !== 'string') return false;
    storage.setItem(GAUNTLET_STORAGE_KEY, serialized);
    return true;
  } catch {
    // A storage failure must not stop the session or alter any other application's key.
    return false;
  }
}
