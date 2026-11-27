import { act, cleanup, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../../app/AppShell';
import { scoreAttempt } from '../../domain/scoreAttempt';
import type { Exam, ExamRepository, Question } from '../../domain/types';
import { createSession } from '../../session/sessionReducer';
import { GAUNTLET_STORAGE_KEY, savePersistedState, type CompletedAttempt } from '../../storage/attemptStore';
import { validExam, validMathQuestion, validQuestion, validSprQuestion } from '../../test/fixtures';
import { ResultsView } from './ResultsView';

const styleSource = readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8');

const NOW_MS = 1_700_000_000_000;

function answerFor(question: Question): string {
  return question.format === 'mc' ? question.correctAnswer : question.acceptedAnswers[0]!;
}

function answersForRaw(exam: Exam, readingWriting: number, math: number): Record<string, string> {
  const answers: Record<string, string> = {};
  for (const section of ['reading-writing', 'math'] as const) {
    const count = section === 'reading-writing' ? readingWriting : math;
    for (const question of exam.questions.filter((item) => item.section === section).slice(0, count)) {
      answers[question.id] = answerFor(question);
    }
  }
  return answers;
}

function expectNoUnsupportedScoreClaims(): void {
  expect(
    screen.queryByText(/200\s*[–-]\s*800|400\s*[–-]\s*1600|scaled score|official score|percentile|predicted score|score prediction/i),
  ).not.toBeInTheDocument();
}

function reviewExam(questions: readonly Question[]): Exam {
  return { id: 11, title: 'Review fixture', questions };
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
});

describe('ResultsView raw diagnostics', () => {
  it('shows a zero raw result, all eight domain rows, and every skill row', () => {
    const exam = validExam(11);
    const result = scoreAttempt(exam, {}, {});
    render(<ResultsView exam={exam} result={result} onReturn={vi.fn()} />);

    expect(screen.getByText('Reading and Writing: 0 / 54')).toBeVisible();
    expect(screen.getByText('Math: 0 / 44')).toBeVisible();
    expect(screen.getByText(/98.*omitted|omitted.*98/i)).toBeVisible();

    const domainTable = within(screen.getByRole('table', { name: 'Domain accuracy' }));
    for (const domain of [
      'craft-and-structure',
      'information-and-ideas',
      'expression-of-ideas',
      'standard-english-conventions',
      'algebra',
      'advanced-math',
      'problem-solving-and-data-analysis',
      'geometry-and-trigonometry',
    ]) {
      expect(domainTable.getByText(new RegExp(domain.replaceAll('-', '[- ]'), 'i'))).toBeVisible();
    }
    const skillTable = within(screen.getByRole('table', { name: 'Skill accuracy' }));
    for (const skill of new Set(exam.questions.map((question) => question.skill))) {
      expect(skillTable.getByText(new RegExp(skill.replaceAll('-', '[- ]'), 'i'))).toBeVisible();
    }
    expectNoUnsupportedScoreClaims();
  });

  it('copies partial raw section scores exactly and reports the omitted count', () => {
    const exam = validExam(11);
    const result = scoreAttempt(exam, answersForRaw(exam, 41, 32), {});
    render(<ResultsView exam={exam} result={result} onReturn={vi.fn()} />);

    expect(screen.getByText('Reading and Writing: 41 / 54')).toBeVisible();
    expect(screen.getByText('Math: 32 / 44')).toBeVisible();
    expect(screen.getByText(/25.*omitted|omitted.*25/i)).toBeVisible();
    expectNoUnsupportedScoreClaims();
  });

  it('shows perfect raw section scores without converting them to a scaled score', () => {
    const exam = validExam(11);
    const result = scoreAttempt(exam, answersForRaw(exam, 54, 44), {});
    render(<ResultsView exam={exam} result={result} onReturn={vi.fn()} />);

    expect(screen.getByText('Reading and Writing: 54 / 54')).toBeVisible();
    expect(screen.getByText('Math: 44 / 44')).toBeVisible();
    expect(screen.getByText(/0.*omitted|omitted.*0/i)).toBeVisible();
    expectNoUnsupportedScoreClaims();
  });

  it('uses descriptive pacing buckets with the stated rushed and stalled boundaries', () => {
    const exam = validExam(11);
    const times = Object.fromEntries([
      [exam.questions[0]!.id, 0],
      [exam.questions[1]!.id, 14],
      [exam.questions[2]!.id, 15],
      [exam.questions[3]!.id, 299],
      [exam.questions[4]!.id, 300],
    ]);
    const result = scoreAttempt(exam, {}, times);
    render(<ResultsView exam={exam} result={result} onReturn={vi.fn()} />);

    const pacing = screen.getByRole('region', { name: /pacing/i });
    expect(within(pacing).getByText(/rushed\D+1/i)).toBeVisible();
    expect(within(pacing).getByText(/steady\D+2/i)).toBeVisible();
    expect(within(pacing).getByText(/stalled\D+1/i)).toBeVisible();
    expect(within(pacing).getByText(/no timing recorded\D+94/i)).toBeVisible();
    expectNoUnsupportedScoreClaims();
  });

  it('returns to the catalog through the supplied action', async () => {
    const user = userEvent.setup();
    const exam = validExam(11);
    const onReturn = vi.fn();
    const result = scoreAttempt(exam, {}, {});
    render(<ResultsView exam={exam} result={result} onReturn={onReturn} />);

    await user.click(screen.getByRole('button', { name: /return to exam catalog/i }));

    expect(onReturn).toHaveBeenCalledExactlyOnceWith();
  });
});

