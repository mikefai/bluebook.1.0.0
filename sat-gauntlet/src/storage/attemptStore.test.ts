import { describe, expect, it } from 'vitest';
import { scoreAttempt } from '../domain/scoreAttempt';
import { createSession } from '../session/sessionReducer';
import { validExam } from '../test/fixtures';
import {
  isWithinNotesAndHighlightsBudget,
  loadPersistedState,
  MAX_NOTES_AND_HIGHLIGHTS_BYTES,
  savePersistedState,
  type CompletedAttempt,
  type PersistedState,
} from './attemptStore';

const STORAGE_KEY = 'SAT_GAUNTLET_11_15_STATE_V1';
const CURRENT_APP_KEY = 'DIGITAL_SAT_APP_STATE_V1';
const CURRENT_APP_SENTINEL = 'CURRENT_APP_SENTINEL';
const NOTES_LIMIT_BYTES = 5 * 1024 * 1024;
const EMPTY_PERSISTED_STATE = {
  version: 1,
  activeSession: null,
  completedAttempts: [],
};

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();
  readonly touchedKeys: string[] = [];
  readonly throwOnGet = new Set<string>();
  readonly throwOnSet = new Set<string>();
  readonly throwOnRemove = new Set<string>();

  get length(): number {
    return this.values.size;
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null;
  }

  getItem(key: string): string | null {
    this.touchedKeys.push(key);
    if (this.throwOnGet.has(key)) throw new Error(`blocked getItem for ${key}`);
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.touchedKeys.push(key);
    if (this.throwOnSet.has(key)) throw new Error(`blocked setItem for ${key}`);
    this.values.set(key, String(value));
  }

  removeItem(key: string): void {
    this.touchedKeys.push(key);
    if (this.throwOnRemove.has(key)) throw new Error(`blocked removeItem for ${key}`);
    this.values.delete(key);
  }

  clear(): void {
    this.values.clear();
  }

  seed(key: string, value: string): void {
    this.values.set(key, value);
  }

  peek(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  resetTouchedKeys(): void {
    this.touchedKeys.length = 0;
  }
}

function completedAttempt(): CompletedAttempt {
  return {
    attemptId: 'attempt-11-001',
    examId: 11,
    mode: 'practice',
    completedAtMs: 9_000,
    result: {
      answers: { 'sat11-rw-m1-01': 'B' },
      raw: { readingWriting: 1, math: 0, total: 1 },
      omitted: 0,
      domainAccuracy: { 'craft-and-structure': { correct: 1, total: 1, percentage: 100 } },
      skillAccuracy: { inference: { correct: 1, total: 1, percentage: 100 } },
      pacing: {
        secondsByQuestion: { 'sat11-rw-m1-01': 30 },
        totalSeconds: 30,
        averageSeconds: 30,
      },
    },
  };
}

function persistedState(): PersistedState {
  const session = createSession(11, 'timed', 1_000);
  return {
    version: 1,
    activeSession: {
      ...session,
      answers: { 'sat11-rw-m1-01': 'B' },
      notes: { 'sat11-rw-m1-01': 'Recheck the evidence.' },
      highlights: {
        'sat11-rw-m1-01': [{ start: 4, end: 16, text: 'the evidence' }],
      },
      eliminatedOptionsByQuestion: { 'sat11-rw-m1-01': ['B'] },
      flaggedQuestionIds: ['sat11-rw-m1-01'],
    },
    completedAttempts: [completedAttempt()],
  };
}

function storageWithPayload(payload: string): MemoryStorage {
  const storage = new MemoryStorage();
  storage.seed(CURRENT_APP_KEY, CURRENT_APP_SENTINEL);
  storage.seed(STORAGE_KEY, payload);
  storage.resetTouchedKeys();
  return storage;
}

