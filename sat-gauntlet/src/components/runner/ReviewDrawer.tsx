import { useEffect, useId, useRef, type KeyboardEvent, type RefObject, type ReactNode, type JSX } from 'react';
import type { Question } from '../../domain/types';
import type { SessionState } from '../../session/sessionReducer';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

interface AccessibleModalProps {
  readonly title: string;
  readonly role?: 'dialog' | 'alertdialog';
  readonly className: string;
  readonly onClose: () => void;
  readonly returnFocusRef?: RefObject<HTMLElement | null>;
  readonly children: ReactNode;
  readonly disabled?: boolean;
}

export function AccessibleModal({
  title,
  role = 'dialog',
  className,
  onClose,
  returnFocusRef,
  children,
  disabled = false,
}: AccessibleModalProps): JSX.Element {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusFirst = (): void => {
      const first = dialog.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      (first ?? dialog).focus();
    };
    focusFirst();

    const containFocus = (event: FocusEvent): void => {
      if (event.target instanceof Node && dialog.contains(event.target)) return;
      focusFirst();
    };
    document.addEventListener('focusin', containFocus);

    return () => {
      document.removeEventListener('focusin', containFocus);
      const restoreTarget = returnFocusRef?.current ?? previousFocus;
      if (restoreTarget?.isConnected) restoreTarget.focus();
    };
  }, [returnFocusRef]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (disabled) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      onCloseRef.current();
      return;
    }
    if (event.key !== 'Tab') return;

    const dialog = dialogRef.current;
    if (!dialog) return;
    const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    if (focusable.length === 0) {
      event.preventDefault();
      dialog.focus();
      return;
    }

    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="runner-modal-backdrop">
      <div
        ref={dialogRef}
        className={className}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        aria-disabled={disabled}
        onKeyDown={handleKeyDown}
      >
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </div>
  );
}

interface ReviewDrawerProps {
  readonly questions: readonly Question[];
  readonly session: SessionState;
  readonly currentIndex: number;
  readonly onClose: () => void;
  readonly onNavigate: (index: number) => void;
  readonly onSubmit: () => void;
  readonly returnFocusRef: RefObject<HTMLElement | null>;
  readonly disabled?: boolean;
}

export function ReviewDrawer({
  questions,
  session,
  currentIndex,
  onClose,
  onNavigate,
  onSubmit,
  returnFocusRef,
  disabled = false,
}: ReviewDrawerProps): JSX.Element {
  return (
    <AccessibleModal
      title="Review module"
      className="review-drawer"
      onClose={onClose}
      returnFocusRef={returnFocusRef}
      disabled={disabled}
    >
      <p className="dialog-description">Choose a question to return to it, or submit this module.</p>
      <ol className="review-question-list">
        {questions.map((question, index) => {
          const value = session.answers[question.id];
          const isAnswered = typeof value === 'string' && value.trim().length > 0;
          const isFlagged = session.flaggedQuestionIds.includes(question.id);
          const states = [isFlagged ? 'Flagged' : '', isAnswered ? 'Answered' : 'Unanswered']
            .filter(Boolean)
            .join(', ');
          return (
            <li key={question.id}>
              <button
                className="review-question-button"
                type="button"
                aria-label={`Question ${index + 1}, ${states}`}
                aria-current={index === currentIndex ? 'step' : undefined}
                disabled={disabled}
                onClick={() => onNavigate(index)}
              >
                <span>Question {index + 1}</span>
                <span className="review-question-state">{states}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="review-drawer-actions">
        <button className="button button-secondary" type="button" disabled={disabled} onClick={onClose}>Close review</button>
        <button
          className="button button-primary"
          type="button"
          disabled={disabled}
          onClick={onSubmit}
        >
          Submit module
        </button>
      </div>
    </AccessibleModal>
  );
}
