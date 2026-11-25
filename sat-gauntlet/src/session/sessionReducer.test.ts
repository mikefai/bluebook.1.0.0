import { describe, expect, it } from 'vitest';
import { createSession, sessionReducer, type SessionAction } from './sessionReducer';

describe('sessionReducer', () => {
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

    expect(session).toMatchObject({
      currentQuestionIndex: 6,
      answers: { 'sat11-rw-m1-07': 'D' },
      notes: { 'sat11-rw-m1-07': 'Compare the claim with the final sentence.' },
      highlights: {
        'sat11-rw-m1-07': [{ start: 12, end: 26, text: 'final sentence' }],
      },
      flaggedQuestionIds: ['sat11-rw-m1-07'],
    });
    expect(Object.hasOwn(session.answers, 'sat11-rw-m1-08')).toBe(false);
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
});
