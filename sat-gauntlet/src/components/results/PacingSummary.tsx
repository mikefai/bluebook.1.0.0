import type { JSX } from 'react';
import type { AttemptResult, Exam } from '../../domain/types';

interface PacingCounts {
  readonly rushed: number;
  readonly steady: number;
  readonly stalled: number;
  readonly unrecorded: number;
  readonly totalSeconds: number;
  readonly averageSeconds: number;
}

function summarizePacing(exam: Exam, result: AttemptResult): PacingCounts {
  let rushed = 0;
  let steady = 0;
  let stalled = 0;
  let totalSeconds = 0;
  let averageSeconds = 0;
  let recordedCount = 0;

  for (const question of exam.questions) {
    const seconds = result.pacing.secondsByQuestion[question.id];
    if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) continue;

    recordedCount += 1;
    const nextTotal = totalSeconds + seconds;
    totalSeconds = Number.isFinite(nextTotal) ? nextTotal : Number.MAX_VALUE;
    averageSeconds += (seconds - averageSeconds) / recordedCount;

    if (seconds < 15) rushed += 1;
    else if (seconds >= 300) stalled += 1;
    else steady += 1;
  }

  return {
    rushed,
    steady,
    stalled,
    unrecorded: Math.max(0, exam.questions.length - recordedCount),
    totalSeconds,
    averageSeconds,
  };
}

function formatDuration(totalSeconds: number): string {
  if (totalSeconds < 60) return `${Math.round(totalSeconds)} sec`;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round(totalSeconds - minutes * 60);
  return seconds === 60 ? `${minutes + 1} min` : `${minutes} min ${seconds} sec`;
}

function countLabel(count: number): string {
  return `${count} ${count === 1 ? 'question' : 'questions'}`;
}

export interface PacingSummaryProps {
  readonly exam: Exam;
  readonly result: AttemptResult;
}

export function PacingSummary({ exam, result }: PacingSummaryProps): JSX.Element {
  const pacing = summarizePacing(exam, result);

  return (
    <section className="results-panel pacing-summary" aria-labelledby="pacing-summary-heading">
      <div className="results-panel-heading">
        <p className="section-eyebrow">Timing</p>
        <h2 id="pacing-summary-heading">Pacing</h2>
        <p>These categories describe recorded time for each question.</p>
      </div>
      <ul className="pacing-buckets">
        <li>
          <p>Rushed: {countLabel(pacing.rushed)}</p>
          <small>More than 0 and under 15 seconds</small>
        </li>
        <li>
          <p>Steady: {countLabel(pacing.steady)}</p>
          <small>15 seconds to under 300 seconds</small>
        </li>
        <li>
          <p>Stalled: {countLabel(pacing.stalled)}</p>
          <small>300 seconds or more</small>
        </li>
        <li>
          <p>No timing recorded: {countLabel(pacing.unrecorded)}</p>
          <small>A missing or zero time is not counted as a pacing observation.</small>
        </li>
      </ul>
      <dl className="pacing-totals">
        <div>
          <dt>Total recorded time</dt>
          <dd>{formatDuration(pacing.totalSeconds)}</dd>
        </div>
        <div>
          <dt>Average recorded time</dt>
          <dd>{pacing.averageSeconds > 0 ? formatDuration(pacing.averageSeconds) : 'No timing recorded'}</dd>
        </div>
      </dl>
    </section>
  );
}
