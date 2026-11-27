import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../../app/AppShell';
import { EXAM_CATALOG, EXAM_IDS } from '../../domain/blueprint';
import type { AttemptResult, Exam, ExamId, ExamRepository } from '../../domain/types';
import * as sessionApi from '../../session/sessionReducer';
import { createSession, sessionReducer } from '../../session/sessionReducer';
import type { CompletedAttempt } from '../../storage/attemptStore';
import {
  GAUNTLET_STORAGE_KEY,
  loadPersistedState,
  savePersistedState,
} from '../../storage/attemptStore';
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
  sessionStorage.clear();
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
        canReviewResults={true}
        onChoose={vi.fn()}
        onReviewResult={vi.fn()}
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

  it('offers review for every completed attempt and dispatches the selected attempt identity', async () => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    const history = [
      completedAttempt(11, 36, 29, 10),
      completedAttempt(11, 42, 35, 20),
      completedAttempt(11, 33, 30, 30),
    ];
    const onReviewResult = vi.fn();
    render(
      <ExamCatalog
        summaries={repository.list()}
        history={history}
        activeSession={null}
        canReviewResults={true}
        onChoose={vi.fn()}
        onReviewResult={onReviewResult}
      />,
    );

    const exam11 = within(screen.getByRole('article', { name: /exam 11/i }));
    expect(exam11.getAllByRole('button', { name: /review exam 11 attempt/i })).toHaveLength(3);
    await user.click(exam11.getByRole('button', { name: /review exam 11 attempt 2/i }));

    expect(onReviewResult).toHaveBeenCalledExactlyOnceWith(11, 'exam-11-20');
  });

  it('renders distinct review actions for arbitrary UTF-16 attempt IDs', async () => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    const attemptIds = [
      String.fromCharCode(0xd800),
      String.fromCharCode(0xdc00),
      '\ufffd',
      'section:attempt/module',
      'section-attempt-module',
      'section%3Aattempt%2Fmodule',
    ];
    const history = attemptIds.map((attemptId, index) => ({
      ...completedAttempt(11, 36, 29, NOW_MS + index),
      attemptId,
    }));
    const onReviewResult = vi.fn();
    render(
      <ExamCatalog
        summaries={repository.list()}
        history={history}
        activeSession={null}
        canReviewResults={true}
        onChoose={vi.fn()}
        onReviewResult={onReviewResult}
      />,
    );

    const exam11 = within(screen.getByRole('article', { name: /exam 11/i }));
    const reviewButtons = exam11.getAllByRole('button', { name: /review exam 11 attempt/i });
    expect(reviewButtons).toHaveLength(attemptIds.length);
    expect(new Set(reviewButtons.map((button) => button.id)).size).toBe(attemptIds.length);

    for (const button of reviewButtons) await user.click(button);

    expect(onReviewResult.mock.calls).toEqual(
      [...history]
        .sort((left, right) => right.completedAtMs - left.completedAtMs)
        .map((attempt) => [11, attempt.attemptId]),
    );
  });

  it('hides completed answer-review actions while an attempt is active', () => {
    const repository = fakeRepository();
    const activeSession = createSession(11, 'practice', NOW_MS);
    render(
      <ExamCatalog
        summaries={repository.list()}
        history={[completedAttempt(11, 36, 29, 10)]}
        activeSession={activeSession}
        canReviewResults={true}
        onChoose={vi.fn()}
        onReviewResult={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: /review exam 11 attempt/i })).not.toBeInTheDocument();
  });

  it('hides completed result review when the in-memory history is not yet durable', () => {
    const repository = fakeRepository();
    render(
      <ExamCatalog
        summaries={repository.list()}
        history={[completedAttempt(11, 36, 29, 10)]}
        activeSession={null}
        canReviewResults={false}
        onChoose={vi.fn()}
        onReviewResult={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: /review exam 11 attempt/i })).not.toBeInTheDocument();
  });

  it('offers Resume only for the active exam and resumes its saved session without restarting it', async () => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    vi.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    const activeSession = sessionReducer(createSession(12, 'timed', NOW_MS), {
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
    expect(screen.getByRole('region', { name: /exam runner/i })).toBeVisible();
    expect(screen.queryByRole('button', { name: /resume exam 12/i })).not.toBeInTheDocument();
  });

  it('shows Resume instead of Start for an active Practice exam, so Timed cannot silently resume it', async () => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    const activeSession = createSession(11, 'practice', 400);
    savePersistedState(localStorage, {
      version: 1,
      activeSession,
      completedAttempts: [],
    });
    const createSessionSpy = vi.spyOn(sessionApi, 'createSession');
    render(<AppShell repository={repository} />);
    const exam11 = screen.getByRole('article', { name: /exam 11/i });

    expect(within(exam11).getByRole('button', { name: /resume exam 11/i })).toBeVisible();
    expect(within(exam11).queryByRole('button', { name: /start exam 11/i })).not.toBeInTheDocument();

    await user.click(within(exam11).getByRole('button', { name: /resume exam 11/i }));

    expect(screen.queryByRole('dialog', { name: /choose exam mode/i })).not.toBeInTheDocument();
    expect(createSessionSpy).not.toHaveBeenCalled();
    expect(loadPersistedState(localStorage).activeSession).toEqual(activeSession);
    expect(screen.getByRole('region', { name: /exam runner/i })).toBeVisible();
  });

  it('does not overwrite a session started in another mounted shell when this shell is stale', async () => {
    const user = userEvent.setup();
    const repositoryA = fakeRepository();
    const repositoryB = fakeRepository();
    vi.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    const createSessionSpy = vi.spyOn(sessionApi, 'createSession');
    const { container } = render(
      <>
        <AppShell repository={repositoryA} />
        <AppShell repository={repositoryB} />
      </>,
    );
    const shells = container.querySelectorAll<HTMLElement>('.app-shell');
    expect(shells).toHaveLength(2);
    const shellA = shells[0]!;
    const shellB = shells[1]!;

    await user.click(within(shellA).getByRole('button', { name: /start exam 11/i }));
    await user.click(within(shellA).getByRole('button', { name: /practice mode/i }));
    expect(loadPersistedState(localStorage).activeSession?.examId).toBe(11);

    await user.click(within(shellB).getByRole('button', { name: /start exam 12/i }));
    await user.click(within(shellB).getByRole('button', { name: /practice mode/i }));

    expect(repositoryB.get).not.toHaveBeenCalledWith(12);
    expect(createSessionSpy).toHaveBeenCalledExactlyOnceWith(11, 'practice', NOW_MS);
    expect(loadPersistedState(localStorage).activeSession?.examId).toBe(11);
  });

  it('refreshes a second shell when another tab changes the isolated state key', async () => {
    const user = userEvent.setup();
    const repositoryA = fakeRepository();
    const repositoryB = fakeRepository();
    vi.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    const { container } = render(
      <>
        <AppShell repository={repositoryA} />
        <AppShell repository={repositoryB} />
      </>,
    );
    const shells = container.querySelectorAll<HTMLElement>('.app-shell');
    const shellA = shells[0]!;
    const shellB = shells[1]!;

    await user.click(within(shellA).getByRole('button', { name: /start exam 11/i }));
    await user.click(within(shellA).getByRole('button', { name: /practice mode/i }));
    const savedValue = localStorage.getItem(GAUNTLET_STORAGE_KEY);
    expect(savedValue).not.toBeNull();

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: GAUNTLET_STORAGE_KEY,
          newValue: savedValue,
          storageArea: localStorage,
        }),
      );
    });

    expect(within(shellB).getByRole('button', { name: /resume exam 11/i })).toBeVisible();
    expect(within(shellB).queryByRole('button', { name: /resume exam 12/i })).not.toBeInTheDocument();
  });

  it('does not write persisted state merely by opening the catalog', () => {
    const repository = fakeRepository();
    const setItem = vi.spyOn(Storage.prototype, 'setItem');

    render(<AppShell repository={repository} />);

    expect(screen.getAllByRole('article')).toHaveLength(5);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('does not erase persisted state with a blank write when storage reads fail', () => {
    const repository = fakeRepository();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage is unavailable', 'SecurityError');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem');

    render(<AppShell repository={repository} />);

    expect(screen.getAllByRole('article')).toHaveLength(5);
    expect(setItem).not.toHaveBeenCalled();
  });

  it('renders and starts in memory when the localStorage getter throws', async () => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    const previousDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Storage is unavailable', 'SecurityError');
      },
    });

    try {
      vi.spyOn(Date, 'now').mockReturnValue(NOW_MS);
      render(<AppShell repository={repository} />);
      expect(screen.getAllByRole('article')).toHaveLength(5);

      await user.click(screen.getByRole('button', { name: /start exam 11/i }));
      await user.click(screen.getByRole('button', { name: /practice mode/i }));

      expect(screen.getByRole('region', { name: /exam runner/i })).toBeVisible();
      expect(repository.get).toHaveBeenCalledExactlyOnceWith(11);
    } finally {
      if (previousDescriptor) {
        Object.defineProperty(window, 'localStorage', previousDescriptor);
      } else {
        Reflect.deleteProperty(window, 'localStorage');
      }
    }
  });

  it('keeps a failed-to-save attempt authoritative for Resume and conflicting starts', async () => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    vi.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    const createSessionSpy = vi.spyOn(sessionApi, 'createSession');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
    });
    render(<AppShell repository={repository} />);

    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice mode/i }));
    expect(screen.getByRole('region', { name: /exam runner/i })).toBeVisible();

    await user.click(screen.getByRole('button', { name: /return to exam catalog/i }));
    expect(screen.getByRole('button', { name: /resume exam 11/i })).toBeVisible();

    await user.click(screen.getByRole('button', { name: /resume exam 11/i }));
    expect(createSessionSpy).toHaveBeenCalledExactlyOnceWith(11, 'practice', NOW_MS);
    expect(screen.getByRole('region', { name: /exam runner/i })).toBeVisible();

    await user.click(screen.getByRole('button', { name: /return to exam catalog/i }));
    await user.click(screen.getByRole('button', { name: /start exam 12/i }));
    await user.click(screen.getByRole('button', { name: /practice mode/i }));

    expect(repository.get).not.toHaveBeenCalledWith(12);
    expect(createSessionSpy).toHaveBeenCalledExactlyOnceWith(11, 'practice', NOW_MS);
    expect(screen.getByRole('button', { name: /resume exam 11/i })).toBeVisible();
    expect(screen.queryByRole('button', { name: /resume exam 12/i })).not.toBeInTheDocument();
  });

  it('honors a newer nonempty persisted session after an in-memory write failure', async () => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    vi.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
    });
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice mode/i }));

    setItem.mockRestore();
    savePersistedState(localStorage, {
      version: 1,
      activeSession: createSession(12, 'timed', NOW_MS + 1),
      completedAttempts: [],
    });
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: GAUNTLET_STORAGE_KEY,
          newValue: localStorage.getItem(GAUNTLET_STORAGE_KEY),
          storageArea: localStorage,
        }),
      );
    });

    expect(screen.getByRole('button', { name: /resume exam 12/i })).toBeVisible();
    expect(screen.queryByRole('button', { name: /resume exam 11/i })).not.toBeInTheDocument();
  });

  it('does not restart a stale Resume request when its active session disappeared', async () => {
    const user = userEvent.setup();
    const repository = fakeRepository();
    savePersistedState(localStorage, {
      version: 1,
      activeSession: createSession(11, 'practice', NOW_MS),
      completedAttempts: [],
    });
    render(<AppShell repository={repository} />);
    expect(screen.getByRole('button', { name: /resume exam 11/i })).toBeVisible();

    savePersistedState(localStorage, {
      version: 1,
      activeSession: null,
      completedAttempts: [],
    });
    const createSessionSpy = vi.spyOn(sessionApi, 'createSession');
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    await user.click(screen.getByRole('button', { name: /resume exam 11/i }));

    expect(screen.getByRole('status')).toHaveTextContent(/no longer active/i);
    expect(repository.get).not.toHaveBeenCalled();
    expect(createSessionSpy).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(loadPersistedState(localStorage).activeSession).toBeNull();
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
