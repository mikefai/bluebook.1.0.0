import { describe, expect, it } from 'vitest';
import { createExamRepository } from './repository';
import { validExam } from '../test/fixtures';
import { MATH_VALIDATORS, registerMathValidators } from './math/validatorRegistry';
import type { ChoiceLetter, Exam, MathMultipleChoiceQuestion } from '../domain/types';
import { validateQuestion } from '../domain/validation';

const repositoryValidators = registerMathValidators([
  ...MATH_VALIDATORS,
  ['test.numeric-choice', (input) => {
    const args = input as {
      readonly left: number;
      readonly right: number;
      readonly choices: Readonly<Record<ChoiceLetter, string>>;
    };
    const product = args.left * args.right;
    const answer = Object.entries(args.choices).find(([, value]) => Number(value) === product)?.[0];
    if (!answer) throw new Error('No choice matches the numeric product.');
    return { format: 'mc' as const, correctAnswer: answer as ChoiceLetter };
  }],
]);

function validRepositoryExam(): Exam {
  const exam = validExam();
  const numericChoices = { A: '1', B: '2', C: '3', D: '4' };
  const valuesByAnswer: Readonly<Record<ChoiceLetter, number>> = { A: 1, B: 2, C: 3, D: 4 };
  return {
    ...exam,
    questions: exam.questions.map((question) => {
      if (question.section !== 'math') return question;
      if (question.format === 'mc') {
        return {
          ...question,
          validatorId: 'test.numeric-choice',
          validatorArgs: { left: 1, right: valuesByAnswer[question.correctAnswer], choices: numericChoices },
          choices: numericChoices,
        } satisfies MathMultipleChoiceQuestion;
      }
      const answer = question.acceptedAnswers[0]!;
      return {
        ...question,
        validatorId: 'algebra.linear-equation',
        validatorArgs: { a: 1, b: `-${answer}` },
      };
    }),
  };
}

describe('validated exam repository', () => {
  it('exposes valid exams through list and get', () => {
    const exam = validRepositoryExam();
    const repository = createExamRepository([exam], repositoryValidators);

    expect(repository.list()).toMatchObject([{ id: 11, title: 'Exam 11', questionCount: 98 }]);
    expect(repository.get(11)).toEqual(exam);
  });

  it('refuses to expose an exam with blocking content issues', () => {
    const exam = validRepositoryExam();
    const invalidExam = {
      ...exam,
      questions: exam.questions.map((question, index) =>
        index === 0 ? { ...question, difficultyEvidence: [] } : question,
      ),
    };

    expect(() => createExamRepository([invalidExam as never], repositoryValidators)).toThrow(/blocking content/i);
  });

  it('rejects a stored Math SPR answer that conflicts with its independent solver', () => {
    const exam = validRepositoryExam();
    const questionIndex = exam.questions.findIndex((question) => question.section === 'math' && question.format === 'spr');
    const invalidExam = {
      ...exam,
      questions: exam.questions.map((question, index) => index === questionIndex
        ? {
            ...question,
            validatorId: 'algebra.linear-equation',
            validatorArgs: { a: 2, b: -6 },
            acceptedAnswers: ['999'],
          }
        : question),
    };

    expect(() => createExamRepository([invalidExam as never], repositoryValidators)).toThrow(/MATH_KEY_MISMATCH/);
  });

  it('keeps a nested immutable snapshot after the caller mutates question, source, and answer data', () => {
    const exam = validRepositoryExam();
    const originalRw = exam.questions.find((question) => question.section === 'reading-writing' && question.format === 'mc');
    const originalSpr = exam.questions.find((question) => question.section === 'math' && question.format === 'spr');
    if (!originalRw || originalRw.format !== 'mc' || !originalSpr || originalSpr.format !== 'spr') {
      throw new Error('Fixture is missing its expected question families.');
    }
    const expectedLabel = originalRw.source.label;
    const expectedChoice = originalRw.choices.A;
    const expectedAnswer = originalSpr.acceptedAnswers[0];
    const repository = createExamRepository([exam], repositoryValidators);

    Reflect.set(originalRw.source, 'label', 'Caller mutation');
    Reflect.set(originalRw.choices, 'A', 'Caller mutation');
    Reflect.set(originalSpr.acceptedAnswers, '0', '999');

    const stored = repository.get(11)!;
    const storedRw = stored.questions.find((question) => question.id === originalRw.id);
    const storedSpr = stored.questions.find((question) => question.id === originalSpr.id);
    expect(stored).not.toBe(exam);
    expect(storedRw?.source.label).toBe(expectedLabel);
    expect(storedRw?.format === 'mc' ? storedRw.choices.A : undefined).toBe(expectedChoice);
    expect(storedSpr?.format === 'spr' ? storedSpr.acceptedAnswers[0] : undefined).toBe(expectedAnswer);
  });

  it('serves a snapshot whose getter-backed original source still validates', () => {
    const exam = validRepositoryExam();
    const getterSource = new class {
      readonly kind = 'original' as const;
      get label(): string {
        return 'Getter-backed source label';
      }
    };
    const input: Exam = {
      ...exam,
      questions: exam.questions.map((question, index) => index === 0
        ? { ...question, source: getterSource }
        : question),
    };

    let repository: ReturnType<typeof createExamRepository> | undefined;
    try {
      repository = createExamRepository([input], repositoryValidators);
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toMatch(/blocking content/i);
      return;
    }

    const served = repository.get(11)!.questions[0]!;
    expect(validateQuestion(served).map((issue) => issue.code)).not.toContain('INVALID_SOURCE');
  });
});
