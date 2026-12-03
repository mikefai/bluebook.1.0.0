import type { JSX } from 'react';
import type { ExamId } from '../../domain/types';
import type { ModuleStage, SessionMode } from '../../session/sessionReducer';
import { remainingSeconds } from '../../session/timer';

interface RunnerHeaderProps {
  readonly examId: ExamId;
  readonly stage: ModuleStage;
  readonly mode: SessionMode;
  readonly currentQuestion: number;
  readonly questionCount: number;
  readonly deadlineMs: number | null;
  readonly nowMs: number;
}

const STAGE_TITLES: Readonly<Record<ModuleStage, string>> = {
  'rw-m1': 'Reading and Writing · Module 1',
  'rw-m2': 'Reading and Writing · Module 2',
  'math-m1': 'Math · Module 1',
  'math-m2': 'Math · Module 2',
};

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

export function RunnerHeader({
  examId,
  stage,
  mode,
  currentQuestion,
  questionCount,
  deadlineMs,
  nowMs,
}: RunnerHeaderProps): JSX.Element {
  const secondsLeft = deadlineMs === null ? null : remainingSeconds(deadlineMs, nowMs);

  return (
    <header className="runner-header">
      <div className="runner-title-group">
        <p className="section-eyebrow">Exam {examId}</p>
        <h2>{STAGE_TITLES[stage]}</h2>
      </div>
      <div className="runner-status">
        <p className="runner-mode-label">{mode === 'practice' ? 'Practice mode' : 'Timed mode'}</p>
        {secondsLeft === null ? (
          <p className="runner-time-label">Untimed practice</p>
        ) : (
          <p className="runner-time-label">
            Time remaining <span role="timer" aria-label="Time remaining">{formatDuration(secondsLeft)}</span>
          </p>
        )}
        <p className="runner-question-count" aria-live="polite">
          Question {questionCount === 0 ? 0 : currentQuestion} of {questionCount}
        </p>
      </div>
    </header>
  );
}
