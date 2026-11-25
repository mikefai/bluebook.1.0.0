import { useEffect, useRef, useState, type JSX } from 'react';
import type { ExamId, ExamSummary } from '../../domain/types';
import type { SessionMode, SessionState } from '../../session/sessionReducer';
import type { CompletedAttempt } from '../../storage/attemptStore';
import { StartExamDialog } from './StartExamDialog';

interface ExamCatalogProps {
  readonly summaries: readonly ExamSummary[];
  readonly history: readonly CompletedAttempt[];
  readonly activeSession: SessionState | null;
  readonly onChoose: (examId: ExamId, mode: SessionMode) => void;
}

function bestAttemptByExam(
  history: readonly CompletedAttempt[],
): ReadonlyMap<ExamId, CompletedAttempt> {
  const best = new Map<ExamId, CompletedAttempt>();
  for (const attempt of history) {
    const current = best.get(attempt.examId);
    if (!current || attempt.result.raw.total > current.result.raw.total) {
      best.set(attempt.examId, attempt);
    }
  }
  return best;
}

export function ExamCatalog({
  summaries,
  history,
  activeSession,
  onChoose,
}: ExamCatalogProps): JSX.Element {
  const [dialogExamId, setDialogExamId] = useState<ExamId | null>(null);
  const startButtonRef = useRef<HTMLButtonElement | null>(null);
  const shouldRestoreFocus = useRef(false);
  const bestAttempts = bestAttemptByExam(history);

  useEffect(() => {
    if (dialogExamId === null && shouldRestoreFocus.current) {
      shouldRestoreFocus.current = false;
      startButtonRef.current?.focus();
    }
  }, [dialogExamId]);

  const openModeDialog = (examId: ExamId, button: HTMLButtonElement): void => {
    startButtonRef.current = button;
    shouldRestoreFocus.current = true;
    setDialogExamId(examId);
  };

  const startSelectedExam = (mode: SessionMode): void => {
    if (dialogExamId === null) return;
    const examId = dialogExamId;
    setDialogExamId(null);
    onChoose(examId, mode);
  };

  const selectedExamId = dialogExamId;

  return (
    <section className="exam-catalog" aria-labelledby="exam-catalog-title">
      <div className="catalog-heading-row">
        <div>
          <p className="section-eyebrow">Choose a practice form</p>
          <h2 id="exam-catalog-title">Advanced exams</h2>
        </div>
        <p className="catalog-count">Five fixed-form exams · 98 questions each</p>
      </div>

      <div className="exam-grid">
        {summaries.map((summary) => {
          const best = bestAttempts.get(summary.id);
          const isActive = activeSession?.examId === summary.id;
          const headingId = `exam-card-title-${summary.id}`;

          return (
            <article
              className="exam-card"
              key={summary.id}
              aria-labelledby={headingId}
            >
              <div className="exam-card-heading">
                <h3 id={headingId}>{summary.title}</h3>
                <span className="exam-card-number">No. {summary.id}</span>
              </div>
              <p className="exam-card-description">{summary.label}</p>
              <p className="exam-card-count">{summary.questionCount} questions</p>

              {best ? (
                <section className="best-raw" aria-label={`Best raw result for ${summary.title}`}>
                  <h4>Best raw result</h4>
                  <dl>
                    <div>
                      <dt>Reading and Writing raw</dt>
                      <dd>{best.result.raw.readingWriting}/54</dd>
                    </div>
                    <div>
                      <dt>Math raw</dt>
                      <dd>{best.result.raw.math}/44</dd>
                    </div>
                    <div className="best-raw-total">
                      <dt>Total raw</dt>
                      <dd>{best.result.raw.total}/98</dd>
                    </div>
                  </dl>
                </section>
              ) : (
                <p className="no-result">No completed raw result yet</p>
              )}

              <div className="exam-card-actions">
                <button
                  className="button button-primary"
                  type="button"
                  aria-label={`Start exam ${summary.id}`}
                  onClick={(event) => openModeDialog(summary.id, event.currentTarget)}
                >
                  Start exam {summary.id}
                </button>
                {isActive && (
                  <button
                    className="button button-secondary"
                    type="button"
                    aria-label={`Resume exam ${summary.id}`}
                    onClick={() => onChoose(summary.id, activeSession.mode)}
                  >
                    Resume exam {summary.id}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {selectedExamId !== null && (
        <StartExamDialog
          examId={selectedExamId}
          onStart={startSelectedExam}
          onCancel={() => setDialogExamId(null)}
        />
      )}
    </section>
  );
}
