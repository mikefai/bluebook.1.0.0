import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type JSX } from 'react';
import type { ExamId } from '../../domain/types';
import type { SessionMode } from '../../session/sessionReducer';

interface StartExamDialogProps {
  readonly examId: ExamId;
  readonly onStart: (mode: SessionMode) => void;
  readonly onCancel: () => void;
}

export function StartExamDialog({ examId, onStart, onCancel }: StartExamDialogProps): JSX.Element {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = `choose-exam-mode-title-${examId}`;
  const descriptionId = `choose-exam-mode-description-${examId}`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusFirstControl = (): void => {
      const first = dialog.querySelector<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      (first ?? dialog).focus();
    };

    focusFirstControl();
    const containFocus = (event: FocusEvent): void => {
      const target = event.target;
      if (target instanceof Node && dialog.contains(target)) return;
      focusFirstControl();
    };

    document.addEventListener('focusin', containFocus);
    return () => document.removeEventListener('focusin', containFocus);
  }, []);

  const handleBackdropMouseDown = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    if (!dialogRef.current?.contains(document.activeElement)) {
      dialogRef.current
        ?.querySelector<HTMLElement>('button:not([disabled])')
        ?.focus();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onCancel();
      return;
    }
    if (event.key !== 'Tab') return;

    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (focusable.length === 0) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !dialog.contains(active))) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
      event.preventDefault();
      first?.focus();
    }
  };

  return (
    <div className="dialog-backdrop" onMouseDown={handleBackdropMouseDown}>
      <div
        ref={dialogRef}
        className="mode-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <p className="section-eyebrow">Exam {examId}</p>
        <h2 id={titleId}>Choose exam mode for Exam {examId}</h2>
        <p id={descriptionId} className="dialog-description">
          Practice mode is untimed. Timed mode uses SAT-style module countdowns.
        </p>

        <div className="mode-options">
          <button className="mode-option" type="button" onClick={() => onStart('practice')}>
            <span className="mode-option-title">Practice mode</span>
            <span className="mode-option-detail">Work without a countdown.</span>
          </button>
          <button className="mode-option" type="button" onClick={() => onStart('timed')}>
            <span className="mode-option-title">Timed mode</span>
            <span className="mode-option-detail">Use timed exam modules and a scheduled break.</span>
          </button>
        </div>

        <div className="dialog-actions">
          <button className="button button-secondary" type="button" onClick={() => onCancel()}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
