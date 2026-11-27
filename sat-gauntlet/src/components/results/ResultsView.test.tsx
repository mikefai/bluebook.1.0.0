import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../../app/AppShell';
import { scoreAttempt } from '../../domain/scoreAttempt';
import type { Exam, ExamRepository, Question } from '../../domain/types';
import { createSession } from '../../session/sessionReducer';
import { savePersistedState, type CompletedAttempt } from '../../storage/attemptStore';
import { validExam, validMathQuestion, validQuestion, validSprQuestion } from '../../test/fixtures';
import { ResultsView } from './ResultsView';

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
});

describe('AppShell answer review gating', () => {
  it('opens the matching persisted result from catalog history and returns to the catalog', async () => {
    const user = userEvent.setup();
    const exam = validExam(11);
    const firstQuestion = exam.questions[0]!;
    const result = scoreAttempt(exam, { [firstQuestion.id]: answerFor(firstQuestion) }, {});
    const attempt: CompletedAttempt = {
      attemptId: 'attempt-11-result-review',
      examId: 11,
      mode: 'practice',
      completedAtMs: NOW_MS,
      result,
    };
    expect(savePersistedState(localStorage, { version: 1, activeSession: null, completedAttempts: [attempt] })).toBe(true);
    const repository: ExamRepository = {
      list: () => [{ id: exam.id, title: exam.title, label: 'Saved result fixture', questionCount: exam.questions.length }],
      get: (id) => id === exam.id ? exam : undefined,
    };
    render(<AppShell repository={repository} />);

    await user.click(screen.getByRole('button', { name: /review latest completed attempt/i }));

    expect(screen.getByRole('heading', { name: 'Exam 11 results' })).toBeVisible();
    expect(screen.getByText('Reading and Writing: 1 / 54')).toBeVisible();
    expect(screen.getByText('Math: 0 / 44')).toBeVisible();
    const review = within(screen.getByRole('region', { name: /answer review/i }));
    expect(review.getByRole('article', { name: 'Question 1' })).toBeVisible();
    const firstReview = within(review.getByRole('article', { name: 'Question 1' }));
    expect(firstReview.getByText(`Correct answer: ${answerFor(firstQuestion)}`)).toBeVisible();
    expect(firstReview.getByText('The stated evidence entails the keyed answer.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: /return to exam catalog/i }));

    expect(screen.queryByRole('region', { name: /answer review/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /review latest completed attempt/i })).toBeVisible();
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

    await user.click(screen.getByRole('button', { name: /review latest completed attempt/i }));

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