function expectSafeFallback(storage: MemoryStorage): void {
  expect(loadPersistedState(storage)).toEqual(EMPTY_PERSISTED_STATE);
  expect(storage.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
  expect(storage.touchedKeys).not.toContain(CURRENT_APP_KEY);
}

describe('attemptStore', () => {
  it('measures notes and highlights together by UTF-8 bytes at the exact storage limit', () => {
    const questionId = 'sat11-rw-m1-01';
    const highlights = {
      [questionId]: [{ start: 0, end: 1, text: 'x' }],
    };
    const emptyNoteBytes = new TextEncoder().encode(JSON.stringify({
      notes: { [questionId]: '' },
      highlights,
    })).byteLength;
    const exactLimitNote = 'x'.repeat(MAX_NOTES_AND_HIGHLIGHTS_BYTES - emptyNoteBytes);

    expect(isWithinNotesAndHighlightsBudget({
      notes: { [questionId]: exactLimitNote },
      highlights,
    })).toBe(true);
    expect(isWithinNotesAndHighlightsBudget({
      notes: { [questionId]: `${exactLimitNote}é` },
      highlights,
    })).toBe(false);
  });

  it('reports whether persisted state was written successfully', () => {
    const state = persistedState();
    const successfulStorage = new MemoryStorage();
    const failedStorage = new MemoryStorage();
    failedStorage.throwOnSet.add(STORAGE_KEY);

    expect(savePersistedState(successfulStorage, state)).toBe(true);
    expect(savePersistedState(failedStorage, state)).toBe(false);
  });

  it('serializes the active attempt and completed history under only the versioned Gauntlet key', () => {
    const storage = new MemoryStorage();
    storage.seed(CURRENT_APP_KEY, CURRENT_APP_SENTINEL);
    const state = persistedState();

    savePersistedState(storage, state);

    expect(storage.touchedKeys).toEqual([STORAGE_KEY]);
    expect(storage.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
    const saved = JSON.parse(storage.peek(STORAGE_KEY) ?? 'null');
    expect(saved).toEqual(state);
    expect(saved.activeSession.completedAttempts).toBeUndefined();
    expect(saved.completedAttempts).toEqual([completedAttempt()]);
  });

  it('reloads answers, notes, highlights, flags, sparse answer maps, history, and the original deadline', () => {
    const state = persistedState();
    const storage = storageWithPayload(JSON.stringify(state));

    const loaded = loadPersistedState(storage);

    expect(loaded).toEqual(state);
    if (loaded.activeSession === null) throw new Error('Expected an active session after reload');
    const activeSession = loaded.activeSession;
    expect(activeSession.answers).toEqual({ 'sat11-rw-m1-01': 'B' });
    expect(Object.hasOwn(activeSession.answers, 'sat11-rw-m1-02')).toBe(false);
    expect(activeSession.notes).toEqual({ 'sat11-rw-m1-01': 'Recheck the evidence.' });
    expect(activeSession.highlights).toEqual({
      'sat11-rw-m1-01': [{ start: 4, end: 16, text: 'the evidence' }],
    });
    expect(activeSession.eliminatedOptionsByQuestion).toEqual({ 'sat11-rw-m1-01': ['B'] });
    expect(activeSession.flaggedQuestionIds).toEqual(['sat11-rw-m1-01']);
    expect(loaded.completedAttempts).toEqual([completedAttempt()]);
    expect(activeSession.deadlineMs).toBe(1_921_000);
    if (activeSession.deadlineMs === null) throw new Error('Expected a timed deadline after reload');
    expect(Math.ceil((activeSession.deadlineMs - 601_000) / 1_000)).toBe(1_320);
    expect(storage.touchedKeys).toEqual([STORAGE_KEY]);
    expect(storage.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
  });

  it('round-trips canonical per-question elapsed seconds without resetting them on reload', () => {
    const state = persistedState();
    const activeSession = state.activeSession;
    if (activeSession === null) throw new Error('Expected fixture active session');
    const timedState: PersistedState = {
      ...state,
      activeSession: {
        ...activeSession,
        secondsByQuestion: { 'sat11-rw-m1-01': 63.25 },
      },
    };
    const storage = new MemoryStorage();
    storage.seed(CURRENT_APP_KEY, CURRENT_APP_SENTINEL);
    savePersistedState(storage, timedState);

    const loaded = loadPersistedState(storage);

    expect(loaded.activeSession?.secondsByQuestion).toEqual({ 'sat11-rw-m1-01': 63.25 });
    expect(loaded.activeSession?.deadlineMs).toBe(1_921_000);
    expect(storage.touchedKeys).toEqual([STORAGE_KEY, STORAGE_KEY]);
    expect(storage.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
  });

  it('rejects session question maps whose canonical IDs do not belong to the saved exam', () => {
    const state = persistedState();
    const activeSession = state.activeSession;
    if (activeSession === null) throw new Error('Expected fixture active session');

    for (const questionId of ['sat12-rw-m1-01', 'sat11-rw-m2-01', 'sat11-rw-m1-28', 'SAT11-rw-m1-01']) {
      const invalidState = {
        ...state,
        activeSession: {
          ...activeSession,
          answers: { [questionId]: 'A' },
        },
      };
      expectSafeFallback(storageWithPayload(JSON.stringify(invalidState)));
    }
  });

  it('normalizes a valid legacy V1 session missing timing and attempt identity', () => {
    const currentState = persistedState();
    const activeSession = currentState.activeSession;
    if (activeSession === null) throw new Error('Expected fixture active session');
    const legacySession = Object.fromEntries(
      Object.entries(activeSession).filter(([key]) => !['secondsByQuestion', 'attemptId', 'revision', 'eliminatedOptionsByQuestion'].includes(key)),
    );
    const legacyState = { ...currentState, activeSession: legacySession };
    const legacyBytes = JSON.stringify(legacyState);
    const storage = storageWithPayload(legacyBytes);

    const loaded = loadPersistedState(storage);

    expect(loaded).toEqual({
      ...currentState,
      activeSession: {
        ...activeSession,
        attemptId: `legacy-11-timed-${activeSession.stageStartedAtMs.toString(36)}`,
        revision: 0,
        secondsByQuestion: {},
        eliminatedOptionsByQuestion: {},
      },
    });
    expect(loaded.activeSession?.deadlineMs).toBe(1_921_000);
    expect(loaded.activeSession?.answers).toEqual({ 'sat11-rw-m1-01': 'B' });
    expect(loaded.activeSession?.notes).toEqual({ 'sat11-rw-m1-01': 'Recheck the evidence.' });
    expect(loaded.activeSession?.highlights).toEqual({
      'sat11-rw-m1-01': [{ start: 4, end: 16, text: 'the evidence' }],
    });
    expect(loaded.completedAttempts).toEqual([completedAttempt()]);
    expect(storage.peek(STORAGE_KEY)).toBe(legacyBytes);

    const invalidExtra = {
      ...legacyState,
      activeSession: { ...legacySession, unexpected: true },
    };
    expectSafeFallback(storageWithPayload(JSON.stringify(invalidExtra)));
    const invalidMissingOther = {
      ...legacyState,
      activeSession: Object.fromEntries(
        Object.entries(legacySession).filter(([key]) => key !== 'notes'),
      ),
    };
    expectSafeFallback(storageWithPayload(JSON.stringify(invalidMissingOther)));
    const invalidUnsafeKey = {
      ...legacyState,
      activeSession: Object.fromEntries([...Object.entries(legacySession), ['__proto__', true]]),
    };
    expectSafeFallback(storageWithPayload(JSON.stringify(invalidUnsafeKey)));
  });

  it('assigns stable attempt identity when migrating the previous timed V1 session shape', () => {
    const currentState = persistedState();
    const activeSession = currentState.activeSession;
    if (activeSession === null) throw new Error('Expected fixture active session');
    const previousSession = Object.fromEntries(
      Object.entries(activeSession).filter(([key]) => !['attemptId', 'revision', 'eliminatedOptionsByQuestion'].includes(key)),
    );
    const storage = storageWithPayload(JSON.stringify({ ...currentState, activeSession: previousSession }));

    const firstLoad = loadPersistedState(storage);
    const secondLoad = loadPersistedState(storage);

    expect(firstLoad.activeSession?.attemptId).toBe(`legacy-11-timed-${activeSession.stageStartedAtMs.toString(36)}`);
    expect(firstLoad.activeSession?.revision).toBe(0);
    expect(secondLoad).toEqual(firstLoad);
  });

  it('adds empty eliminated-choice state when migrating the previous current V1 session shape', () => {
    const currentState = persistedState();
    const activeSession = currentState.activeSession;
    if (activeSession === null) throw new Error('Expected fixture active session');
    const previousCurrentSession = Object.fromEntries(
      Object.entries(activeSession).filter(([key]) => key !== 'eliminatedOptionsByQuestion'),
    );
    const storage = storageWithPayload(JSON.stringify({ ...currentState, activeSession: previousCurrentSession }));

    const loaded = loadPersistedState(storage);

    expect(loaded.activeSession?.eliminatedOptionsByQuestion).toEqual({});
    expect(loaded.activeSession?.answers).toEqual(activeSession.answers);
  });

  it('falls back for corrupt JSON and non-object top-level values without touching the current app key', () => {
    const invalidValues = ['{not-json', 'null', '[]', '0', 'true', '"state"'];

    for (const invalidValue of invalidValues) {
      expectSafeFallback(storageWithPayload(invalidValue));
    }
  });

  it.each([
    ['wrong schema version', (state: any) => ({ ...state, version: 2 })],
    [
      'unknown exam ID',
      (state: any) => ({
        ...state,
        activeSession: { ...state.activeSession, examId: 99 },
      }),
    ],
    [
      'deadline before stage start',
      (state: any) => ({
        ...state,
        activeSession: { ...state.activeSession, deadlineMs: 999 },
      }),
    ],
    [
      'invalid stage',
      (state: any) => ({
        ...state,
        activeSession: { ...state.activeSession, stage: 'teleport' },
      }),
    ],
    [
      'invalid mode',
      (state: any) => ({
        ...state,
        activeSession: { ...state.activeSession, mode: 'fast' },
      }),
    ],
    [
      'invalid attempt identity',
      (state: any) => ({
        ...state,
        activeSession: { ...state.activeSession, attemptId: '__proto__' },
      }),
    ],
    [
      'invalid attempt revision',
      (state: any) => ({
        ...state,
        activeSession: { ...state.activeSession, revision: -1 },
      }),
    ],
    [
      'missing timed deadline',
      (state: any) => ({
        ...state,
        activeSession: { ...state.activeSession, deadlineMs: null },
      }),
    ],
    [
      'non-numeric deadline',
      (state: any) => ({
        ...state,
        activeSession: { ...state.activeSession, deadlineMs: 'tomorrow' },
      }),
    ],
    [
      'deadline on a practice session',
      (state: any) => ({
        ...state,
        activeSession: {
          ...state.activeSession,
          mode: 'practice',
          deadlineMs: 1_921_000,
        },
      }),
    ],
    [
      'invalid eliminated choice',
      (state: any) => ({
        ...state,
        activeSession: { ...state.activeSession, eliminatedOptionsByQuestion: { 'sat11-rw-m1-01': ['E'] } },
      }),
    ],
    [
      'eliminated choice outside the active session scope',
      (state: any) => ({
        ...state,
        activeSession: { ...state.activeSession, eliminatedOptionsByQuestion: { 'sat11-rw-m2-01': ['A'] } },
      }),
    ],
  ])('falls back safely for %s', (_label, mutate) => {
    const invalidState = mutate(persistedState());
    expectSafeFallback(storageWithPayload(JSON.stringify(invalidState)));
  });

  it.each(['notes', 'highlights'] as const)(
    'falls back when persisted %s exceed the 5 MiB limit',
    (field) => {
      const state = persistedState();
      const activeSession = state.activeSession;
      if (activeSession === null) throw new Error('Expected fixture active session');
      const tooLarge = 'x'.repeat(NOTES_LIMIT_BYTES + 1);
      if (field === 'notes') {
        const oversizedState: PersistedState = {
          ...state,
          activeSession: {
            ...activeSession,
          notes: { 'sat11-rw-m1-01': tooLarge },
          },
        };
        expectSafeFallback(storageWithPayload(JSON.stringify(oversizedState)));
      } else {
        const oversizedState: PersistedState = {
          ...state,
          activeSession: {
            ...activeSession,
          highlights: {
            'sat11-rw-m1-01': [{ start: 0, end: tooLarge.length, text: tooLarge }],
          },
          },
        };
        expectSafeFallback(storageWithPayload(JSON.stringify(oversizedState)));
      }
    },
  );

  it('counts notes and highlights together against the 5 MiB limit', () => {
    const state = persistedState();
    const activeSession = state.activeSession;
    if (activeSession === null) throw new Error('Expected fixture active session');
    const fieldSize = 3 * 1024 * 1024;
    const oversizedState: PersistedState = {
      ...state,
      activeSession: {
        ...activeSession,
        notes: { 'sat11-rw-m1-01': 'n'.repeat(fieldSize) },
        highlights: {
          'sat11-rw-m1-01': [{ start: 0, end: fieldSize, text: 'h'.repeat(fieldSize) }],
        },
      },
    };

    expectSafeFallback(storageWithPayload(JSON.stringify(oversizedState)));
  });

  it('rejects impossible completed results on load and preserves previous bytes on save', () => {
    const state = persistedState();
    const priorBytes = JSON.stringify(state);
    const impossibleState = {
      ...state,
      completedAttempts: [
        {
          ...completedAttempt(),
          result: {
            answers: {},
            raw: { readingWriting: 54, math: 44, total: 98 },
            omitted: 98,
            domainAccuracy: {},
            skillAccuracy: {},
            pacing: { secondsByQuestion: {}, totalSeconds: 300, averageSeconds: 0 },
          },
        },
      ],
    };
    const storage = new MemoryStorage();
    storage.seed(CURRENT_APP_KEY, CURRENT_APP_SENTINEL);
    storage.seed(STORAGE_KEY, priorBytes);

    expectSafeFallback(storageWithPayload(JSON.stringify(impossibleState)));
    expect(() => savePersistedState(storage, impossibleState as unknown as PersistedState)).not.toThrow();
    expect(storage.peek(STORAGE_KEY)).toBe(priorBytes);
    expect(storage.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
  });

  it('checks completed-result relations while retaining valid small-exam summaries', () => {
    const state = persistedState();
    const omittedOneQuestionResult = {
      answers: {},
      raw: { readingWriting: 0, math: 0, total: 0 },
      omitted: 1,
      domainAccuracy: { 'craft-and-structure': { correct: 0, total: 1, percentage: 0 } },
      skillAccuracy: { inference: { correct: 0, total: 1, percentage: 0 } },
      pacing: { secondsByQuestion: {}, totalSeconds: 0, averageSeconds: 0 },
    };
    const smallValidState = {
      ...state,
      completedAttempts: [{ ...completedAttempt(), result: omittedOneQuestionResult }],
    };
    expect(loadPersistedState(storageWithPayload(JSON.stringify(smallValidState)))).toEqual(smallValidState);

    const impossibleResults = [
      {
        ...omittedOneQuestionResult,
        raw: { readingWriting: 0, math: 0, total: 1 },
      },
      {
        ...omittedOneQuestionResult,
        skillAccuracy: {},
      },
      {
        ...omittedOneQuestionResult,
        domainAccuracy: { 'craft-and-structure': { correct: 1, total: 1, percentage: 100 } },
      },
      {
        ...omittedOneQuestionResult,
        omitted: 0,
      },
      {
        ...omittedOneQuestionResult,
        raw: { readingWriting: 1, math: 0, total: 1 },
        domainAccuracy: { 'craft-and-structure': { correct: 1, total: 1, percentage: 100 } },
        skillAccuracy: { inference: { correct: 1, total: 1, percentage: 100 } },
      },
      {
        ...omittedOneQuestionResult,
        pacing: { secondsByQuestion: {}, totalSeconds: 30, averageSeconds: 0 },
      },
    ];

    for (const result of impossibleResults) {
      const invalidState = {
        ...state,
        completedAttempts: [{ ...completedAttempt(), result }],
      };
      const previousBytes = JSON.stringify(smallValidState);
      const storage = new MemoryStorage();
      storage.seed(STORAGE_KEY, previousBytes);
      storage.seed(CURRENT_APP_KEY, CURRENT_APP_SENTINEL);

      expectSafeFallback(storageWithPayload(JSON.stringify(invalidState)));
      expect(() => savePersistedState(storage, invalidState as unknown as PersistedState)).not.toThrow();
      expect(storage.peek(STORAGE_KEY)).toBe(previousBytes);
      expect(storage.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
    }
  });

  it('rejects answers and timing IDs from an unrepresented section without replacing saved bytes', () => {
    const state = persistedState();
    const impossibleState = {
      ...state,
      completedAttempts: [
        {
          ...completedAttempt(),
          result: {
            answers: { 'sat11-math-m1-01': 'D' },
            raw: { readingWriting: 0, math: 0, total: 0 },
            omitted: 0,
            domainAccuracy: { 'craft-and-structure': { correct: 0, total: 1, percentage: 0 } },
            skillAccuracy: { inference: { correct: 0, total: 1, percentage: 0 } },
            pacing: {
              secondsByQuestion: { 'sat11-math-m1-01': 12 },
              totalSeconds: 12,
              averageSeconds: 12,
            },
          },
        },
      ],
    };
    const previousBytes = JSON.stringify(state);
    const storage = new MemoryStorage();
    storage.seed(STORAGE_KEY, previousBytes);
    storage.seed(CURRENT_APP_KEY, CURRENT_APP_SENTINEL);

    expectSafeFallback(storageWithPayload(JSON.stringify(impossibleState)));
    expect(() => savePersistedState(storage, impossibleState as unknown as PersistedState)).not.toThrow();
    expect(storage.peek(STORAGE_KEY)).toBe(previousBytes);
    expect(storage.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
  });

  it('rejects distinct answer and timing IDs that exceed a represented section total', () => {
    const state = persistedState();
    const previousBytes = JSON.stringify(state);
    const cases = [
      { section: 'rw', domain: 'craft-and-structure', skill: 'inference', answer: 'B' },
      { section: 'math', domain: 'algebra', skill: 'algebra', answer: 'D' },
    ] as const;

    for (const item of cases) {
      const answeredId = `sat11-${item.section}-m1-01`;
      const timedId = `sat11-${item.section}-m1-02`;
      const sharedResult = {
        answers: { [answeredId]: item.answer },
        raw: { readingWriting: 0, math: 0, total: 0 },
        omitted: 0,
        domainAccuracy: { [item.domain]: { correct: 0, total: 1, percentage: 0 } },
        skillAccuracy: { [item.skill]: { correct: 0, total: 1, percentage: 0 } },
        pacing: {
          secondsByQuestion: { [answeredId]: 12 },
          totalSeconds: 12,
          averageSeconds: 12,
        },
      };
      const validSharedIdState = {
        ...state,
        completedAttempts: [{ ...completedAttempt(), result: sharedResult }],
      };
      expect(loadPersistedState(storageWithPayload(JSON.stringify(validSharedIdState)))).toEqual(
        validSharedIdState,
      );

      const impossibleState = {
        ...state,
        completedAttempts: [
          {
            ...completedAttempt(),
            result: {
              ...sharedResult,
              pacing: {
                secondsByQuestion: { [timedId]: 12 },
                totalSeconds: 12,
                averageSeconds: 12,
              },
            },
          },
        ],
      };
      const storage = new MemoryStorage();
      storage.seed(STORAGE_KEY, previousBytes);
      storage.seed(CURRENT_APP_KEY, CURRENT_APP_SENTINEL);

      expectSafeFallback(storageWithPayload(JSON.stringify(impossibleState)));
      expect(() => savePersistedState(storage, impossibleState as unknown as PersistedState)).not.toThrow();
      expect(storage.peek(STORAGE_KEY)).toBe(previousBytes);
      expect(storage.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
    }
  });

  it('rejects section summaries beyond SAT section capacities but preserves full valid scoreAttempt histories', () => {
    const state = persistedState();
    const tooManyMathQuestions = {
      ...state,
      completedAttempts: [
        {
          ...completedAttempt(),
          result: {
            answers: {},
            raw: { readingWriting: 0, math: 0, total: 0 },
            omitted: 98,
            domainAccuracy: { algebra: { correct: 0, total: 98, percentage: 0 } },
            skillAccuracy: { algebra: { correct: 0, total: 98, percentage: 0 } },
            pacing: { secondsByQuestion: {}, totalSeconds: 0, averageSeconds: 0 },
          },
        },
      ],
    };
    const previousBytes = JSON.stringify(state);
    const storage = new MemoryStorage();
    storage.seed(STORAGE_KEY, previousBytes);

    expectSafeFallback(storageWithPayload(JSON.stringify(tooManyMathQuestions)));
    expect(() => savePersistedState(storage, tooManyMathQuestions as unknown as PersistedState)).not.toThrow();
    expect(storage.peek(STORAGE_KEY)).toBe(previousBytes);

    const exam = validExam(11);
    const answers = Object.fromEntries(
      exam.questions.map((question) => [
        question.id,
        question.format === 'mc' ? question.correctAnswer : question.acceptedAnswers[0]!,
      ]),
    );
    const secondsByQuestion = Object.fromEntries(exam.questions.map((question) => [question.id, 12]));
    const validAttempt: CompletedAttempt = {
      ...completedAttempt(),
      result: scoreAttempt(exam, answers, secondsByQuestion),
    };
    const fullValidState: PersistedState = {
      ...state,
      completedAttempts: [validAttempt],
    };
    savePersistedState(storage, fullValidState);
    expect(loadPersistedState(storage)).toEqual(fullValidState);
  });

  it('rejects invalid highlight ranges on load and save without replacing valid bytes', () => {
    const state = persistedState();
    const activeSession = state.activeSession;
    if (activeSession === null) throw new Error('Expected fixture active session');
    const invalidRanges = [
      new Array(1),
      [{ start: Number.MAX_SAFE_INTEGER + 1, end: Number.MAX_SAFE_INTEGER + 2, text: 'x' }],
      [{ start: 0, end: 0, text: 'x' }],
      [{ start: 0, end: 4, text: 'x' }],
      [{ start: 0, end: 1, text: ' ' }],
      [{ start: 0, end: 1, text: 'x', extra: true }],
    ];
    const priorBytes = JSON.stringify(state);
    const storage = new MemoryStorage();
    storage.seed(STORAGE_KEY, priorBytes);
    storage.seed(CURRENT_APP_KEY, CURRENT_APP_SENTINEL);

    for (const ranges of invalidRanges) {
      const invalidState = {
        ...state,
        activeSession: {
          ...activeSession,
          highlights: { 'sat11-rw-m1-01': ranges },
        },
      };
      expectSafeFallback(storageWithPayload(JSON.stringify(invalidState)));
      expect(() => savePersistedState(storage, invalidState as unknown as PersistedState)).not.toThrow();
      expect(storage.peek(STORAGE_KEY)).toBe(priorBytes);
    }
    const inheritedRange = Object.assign(Object.create({ inherited: true }), {
      start: 0,
      end: 1,
      text: 'x',
    });
    const nonPlainState = {
      ...state,
      activeSession: {
        ...activeSession,
        highlights: { 'sat11-rw-m1-01': [inheritedRange] },
      },
    } as unknown as PersistedState;
    expect(() => savePersistedState(storage, nonPlainState)).not.toThrow();
    expect(storage.peek(STORAGE_KEY)).toBe(priorBytes);
    expect(storage.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
  });

  it.each(['notes', 'highlights'] as const)(
    'refuses to replace a valid saved state when new %s exceed 5 MiB',
    (field) => {
      const storage = new MemoryStorage();
      const validState = persistedState();
      const validEncoded = JSON.stringify(validState);
      storage.seed(STORAGE_KEY, validEncoded);
      storage.seed(CURRENT_APP_KEY, CURRENT_APP_SENTINEL);
      const baseState = persistedState();
      const activeSession = baseState.activeSession;
      if (activeSession === null) throw new Error('Expected fixture active session');
      const tooLarge = 'x'.repeat(NOTES_LIMIT_BYTES + 1);
      let oversizedState: PersistedState;
      if (field === 'notes') {
        oversizedState = {
          ...baseState,
          activeSession: {
            ...activeSession,
          notes: { 'sat11-rw-m1-01': tooLarge },
          },
        };
      } else {
        oversizedState = {
          ...baseState,
          activeSession: {
            ...activeSession,
          highlights: {
            'sat11-rw-m1-01': [{ start: 0, end: tooLarge.length, text: tooLarge }],
          },
          },
        };
      }

      expect(() => savePersistedState(storage, oversizedState)).not.toThrow();
      expect(storage.peek(STORAGE_KEY)).toBe(validEncoded);
      expect(storage.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
    },
  );

  it('rejects unsafe property names without polluting Object.prototype', () => {
    const unsafeJson = `{"version":1,"activeSession":{"examId":11,"mode":"timed","stage":"rw-m1","stageStartedAtMs":1000,"deadlineMs":1921000,"currentQuestionIndex":0,"answers":{"__proto__":"polluted","constructor":"unsafe","prototype":"unsafe"},"notes":{},"highlights":{},"flaggedQuestionIds":[],"submittedStages":[]},"completedAttempts":[]}`;
    const storage = storageWithPayload(unsafeJson);

    expectSafeFallback(storage);
    expect(Reflect.get({}, 'polluted')).toBeUndefined();
  });

  it('falls back without throwing when storage reads or writes raise exceptions', () => {
    const readFailure = new MemoryStorage();
    readFailure.seed(CURRENT_APP_KEY, CURRENT_APP_SENTINEL);
    readFailure.throwOnGet.add(STORAGE_KEY);
    expect(() => loadPersistedState(readFailure)).not.toThrow();
    expect(loadPersistedState(readFailure)).toEqual(EMPTY_PERSISTED_STATE);
    expect(readFailure.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
    expect(readFailure.touchedKeys).not.toContain(CURRENT_APP_KEY);

    const writeFailure = new MemoryStorage();
    writeFailure.seed(CURRENT_APP_KEY, CURRENT_APP_SENTINEL);
    writeFailure.throwOnSet.add(STORAGE_KEY);
    expect(() => savePersistedState(writeFailure, persistedState())).not.toThrow();
    expect(writeFailure.peek(CURRENT_APP_KEY)).toBe(CURRENT_APP_SENTINEL);
    expect(writeFailure.touchedKeys).toEqual([STORAGE_KEY]);
  });
});
