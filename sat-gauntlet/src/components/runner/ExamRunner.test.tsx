import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../../app/AppShell';
import type { Exam, ExamId, ExamRepository, ExamSummary, ModuleId, Question } from '../../domain/types';
import { scoreAttempt } from '../../domain/scoreAttempt';
import { createSession, sessionReducer, type SessionState, type SessionStage } from '../../session/sessionReducer';
import * as sessionApi from '../../session/sessionReducer';
import {
  GAUNTLET_STORAGE_KEY,
  loadPersistedState,
  savePersistedState,
} from '../../storage/attemptStore';
import {
  createRunnerExitCheckpoint,
  readRunnerExitCheckpoint,
  writeRunnerExitCheckpoint,
} from '../../storage/runnerExitCheckpoint';
import { validExam, validMathQuestion, validQuestion, validSprQuestion } from '../../test/fixtures';
import { ExamRunner } from './ExamRunner';

const NOW_MS = 1_700_000_000_000;

function readingQuestion(module: ModuleId, questionNumber: number) {
  const id = `sat11-rw-m${module}-${String(questionNumber).padStart(2, '0')}`;
  return validQuestion({
    id,
    module,
    stem: `Reading question ${module}-${questionNumber} asks about a specific claim.`,
    passage: `Passage ${module}-${questionNumber} describes a result and the evidence supporting it.`,
  });
}

function mathQuestion(module: ModuleId, questionNumber: number) {
  const id = `sat11-math-m${module}-${String(questionNumber).padStart(2, '0')}`;
  return validMathQuestion({
    id,
    module,
    stem: `Math question ${module}-${questionNumber} asks for a value.`,
  });
}

function mathSprQuestion(module: ModuleId, questionNumber: number) {
  const id = `sat11-math-m${module}-${String(questionNumber).padStart(2, '0')}`;
  return validSprQuestion({
    id,
    module,
    stem: `Math response question ${module}-${questionNumber} asks for a numeric value.`,
    acceptedAnswers: ['5'],
    solution: 'The accepted value is 5.',
  });
}

function examWith(...questions: Question[]): Exam {
  return { id: 11, title: 'Exam 11', questions };
}

function repositoryFor(exam: Exam): {
  readonly repository: ExamRepository;
  readonly get: ReturnType<typeof vi.fn<ExamRepository['get']>>;
} {
  const summary: ExamSummary = {
    id: exam.id,
    title: exam.title,
    label: 'Injected runner integration fixture',
    questionCount: exam.questions.length,
  };
  const list = vi.fn<ExamRepository['list']>(() => [summary]);
  const get = vi.fn<ExamRepository['get']>((id) => id === exam.id ? exam : undefined);
  return { repository: { list, get }, get };
}

function repositoryForExams(...exams: readonly Exam[]): ExamRepository {
  const byId = new Map(exams.map((exam) => [exam.id, exam]));
  return {
    list: () => exams.map((exam) => ({
      id: exam.id,
      title: exam.title,
      label: 'Injected lock integration fixture',
      questionCount: exam.questions.length,
    })),
    get: (id) => byId.get(id),
  };
}

function installHeldNativeLikeLocks() {
  const previous = Object.getOwnPropertyDescriptor(navigator, 'locks');
  let held = true;
  const pending: Array<{ run: () => Promise<void>; drop: () => void }> = [];
  const request = vi.fn((_name: string, callback: () => unknown) => new Promise((resolve, reject) => {
    const run = (): Promise<void> => Promise.resolve()
      .then(callback)
      .then(resolve, reject)
      .then(() => undefined);
    const drop = (): void => resolve(undefined);
    if (held) pending.push({ run, drop });
    else void run();
  }));
  Object.defineProperty(navigator, 'locks', { configurable: true, value: { request } });

  return {
    request,
    pendingCount: () => pending.length,
    release: async (): Promise<void> => {
      held = false;
      while (pending.length > 0) await pending.shift()!.run();
    },
    discard: (): void => {
      held = false;
      for (const job of pending.splice(0)) job.drop();
    },
    restore: (): void => {
      if (previous) Object.defineProperty(navigator, 'locks', previous);
      else Reflect.deleteProperty(navigator, 'locks');
    },
  };
}

async function flushRunnerMicrotasks(): Promise<void> {
  await act(async () => {
    for (let index = 0; index < 30; index += 1) await Promise.resolve();
  });
}

function practiceSessionAt(target: Exclude<SessionStage, 'complete'>, examId: ExamId = 11): SessionState {
  let session = createSession(examId, 'practice', NOW_MS);
  while (session.stage !== target) {
    if (session.stage === 'break') {
      session = sessionReducer(session, {
        type: 'CONTINUE_BREAK',
        stage: 'break',
        nowMs: Math.max(NOW_MS, session.stageStartedAtMs),
      });
    } else if (session.stage !== 'complete') {
      session = sessionReducer(session, {
        type: 'SUBMIT_STAGE',
        stage: session.stage,
        nowMs: Math.max(NOW_MS, session.stageStartedAtMs),
      });
    }
  }
  return session;
}

function timedSessionAt(target: Exclude<SessionStage, 'complete'>, startedAtMs = NOW_MS): SessionState {
  let session = createSession(11, 'timed', startedAtMs);
  while (session.stage !== target) {
    if (session.stage === 'break') {
      session = sessionReducer(session, {
        type: 'CONTINUE_BREAK',
        stage: 'break',
        nowMs: session.deadlineMs!,
      });
    } else if (session.stage !== 'complete') {
      session = sessionReducer(session, {
        type: 'SUBMIT_STAGE',
        stage: session.stage,
        nowMs: session.deadlineMs!,
      });
    }
  }
  return session;
}

