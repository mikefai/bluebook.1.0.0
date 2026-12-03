import type { AttemptAnswers, ChoiceLetter, ExamId, ModuleId } from '../domain/types';

export type SessionStage =
  | 'rw-m1'
  | 'rw-m2'
  | 'break'
  | 'math-m1'
  | 'math-m2'
  | 'complete';

export type SessionMode = 'timed' | 'practice';

export type ModuleStage = Exclude<SessionStage, 'break' | 'complete'>;

export interface HighlightRange {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

export interface GauntletQuestionLocation {
  readonly examId: ExamId;
  readonly section: 'rw' | 'math';
  readonly module: ModuleId;
  readonly questionNumber: number;
}

export interface SessionState {
  /** Stable identity for this attempt across resumes and storage conflict checks. */
  readonly attemptId: string;
  /** Monotonic local revision used to reject stale runner callbacks. */
  readonly revision: number;
  readonly examId: ExamId;
  readonly mode: SessionMode;
  readonly stage: SessionStage;
  readonly stageStartedAtMs: number;
  readonly deadlineMs: number | null;
  readonly currentQuestionIndex: number;
  readonly answers: AttemptAnswers;
  readonly notes: Readonly<Record<string, string>>;
  readonly highlights: Readonly<Record<string, readonly HighlightRange[]>>;
  readonly eliminatedOptionsByQuestion: Readonly<Record<string, readonly ChoiceLetter[]>>;
  readonly secondsByQuestion: Readonly<Record<string, number>>;
  readonly flaggedQuestionIds: readonly string[];
  /** Reading and Writing and Math modules only; the break is never submitted. */
  readonly submittedStages: readonly ModuleStage[];
}

export type SessionAction =
  | { readonly type: 'NAVIGATE'; readonly stage: SessionStage; readonly index: number }
  | {
      readonly type: 'SET_ANSWER';
      readonly stage: SessionStage;
      readonly questionId: string;
      readonly answer: string | undefined;
    }
  | {
      readonly type: 'SET_NOTE';
      readonly stage: SessionStage;
      readonly questionId: string;
      readonly note: string;
    }
  | {
      readonly type: 'SET_HIGHLIGHTS';
      readonly stage: SessionStage;
      readonly questionId: string;
      readonly highlights: readonly HighlightRange[];
    }
  | {
      readonly type: 'TOGGLE_ELIMINATED_OPTION';
      readonly stage: SessionStage;
      readonly questionId: string;
      readonly choice: ChoiceLetter;
    }
  | {
      readonly type: 'ADD_QUESTION_TIME';
      readonly stage: SessionStage;
      readonly questionId: string;
      readonly elapsedSeconds: number;
    }
  | { readonly type: 'TOGGLE_FLAG'; readonly stage: SessionStage; readonly questionId: string }
  | { readonly type: 'SUBMIT_STAGE'; readonly stage: SessionStage; readonly nowMs: number }
  | { readonly type: 'EXPIRE_STAGE'; readonly stage: SessionStage; readonly nowMs: number }
  | { readonly type: 'CONTINUE_BREAK'; readonly stage: 'break'; readonly nowMs: number };

const MINUTE_MS = 60_000;
const STAGE_DURATION_MS: Readonly<Record<ModuleStage, number>> = Object.freeze({
  'rw-m1': 32 * MINUTE_MS,
  'rw-m2': 32 * MINUTE_MS,
  'math-m1': 35 * MINUTE_MS,
  'math-m2': 35 * MINUTE_MS,
});
const BREAK_DURATION_MS = 10 * MINUTE_MS;
const STAGES: readonly SessionStage[] = [
  'rw-m1',
  'rw-m2',
  'break',
  'math-m1',
  'math-m2',
  'complete',
];
const QUESTION_COUNT: Readonly<Partial<Record<SessionStage, number>>> = Object.freeze({
  'rw-m1': 27,
  'rw-m2': 27,
  'math-m1': 22,
  'math-m2': 22,
});
const NEXT_STAGE: Readonly<Partial<Record<SessionStage, SessionStage>>> = Object.freeze({
  'rw-m1': 'rw-m2',
  'rw-m2': 'break',
  break: 'math-m1',
  'math-m1': 'math-m2',
  'math-m2': 'complete',
});
const MODULE_STAGES: readonly ModuleStage[] = ['rw-m1', 'rw-m2', 'math-m1', 'math-m2'];
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function isExamId(value: unknown): value is ExamId {
  return value === 11 || value === 12 || value === 13 || value === 14 || value === 15;
}

function isMode(value: unknown): value is SessionMode {
  return value === 'timed' || value === 'practice';
}

function assertTimestamp(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be a finite, nonnegative timestamp`);
  }
}

function deadlineFor(mode: SessionMode, stage: SessionStage, startedAtMs: number): number | null {
  if (mode === 'practice' || stage === 'complete') return null;
  const durationMs = stage === 'break' ? BREAK_DURATION_MS : STAGE_DURATION_MS[stage];
  const deadlineMs = startedAtMs + durationMs;
  assertTimestamp(deadlineMs, 'deadlineMs');
  return deadlineMs;
}

function isModuleStage(stage: SessionStage): stage is ModuleStage {
  return (MODULE_STAGES as readonly SessionStage[]).includes(stage);
}

export function parseGauntletQuestionId(value: unknown): GauntletQuestionLocation | null {
  if (typeof value !== 'string') return null;
  const match = /^sat(11|12|13|14|15)-(rw|math)-m([12])-(\d{2})$/.exec(value);
  if (!match) return null;

  const examId = Number(match[1]);
  const section = match[2] as GauntletQuestionLocation['section'];
  const module = Number(match[3]) as ModuleId;
  const questionNumber = Number(match[4]);
  const maximum = section === 'rw' ? 27 : 22;
  if (!isExamId(examId) || questionNumber < 1 || questionNumber > maximum) return null;

  return { examId, section, module, questionNumber };
}

function assertQuestionMatchesStage(
  state: SessionState,
  stage: SessionStage,
  questionId: string,
): void {
  const location = parseGauntletQuestionId(questionId);
  const expectedSection = stage.startsWith('rw-') ? 'rw' : stage.startsWith('math-') ? 'math' : null;
  const expectedModule = stage.endsWith('-m1') ? 1 : stage.endsWith('-m2') ? 2 : null;
  if (
    !location ||
    location.examId !== state.examId ||
    location.section !== expectedSection ||
    location.module !== expectedModule
  ) {
    throw new TypeError('questionId must identify a canonical question in this exam and active module');
  }
}

function assertActiveStage(state: SessionState, actionStage: SessionStage): void {
  if (state.submittedStages.includes(actionStage as ModuleStage)) {
    throw new Error(`The submitted module ${actionStage} is locked`);
  }
  if (actionStage !== state.stage) {
    throw new Error(`Action must target the active stage ${state.stage}`);
  }
  if (state.stage === 'break' || state.stage === 'complete') {
    throw new Error(`Stage ${state.stage} does not accept question edits`);
  }
}

function copyRecord<T>(source: Readonly<Record<string, T>>): Record<string, T> {
  const copy: Record<string, T> = {};
  for (const key of Object.keys(source)) {
    if (UNSAFE_KEYS.has(key)) throw new TypeError(`Unsafe record key: ${key}`);
    Object.defineProperty(copy, key, {
      configurable: true,
      enumerable: true,
      writable: true,
      value: source[key],
    });
  }
  return copy;
}

function hasExactPlainDataKeys(value: unknown, expected: readonly string[]): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  const ownKeys = Reflect.ownKeys(value);
  if (
    ownKeys.length !== expected.length ||
    ownKeys.some((key) => typeof key !== 'string' || UNSAFE_KEYS.has(key)) ||
    !expected.every((key) => Object.hasOwn(value, key))
  ) {
    return false;
  }
  return ownKeys.every((key) => {
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return Boolean(descriptor?.enumerable && 'value' in descriptor);
  });
}

function isDenseDataArray(value: unknown): value is readonly unknown[] {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype) return false;
  const ownKeys = Reflect.ownKeys(value);
  if (ownKeys.length !== value.length + 1 || !ownKeys.includes('length')) return false;
  for (let index = 0; index < value.length; index += 1) {
    const key = String(index);
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor?.enumerable || !('value' in descriptor)) return false;
  }
  return true;
}

/** Shared reducer/storage contract for selected passage ranges. */
export function isValidHighlightRanges(value: unknown): value is readonly HighlightRange[] {
  if (!isDenseDataArray(value)) return false;
  return value.every(
    (range) =>
      hasExactPlainDataKeys(range, ['start', 'end', 'text']) &&
      Number.isSafeInteger(range.start) &&
      Number.isSafeInteger(range.end) &&
      (range.start as number) >= 0 &&
      (range.end as number) > (range.start as number) &&
      typeof range.text === 'string' &&
      range.text.trim().length > 0 &&
      (range.end as number) - (range.start as number) === range.text.length,
  );
}

function advance(
  state: SessionState,
  startedAtMs: number,
  submittedStage?: ModuleStage,
): SessionState {
  const nextStage = NEXT_STAGE[state.stage];
  if (!nextStage) return state;

  const submittedStages =
    submittedStage && !state.submittedStages.includes(submittedStage)
      ? [...state.submittedStages, submittedStage]
      : [...state.submittedStages];

  return {
    ...state,
    stage: nextStage,
    stageStartedAtMs: startedAtMs,
    deadlineMs: deadlineFor(state.mode, nextStage, startedAtMs),
    currentQuestionIndex: 0,
    submittedStages,
  };
}

function assertActionTime(state: SessionState, nowMs: number): void {
  assertTimestamp(nowMs, 'nowMs');
  if (nowMs < state.stageStartedAtMs) {
    throw new RangeError('nowMs cannot be earlier than the active stage start');
  }
}

let fallbackAttemptSequence = 0;

function createAttemptId(examId: ExamId, nowMs: number): string {
  const cryptoApi = globalThis.crypto;
  const random = typeof cryptoApi?.randomUUID === 'function'
    ? cryptoApi.randomUUID()
    : `${Math.random().toString(36).slice(2)}-${(++fallbackAttemptSequence).toString(36)}`;
  return `attempt-${examId}-${nowMs.toString(36)}-${random}`;
}

export function createSession(examId: ExamId, mode: SessionMode, nowMs: number): SessionState {
  if (!isExamId(examId)) throw new RangeError('examId must be one of 11, 12, 13, 14, or 15');
  if (!isMode(mode)) throw new TypeError("mode must be 'timed' or 'practice'");
  assertTimestamp(nowMs, 'nowMs');

  return {
    attemptId: createAttemptId(examId, nowMs),
    revision: 0,
    examId,
    mode,
    stage: 'rw-m1',
    stageStartedAtMs: nowMs,
    deadlineMs: deadlineFor(mode, 'rw-m1', nowMs),
    currentQuestionIndex: 0,
    answers: {},
    notes: {},
    highlights: {},
    eliminatedOptionsByQuestion: {},
    secondsByQuestion: {},
    flaggedQuestionIds: [],
    submittedStages: [],
  };
}

function reduceSession(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'NAVIGATE': {
      if (state.submittedStages.includes(action.stage as ModuleStage)) {
        throw new Error(`The submitted module ${action.stage} is locked`);
      }
      if (action.stage !== state.stage) {
        throw new Error(`Navigation must target the active stage ${state.stage}`);
      }
      const questionCount = QUESTION_COUNT[state.stage];
      if (
        questionCount === undefined ||
        !Number.isInteger(action.index) ||
        action.index < 0 ||
        action.index >= questionCount
      ) {
        throw new RangeError('Navigation index must be a valid nonnegative module question index');
      }
      return { ...state, currentQuestionIndex: action.index };
    }
    case 'SET_ANSWER': {
      assertActiveStage(state, action.stage);
      assertQuestionMatchesStage(state, action.stage, action.questionId);
      if (action.answer !== undefined && typeof action.answer !== 'string') {
        throw new TypeError('answer must be a string or undefined');
      }
      const answers = copyRecord(state.answers);
      if (action.answer === undefined || action.answer.trim() === '') delete answers[action.questionId];
      else answers[action.questionId] = action.answer;
      return { ...state, answers };
    }
    case 'SET_NOTE': {
      assertActiveStage(state, action.stage);
      assertQuestionMatchesStage(state, action.stage, action.questionId);
      if (typeof action.note !== 'string') throw new TypeError('note must be a string');
      const notes = copyRecord(state.notes);
      if (action.note.length === 0) delete notes[action.questionId];
      else notes[action.questionId] = action.note;
      return { ...state, notes };
    }
    case 'SET_HIGHLIGHTS': {
      assertActiveStage(state, action.stage);
      assertQuestionMatchesStage(state, action.stage, action.questionId);
      if (!isValidHighlightRanges(action.highlights)) {
        throw new TypeError('highlights must contain dense, exact, nonempty, consistent ranges');
      }
      const highlights = action.highlights.map((range) => ({
        start: range.start,
        end: range.end,
        text: range.text,
      }));
      const byQuestion = copyRecord(state.highlights);
      if (highlights.length === 0) delete byQuestion[action.questionId];
      else byQuestion[action.questionId] = highlights;
      return { ...state, highlights: byQuestion };
    }
    case 'TOGGLE_ELIMINATED_OPTION': {
      assertActiveStage(state, action.stage);
      assertQuestionMatchesStage(state, action.stage, action.questionId);
      if (!['A', 'B', 'C', 'D'].includes(action.choice)) {
        throw new TypeError('choice must be one of A, B, C, or D');
      }
      const byQuestion = copyRecord(state.eliminatedOptionsByQuestion);
      const current = byQuestion[action.questionId] ?? [];
      const next = current.includes(action.choice)
        ? current.filter((choice) => choice !== action.choice)
        : [...current, action.choice];
      if (next.length === 0) delete byQuestion[action.questionId];
      else byQuestion[action.questionId] = next;
      return { ...state, eliminatedOptionsByQuestion: byQuestion };
    }
    case 'ADD_QUESTION_TIME': {
      assertActiveStage(state, action.stage);
      assertQuestionMatchesStage(state, action.stage, action.questionId);
      if (!Number.isFinite(action.elapsedSeconds) || action.elapsedSeconds < 0) {
        throw new RangeError('elapsedSeconds must be finite and nonnegative');
      }
      const previous = Object.hasOwn(state.secondsByQuestion, action.questionId)
        ? state.secondsByQuestion[action.questionId]
        : 0;
      if (!Number.isFinite(previous) || previous < 0) {
        throw new RangeError('Existing per-question elapsed time must be finite and nonnegative');
      }
      const accumulated = previous + action.elapsedSeconds;
      if (!Number.isFinite(accumulated)) {
        throw new RangeError('Accumulated per-question elapsed time overflowed');
      }
      const secondsByQuestion = copyRecord(state.secondsByQuestion);
      secondsByQuestion[action.questionId] = accumulated;
      return { ...state, secondsByQuestion };
    }
    case 'TOGGLE_FLAG': {
      assertActiveStage(state, action.stage);
      assertQuestionMatchesStage(state, action.stage, action.questionId);
      const isFlagged = state.flaggedQuestionIds.includes(action.questionId);
      return {
        ...state,
        flaggedQuestionIds: isFlagged
          ? state.flaggedQuestionIds.filter((questionId) => questionId !== action.questionId)
          : [...state.flaggedQuestionIds, action.questionId],
      };
    }
    case 'SUBMIT_STAGE': {
      assertTimestamp(action.nowMs, 'nowMs');
      if (isModuleStage(action.stage) && state.submittedStages.includes(action.stage)) return state;
      if (action.stage !== state.stage) {
        throw new Error(`Cannot submit ${action.stage}; active stage is ${state.stage}`);
      }
      if (!isModuleStage(state.stage)) {
        throw new Error(`Stage ${state.stage} is not a submit-able module; use break continuation or expiry`);
      }
      if (action.nowMs < state.stageStartedAtMs) {
        throw new RangeError('nowMs cannot be earlier than the active stage start');
      }
      const transitionAt =
        state.mode === 'timed' && state.deadlineMs !== null && action.nowMs >= state.deadlineMs
          ? state.deadlineMs
          : action.nowMs;
      return advance(state, transitionAt, state.stage);
    }
    case 'EXPIRE_STAGE': {
      assertTimestamp(action.nowMs, 'nowMs');
      if (isModuleStage(action.stage) && state.submittedStages.includes(action.stage)) return state;
      const requestedIndex = STAGES.indexOf(action.stage);
      const activeIndex = STAGES.indexOf(state.stage);
      if (action.stage !== state.stage) {
        if (requestedIndex >= 0 && requestedIndex < activeIndex) return state;
        throw new Error(`Expiry must target the active stage ${state.stage}`);
      }
      if (action.nowMs < state.stageStartedAtMs) {
        throw new RangeError('nowMs cannot be earlier than the active stage start');
      }
      if (state.mode !== 'timed' || state.deadlineMs === null || action.nowMs < state.deadlineMs) {
        return state;
      }
      return advance(state, state.deadlineMs, isModuleStage(state.stage) ? state.stage : undefined);
    }
    case 'CONTINUE_BREAK': {
      assertTimestamp(action.nowMs, 'nowMs');
      if (state.stage !== 'break') {
        const breakWasCompleted =
          STAGES.indexOf(state.stage) > STAGES.indexOf('break') &&
          state.submittedStages.includes('rw-m1') &&
          state.submittedStages.includes('rw-m2');
        if (breakWasCompleted) return state;
        throw new Error(`Break continuation must target the active stage ${state.stage}`);
      }
      assertActionTime(state, action.nowMs);
      if (state.mode === 'timed') {
        if (state.deadlineMs === null || action.nowMs < state.deadlineMs) {
          throw new Error('The timed break cannot continue before its deadline');
        }
        return advance(state, state.deadlineMs);
      }
      return advance(state, action.nowMs);
    }
  }
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  const next = reduceSession(state, action);
  return next === state ? state : { ...next, revision: state.revision + 1 };
}
