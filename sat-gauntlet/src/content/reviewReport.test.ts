import { describe, expect, it } from 'vitest';
import { createReviewReport } from './reviewReport';
import { validExam } from '../test/fixtures';

describe('content review reports', () => {
  it('produces a deterministic, item-addressable review report', () => {
    const exam = validExam();
    const report = createReviewReport(exam);

    expect(report).toBe(createReviewReport(exam));
    expect(report).toContain('sat11-rw-m1-01');
    expect(report).toContain('sat11-math-m1-01');
    expect(report.indexOf('sat11-rw-m1-01')).toBeLessThan(report.indexOf('sat11-math-m1-01'));
  });

  it('keeps malformed source metadata visible in a review report', () => {
    const exam = validExam();
    const invalidExam = {
      ...exam,
      questions: exam.questions.map((question, index) =>
        index === 0 ? { ...question, source: undefined } : question,
      ),
    };

    expect(createReviewReport(invalidExam as never)).toContain('Missing or invalid source metadata');
  });
});
