import type {
  AccuracySummary,
  AttemptAnswers,
  AttemptResult,
  DomainId,
  ExamId,
} from '../domain/types';
import type { ModuleStage, SessionMode, SessionStage, SessionState } from '../session/sessionReducer';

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

function isHighlightRanges(value: unknown): boolean {
  if (!isDenseArray(value)) return false;
  return value.every(
    (range) =>
      hasExactKeys(range, ['start', 'end', 'text']) &&
      isNonnegativeInteger(range.start) &&
      isNonnegativeInteger(range.end) &&
      range.end >= range.start &&
      typeof range.text === 'string',
  );
}

function isHighlightsRecord(value: unknown): boolean {
  if (!isSafeRecord(value)) return false;
  return Object.entries(value).every(
    ([questionId, ranges]) => isSafeIdentifier(questionId) && isHighlightRanges(ranges),
  );
}

function isFlagList(value: unknown): value is string[] {
  if (!isDenseArray(value)) return false;
  const seen = new Set<string>();
  for (const questionId of value) {
    if (!isSafeIdentifier(questionId) || seen.has(questionId)) return false;
    seen.add(questionId);
  }
  return true;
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
      'examId',
      'mode',
      'stage',
      'stageStartedAtMs',
      'deadlineMs',
      'currentQuestionIndex',
      'answers',
      'notes',
      'highlights',
      'flaggedQuestionIds',
      'submittedStages',
    ])
  ) {
    return false;
  }

  const session = value;
  if (
    !isExamId(session.examId) ||
    !isMode(session.mode) ||
    !isExpectedStage(session.stage) ||
    !isFiniteNonnegative(session.stageStartedAtMs) ||
    !isNonnegativeInteger(session.currentQuestionIndex) ||
    !isStringRecord(session.answers, true) ||
    !isStringRecord(session.notes) ||
    !isHighlightsRecord(session.highlights) ||
    !isFlagList(session.flaggedQuestionIds) ||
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

function isAttemptResult(value: unknown): value is AttemptResult {
  if (!hasExactKeys(value, ['answers', 'raw', 'omitted', 'domainAccuracy', 'skillAccuracy', 'pacing'])) {
    return false;
  }
  const result = value;
  if (
    !isStringRecord(result.answers, true) ||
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

  if (!hasExactKeys(result.pacing, ['secondsByQuestion', 'totalSeconds', 'averageSeconds'])) return false;
  const pacing = result.pacing;
  if (
    !isSafeRecord(pacing.secondsByQuestion) ||
    !Object.entries(pacing.secondsByQuestion).every(
      ([questionId, seconds]) => isSafeIdentifier(questionId) && isFiniteNonnegative(seconds),
    ) ||
    !isFiniteNonnegative(pacing.totalSeconds) ||
    !isFiniteNonnegative(pacing.averageSeconds)
  ) {
    return false;
  }
  return true;
}

function isCompletedAttempt(value: unknown): value is CompletedAttempt {
  if (!hasExactKeys(value, ['attemptId', 'examId', 'mode', 'completedAtMs', 'result'])) return false;
  return (
    isSafeIdentifier(value.attemptId) &&
    isExamId(value.examId) &&
    isMode(value.mode) &&
    isFiniteNonnegative(value.completedAtMs) &&
    isAttemptResult(value.result)
  );
}

function notesAndHighlightsWithinLimit(session: SessionState): boolean {
  try {
    const content = JSON.stringify({ notes: session.notes, highlights: session.highlights });
    if (typeof content !== 'string') return false;
    return new TextEncoder().encode(content).byteLength <= MAX_NOTES_AND_HIGHLIGHTS_BYTES;
  } catch {
    return false;
  }
}

function isPersistedState(value: unknown): value is PersistedState {
  if (!hasExactKeys(value, ['version', 'activeSession', 'completedAttempts'])) return false;
  if (value.version !== 1 || !isDenseArray(value.completedAttempts)) return false;
  if (value.activeSession !== null && !isSessionState(value.activeSession)) return false;
  if (!value.completedAttempts.every(isCompletedAttempt)) return false;
  if (value.activeSession !== null && !notesAndHighlightsWithinLimit(value.activeSession)) return false;
  return true;
}

export function loadPersistedState(storage: Storage): PersistedState {
  try {
    const serialized = storage.getItem(GAUNTLET_STORAGE_KEY);
    if (serialized === null) return emptyPersistedState();
    const parsed: unknown = JSON.parse(serialized);
    if (!isPersistedState(parsed)) return emptyPersistedState();
    return parsed;
  } catch {
    return emptyPersistedState();
  }
}

export function savePersistedState(storage: Storage, state: PersistedState): void {
  try {
    if (!isPersistedState(state)) return;
    const serialized = JSON.stringify(state);
    if (typeof serialized !== 'string') return;
    storage.setItem(GAUNTLET_STORAGE_KEY, serialized);
  } catch {
    // A storage failure must not stop the session or alter any other application's key.
  }
}