describe('ResultsView completed answer review', () => {
  it('shows correct, incorrect, and omitted states with explanations and distractor rationales', () => {
    const correct = validQuestion({
      id: 'rw-correct',
      stem: 'Correctly answered question stem.',
      solution: 'The two stated constraints support the keyed choice.',
    });
    const incorrect = validQuestion({
      id: 'rw-incorrect',
      stem: 'Incorrectly answered question stem.',
      correctAnswer: 'A',
      solution: 'The author qualifies the claim in the final sentence.',
      distractorRationales: {
        A: 'The keyed answer is supported and must not be labeled incorrect.',
        B: 'Choice B reverses the direction of the comparison.',
        C: 'Choice C mistakes correlation for the stated cause.',
        D: 'Choice D adds a claim that the passage never makes.',
      },
    });
    const omitted = validMathQuestion({
      id: 'math-omitted',
      stem: 'Omitted multiple-choice question stem.',
      correctAnswer: 'D',
      solution: 'Substitution verifies that option D satisfies both conditions.',
    });
    const sprCorrect = validSprQuestion({
      id: 'math-spr-correct',
      stem: 'Correct numeric response question stem.',
      acceptedAnswers: ['5'],
      solution: 'Solving the equation gives five.',
    });
    const sprIncorrect = validSprQuestion({
      id: 'math-spr-incorrect',
      stem: 'Incorrect numeric response question stem.',
      acceptedAnswers: ['3'],
      solution: 'The equivalent equation gives three.',
    });
    const exam = reviewExam([correct, incorrect, omitted, sprCorrect, sprIncorrect]);
    const result = scoreAttempt(exam, {
      [correct.id]: correct.correctAnswer,
      [incorrect.id]: 'C',
      [sprCorrect.id]: '5',
      [sprIncorrect.id]: '4',
    }, {});
    render(<ResultsView exam={exam} result={result} onReturn={vi.fn()} />);

    const review = within(screen.getByRole('region', { name: /answer review/i }));
    expect(review.getAllByText('Correct', { exact: true })).toHaveLength(2);
    expect(review.getAllByText('Incorrect', { exact: true })).toHaveLength(2);
    expect(review.getByText('Omitted', { exact: true })).toBeVisible();
    expect(screen.getByText('Your answer: C')).toBeVisible();
    expect(screen.getByText('Correct answer: A')).toBeVisible();
    expect(screen.getByText('Correct answer: D')).toBeVisible();
    expect(screen.getByText('Your answer: 5')).toBeVisible();
    expect(screen.getByText('Your answer: 4')).toBeVisible();
    expect(screen.getByText('Correct answer: 3')).toBeVisible();
    expect(screen.getByText('The two stated constraints support the keyed choice.')).toBeVisible();
    expect(screen.getByText('The author qualifies the claim in the final sentence.')).toBeVisible();
    expect(screen.getByText('Substitution verifies that option D satisfies both conditions.')).toBeVisible();
    expect(screen.getByText('Solving the equation gives five.')).toBeVisible();
    expect(screen.getByText('The equivalent equation gives three.')).toBeVisible();
    expect(screen.getByText('Choice B reverses the direction of the comparison.')).toBeVisible();
    expect(screen.getByText('Choice C mistakes correlation for the stated cause.')).toBeVisible();
    expect(screen.getByText('Choice D adds a claim that the passage never makes.')).toBeVisible();
    expect(screen.queryByText('The keyed answer is supported and must not be labeled incorrect.'))
      .not.toBeInTheDocument();
    const incorrectReview = within(review.getByRole('article', { name: 'Question 2' }));
    const keyedChoice = within(incorrectReview.getByRole('list', { name: /answer choices and distractor explanations/i }))
      .getByText(/Choice A · Correct answer/i).closest('li');
    expect(keyedChoice).not.toBeNull();
    expect(within(keyedChoice as HTMLElement).queryByText(/why this option is not correct/i))
      .not.toBeInTheDocument();
    expectNoUnsupportedScoreClaims();
  });

  it('renders formulas with KaTeX while keeping hostile prose and links inert', () => {
    const hostileText = '<img src=x onerror=alert(1)><script>alert(1)</script>';
    const math = validMathQuestion({
      id: 'math-safe-render',
      stem: 'Render this solution safely.',
      solution: String.raw`Substitute \(x^2 + 1 = 10\). ${hostileText} \(\href{javascript:alert(1)}{unsafe link}\)`,
    });
    const exam = reviewExam([math]);
    const result = scoreAttempt(exam, { [math.id]: math.correctAnswer }, {});
    const { container } = render(<ResultsView exam={exam} result={result} onReturn={vi.fn()} />);

    expect(container.querySelector('.katex')).toBeInTheDocument();
    expect(container.textContent).toContain(hostileText);
    expect(container.querySelector('img, script, iframe, object')).toBeNull();
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
    expectNoUnsupportedScoreClaims();
  });

  it('wraps a long incorrect SPR response inside a narrow result card', () => {
    const response = '9'.repeat(120);
    const spr = validSprQuestion({
      id: 'math-long-response',
      stem: 'A response with many digits.',
      acceptedAnswers: ['5'],
    });
    const exam = reviewExam([spr]);
    const result = scoreAttempt(exam, { [spr.id]: response }, {});
    const { container } = render(<ResultsView exam={exam} result={result} onReturn={vi.fn()} />);
    expect(container.querySelector('.answer-review-response-summary p')).not.toBeNull();
    const responseRule = /\.answer-review-response-summary p\s*\{([^}]*)\}/u.exec(styleSource)?.[1] ?? '';
    expect(responseRule).toMatch(/min-width:\s*0/u);
    expect(responseRule).toMatch(/overflow-wrap:\s*anywhere/u);
    expect(responseRule).toMatch(/word-break:\s*break-word/u);
  });
});

