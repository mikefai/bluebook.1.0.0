import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../../app/AppShell';
import { EXAM_CATALOG, EXAM_IDS } from '../../domain/blueprint';
import type { AttemptResult, Exam, ExamId, ExamRepository } from '../../domain/types';
import * as sessionApi from '../../session/sessionReducer';
import { createSession, sessionReducer } from '../../session/sessionReducer';
import type { CompletedAttempt } from '../../storage/attemptStore';
import { loadPersistedState, savePersistedState } from '../../storage/attemptStore';
import { validExam } from '../../test/fixtures';
import { ExamCatalog } from './ExamCatalog';

const NOW_MS = 1_700_000_000_000;

function attemptResult(readingWriting: number, math: number): AttemptResult {
  return {
    answers: {},
    raw: { readingWriting, math, total: readingWriting + math },
    omitted: 0,
    domainAccuracy: {},
    skillAccuracy: {},
    pacing: { secondsByQuestion: {}, totalSeconds: 0, averageSeconds: 0 },
  };
}

function completedAttempt(
  examId: ExamId,
  readingWriting: number,
  math: number,
  completedAtMs: number,
): CompletedAttempt {
  return {
    attemptId: `exam-${examId}-${completedAtMs}`,
    examId,
    mode: 'timed',
    completedAtMs,
    result: attemptResult(readingWriting, math),
  };
}

function fakeRepository() {
  const exams = new Map<ExamId, Exam>(EXAM_IDS.map((id) => [id, validExam(id)]));
  return {
    list: vi.fn(() => EXAM_CATALOG),
    get: vi.fn((id: ExamId) => exams.get(id)),
  } satisfies ExamRepository;
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('ExamCatalog', () => {
  it('shows all five exam cards and keeps the unofficial disclaimer visible while choosing a mode', async () => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    vi.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    render(<AppShell repository={repository} />);

    expect(screen.getAllByRole('article')).toHaveLength(5);
    for (const id of EXAM_IDS) {
      expect(screen.getByRole('heading', { name: new RegExp(`Exam ${id}`) })).toBeVisible();
    }
    expect(screen.getByText(/unofficial advanced practice/i)).toBeVisible();
    expect(repository.get).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /start exam 11/i }));

    expect(screen.getByRole('dialog', { name: /choose exam mode/i })).toBeVisible();
    expect(screen.getByText(/unofficial advanced practice/i)).toBeVisible();
    expect(repository.get).not.toHaveBeenCalled();
  });

  it.each([
    ['Practice', 'practice'],
    ['Timed', 'timed'],
  ] as const)('starts Exam 11 in %s mode only after mode selection', async (label, mode) => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    vi.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    const createSessionSpy = vi.spyOn(sessionApi, 'createSession');
    render(<AppShell repository={repository} />);

    expect(repository.get).not.toHaveBeenCalled();
    expect(createSessionSpy).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    expect(repository.get).not.toHaveBeenCalled();
    expect(createSessionSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: new RegExp(label, 'i') }));

    expect(repository.get).toHaveBeenCalledExactlyOnceWith(11);
    expect(createSessionSpy).toHaveBeenCalledExactlyOnceWith(11, mode, NOW_MS);
  });

  it('shows best raw results for each exam and labels all three raw totals', () => {
    const repository = fakeRepository();
    const history = [
      completedAttempt(11, 36, 29, 10),
      completedAttempt(11, 42, 35, 20),
      completedAttempt(13, 41, 31, 30),
    ];
    render(
      <ExamCatalog
        summaries={repository.list()}
        history={history}
        activeSession={null}
        onChoose={vi.fn()}
      />,
    );

    const exam11 = screen.getByRole('article', { name: /exam 11/i });
    expect(within(exam11).getByText(/best raw/i)).toBeVisible();
    expect(within(exam11).getByText(/42\s*\/\s*54/)).toBeVisible();
    expect(within(exam11).getByText(/35\s*\/\s*44/)).toBeVisible();
    expect(within(exam11).getByText(/77\s*\/\s*98/)).toBeVisible();

    const exam13 = screen.getByRole('article', { name: /exam 13/i });
    expect(within(exam13).getByText(/72\s*\/\s*98/)).toBeVisible();
    expect(within(screen.getByRole('article', { name: /exam 12/i })).queryByText(/best raw/i))
      .not.toBeInTheDocument();
  });

  it('offers Resume only for the active exam and resumes its saved session without restarting it', async () => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    const activeSession = sessionReducer(createSession(12, 'timed', 400), {
      type: 'SET_ANSWER',
      stage: 'rw-m1',
      questionId: 'sat12-rw-m1-01',
      answer: 'C',
    });
    savePersistedState(localStorage, {
      version: 1,
      activeSession,
      completedAttempts: [],
    });
    const createSessionSpy = vi.spyOn(sessionApi, 'createSession');
    render(<AppShell repository={repository} />);

    expect(screen.getByRole('button', { name: /resume exam 12/i })).toBeVisible();
    for (const id of [11, 13, 14, 15]) {
      expect(screen.queryByRole('button', { name: new RegExp(`resume exam ${id}`, 'i') }))
        .not.toBeInTheDocument();
    }
    expect(repository.get).not.toHaveBeenCalled();
    expect(createSessionSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /resume exam 12/i }));

    expect(repository.get).toHaveBeenCalledExactlyOnceWith(12);
    expect(createSessionSpy).not.toHaveBeenCalled();
    expect(loadPersistedState(localStorage).activeSession).toEqual(activeSession);
  });

  it('uses a named modal dialog, traps keyboard focus, and restores focus to the invoking card on Escape', async () => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    render(<AppShell repository={repository} />);
    const startButton = screen.getByRole('button', { name: /start exam 11/i });

    await user.click(startButton);

    const dialog = screen.getByRole('dialog', { name: /choose exam mode/i });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.contains(document.activeElement)).toBe(true);
    const buttons = within(dialog).getAllByRole('button');
    buttons.at(-1)?.focus();
    await user.tab();
    expect(buttons[0]).toHaveFocus();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog', { name: /choose exam mode/i })).not.toBeInTheDocument();
    expect(startButton).toHaveFocus();
  });
});