function renderRunner(
  exam: Exam = validExam(11),
  initialSession: SessionState = createSession(11, 'practice', NOW_MS),
  now: () => number = () => NOW_MS,
) {
  const onPersist = vi.fn<(session: SessionState) => void>();
  const onExitCheckpoint = vi.fn<(session: SessionState) => void>();
  const onComplete = vi.fn();
  const view = render(
    <ExamRunner
      exam={exam}
      initialSession={initialSession}
      onPersist={onPersist}
      onExitCheckpoint={onExitCheckpoint}
      onComplete={onComplete}
      onReturnToCatalog={vi.fn()}
      now={now}
    />,
  );
  return { ...view, onPersist, onExitCheckpoint, onComplete };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

beforeEach(() => {
  localStorage.clear();
});

describe('ExamRunner', () => {
  it('renders an accessible radio group and selects an MC answer by click', async () => {
    const user = userEvent.setup();
    const question = readingQuestion(1, 1);
    const { onPersist } = renderRunner(examWith(question));

    expect(screen.getByRole('radiogroup', { name: /answer choices/i })).toBeVisible();
    const choiceC = screen.getByRole('radio', { name: /option c/i });
    await user.click(choiceC);

    expect(choiceC).toHaveAttribute('aria-checked', 'true');
    expect(onPersist).toHaveBeenLastCalledWith(
      expect.objectContaining({ answers: { [question.id]: 'C' } }),
    );
  });

  it('supports Space and Enter for MC answer selection', async () => {
    const user = userEvent.setup();
    const question = readingQuestion(1, 1);
    const { onPersist } = renderRunner(examWith(question));
    const choices = screen.getByRole('radiogroup', { name: /answer choices/i });

    choices.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('radio', { name: /option a/i })).toHaveAttribute('aria-checked', 'true');

    const choiceB = screen.getByRole('radio', { name: /option b/i });
    choiceB.focus();
    await user.keyboard(' ');
    expect(choiceB).toHaveAttribute('aria-checked', 'true');
    expect(onPersist).toHaveBeenLastCalledWith(
      expect.objectContaining({ answers: { [question.id]: 'B' } }),
    );
  });

  it('accepts typed SPR responses and persists the exact entered value', async () => {
    const user = userEvent.setup();
    const question = mathSprQuestion(1, 18);
    const { onPersist } = renderRunner(
      examWith(question),
      practiceSessionAt('math-m1'),
    );
    const response = screen.getByRole('textbox', { name: /response/i });

    await user.type(response, '5');

    expect(response).toHaveValue('5');
    expect(onPersist).toHaveBeenLastCalledWith(
      expect.objectContaining({ answers: { [question.id]: '5' } }),
    );
  });

  it('navigates both directions, moves focus to the new question, and persists each state mutation', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    const { onPersist } = renderRunner(examWith(first, second));

    await user.click(screen.getByRole('button', { name: /next question/i }));
    expect(screen.getByRole('heading', { name: /question 2/i })).toHaveFocus();
    expect(onPersist).toHaveBeenCalledTimes(1);
    expect(onPersist.mock.calls[0]![0].currentQuestionIndex).toBe(1);

    await user.click(screen.getByRole('radio', { name: /option a/i }));
    expect(onPersist).toHaveBeenCalledTimes(2);
    expect(onPersist.mock.calls[1]![0].answers[second.id]).toBe('A');

    await user.click(screen.getByRole('button', { name: /mark for review/i }));
    expect(screen.getByRole('button', { name: /mark for review/i })).toHaveAttribute('aria-pressed', 'true');
    expect(onPersist).toHaveBeenCalledTimes(3);
    expect(onPersist.mock.calls[2]![0].flaggedQuestionIds).toContain(second.id);

    await user.click(screen.getByRole('button', { name: /previous question/i }));
    expect(screen.getByRole('heading', { name: /question 1/i })).toHaveFocus();
    expect(onPersist).toHaveBeenCalledTimes(4);
    expect(onPersist.mock.calls[3]![0].currentQuestionIndex).toBe(0);
  });

  it('eliminates an MC option without answering or selecting it', async () => {
    const user = userEvent.setup();
    const question = readingQuestion(1, 1);
    const { onPersist } = renderRunner(examWith(question));
    const choiceA = screen.getByRole('radio', { name: /option a/i });

    await user.click(screen.getByRole('button', { name: /eliminate option a/i }));

    expect(screen.getByRole('button', { name: /eliminate option a/i })).toHaveAttribute('aria-pressed', 'true');
    expect(choiceA).toHaveAttribute('aria-checked', 'false');
    expect(onPersist.mock.calls.every(([state]) => state.answers[question.id] === undefined)).toBe(true);
    expect(onPersist.mock.calls.at(-1)?.[0].eliminatedOptionsByQuestion[question.id]).toEqual(['A']);
  });

  it.each(['{Enter}', ' '])('lets %s toggle elimination without selecting the radio', async (key) => {
    const user = userEvent.setup();
    const question = readingQuestion(1, 1);
    const { onPersist } = renderRunner(examWith(question));
    const eliminate = screen.getByRole('button', { name: /eliminate option b/i });

    eliminate.focus();
    await user.keyboard(key);

    expect(eliminate).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('radio', { name: /option b/i })).toHaveAttribute('aria-checked', 'false');
    expect(onPersist.mock.calls.every(([state]) => state.answers[question.id] === undefined)).toBe(true);
  });

  it('shows answered, unanswered, and flagged review states in a modal and confirms omissions before module submission', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    const third = readingQuestion(1, 3);
    const nextModuleQuestion = readingQuestion(2, 1);
    let initialSession = createSession(11, 'practice', NOW_MS);
    initialSession = sessionReducer(initialSession, {
      type: 'SET_ANSWER',
      stage: 'rw-m1',
      questionId: first.id,
      answer: 'B',
    });
    initialSession = sessionReducer(initialSession, {
      type: 'TOGGLE_FLAG',
      stage: 'rw-m1',
      questionId: second.id,
    });
    const { onPersist, onComplete } = renderRunner(
      examWith(first, second, third, nextModuleQuestion),
      initialSession,
    );

    const openReview = screen.getByRole('button', { name: /review module/i });
    await user.click(openReview);
    const review = screen.getByRole('dialog', { name: /review module/i });
    expect(review).toHaveAttribute('aria-modal', 'true');
    expect(within(review).getByRole('button', { name: /question 1.*answered/i })).toBeVisible();
    expect(within(review).getByRole('button', { name: /question 2(?=.*flagged)(?=.*unanswered)/i })).toBeVisible();
    expect(within(review).getByRole('button', { name: /question 3.*unanswered/i })).toBeVisible();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: /review module/i })).not.toBeInTheDocument();
    expect(openReview).toHaveFocus();

    await user.click(openReview);
    const reopenedReview = screen.getByRole('dialog', { name: /review module/i });
    await user.click(within(reopenedReview).getByRole('button', { name: /submit module/i }));

    const confirmation = screen.getByRole('alertdialog', { name: /unanswered/i });
    expect(confirmation).toHaveAttribute('aria-modal', 'true');
    expect(within(confirmation).getByRole('heading', { name: /unanswered/i })).toBeVisible();
    expect(onComplete).not.toHaveBeenCalled();
    await user.click(within(confirmation).getByRole('button', { name: /submit/i }));

    expect(onComplete).not.toHaveBeenCalled();
    expect(screen.getByText(nextModuleQuestion.stem)).toBeVisible();
    expect(screen.queryByText(first.stem)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /previous question/i })).toBeDisabled();
    expect(onPersist.mock.calls.some(([state]) =>
      state.stage === 'rw-m2' && state.submittedStages.includes('rw-m1'),
    )).toBe(true);
  });

  it('shows a separate passage and question pane, then a centered single pane without a passage', () => {
    const passageQuestion = readingQuestion(1, 1);
    const split = renderRunner(examWith(passageQuestion));
    const passagePane = screen.getByRole('region', { name: /passage/i });
    const questionPane = screen.getByRole('region', { name: /question/i });
    const splitLayout = split.container.querySelector('.runner-layout--split');

    expect(splitLayout).not.toBeNull();
    expect(splitLayout).toContainElement(passagePane);
    expect(splitLayout).toContainElement(questionPane);

    cleanup();
    const standaloneQuestion = mathQuestion(1, 1);
    const centered = renderRunner(examWith(standaloneQuestion), practiceSessionAt('math-m1'));
    const centeredLayout = centered.container.querySelector('.runner-layout--centered');

    expect(screen.queryByRole('region', { name: /passage/i })).not.toBeInTheDocument();
    expect(centeredLayout).not.toBeNull();
    expect(centeredLayout).toContainElement(screen.getByRole('region', { name: /question/i }));
  });

  it('keeps Practice solutions hidden until Check answer is activated', async () => {
    const user = userEvent.setup();
    const question = readingQuestion(1, 1);
    renderRunner(examWith(question));

    expect(screen.queryByText(question.solution)).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /option b/i }));
    expect(screen.queryByText(question.solution)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /check answer/i }));

    expect(screen.getByText(question.solution)).toBeVisible();
  });

  it('never reveals a solution in Timed mode and expires the module exactly at the deadline', async () => {
    vi.useFakeTimers();
    const question = readingQuestion(1, 1);
    const exam = examWith(question);
    let currentTime = NOW_MS;
    const initialSession = createSession(11, 'timed', NOW_MS);
    const answeredSession = sessionReducer(initialSession, {
      type: 'SET_ANSWER',
      stage: 'rw-m1',
      questionId: question.id,
      answer: question.correctAnswer,
    });
    const { onPersist } = renderRunner(exam, answeredSession, () => currentTime);

    expect(screen.queryByText(question.solution)).not.toBeInTheDocument();

    currentTime = initialSession.deadlineMs! - 1_000;
    await act(async () => {
      vi.advanceTimersByTime(1_000);
    });
    expect(onPersist.mock.calls.some(([state]) => state.submittedStages.includes('rw-m1'))).toBe(false);

    currentTime = initialSession.deadlineMs!;
    await act(async () => {
      vi.advanceTimersByTime(1_000);
    });

    expect(onPersist.mock.calls.some(([state]) =>
      state.stage === 'rw-m2' && state.submittedStages.includes('rw-m1'),
    )).toBe(true);
    expect(onPersist.mock.calls.some(([state]) => state.stage === 'rw-m2')).toBe(true);
    expect(onPersist.mock.calls.some(([state]) =>
      state.stage === 'rw-m2' && state.secondsByQuestion[question.id] === 1_920,
    )).toBe(true);
  });

  it('closes an unanswered confirmation when the timed module expires underneath it', () => {
    vi.useFakeTimers();
    const question = readingQuestion(1, 1);
    const initialSession = createSession(11, 'timed', NOW_MS);
    let currentTime = NOW_MS;
    const { onPersist } = renderRunner(
      examWith(question, readingQuestion(1, 2), readingQuestion(2, 1)),
      initialSession,
      () => currentTime,
    );

    fireEvent.click(screen.getByRole('button', { name: /submit module/i }));
    expect(screen.getByRole('alertdialog', { name: /unanswered/i })).toBeVisible();

    currentTime = initialSession.deadlineMs!;
    act(() => {
      vi.advanceTimersByTime(1_000);
    });

    expect(screen.queryByRole('alertdialog', { name: /unanswered/i })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /question 1/i })).toHaveFocus();
    expect(onPersist.mock.calls.some(([state]) =>
      state.stage === 'rw-m2' && state.submittedStages.includes('rw-m1'),
    )).toBe(true);
    expect(onPersist.mock.calls.some(([state]) => state.submittedStages.includes('rw-m2'))).toBe(false);
  });

  it('expires before accepting an answer when a user acts just past the deadline between ticks', async () => {
    const user = userEvent.setup();
    const question = readingQuestion(1, 1);
    const initialSession = createSession(11, 'timed', NOW_MS);
    let currentTime = NOW_MS;
    const { onPersist } = renderRunner(examWith(question, readingQuestion(2, 1)), initialSession, () => currentTime);
    currentTime = initialSession.deadlineMs! + 1;

    await user.click(screen.getByRole('radio', { name: /option b/i }));

    expect(screen.getByText(readingQuestion(2, 1).stem)).toBeVisible();
    expect(onPersist.mock.calls.some(([state]) => state.answers[question.id] === 'B')).toBe(false);
  });

  it('expires before accepting navigation when a user acts just past the deadline between ticks', async () => {
    const user = userEvent.setup();
    const question = readingQuestion(1, 1);
    const initialSession = createSession(11, 'timed', NOW_MS);
    let currentTime = NOW_MS;
    const { onPersist } = renderRunner(
      examWith(question, readingQuestion(1, 2), readingQuestion(2, 1)),
      initialSession,
      () => currentTime,
    );
    currentTime = initialSession.deadlineMs! + 1;

    await user.click(screen.getByRole('button', { name: /next question/i }));

    expect(screen.getByText(readingQuestion(2, 1).stem)).toBeVisible();
    expect(onPersist.mock.calls.some(([state]) => state.stage === 'rw-m1' && state.currentQuestionIndex === 1)).toBe(false);
  });

  it('expires before opening submit confirmation when submission occurs just past the deadline', async () => {
    const user = userEvent.setup();
    const initialSession = createSession(11, 'timed', NOW_MS);
    let currentTime = NOW_MS;
    renderRunner(examWith(readingQuestion(1, 1), readingQuestion(1, 2), readingQuestion(2, 1)), initialSession, () => currentTime);
    currentTime = initialSession.deadlineMs!;

    await user.click(screen.getByRole('button', { name: /submit module/i }));

    expect(screen.queryByRole('alertdialog', { name: /unanswered/i })).not.toBeInTheDocument();
    expect(screen.getByText(readingQuestion(2, 1).stem)).toBeVisible();
  });

  it('persists fractional time for the outgoing question on navigation and submission', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    let currentTime = NOW_MS;
    const { onPersist } = renderRunner(examWith(first, second), createSession(11, 'practice', NOW_MS), () => currentTime);

    currentTime += 2_250;
    await user.click(screen.getByRole('button', { name: /next question/i }));
    expect(onPersist).toHaveBeenLastCalledWith(expect.objectContaining({
      secondsByQuestion: { [first.id]: 2.25 },
    }));

    currentTime += 1_375;
    await user.click(screen.getByRole('button', { name: /submit module/i }));
    await user.click(within(screen.getByRole('alertdialog', { name: /unanswered/i })).getByRole('button', { name: /submit/i }));
    expect(onPersist.mock.calls.some(([state]) =>
      state.stage === 'rw-m2' && state.secondsByQuestion[second.id] === 1.375,
    )).toBe(true);
  });

  it('closes review on module and break transitions and focuses each incoming heading', async () => {
    const user = userEvent.setup();
    const rw1 = readingQuestion(1, 1);
    const rw2 = readingQuestion(2, 1);
    const math1 = mathQuestion(1, 1);
    renderRunner(examWith(rw1, rw2, math1));

    await user.click(screen.getByRole('button', { name: /review module/i }));
    await user.click(within(screen.getByRole('dialog', { name: /review module/i })).getByRole('button', { name: /submit module/i }));
    await user.click(within(screen.getByRole('alertdialog', { name: /unanswered/i })).getByRole('button', { name: /submit/i }));
    expect(screen.queryByRole('dialog', { name: /review module/i })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /question 1/i })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: /review module/i }));
    await user.click(within(screen.getByRole('dialog', { name: /review module/i })).getByRole('button', { name: /submit module/i }));
    await user.click(within(screen.getByRole('alertdialog', { name: /unanswered/i })).getByRole('button', { name: /submit/i }));
    expect(screen.getByRole('heading', { name: /scheduled break/i })).toHaveFocus();
    expect(screen.queryByRole('dialog', { name: /review module/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /continue to math/i }));
    expect(screen.getByRole('heading', { name: /question 1/i })).toHaveFocus();
  });

  it('calls onComplete only after the final module is submitted', async () => {
    const user = userEvent.setup();
    const finalQuestion = mathQuestion(2, 22);
    let currentTime = NOW_MS;
    const { onPersist, onComplete } = renderRunner(
      examWith(finalQuestion),
      practiceSessionAt('math-m2'),
      () => currentTime,
    );

    await user.click(screen.getByRole('button', { name: /submit module/i }));
    expect(onComplete).not.toHaveBeenCalled();
    const confirmation = screen.getByRole('alertdialog', { name: /unanswered/i });
    currentTime += 3_250;
    await user.click(within(confirmation).getByRole('button', { name: /submit/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0]?.[1]).toMatchObject({
      stage: 'complete',
      submittedStages: ['rw-m1', 'rw-m2', 'math-m1', 'math-m2'],
    });
    expect(onPersist.mock.calls.some(([state]) => state.stage === 'complete')).toBe(false);
    expect(onComplete.mock.calls[0]?.[0].pacing.secondsByQuestion[finalQuestion.id]).toBe(3.25);
  });

  it('loads Practice question content after mode confirmation and persists runner changes through AppShell', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    const exam = examWith(first, second);
    const { repository, get } = repositoryFor(exam);
    render(<AppShell repository={repository} />);

    expect(get).not.toHaveBeenCalled();
    expect(screen.queryByText(first.stem)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    expect(get).not.toHaveBeenCalled();
    expect(screen.queryByText(first.stem)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /practice/i }));

    expect(get).toHaveBeenCalledWith(11);
    expect(screen.getByText(first.stem)).toBeVisible();
    expect(screen.queryByRole('heading', { name: /advanced exams/i })).not.toBeInTheDocument();
    expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).not.toBeNull();

    await user.click(screen.getByRole('radio', { name: /option b/i }));
    await user.click(screen.getByRole('button', { name: /next question/i }));

    expect(screen.getByText(second.stem)).toBeVisible();
    expect(loadPersistedState(localStorage).activeSession).toMatchObject({
      examId: 11,
      mode: 'practice',
      currentQuestionIndex: 1,
      answers: { [first.id]: 'B' },
    });
  });

  it('resumes the saved session in the runner without creating a replacement session', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    const exam = examWith(first, second);
    const { repository, get } = repositoryFor(exam);
    let savedSession = createSession(11, 'practice', NOW_MS);
    savedSession = sessionReducer(savedSession, {
      type: 'SET_ANSWER',
      stage: 'rw-m1',
      questionId: first.id,
      answer: 'B',
    });
    savedSession = sessionReducer(savedSession, {
      type: 'NAVIGATE',
      stage: 'rw-m1',
      index: 1,
    });
    expect(savePersistedState(localStorage, {
      version: 1,
      activeSession: savedSession,
      completedAttempts: [],
    })).toBe(true);
    const createSessionSpy = vi.spyOn(sessionApi, 'createSession');

    render(<AppShell repository={repository} />);
    expect(get).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /resume exam 11/i })).toBeVisible();
    await user.click(screen.getByRole('button', { name: /resume exam 11/i }));

    expect(get).toHaveBeenCalledWith(11);
    expect(createSessionSpy).not.toHaveBeenCalled();
    expect(screen.getByText(second.stem)).toBeVisible();
    expect(screen.queryByRole('heading', { name: /advanced exams/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /previous question/i }));
    expect(screen.getByRole('radio', { name: /option b/i })).toHaveAttribute('aria-checked', 'true');
    expect(loadPersistedState(localStorage).activeSession).toMatchObject({
      currentQuestionIndex: 0,
      answers: { [first.id]: 'B' },
    });
  });

  it('retains answer, flag, and navigation mutations after failed same-stage writes and catalog resume', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    const exam = examWith(first, second);
    const { repository } = repositoryFor(exam);
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice/i }));
    const durableBase = localStorage.getItem(GAUNTLET_STORAGE_KEY);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });

    await user.click(screen.getByRole('radio', { name: /option b/i }));
    await user.click(screen.getByRole('button', { name: /mark for review/i }));
    await user.click(screen.getByRole('button', { name: /next question/i }));
    await user.click(screen.getByRole('button', { name: /return to exam catalog/i }));
    await user.click(screen.getByRole('button', { name: /resume exam 11/i }));

    expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).toBe(durableBase);
    expect(screen.getByText(second.stem)).toBeVisible();
    expect(screen.getByRole('button', { name: /mark for review/i })).toHaveAttribute('aria-pressed', 'false');
    await user.click(screen.getByRole('button', { name: /previous question/i }));
    expect(screen.getByRole('radio', { name: /option b/i })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('button', { name: /mark for review/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('exits a stale runner after a delivered storage event advances the durable session', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    const { repository } = repositoryFor(examWith(first, second));
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice/i }));
    const durable = loadPersistedState(localStorage);
    const active = durable.activeSession!;
    const advanced = sessionReducer(active, { type: 'NAVIGATE', stage: 'rw-m1', index: 1 });
    savePersistedState(localStorage, { ...durable, activeSession: advanced });
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', {
        key: GAUNTLET_STORAGE_KEY,
        newValue: localStorage.getItem(GAUNTLET_STORAGE_KEY),
        storageArea: localStorage,
      }));
    });

    expect(screen.queryByRole('region', { name: /exam runner/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /resume exam 11/i })).toBeVisible();
    expect(loadPersistedState(localStorage).activeSession?.currentQuestionIndex).toBe(1);
  });

  it('detects an undispatched external change before a stale answer write', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const { repository } = repositoryFor(examWith(first));
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice/i }));
    savePersistedState(localStorage, {
      version: 1,
      activeSession: createSession(12, 'practice', NOW_MS + 1),
      completedAttempts: [],
    });

    await user.click(screen.getByRole('radio', { name: /option b/i }));

    expect(loadPersistedState(localStorage).activeSession?.examId).toBe(12);
    expect(screen.queryByRole('region', { name: /exam runner/i })).not.toBeInTheDocument();
  });

  it('does not overwrite Exam 12 when a stale final confirmation races with external completion', async () => {
    const user = userEvent.setup();
    const finalQuestion = mathQuestion(2, 22);
    const exam = examWith(finalQuestion);
    const { repository } = repositoryFor(exam);
    const finalSession = practiceSessionAt('math-m2');
    savePersistedState(localStorage, { version: 1, activeSession: finalSession, completedAttempts: [] });
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /resume exam 11/i }));
    await user.click(screen.getByRole('button', { name: /submit module/i }));

    const externalHistory = {
      attemptId: finalSession.attemptId,
      examId: 11 as const,
      mode: 'practice' as const,
      completedAtMs: NOW_MS + 10,
      result: scoreAttempt(exam, finalSession.answers, finalSession.secondsByQuestion),
    };
    savePersistedState(localStorage, {
      version: 1,
      activeSession: createSession(12, 'practice', NOW_MS + 11),
      completedAttempts: [externalHistory],
    });

    await user.click(within(screen.getByRole('alertdialog', { name: /unanswered/i })).getByRole('button', { name: /submit/i }));

    const after = loadPersistedState(localStorage);
    expect(after.activeSession?.examId).toBe(12);
    expect(after.completedAttempts.filter(({ attemptId }) => attemptId === finalSession.attemptId)).toHaveLength(1);
  });

  it('keeps normal completions distinct when another exam has the same attempt ID', async () => {
    const user = userEvent.setup();
    const exam11 = validExam(11);
    const exam12 = validExam(12);
    const repository = repositoryForExams(exam11, exam12);
    const sharedAttemptId = 'task9-cross-exam-collision';
    const existingAttempt = {
      attemptId: sharedAttemptId,
      examId: 11 as const,
      mode: 'practice' as const,
      completedAtMs: NOW_MS,
      result: scoreAttempt(exam11, {}, {}),
    };
    const activeSession = { ...practiceSessionAt('math-m2', 12), attemptId: sharedAttemptId };
    savePersistedState(localStorage, {
      version: 1,
      activeSession,
      completedAttempts: [existingAttempt],
    });

    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /resume exam 12/i }));
    await user.click(screen.getByRole('button', { name: /submit module/i }));
    await user.click(within(screen.getByRole('alertdialog', { name: /unanswered/i }))
      .getByRole('button', { name: /submit/i }));

    await waitFor(() => expect(loadPersistedState(localStorage).completedAttempts).toHaveLength(2));
    const attempts = loadPersistedState(localStorage).completedAttempts;
    expect(attempts.map(({ examId, attemptId }) => [examId, attemptId])).toEqual([
      [11, sharedAttemptId],
      [12, sharedAttemptId],
    ]);
    expect(screen.getByRole('heading', { name: 'Exam 12 results' })).toBeVisible();
  });

  it('recovers a terminal attempt when another exam has the same attempt ID', async () => {
    const exam11 = validExam(11);
    const exam12 = validExam(12);
    const repository = repositoryForExams(exam11, exam12);
    const sharedAttemptId = 'task9-terminal-cross-exam-collision';
    const existingAttempt = {
      attemptId: sharedAttemptId,
      examId: 11 as const,
      mode: 'practice' as const,
      completedAtMs: NOW_MS,
      result: scoreAttempt(exam11, {}, {}),
    };
    const beforeTerminal = practiceSessionAt('math-m2', 12);
    const terminal = {
      ...sessionReducer(beforeTerminal, {
        type: 'SUBMIT_STAGE',
        stage: 'math-m2',
        nowMs: NOW_MS + 1,
      }),
      attemptId: sharedAttemptId,
    };
    savePersistedState(localStorage, {
      version: 1,
      activeSession: terminal,
      completedAttempts: [existingAttempt],
    });

    render(<AppShell repository={repository} />);

    await waitFor(() => expect(loadPersistedState(localStorage).activeSession).toBeNull());
    const attempts = loadPersistedState(localStorage).completedAttempts;
    expect(attempts.map(({ examId, attemptId }) => [examId, attemptId])).toEqual([
      [11, sharedAttemptId],
      [12, sharedAttemptId],
    ]);
    expect(screen.getByRole('heading', { name: 'Exam 12 results' })).toBeVisible();
  });

  it('keeps a failed atomic terminal save in memory without claiming it is durable, and resumes disk after reload', async () => {
    const user = userEvent.setup();
    const finalQuestion = mathQuestion(2, 22);
    const exam = examWith(finalQuestion);
    const { repository } = repositoryFor(exam);
    const finalSession = practiceSessionAt('math-m2');
    savePersistedState(localStorage, { version: 1, activeSession: finalSession, completedAttempts: [] });
    const diskBefore = localStorage.getItem(GAUNTLET_STORAGE_KEY);
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    const firstRender = render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /resume exam 11/i }));
    await user.click(screen.getByRole('button', { name: /submit module/i }));
    await user.click(within(screen.getByRole('alertdialog', { name: /unanswered/i })).getByRole('button', { name: /submit/i }));

    expect(screen.getByRole('status')).toHaveTextContent(/could not be saved to storage/i);
    expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).toBe(diskBefore);
    expect(loadPersistedState(localStorage).completedAttempts).toHaveLength(0);

    firstRender.unmount();
    setItem.mockRestore();
    render(<AppShell repository={repository} />);
    await waitFor(() => expect(screen.getByRole('button', { name: /resume exam 11/i })).toBeVisible());
    expect(loadPersistedState(localStorage).activeSession?.stage).toBe('math-m2');
  });

  it('recovers a valid legacy terminal session into completed history once', async () => {
    const finalQuestion = mathQuestion(2, 22);
    const exam = examWith(finalQuestion);
    const { repository } = repositoryFor(exam);
    let terminal = practiceSessionAt('math-m2');
    terminal = sessionReducer(terminal, {
      type: 'SUBMIT_STAGE',
      stage: 'math-m2',
      nowMs: NOW_MS + 1,
    });
    const legacySession = Object.fromEntries(
      Object.entries(terminal).filter(([key]) => key !== 'attemptId' && key !== 'revision'),
    );
    localStorage.setItem(GAUNTLET_STORAGE_KEY, JSON.stringify({
      version: 1,
      activeSession: legacySession,
      completedAttempts: [],
    }));

    render(<AppShell repository={repository} />);

    await waitFor(() => expect(loadPersistedState(localStorage).activeSession).toBeNull());
    const recovered = loadPersistedState(localStorage);
    expect(recovered.completedAttempts).toHaveLength(1);
    expect(recovered.completedAttempts[0]?.attemptId).toBe(
      `legacy-11-practice-${terminal.stageStartedAtMs.toString(36)}`,
    );
    expect(screen.queryByRole('button', { name: /resume exam 11/i })).not.toBeInTheDocument();
  });

  it('persists fractional question time before returning to the catalog', async () => {
    let currentTime = NOW_MS;
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime);
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const { repository } = repositoryFor(examWith(first));
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice/i }));
    await screen.findByRole('region', { name: /exam runner/i });
    currentTime = NOW_MS + 1_250;

    await user.click(screen.getByRole('button', { name: /return to exam catalog/i }));

    await waitFor(() => expect(loadPersistedState(localStorage).activeSession?.secondsByQuestion[first.id]).toBe(1.25));
  });

  it('keeps the last durable base through a temporary storage read failure, then saves answer and flag', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const { repository } = repositoryFor(examWith(first));
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice/i }));
    await user.click(screen.getByRole('button', { name: /return to exam catalog/i }));
    const durableBase = localStorage.getItem(GAUNTLET_STORAGE_KEY);
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Temporary read failure', 'SecurityError');
    });

    await user.click(screen.getByRole('button', { name: /resume exam 11/i }));
    await user.click(screen.getByRole('radio', { name: /option b/i }));
    await act(async () => {
      for (let index = 0; index < 6; index += 1) await Promise.resolve();
    });
    getItem.mockRestore();
    await user.click(screen.getByRole('button', { name: /mark for review/i }));

    await waitFor(() => expect(loadPersistedState(localStorage).activeSession).toMatchObject({
      answers: { [first.id]: 'B' },
      flaggedQuestionIds: [first.id],
    }));
    expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).not.toBe(durableBase);
  });

  it('checkpoints nine seconds on pagehide and does not count them again after reload', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    let currentTime = NOW_MS;
    const original = renderRunner(examWith(first, second), createSession(11, 'practice', NOW_MS), () => currentTime);

    currentTime += 9_000;
    fireEvent(window, new Event('pagehide'));
    const checkpoint = original.onPersist.mock.calls
      .map(([state]) => state)
      .find((state) => state.secondsByQuestion[first.id] === 9);
    expect(checkpoint).toBeDefined();
    original.unmount();

    if (!checkpoint) throw new Error('Expected pagehide to persist a pacing checkpoint');
    const resumed = renderRunner(examWith(first, second), checkpoint, () => currentTime);
    currentTime += 1_000;
    await user.click(screen.getByRole('button', { name: /next question/i }));

    expect(resumed.onPersist.mock.calls.some(([state]) => state.secondsByQuestion[first.id] === 10)).toBe(true);
    expect(resumed.onPersist.mock.calls.every(([state]) => state.secondsByQuestion[first.id] !== 18)).toBe(true);
  });

  it('serializes two AppShell starts that interleave during the compare/write gap', async () => {
    const user = userEvent.setup();
    const exam11 = examWith(readingQuestion(1, 1));
    const exam12 = validExam(12);
    const repository = repositoryForExams(exam11, exam12);
    const firstView = render(<AppShell repository={repository} />);
    const secondView = render(<AppShell repository={repository} />);
    await user.click(within(firstView.container).getByRole('button', { name: /start exam 11/i }));
    await user.click(within(secondView.container).getByRole('button', { name: /start exam 12/i }));

    const oldLocks = Object.getOwnPropertyDescriptor(navigator, 'locks');
    let locked = false;
    const queue: Array<() => void> = [];
    const locks = {
      request: vi.fn((_name: string, callback: () => unknown) => new Promise((resolve, reject) => {
        const run = (): void => {
          locked = true;
          const release = (): void => {
            const next = queue.shift();
            if (next) next();
            else locked = false;
          };
          try {
            Promise.resolve(callback()).then(resolve, reject).then(release, release);
          } catch (error) {
            reject(error);
            release();
          }
        };
        if (locked) queue.push(run);
        else run();
      })),
    };
    Object.defineProperty(navigator, 'locks', { configurable: true, value: locks });

    let readCount = 0;
    let interleaved = false;
    const originalGetItem = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, key) {
      const value = originalGetItem.call(this, key);
      if (key === GAUNTLET_STORAGE_KEY && ++readCount === 2) {
        interleaved = true;
        fireEvent.click(within(secondView.container).getByRole('button', { name: /practice mode/i }));
      }
      return value;
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem');

    try {
      await user.click(within(firstView.container).getByRole('button', { name: /practice mode/i }));
      await waitFor(() => expect(within(firstView.container).getByRole('region', { name: /exam runner/i })).toBeVisible());
      await waitFor(() => expect(within(secondView.container).queryByRole('region', { name: /exam runner/i })).not.toBeInTheDocument());

      expect(setItem).toHaveBeenCalledTimes(1);
      expect(loadPersistedState(localStorage).activeSession?.examId).toBe(11);
      expect(within(firstView.container).getByRole('region', { name: /exam runner/i })).toBeVisible();
      expect(within(secondView.container).getByRole('status')).toHaveTextContent(/changed in another tab/i);
      expect(interleaved).toBe(true);
    } finally {
      vi.restoreAllMocks();
      if (oldLocks) Object.defineProperty(navigator, 'locks', oldLocks);
      else Reflect.deleteProperty(navigator, 'locks');
    }
  });

  it('finalizes Math M2 atomically when returning after its deadline', async () => {
    const user = userEvent.setup();
    const finalQuestion = mathQuestion(2, 22);
    const exam = examWith(finalQuestion);
    const { repository } = repositoryFor(exam);
    const finalSession = timedSessionAt('math-m2');
    savePersistedState(localStorage, { version: 1, activeSession: finalSession, completedAttempts: [] });
    let currentTime = finalSession.deadlineMs! - 9_000;
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime);
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /resume exam 11/i }));
    currentTime = finalSession.deadlineMs! + 1;

    await user.click(screen.getByRole('button', { name: /return to exam catalog/i }));

    await waitFor(() => expect(loadPersistedState(localStorage).activeSession).toBeNull());
    expect(setItem.mock.calls.filter(([key]) => key === GAUNTLET_STORAGE_KEY)).toHaveLength(1);
    expect(loadPersistedState(localStorage).completedAttempts).toHaveLength(1);
    expect(loadPersistedState(localStorage).completedAttempts[0]?.result.pacing.secondsByQuestion[finalQuestion.id]).toBe(9);
  });

  it('rejects queued autosaves from an invalidated runner after Resume adopts the same attempt', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    const exam = examWith(first, second);
    const { repository } = repositoryFor(exam);
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice/i }));
    const before = loadPersistedState(localStorage);
    const originalSession = before.activeSession!;
    const locks = installHeldNativeLikeLocks();

    try {
      await user.click(screen.getByRole('radio', { name: /option b/i }));
      await waitFor(() => expect(locks.request).toHaveBeenCalledTimes(1));
      await user.click(screen.getByRole('button', { name: /mark for review/i }));
      await user.click(screen.getByRole('button', { name: /next question/i }));
      await user.click(screen.getByRole('button', { name: /previous question/i }));

      let external = sessionReducer(originalSession, {
        type: 'SET_ANSWER', stage: 'rw-m1', questionId: first.id, answer: 'C',
      });
      external = sessionReducer(external, { type: 'TOGGLE_FLAG', stage: 'rw-m1', questionId: first.id });
      external = sessionReducer(external, { type: 'NAVIGATE', stage: 'rw-m1', index: 1 });
      const outsideHistory = {
        attemptId: 'external-exam-12-attempt',
        examId: 12 as const,
        mode: 'practice' as const,
        completedAtMs: NOW_MS + 1,
        result: scoreAttempt(validExam(12), {}, {}),
      };
      savePersistedState(localStorage, {
        version: 1,
        activeSession: external,
        completedAttempts: [outsideHistory],
      });
      const externalRaw = localStorage.getItem(GAUNTLET_STORAGE_KEY);
      act(() => window.dispatchEvent(new StorageEvent('storage', {
        key: GAUNTLET_STORAGE_KEY,
        newValue: externalRaw,
        storageArea: localStorage,
      })));
      expect(screen.queryByRole('region', { name: /exam runner/i })).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /resume exam 11/i }));
      expect(screen.getByText(second.stem)).toBeVisible();
      await locks.release();
      await flushRunnerMicrotasks();

      expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).toBe(externalRaw);
      expect(loadPersistedState(localStorage)).toEqual({
        version: 1,
        activeSession: external,
        completedAttempts: [outsideHistory],
      });
      expect(screen.getByText(second.stem)).toBeVisible();
    } finally {
      locks.discard();
      locks.restore();
    }
  });

  it('rejects queued completion from an invalidated runner after Resume adopts the same attempt', async () => {
    const user = userEvent.setup();
    const finalQuestion = mathQuestion(2, 22);
    const exam = examWith(finalQuestion);
    const { repository } = repositoryFor(exam);
    const initialSession = practiceSessionAt('math-m2');
    savePersistedState(localStorage, { version: 1, activeSession: initialSession, completedAttempts: [] });
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /resume exam 11/i }));
    const locks = installHeldNativeLikeLocks();

    try {
      await user.click(screen.getByRole('button', { name: /submit module/i }));
      await user.click(within(screen.getByRole('alertdialog', { name: /unanswered/i })).getByRole('button', { name: /submit/i }));
      await waitFor(() => expect(locks.request).toHaveBeenCalledTimes(1));

      const external: SessionState = {
        ...initialSession,
        answers: { [finalQuestion.id]: 'B' },
        flaggedQuestionIds: [finalQuestion.id],
      };
      const outsideHistory = {
        attemptId: 'external-exam-12-attempt',
        examId: 12 as const,
        mode: 'practice' as const,
        completedAtMs: NOW_MS + 1,
        result: scoreAttempt(validExam(12), {}, {}),
      };
      savePersistedState(localStorage, {
        version: 1,
        activeSession: external,
        completedAttempts: [outsideHistory],
      });
      const externalRaw = localStorage.getItem(GAUNTLET_STORAGE_KEY);
      act(() => window.dispatchEvent(new StorageEvent('storage', {
        key: GAUNTLET_STORAGE_KEY,
        newValue: externalRaw,
        storageArea: localStorage,
      })));
      await user.click(screen.getByRole('button', { name: /resume exam 11/i }));
      await locks.release();
      await flushRunnerMicrotasks();

      expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).toBe(externalRaw);
      expect(loadPersistedState(localStorage)).toEqual({
        version: 1,
        activeSession: external,
        completedAttempts: [outsideHistory],
      });
      expect(screen.getByRole('region', { name: /exam runner/i })).toBeVisible();
    } finally {
      locks.discard();
      locks.restore();
    }
  });

  it('locks every runner control while catalog return persistence is held', async () => {
    const user = userEvent.setup();
    vi.spyOn(Date, 'now').mockImplementation(() => NOW_MS);
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    const exam = examWith(first, second);
    const { repository } = repositoryFor(exam);
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice/i }));
    const exitSnapshot = loadPersistedState(localStorage).activeSession!;
    const locks = installHeldNativeLikeLocks();

    try {
      await user.click(screen.getByRole('button', { name: /return to exam catalog/i }));
      await waitFor(() => expect(locks.request).toHaveBeenCalledTimes(1));
      const optionB = screen.getByRole('radio', { name: /option b/i });
      const flag = screen.getByRole('button', { name: /mark for review/i });
      const next = screen.getByRole('button', { name: /next question/i });
      const review = screen.getByRole('button', { name: /review module/i });
      const submit = screen.getByRole('button', { name: /submit module/i });
      const returnButton = screen.getByRole('button', { name: /return to exam catalog/i });

      expect(optionB).toBeDisabled();
      expect(screen.getByRole('button', { name: /eliminate option b/i })).toBeDisabled();
      expect(flag).toBeDisabled();
      expect(next).toBeDisabled();
      expect(review).toBeDisabled();
      expect(submit).toBeDisabled();
      expect(returnButton).toBeDisabled();
      await user.click(optionB);
      await user.click(flag);
      await user.click(next);
      expect(optionB).toHaveAttribute('aria-checked', 'false');
      expect(flag).toHaveAttribute('aria-pressed', 'false');
      expect(screen.getByRole('heading', { name: /question 1/i })).toBeVisible();
      expect(screen.getByRole('region', { name: /exam runner/i })).toBeVisible();

      await locks.release();
      await waitFor(() => expect(screen.queryByRole('region', { name: /exam runner/i })).not.toBeInTheDocument());
      expect(loadPersistedState(localStorage).activeSession).toEqual(exitSnapshot);
    } finally {
      locks.discard();
      locks.restore();
    }
  });

  it('recovers the synchronous page-exit checkpoint from sessionStorage after a reload', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    const { repository } = repositoryFor(examWith(first, second));
    let currentTime = NOW_MS;
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime);
    const firstMount = render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice/i }));
    await screen.findByRole('region', { name: /exam runner/i });
    const durableBase = localStorage.getItem(GAUNTLET_STORAGE_KEY);
    const locks = installHeldNativeLikeLocks();

    try {
      currentTime += 9_000;
      fireEvent(window, new Event('pagehide'));
      const checkpointKey = 'SAT_GAUNTLET_RUNNER_EXIT_CHECKPOINT_V1';
      const checkpointRaw = sessionStorage.getItem(checkpointKey);
      expect(checkpointRaw).not.toBeNull();
      firstMount.unmount();
      locks.discard();
      locks.restore();

      expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).toBe(durableBase);
      render(<AppShell repository={repository} />);
      await waitFor(() => expect(loadPersistedState(localStorage).activeSession?.secondsByQuestion[first.id]).toBe(9));
      expect(sessionStorage.getItem(checkpointKey)).toBeNull();

      await user.click(screen.getByRole('button', { name: /resume exam 11/i }));
      currentTime += 1_000;
      await user.click(screen.getByRole('button', { name: /next question/i }));
      await waitFor(() => expect(loadPersistedState(localStorage).activeSession?.secondsByQuestion[first.id]).toBe(10));
    } finally {
      locks.discard();
      locks.restore();
    }
  });

  it('recovers nine seconds after pagehide and hidden events fire before React renders', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    const { repository } = repositoryFor(examWith(first, second));
    let currentTime = NOW_MS;
    vi.spyOn(Date, 'now').mockImplementation(() => currentTime);
    const firstMount = render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice/i }));
    await screen.findByRole('region', { name: /exam runner/i });
    const durableBase = localStorage.getItem(GAUNTLET_STORAGE_KEY);
    const checkpointKey = 'SAT_GAUNTLET_RUNNER_EXIT_CHECKPOINT_V1';
    const locks = installHeldNativeLikeLocks();
    const previousVisibility = Object.getOwnPropertyDescriptor(document, 'visibilityState');
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });

    try {
      currentTime += 9_000;
      act(() => {
        window.dispatchEvent(new Event('pagehide'));
        document.dispatchEvent(new Event('visibilitychange'));
      });

      const checkpoint = readRunnerExitCheckpoint(sessionStorage);
      expect(checkpoint.status).toBe('valid');
      if (checkpoint.status !== 'valid') throw new Error('Expected a valid page-exit checkpoint');
      expect(checkpoint.checkpoint.session.secondsByQuestion[first.id]).toBe(9);

      firstMount.unmount();
      locks.discard();
      locks.restore();
      expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).toBe(durableBase);

      render(<AppShell repository={repository} />);
      await waitFor(() => expect(loadPersistedState(localStorage).activeSession?.secondsByQuestion[first.id]).toBe(9));
      expect(sessionStorage.getItem(checkpointKey)).toBeNull();

      await user.click(screen.getByRole('button', { name: /resume exam 11/i }));
      currentTime += 1_000;
      await user.click(screen.getByRole('button', { name: /next question/i }));
      await waitFor(() => expect(loadPersistedState(localStorage).activeSession?.secondsByQuestion[first.id]).toBe(10));
    } finally {
      if (previousVisibility) Object.defineProperty(document, 'visibilityState', previousVisibility);
      else Reflect.deleteProperty(document, 'visibilityState');
      locks.discard();
      locks.restore();
    }
  });

  it('resumes an unsaved recovered checkpoint and persists it with a later flag after writes recover', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const { repository } = repositoryFor(examWith(first));
    const initial = createSession(11, 'practice', NOW_MS);
    const durableSession = sessionReducer(initial, {
      type: 'SET_ANSWER', stage: 'rw-m1', questionId: first.id, answer: 'A',
    });
    const durableState = { version: 1 as const, activeSession: durableSession, completedAttempts: [] };
    expect(savePersistedState(localStorage, durableState)).toBe(true);
    const baseRaw = localStorage.getItem(GAUNTLET_STORAGE_KEY);
    if (baseRaw === null) throw new Error('Expected a durable base snapshot');

    let recoveredSession = sessionReducer(durableSession, {
      type: 'SET_ANSWER', stage: 'rw-m1', questionId: first.id, answer: 'B',
    });
    recoveredSession = sessionReducer(recoveredSession, {
      type: 'ADD_QUESTION_TIME', stage: 'rw-m1', questionId: first.id, elapsedSeconds: 9,
    });
    const checkpoint = createRunnerExitCheckpoint(recoveredSession, baseRaw);
    if (checkpoint === null) throw new Error('Expected to create a valid checkpoint');
    expect(writeRunnerExitCheckpoint(sessionStorage, checkpoint)).toBe(true);

    const nativeSetItem = Storage.prototype.setItem;
    let denyRecoveryWrite = true;
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (denyRecoveryWrite && this === localStorage && key === GAUNTLET_STORAGE_KEY) {
        throw new DOMException('Temporary write failure', 'SecurityError');
      }
      nativeSetItem.call(this, key, value);
    });

    render(<AppShell repository={repository} />);
    try {
      await waitFor(() => expect(setItem).toHaveBeenCalledWith(GAUNTLET_STORAGE_KEY, expect.any(String)));
      expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).toBe(baseRaw);
      expect(readRunnerExitCheckpoint(sessionStorage)).toMatchObject({ status: 'valid', checkpoint });

      denyRecoveryWrite = false;
      await user.click(screen.getByRole('button', { name: /resume exam 11/i }));
      expect(screen.getByRole('radio', { name: /option b/i })).toHaveAttribute('aria-checked', 'true');
      await user.click(screen.getByRole('button', { name: /mark for review/i }));

      await waitFor(() => expect(loadPersistedState(localStorage).activeSession).toMatchObject({
        answers: { [first.id]: 'B' },
        secondsByQuestion: { [first.id]: 9 },
        flaggedQuestionIds: [first.id],
      }));
    } finally {
      denyRecoveryWrite = false;
      setItem.mockRestore();
    }
  });

  it('discards a page-exit checkpoint when durable storage changed before reload', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const exam = examWith(first);
    const { repository } = repositoryFor(exam);
    vi.spyOn(Date, 'now').mockImplementation(() => NOW_MS);
    const firstMount = render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice/i }));
    const durable = loadPersistedState(localStorage);
    const checkpointKey = 'SAT_GAUNTLET_RUNNER_EXIT_CHECKPOINT_V1';
    const locks = installHeldNativeLikeLocks();

    try {
      fireEvent(window, new Event('pagehide'));
      expect(sessionStorage.getItem(checkpointKey)).not.toBeNull();
      firstMount.unmount();
      locks.discard();
      locks.restore();
      const original = durable.activeSession!;
      const external = sessionReducer(original, {
        type: 'SET_ANSWER', stage: 'rw-m1', questionId: first.id, answer: 'C',
      });
      savePersistedState(localStorage, { ...durable, activeSession: external });
      const externalRaw = localStorage.getItem(GAUNTLET_STORAGE_KEY);

      render(<AppShell repository={repository} />);
      await waitFor(() => expect(sessionStorage.getItem(checkpointKey)).toBeNull());
      expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).toBe(externalRaw);
      expect(loadPersistedState(localStorage).activeSession).toEqual(external);
      expect(screen.getByRole('button', { name: /resume exam 11/i })).toBeVisible();
    } finally {
      locks.discard();
      locks.restore();
    }
  });

  it('discards a page-exit checkpoint when durable storage changed before reload', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const exam = examWith(first);
    const { repository } = repositoryFor(exam);
    vi.spyOn(Date, 'now').mockImplementation(() => NOW_MS);
    const firstMount = render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /start exam 11/i }));
    await user.click(screen.getByRole('button', { name: /practice/i }));
    const durable = loadPersistedState(localStorage);
    const checkpointKey = 'SAT_GAUNTLET_RUNNER_EXIT_CHECKPOINT_V1';
    const locks = installHeldNativeLikeLocks();

    try {
      fireEvent(window, new Event('pagehide'));
      expect(sessionStorage.getItem(checkpointKey)).not.toBeNull();
      firstMount.unmount();
      locks.discard();
      locks.restore();
      const original = durable.activeSession!;
      const external = sessionReducer(original, {
        type: 'SET_ANSWER', stage: 'rw-m1', questionId: first.id, answer: 'C',
      });
      savePersistedState(localStorage, { ...durable, activeSession: external });
      const externalRaw = localStorage.getItem(GAUNTLET_STORAGE_KEY);

      render(<AppShell repository={repository} />);
      await waitFor(() => expect(sessionStorage.getItem(checkpointKey)).toBeNull());
      expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).toBe(externalRaw);
      expect(loadPersistedState(localStorage).activeSession).toEqual(external);
      expect(screen.getByRole('button', { name: /resume exam 11/i })).toBeVisible();
    } finally {
      locks.discard();
      locks.restore();
    }
  });
});