describe('AppShell answer review gating', () => {
  it('opens the selected persisted history result and restores its keyboard focus on return', async () => {
    const user = userEvent.setup();
    const exam = validExam(11);
    const firstQuestion = exam.questions[0]!;
    const result = scoreAttempt(exam, { [firstQuestion.id]: answerFor(firstQuestion) }, {});
    const oldAttempt: CompletedAttempt = {
      attemptId: 'attempt-11-result-review-old',
      examId: 11,
      mode: 'practice',
      completedAtMs: NOW_MS,
      result,
    };
    const latestAttempt: CompletedAttempt = {
      ...oldAttempt,
      attemptId: 'attempt-11-result-review-latest',
      completedAtMs: NOW_MS + 1,
      result: scoreAttempt(exam, {}, {}),
    };
    expect(savePersistedState(localStorage, {
      version: 1,
      activeSession: null,
      completedAttempts: [oldAttempt, latestAttempt],
    })).toBe(true);
    const repository: ExamRepository = {
      list: () => [{ id: exam.id, title: exam.title, label: 'Saved result fixture', questionCount: exam.questions.length }],
      get: (id) => id === exam.id ? exam : undefined,
    };
    render(<AppShell repository={repository} />);

    const originatingReview = screen.getByRole('button', { name: /review exam 11 attempt 2/i });
    originatingReview.focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('heading', { name: 'Exam 11 results' })).toBeVisible();
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Exam 11 results' }));
    expect(screen.getByText('Reading and Writing: 1 / 54')).toBeVisible();
    expect(screen.getByText('Math: 0 / 44')).toBeVisible();
    const review = within(screen.getByRole('region', { name: /answer review/i }));
    expect(review.getByRole('article', { name: 'Question 1' })).toBeVisible();
    const firstReview = within(review.getByRole('article', { name: 'Question 1' }));
    expect(firstReview.getByText(`Correct answer: ${answerFor(firstQuestion)}`)).toBeVisible();
    expect(firstReview.getByText('The stated evidence entails the keyed answer.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: /return to exam catalog/i }));

    expect(screen.queryByRole('region', { name: /answer review/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /review exam 11 attempt 2/i })).toBeVisible();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /review exam 11 attempt 2/i }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /start exam 11/i }));
  });

  it('routes surrogate and delimiter-like attempt IDs and restores the exact review action focus', async () => {
    const user = userEvent.setup();
    const exam = validExam(11);
    const firstQuestion = exam.questions[0]!;
    const correctResult = scoreAttempt(exam, { [firstQuestion.id]: answerFor(firstQuestion) }, {});
    const emptyResult = scoreAttempt(exam, {}, {});
    const attemptIds = [
      String.fromCharCode(0xd800),
      String.fromCharCode(0xdc00),
      '\ufffd',
      'section:attempt/module',
      'section-attempt-module',
      'section%3Aattempt%2Fmodule',
    ];
    const attempts: CompletedAttempt[] = attemptIds.map((attemptId, index) => ({
      attemptId,
      examId: 11,
      mode: 'practice',
      completedAtMs: NOW_MS + attemptIds.length - index,
      result: index === 0 ? correctResult : emptyResult,
    }));
    expect(savePersistedState(localStorage, {
      version: 1,
      activeSession: null,
      completedAttempts: attempts,
    })).toBe(true);
    const repository: ExamRepository = {
      list: () => [{ id: exam.id, title: exam.title, label: 'Saved result fixture', questionCount: exam.questions.length }],
      get: (id) => id === exam.id ? exam : undefined,
    };
    render(<AppShell repository={repository} />);

    const originatingReview = screen.getByRole('button', { name: /review exam 11 attempt 1/i });
    const reviewButtons = screen.getAllByRole('button', { name: /review exam 11 attempt/i });
    expect(new Set(reviewButtons.map((button) => button.id)).size).toBe(attemptIds.length);
    originatingReview.focus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('heading', { name: 'Exam 11 results' })).toBeVisible();
    expect(screen.getByText('Reading and Writing: 1 / 54')).toBeVisible();
    const firstReview = within(screen.getByRole('article', { name: 'Question 1' }));
    expect(firstReview.getByText(`Correct answer: ${answerFor(firstQuestion)}`)).toBeVisible();
    await user.click(screen.getByRole('button', { name: /return to exam catalog/i }));

    const restoredReview = screen.getByRole('button', { name: /review exam 11 attempt 1/i });
    expect(document.activeElement).toBe(restoredReview);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /review exam 11 attempt 2/i }));
  });

  it('fails closed when a relevant storage event cannot reverify the durable result', async () => {
    const user = userEvent.setup();
    const exam = validExam(11);
    const firstQuestion = exam.questions[0]!;
    const result = scoreAttempt(exam, { [firstQuestion.id]: answerFor(firstQuestion) }, {});
    const attempt: CompletedAttempt = {
      attemptId: 'attempt-11-storage-invalidated',
      examId: 11,
      mode: 'practice',
      completedAtMs: NOW_MS,
      result,
    };
    savePersistedState(localStorage, { version: 1, activeSession: null, completedAttempts: [attempt] });
    const repository: ExamRepository = {
      list: () => [{ id: exam.id, title: exam.title, label: 'Saved result fixture', questionCount: exam.questions.length }],
      get: (id) => id === exam.id ? exam : undefined,
    };
    render(<AppShell repository={repository} />);
    await user.click(screen.getByRole('button', { name: /review exam 11 attempt 1/i }));
    expect(screen.getByRole('region', { name: /answer review/i })).toBeVisible();

    const originalGetItem = Storage.prototype.getItem;
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(function (this: Storage, key: string) {
      if (this === localStorage && key === GAUNTLET_STORAGE_KEY) {
        throw new Error('storage denied');
      }
      return originalGetItem.call(this, key);
    });
    try {
      act(() => {
        window.dispatchEvent(new StorageEvent('storage', {
          key: GAUNTLET_STORAGE_KEY,
          newValue: null,
          storageArea: localStorage,
        }));
      });

      expect(screen.queryByRole('region', { name: /answer review/i })).not.toBeInTheDocument();
      expect(screen.queryByText(`Correct answer: ${answerFor(firstQuestion)}`)).not.toBeInTheDocument();
    } finally {
      getItem.mockRestore();
    }
  });

  it('does not reveal a persisted result when its exam content is unavailable', async () => {
    const user = userEvent.setup();
    const exam = validExam(11);
    const firstQuestion = exam.questions[0]!;
    const result = scoreAttempt(exam, { [firstQuestion.id]: answerFor(firstQuestion) }, {});
    const attempt: CompletedAttempt = {
      attemptId: 'attempt-11-missing-content',
      examId: 11,
      mode: 'practice',
      completedAtMs: NOW_MS,
      result,
    };
    expect(savePersistedState(localStorage, { version: 1, activeSession: null, completedAttempts: [attempt] })).toBe(true);
    const repository: ExamRepository = {
      list: () => [{ id: 11, title: 'Exam 11', label: 'Missing content fixture', questionCount: exam.questions.length }],
      get: () => undefined,
    };
    render(<AppShell repository={repository} />);

    await user.click(screen.getByRole('button', { name: /review exam 11 attempt 1/i }));

    expect(screen.getByRole('status')).toHaveTextContent(/content is not available for this saved result/i);
    expect(screen.queryByRole('region', { name: /answer review/i })).not.toBeInTheDocument();
    expect(screen.queryByText(`Correct answer: ${answerFor(firstQuestion)}`)).not.toBeInTheDocument();
    expect(screen.queryByText('The stated evidence entails the keyed answer.')).not.toBeInTheDocument();
  });

  it('does not reveal the full answer review while the saved attempt is incomplete', async () => {
    const user = userEvent.setup();
    const exam = validExam(11);
    const repository: ExamRepository = {
      list: () => [{ id: exam.id, title: exam.title, label: 'Test exam', questionCount: exam.questions.length }],
      get: (id) => id === exam.id ? exam : undefined,
    };
    const activeSession = createSession(11, 'practice', NOW_MS);
    savePersistedState(localStorage, { version: 1, activeSession, completedAttempts: [] });
    render(<AppShell repository={repository} />);

    await user.click(screen.getByRole('button', { name: /resume exam 11/i }));

    expect(screen.getByRole('region', { name: /exam runner/i })).toBeVisible();
    expect(screen.queryByRole('region', { name: /answer review/i })).not.toBeInTheDocument();
    expect(screen.queryByText('The keyed choice follows from all stated constraints.')).not.toBeInTheDocument();
    expect(screen.queryByText(/correct answer:/i)).not.toBeInTheDocument();
  });
});
