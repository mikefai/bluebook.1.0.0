import type { AttemptAnswers, ExamId } from '../domain/types';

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

export interface SessionState {
  readonly examId: ExamId;
  readonly mode: SessionMode;
  readonly stage: SessionStage;
  readonly stageStartedAtMs: number;
  readonly deadlineMs: number | null;
  readonly currentQuestionIndex: number;
  readonly answers: AttemptAnswers;
  readonly notes: Readonly<Record<string, string>>;
  readonly highlights: Readonly<Record<string, readonly HighlightRange[]>>;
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

function safeQuestionId(questionId: string): void {
  if (
    typeof questionId !== 'string' ||
    questionId.trim().length === 0 ||
    questionId.length > 200 ||
    UNSAFE_KEYS.has(questionId)
  ) {
    throw new TypeError('questionId must be a safe, nonempty identifier');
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

export function createSession(examId: ExamId, mode: SessionMode, nowMs: number): SessionState {
  if (!isExamId(examId)) throw new RangeError('examId must be one of 11, 12, 13, 14, or 15');
  if (!isMode(mode)) throw new TypeError("mode must be 'timed' or 'practice'");
  assertTimestamp(nowMs, 'nowMs');

  return {
    examId,
    mode,
    stage: 'rw-m1',
    stageStartedAtMs: nowMs,
    deadlineMs: deadlineFor(mode, 'rw-m1', nowMs),
    currentQuestionIndex: 0,
    answers: {},
    notes: {},
    highlights: {},
    flaggedQuestionIds: [],
    submittedStages: [],
  };
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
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
      safeQuestionId(action.questionId);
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
      safeQuestionId(action.questionId);
      if (typeof action.note !== 'string') throw new TypeError('note must be a string');
      const notes = copyRecord(state.notes);
      if (action.note.length === 0) delete notes[action.questionId];
      else notes[action.questionId] = action.note;
      return { ...state, notes };
    }
    case 'SET_HIGHLIGHTS': {
      assertActiveStage(state, action.stage);
      safeQuestionId(action.questionId);
      if (!Array.isArray(action.highlights)) throw new TypeError('highlights must be an array');
      const highlights = action.highlights.map((range) => {
        if (
          !range ||
          !Number.isInteger(range.start) ||
          range.start < 0 ||
          !Number.isInteger(range.end) ||
          range.end < range.start ||
          typeof range.text !== 'string'
        ) {
          throw new TypeError('highlight ranges must have nonnegative integer offsets and text');
        }
        return { start: range.start, end: range.end, text: range.text };
      });
      const byQuestion = copyRecord(state.highlights);
      if (highlights.length === 0) delete byQuestion[action.questionId];
      else byQuestion[action.questionId] = highlights;
      return { ...state, highlights: byQuestion };
    }
    case 'TOGGLE_FLAG': {
      assertActiveStage(state, action.stage);
      safeQuestionId(action.questionId);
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
      assertActionTime(state, action.nowMs);
      if (state.stage !== 'break' || action.stage !== 'break') {
        throw new Error(`Break continuation must target the active stage ${state.stage}`);
      }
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
