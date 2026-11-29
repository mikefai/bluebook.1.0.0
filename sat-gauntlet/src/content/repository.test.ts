import { describe, expect, it } from 'vitest';
import { createExamRepository } from './repository';
import { validExam } from '../test/fixtures';

describe('validated exam repository', () => {
  it('exposes valid exams through list and get', () => {
    const exam = validExam();
    const repository = createExamRepository([exam]);

    expect(repository.list()).toMatchObject([{ id: 11, title: 'Exam 11', questionCount: 98 }]);
    expect(repository.get(11)).toEqual(exam);
  });

  it('refuses to expose an exam with blocking content issues', () => {
    const exam = validExam();
    const invalidExam = {
      ...exam,
      questions: exam.questions.map((question, index) =>
        index === 0 ? { ...question, difficultyEvidence: [] } : question,
      ),
    };

    expect(() => createExamRepository([invalidExam as never])).toThrow(/blocking content/i);
  });
});
