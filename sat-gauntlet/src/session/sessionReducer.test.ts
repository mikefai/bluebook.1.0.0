import { describe, expect, it } from 'vitest';
import { createSession, sessionReducer, type SessionAction } from './sessionReducer';

describe('sessionReducer', () => {
  it('gives each attempt a stable identity and increments its revision only for state changes', () => {
    const first = createSession(11, 'practice', 1_000);
    const second = createSession(11, 'practice', 1_000);
    const unchanged = sessionReducer(first, { type: 'EXPIRE_STAGE', stage: 'rw-m1', nowMs: 1_001 });
    const navigated = sessionReducer(first, { type: 'NAVIGATE', stage: 'rw-m1', index: 1 });

    expect(first.attemptId).not.toBe(second.attemptId);
    expect(first.revision).toBe(0);
    expect(unchanged).toBe(first);
    expect(navigated).toMatchObject({ attemptId: first.attemptId, revision: 1, currentQuestionIndex: 1 });
  });

  it('creates a timed session at Reading and Writing Module 1 with an absolute deadline', () => {
    const session = createSession(11, 'timed', 1_000);

    expect(session).toMatchObject({
      examId: 11,
      mode: 'timed',
      stage: 'rw-m1',
      stageStartedAtMs: 1_000,
      deadlineMs: 1_921_000,
      currentQuestionIndex: 0,
      answers: {},
      notes: {},
      highlights: {},
      eliminatedOptionsByQuestion: {},
      secondsByQuestion: {},
      flaggedQuestionIds: [],
      submittedStages: [],
    });
  });

  it('creates practice sessions without a countdown deadline', () => {
    const session = createSession(15, 'practice', 8_765);

    expect(session).toMatchObject({
      examId: 15,
      mode: 'practice',
      stage: 'rw-m1',
      stageStartedAtMs: 8_765,
      deadlineMs: null,
    });
  });

  it('allows only the legal stage order and assigns a fresh absolute deadline to each timed stage', () => {
    let session = createSession(11, 'timed', 1_000);

    session = sessionReducer(session, { type: 'SUBMIT_STAGE', stage: 'rw-m1', nowMs: 10_000 });
    expect(session).toMatchObject({ stage: 'rw-m2', stageStartedAtMs: 10_000, deadlineMs: 1_930_000 });

    session = sessionReducer(session, { type: 'SUBMIT_STAGE', stage: 'rw-m2', nowMs: 20_000 });
    expect(session).toMatchObject({ stage: 'break', stageStartedAtMs: 20_000, deadlineMs: 620_000 });
    expect(session.submittedStages).toEqual(['rw-m1', 'rw-m2']);

    session = sessionReducer(session, { type: 'EXPIRE_STAGE', stage: 'break', nowMs: 620_000 });
    expect(session).toMatchObject({ stage: 'math-m1', stageStartedAtMs: 620_000, deadlineMs: 2_720_000 });

    session = sessionReducer(session, { type: 'EXPIRE_STAGE', stage: 'math-m1', nowMs: 2_720_000 });
    expect(session).toMatchObject({ stage: 'math-m2', stageStartedAtMs: 2_720_000, deadlineMs: 4_820_000 });

    session = sessionReducer(session, { type: 'EXPIRE_STAGE', stage: 'math-m2', nowMs: 4_820_000 });
    expect(session).toMatchObject({ stage: 'complete', deadlineMs: null });
    expect(session.submittedStages).toEqual(['rw-m1', 'rw-m2', 'math-m1', 'math-m2']);
  });

  it('rejects out-of-order submissions and actions that target a different active stage', () => {
    const session = createSession(11, 'practice', 1_000);

    expect(() =>
      sessionReducer(session, { type: 'SUBMIT_STAGE', stage: 'math-m1', nowMs: 2_000 }),
    ).toThrow(/active stage|stage order/i);
    expect(() =>
      sessionReducer(session, {
        type: 'SET_ANSWER',
        stage: 'rw-m2',
        questionId: 'sat11-rw-m2-01',
        answer: 'A',
      }),
    ).toThrow(/active stage/i);

    const earlyExpiry = sessionReducer(session, {
      type: 'EXPIRE_STAGE',
      stage: 'rw-m1',
      nowMs: 1_001,
    });
    expect(earlyExpiry).toBe(session);
    expect(earlyExpiry.stage).toBe('rw-m1');
  });

  it('validates finite nonnegative timestamps and integer navigation bounds', () => {
    for (const nowMs of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => createSession(11, 'timed', nowMs)).toThrow(/finite, nonnegative/i);
      expect(() =>
        sessionReducer(createSession(11, 'timed', 1_000), {
          type: 'SUBMIT_STAGE',
          stage: 'rw-m1',
          nowMs,
        }),
      ).toThrow(/finite, nonnegative/i);
    }

    const session = createSession(11, 'practice', 1_000);
    for (const index of [-1, 0.5, 27]) {
      expect(() => sessionReducer(session, { type: 'NAVIGATE', stage: 'rw-m1', index })).toThrow(
        /navigation index/i,
      );
    }
  });

  it('submits an expired stage once and treats a repeated stale expiry as idempotent', () => {
    const session = createSession(11, 'timed', 1_000);
    const expired = sessionReducer(session, {
      type: 'EXPIRE_STAGE',
      stage: 'rw-m1',
      nowMs: 1_921_000,
    });

    expect(expired.stage).toBe('rw-m2');
    expect(expired.submittedStages).toEqual(['rw-m1']);

    const repeatedExpiry = sessionReducer(expired, {
      type: 'EXPIRE_STAGE',
      stage: 'rw-m1',
      nowMs: 1_921_000,
    });
    expect(repeatedExpiry).toBe(expired);
    expect(repeatedExpiry.submittedStages).toEqual(['rw-m1']);
  });

  it('treats a duplicate submit as idempotent but rejects editing a submitted module', () => {
    const session = createSession(11, 'practice', 1_000);
    const submitted = sessionReducer(session, {
      type: 'SUBMIT_STAGE',
      stage: 'rw-m1',
      nowMs: 2_000,
    });

    const duplicateSubmit = sessionReducer(submitted, {
      type: 'SUBMIT_STAGE',
      stage: 'rw-m1',
      nowMs: 1_999,
    });
    expect(duplicateSubmit).toBe(submitted);
    expect(duplicateSubmit.submittedStages).toEqual(['rw-m1']);

    const lockedActions: SessionAction[] = [
      { type: 'NAVIGATE', index: 0, stage: 'rw-m1' },
      { type: 'SET_ANSWER', stage: 'rw-m1', questionId: 'sat11-rw-m1-01', answer: 'A' },
      { type: 'SET_NOTE', stage: 'rw-m1', questionId: 'sat11-rw-m1-01', note: 'changed' },
      {
        type: 'SET_HIGHLIGHTS',
        stage: 'rw-m1',
        questionId: 'sat11-rw-m1-01',
        highlights: [{ start: 0, end: 4, text: 'text' }],
      },
      { type: 'TOGGLE_FLAG', stage: 'rw-m1', questionId: 'sat11-rw-m1-01' },
    ];

    for (const action of lockedActions) {
      expect(() => sessionReducer(submitted, action)).toThrow(/submitted module/i);
    }

    expect(() =>
      sessionReducer(submitted, {
        type: 'SET_ANSWER',
        stage: 'rw-m2',
        questionId: 'sat11-rw-m1-01',
        answer: 'C',
      }),
    ).toThrow(/question id|module/i);
  });

  it('tracks navigation, sparse answers, notes, highlights, and flags only in the active module', () => {
    let session = createSession(11, 'practice', 1_000);

    session = sessionReducer(session, { type: 'NAVIGATE', stage: 'rw-m1', index: 6 });
    session = sessionReducer(session, {
      type: 'SET_ANSWER',
      stage: 'rw-m1',
      questionId: 'sat11-rw-m1-07',
      answer: 'D',
    });
    session = sessionReducer(session, {
      type: 'SET_NOTE',
      stage: 'rw-m1',
      questionId: 'sat11-rw-m1-07',
      note: 'Compare the claim with the final sentence.',
    });
    session = sessionReducer(session, {
      type: 'SET_HIGHLIGHTS',
      stage: 'rw-m1',
      questionId: 'sat11-rw-m1-07',
      highlights: [{ start: 12, end: 26, text: 'final sentence' }],
    });
    session = sessionReducer(session, {
      type: 'TOGGLE_FLAG',
      stage: 'rw-m1',
      questionId: 'sat11-rw-m1-07',
    });
    session = sessionReducer(session, {
      type: 'TOGGLE_ELIMINATED_OPTION',
      stage: 'rw-m1',
      questionId: 'sat11-rw-m1-07',
      choice: 'B',
    });

    expect(session).toMatchObject({
      currentQuestionIndex: 6,
      answers: { 'sat11-rw-m1-07': 'D' },
      notes: { 'sat11-rw-m1-07': 'Compare the claim with the final sentence.' },
      highlights: {
        'sat11-rw-m1-07': [{ start: 12, end: 26, text: 'final sentence' }],
      },
      eliminatedOptionsByQuestion: { 'sat11-rw-m1-07': ['B'] },
      flaggedQuestionIds: ['sat11-rw-m1-07'],
    });
    expect(Object.hasOwn(session.answers, 'sat11-rw-m1-08')).toBe(false);
  });

  it('toggles eliminated choices in session state without changing the selected answer', () => {
    let session = createSession(11, 'practice', 1_000);
    session = sessionReducer(session, {
      type: 'SET_ANSWER', stage: 'rw-m1', questionId: 'sat11-rw-m1-01', answer: 'C',
    });
    session = sessionReducer(session, {
      type: 'TOGGLE_ELIMINATED_OPTION', stage: 'rw-m1', questionId: 'sat11-rw-m1-01', choice: 'B',
    });
    expect(session.eliminatedOptionsByQuestion).toEqual({ 'sat11-rw-m1-01': ['B'] });
    expect(session.answers).toEqual({ 'sat11-rw-m1-01': 'C' });

    session = sessionReducer(session, {
      type: 'TOGGLE_ELIMINATED_OPTION', stage: 'rw-m1', questionId: 'sat11-rw-m1-01', choice: 'A',
    });
    expect(session.eliminatedOptionsByQuestion).toEqual({ 'sat11-rw-m1-01': ['B', 'A'] });
    session = sessionReducer(session, {
      type: 'TOGGLE_ELIMINATED_OPTION', stage: 'rw-m1', questionId: 'sat11-rw-m1-01', choice: 'B',
    });
    expect(session.eliminatedOptionsByQuestion).toEqual({ 'sat11-rw-m1-01': ['A'] });
    session = sessionReducer(session, {
      type: 'TOGGLE_ELIMINATED_OPTION', stage: 'rw-m1', questionId: 'sat11-rw-m1-01', choice: 'A',
    });
    expect(session.eliminatedOptionsByQuestion).toEqual({});
  });

  it('binds every question edit and timing action to a canonical ID for this exam and active module', () => {
    const session = createSession(11, 'practice', 1_000);
    const invalidQuestionActions: SessionAction[] = [
      {
        type: 'SET_ANSWER',
        stage: 'rw-m1',
        questionId: 'sat12-rw-m1-01',
        answer: 'A',
      },
      {
        type: 'SET_NOTE',
        stage: 'rw-m1',
        questionId: 'sat11-rw-m2-01',
        note: 'wrong module',
      },
      {
        type: 'SET_HIGHLIGHTS',
        stage: 'rw-m1',
        questionId: 'sat11-math-m1-01',
        highlights: [{ start: 0, end: 1, text: 'x' }],
      },
      { type: 'TOGGLE_FLAG', stage: 'rw-m1', questionId: 'SAT11-rw-m1-01' },
      { type: 'TOGGLE_FLAG', stage: 'rw-m1', questionId: '__proto__' },
      {
        type: 'ADD_QUESTION_TIME',
        stage: 'rw-m1',
        questionId: 'sat11-rw-m1-28',
        elapsedSeconds: 1,
      },
    ];

    for (const action of invalidQuestionActions) {
      expect(() => sessionReducer(session, action)).toThrow(/question id|questionId|module|exam/i);
    }
  });

  it('accumulates finite per-question elapsed seconds immutably and preserves them across stages', () => {
    const initial = createSession(11, 'practice', 1_000);
    const afterFirst = sessionReducer(initial, {
      type: 'ADD_QUESTION_TIME',
      stage: 'rw-m1',
      questionId: 'sat11-rw-m1-01',
      elapsedSeconds: 2.5,
    });
    const afterSecond = sessionReducer(afterFirst, {
      type: 'ADD_QUESTION_TIME',
      stage: 'rw-m1',
      questionId: 'sat11-rw-m1-01',
      elapsedSeconds: 3,
    });

    expect(initial.secondsByQuestion).toEqual({});
    expect(afterFirst.secondsByQuestion).toEqual({ 'sat11-rw-m1-01': 2.5 });
    expect(afterSecond.secondsByQuestion).toEqual({ 'sat11-rw-m1-01': 5.5 });

    const nextStage = sessionReducer(afterSecond, {
      type: 'SUBMIT_STAGE',
      stage: 'rw-m1',
      nowMs: 2_000,
    });
    expect(nextStage.secondsByQuestion).toEqual({ 'sat11-rw-m1-01': 5.5 });

    for (const elapsedSeconds of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() =>
        sessionReducer(afterSecond, {
          type: 'ADD_QUESTION_TIME',
          stage: 'rw-m1',
          questionId: 'sat11-rw-m1-01',
          elapsedSeconds,
        }),
      ).toThrow(/elapsed|finite|nonnegative|overflow/i);
    }

    const nearOverflow = sessionReducer(initial, {
      type: 'ADD_QUESTION_TIME',
      stage: 'rw-m1',
      questionId: 'sat11-rw-m1-01',
      elapsedSeconds: Number.MAX_VALUE,
    });
    expect(() =>
      sessionReducer(nearOverflow, {
        type: 'ADD_QUESTION_TIME',
        stage: 'rw-m1',
        questionId: 'sat11-rw-m1-01',
        elapsedSeconds: Number.MAX_VALUE,
      }),
    ).toThrow(/overflow|finite/i);
  });

  it('rejects malformed, sparse, and inconsistent highlight ranges before changing state', () => {
    const session = createSession(11, 'practice', 1_000);
    const sparseRanges = new Array(1);
    const invalidRanges = [
      sparseRanges,
      [{ start: Number.MAX_SAFE_INTEGER + 1, end: Number.MAX_SAFE_INTEGER + 2, text: 'x' }],
      [{ start: 0, end: 0, text: 'x' }],
      [{ start: 0, end: 4, text: 'x' }],
      [{ start: 0, end: 1, text: ' ' }],
      [{ start: 0, end: 1, text: 'x', extra: true }],
      [Object.assign(Object.create({ inherited: true }), { start: 0, end: 1, text: 'x' })],
    ];

    for (const highlights of invalidRanges) {
      expect(() =>
        sessionReducer(session, {
          type: 'SET_HIGHLIGHTS',
          stage: 'rw-m1',
          questionId: 'sat11-rw-m1-01',
          highlights,
        } as SessionAction),
      ).toThrow(/highlight/i);
    }
    expect(session.highlights).toEqual({});
  });

  it('continues an untimed break explicitly without recording the break as a submitted module', () => {
    let session = createSession(11, 'practice', 1_000);
    session = sessionReducer(session, { type: 'SUBMIT_STAGE', stage: 'rw-m1', nowMs: 2_000 });
    session = sessionReducer(session, { type: 'SUBMIT_STAGE', stage: 'rw-m2', nowMs: 3_000 });
    expect(session.stage).toBe('break');
    expect(session.deadlineMs).toBeNull();

    session = sessionReducer(session, { type: 'CONTINUE_BREAK', stage: 'break', nowMs: 4_000 });
    expect(session.stage).toBe('math-m1');
    expect(session.submittedStages).toEqual(['rw-m1', 'rw-m2']);
  });

  it('converges when expiry and manual continuation race at the timed break deadline', () => {
    let atBreak = createSession(11, 'timed', 1_000);
    atBreak = sessionReducer(atBreak, { type: 'SUBMIT_STAGE', stage: 'rw-m1', nowMs: 2_000 });
    atBreak = sessionReducer(atBreak, { type: 'SUBMIT_STAGE', stage: 'rw-m2', nowMs: 3_000 });
    const breakDeadline = atBreak.deadlineMs;
    if (breakDeadline === null) throw new Error('Expected a timed break deadline');

    const expiredFirst = sessionReducer(atBreak, {
      type: 'EXPIRE_STAGE',
      stage: 'break',
      nowMs: breakDeadline,
    });
    const expiryThenContinue = sessionReducer(expiredFirst, {
      type: 'CONTINUE_BREAK',
      stage: 'break',
      nowMs: breakDeadline,
    });

    const continuedFirst = sessionReducer(atBreak, {
      type: 'CONTINUE_BREAK',
      stage: 'break',
      nowMs: breakDeadline,
    });
    const continueThenExpiry = sessionReducer(continuedFirst, {
      type: 'EXPIRE_STAGE',
      stage: 'break',
      nowMs: breakDeadline,
    });

    expect(expiryThenContinue).toEqual(continueThenExpiry);
    expect(expiryThenContinue.stage).toBe('math-m1');
    expect(expiryThenContinue.submittedStages).toEqual(['rw-m1', 'rw-m2']);
  });
});
