import { useEffect, useRef, type JSX } from 'react';
import type { AttemptResult, Exam } from '../../domain/types';
import { AnswerReview } from './AnswerReview';
import { DomainBreakdown } from './DomainBreakdown';
import { PacingSummary } from './PacingSummary';

export interface ResultsViewProps {
  readonly exam: Exam;
  readonly result: AttemptResult;
  readonly onReturn: () => void;
}

function sectionTotal(exam: Exam, section: 'reading-writing' | 'math'): number {
  return exam.questions.filter((question) => question.section === section).length;
}

function percentage(correct: number, total: number): string {
  if (total === 0) return '0%';
  return `${((correct / total) * 100).toFixed(1).replace(/\.0$/u, '')}%`;
}

export function ResultsView({ exam, result, onReturn }: ResultsViewProps): JSX.Element {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const readingWritingTotal = sectionTotal(exam, 'reading-writing');
  const mathTotal = sectionTotal(exam, 'math');
  const totalQuestions = exam.questions.length;
  return (
    <div className="results-view" role="region" aria-labelledby="results-view-heading">
      <header className="results-header">
        <div>
          <p className="section-eyebrow">Completed practice attempt</p>
          <h2 id="results-view-heading" ref={headingRef} tabIndex={-1}>{exam.title} results</h2>
          <p>Raw counts and question-level diagnostics for this completed exam.</p>
        </div>
        <button className="button button-secondary" type="button" onClick={() => onReturn()}>
          Return to exam catalog
        </button>
      </header>

      <section className="raw-score-grid" aria-label="Raw section results">
        <article className="raw-score-card">
          <p className="section-eyebrow">Raw result</p>
          <h3>Reading and Writing</h3>
          <p className="raw-score-copy">Reading and Writing: {result.raw.readingWriting} / {readingWritingTotal}</p>
          <p className="raw-score-percentage">{percentage(result.raw.readingWriting, readingWritingTotal)}</p>
        </article>
        <article className="raw-score-card">
          <p className="section-eyebrow">Raw result</p>
          <h3>Math</h3>
          <p className="raw-score-copy">Math: {result.raw.math} / {mathTotal}</p>
          <p className="raw-score-percentage">{percentage(result.raw.math, mathTotal)}</p>
        </article>
        <article className="raw-score-card raw-score-card-total">
          <p className="section-eyebrow">Raw total</p>
          <h3>Questions correct</h3>
          <p className="raw-score-copy">{result.raw.total} / {totalQuestions}</p>
          <p className="raw-score-percentage">{result.omitted} omitted</p>
        </article>
      </section>

      <DomainBreakdown exam={exam} result={result} />
      <PacingSummary exam={exam} result={result} />
      <AnswerReview exam={exam} result={result} />
    </div>
  );
}
