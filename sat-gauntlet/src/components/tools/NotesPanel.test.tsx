import { useReducer, type JSX } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  sessionReducer,
  type SessionState,
} from '../../session/sessionReducer';
import { loadPersistedState, savePersistedState } from '../../storage/attemptStore';
import { NotesPanel } from './NotesPanel';

const NOW_MS = 1_800_000_000_000;
const FIRST_QUESTION_ID = 'sat11-rw-m1-01';
const SECOND_QUESTION_ID = 'sat11-rw-m1-02';

interface NotesHarnessProps {
  readonly initialSession: SessionState;
}

function NotesHarness({ initialSession }: NotesHarnessProps): JSX.Element {
  const [session, dispatch] = useReducer(sessionReducer, initialSession);
  const updateNote = (questionId: string, note: string): void => {
    dispatch({ type: 'SET_NOTE', stage: session.stage, questionId, note });
  };

  return (
    <>
      <NotesPanel
        questionId={FIRST_QUESTION_ID}
        note={session.notes[FIRST_QUESTION_ID] ?? ''}
        onChange={(note) => updateNote(FIRST_QUESTION_ID, note)}
      />
      <NotesPanel
        questionId={SECOND_QUESTION_ID}
        note={session.notes[SECOND_QUESTION_ID] ?? ''}
        onChange={(note) => updateNote(SECOND_QUESTION_ID, note)}
      />
      <output data-testid="session-snapshot">{JSON.stringify(session)}</output>
    </>
  );
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('NotesPanel', () => {
  it('keeps notes keyed independently by question and round-trips both through storage', async () => {
    const user = userEvent.setup();
    render(<NotesHarness initialSession={createSession(11, 'practice', NOW_MS)} />);

    const first = screen.getByRole('textbox', { name: new RegExp(FIRST_QUESTION_ID, 'i') });
    const second = screen.getByRole('textbox', { name: new RegExp(SECOND_QUESTION_ID, 'i') });
    await user.type(first, 'The first question needs a careful inference.');
    expect(second).toHaveValue('');
    await user.type(second, 'Check the arithmetic separately.');

    const current = JSON.parse(screen.getByTestId('session-snapshot').textContent ?? 'null') as SessionState;
    expect(current.notes).toEqual({
      [FIRST_QUESTION_ID]: 'The first question needs a careful inference.',
      [SECOND_QUESTION_ID]: 'Check the arithmetic separately.',
    });
    expect(savePersistedState(localStorage, {
      version: 1,
      activeSession: current,
      completedAttempts: [],
    })).toBe(true);

    const loaded = loadPersistedState(localStorage);
    expect(loaded.activeSession?.notes).toEqual(current.notes);
    expect(loaded.activeSession?.notes[FIRST_QUESTION_ID]).not.toBe(loaded.activeSession?.notes[SECOND_QUESTION_ID]);
  });

  it('does not accept note edits when the active module is disabled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <NotesPanel
        questionId={FIRST_QUESTION_ID}
        note="Saved before the module closed."
        onChange={onChange}
        disabled
      />,
    );

    const textarea = screen.getByRole('textbox', { name: new RegExp(FIRST_QUESTION_ID, 'i') });
    expect(textarea).toBeDisabled();
    await user.type(textarea, 'another edit');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps submitted and expired modules locked against stale note and highlight actions', () => {
    const initial = createSession(11, 'practice', NOW_MS);
    const submitted = sessionReducer(initial, {
      type: 'SUBMIT_STAGE',
      stage: 'rw-m1',
      nowMs: NOW_MS + 1,
    });
    expect(submitted.submittedStages).toContain('rw-m1');
    expect(() => sessionReducer(submitted, {
      type: 'SET_NOTE',
      stage: 'rw-m1',
      questionId: FIRST_QUESTION_ID,
      note: 'A stale note edit.',
    })).toThrow(/locked|active stage/i);

    const timed = createSession(11, 'timed', NOW_MS);
    const expired = sessionReducer(timed, {
      type: 'EXPIRE_STAGE',
      stage: 'rw-m1',
      nowMs: timed.deadlineMs!,
    });
    expect(expired.submittedStages).toContain('rw-m1');
    expect(() => sessionReducer(expired, {
      type: 'SET_HIGHLIGHTS',
      stage: 'rw-m1',
      questionId: FIRST_QUESTION_ID,
      highlights: [{ start: 0, end: 5, text: 'first' }],
    })).toThrow(/locked|active stage/i);
  });
});
