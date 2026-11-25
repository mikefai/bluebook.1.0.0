import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../../app/AppShell';
import type { Exam, ExamRepository, ExamSummary, ModuleId, Question } from '../../domain/types';
import { createSession, sessionReducer, type SessionState, type SessionStage } from '../../session/sessionReducer';
import * as sessionApi from '../../session/sessionReducer';
import {
  GAUNTLET_STORAGE_KEY,
  loadPersistedState,
  savePersistedState,
} from '../../storage/attemptStore';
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

function practiceSessionAt(target: Exclude<SessionStage, 'complete'>): SessionState {
  let session = createSession(11, 'practice', NOW_MS);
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

function renderRunner(
  exam: Exam = validExam(11),
  initialSession: SessionState = createSession(11, 'practice', NOW_MS),
  now: () => number = () => NOW_MS,
) {
  const onPersist = vi.fn<(session: SessionState) => void>();
  const onComplete = vi.fn();
  const view = render(
    <ExamRunner
      exam={exam}
      initialSession={initialSession}
      onPersist={onPersist}
      onComplete={onComplete}
      now={now}
    />,
  );
  return { ...view, onPersist, onComplete };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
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
  });

  it('closes an unanswered confirmation when the timed module expires underneath it', () => {
    vi.useFakeTimers();
    const question = readingQuestion(1, 1);
    const initialSession = createSession(11, 'timed', NOW_MS);
    let currentTime = NOW_MS;
    const { onPersist } = renderRunner(examWith(question), initialSession, () => currentTime);

    fireEvent.click(screen.getByRole('button', { name: /submit module/i }));
    expect(screen.getByRole('alertdialog', { name: /unanswered/i })).toBeVisible();

    currentTime = initialSession.deadlineMs!;
    act(() => {
      vi.advanceTimersByTime(1_000);
    });

    expect(screen.queryByRole('alertdialog', { name: /unanswered/i })).not.toBeInTheDocument();
    expect(onPersist.mock.calls.some(([state]) =>
      state.stage === 'rw-m2' && state.submittedStages.includes('rw-m1'),
    )).toBe(true);
    expect(onPersist.mock.calls.some(([state]) => state.submittedStages.includes('rw-m2'))).toBe(false);
  });

  it('calls onComplete only after the final module is submitted', async () => {
    const user = userEvent.setup();
    const finalQuestion = mathQuestion(2, 22);
    const { onPersist, onComplete } = renderRunner(
      examWith(finalQuestion),
      practiceSessionAt('math-m2'),
    );

    await user.click(screen.getByRole('button', { name: /submit module/i }));
    expect(onComplete).not.toHaveBeenCalled();
    const confirmation = screen.getByRole('alertdialog', { name: /unanswered/i });
    await user.click(within(confirmation).getByRole('button', { name: /submit/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onPersist.mock.calls.some(([state]) =>
      state.stage === 'complete' &&
      state.submittedStages.includes('rw-m1') &&
      state.submittedStages.includes('rw-m2') &&
      state.submittedStages.includes('math-m1') &&
      state.submittedStages.includes('math-m2'),
    )).toBe(true);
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
});