describe('ExamRunner tool persistence limits', () => {
  it('rejects an oversized note and keeps later navigation and answers persistable', async () => {
    const user = userEvent.setup();
    const first = readingQuestion(1, 1);
    const second = readingQuestion(1, 2);
    const exam = examWith(first, second);
    let initialSession = createSession(11, 'practice', NOW_MS);
    initialSession = sessionReducer(initialSession, {
      type: 'SET_NOTE',
      stage: 'rw-m1',
      questionId: first.id,
      note: 'short',
    });
    savePersistedState(localStorage, {
      version: 1,
      activeSession: initialSession,
      completedAttempts: [],
    });

    const onPersist = vi.fn((nextSession: SessionState) => {
      const previous = loadPersistedState(localStorage);
      savePersistedState(localStorage, { ...previous, activeSession: nextSession });
    });
    render(
      <ExamRunner
        exam={exam}
        initialSession={initialSession}
        onPersist={onPersist}
        onExitCheckpoint={vi.fn()}
        onComplete={vi.fn()}
        onReturnToCatalog={vi.fn()}
        now={() => NOW_MS}
      />,
    );

    const notes = screen.getByRole('textbox', { name: new RegExp(first.id, 'i') }) as HTMLTextAreaElement;
    fireEvent.change(notes, { target: { value: 'x'.repeat(5 * 1024 * 1024) } });
    expect(notes.value.length).toBe(5);
    expect(notes.value).toBe('short');
    expect(screen.getByRole('alert')).toHaveTextContent(/5 MiB.*notes and highlights.*previous edit was kept/i);
    await user.click(screen.getByRole('button', { name: /next question/i }));
    await user.click(screen.getByRole('radio', { name: /option a/i }));

    await waitFor(() => {
      expect(loadPersistedState(localStorage).activeSession).toMatchObject({
        currentQuestionIndex: 1,
        notes: { [first.id]: 'short' },
        answers: { [second.id]: 'A' },
      });
    });
    expect(onPersist).toHaveBeenCalled();
  });
});
