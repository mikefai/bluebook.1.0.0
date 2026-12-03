import type { RefObject, JSX } from 'react';

interface ModuleNavigationProps {
  readonly currentIndex: number;
  readonly questionCount: number;
  readonly isFlagged: boolean;
  readonly reviewOpen: boolean;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
  readonly onToggleFlag: () => void;
  readonly onReview: () => void;
  readonly onSubmit: () => void;
  readonly submitButtonRef: RefObject<HTMLButtonElement | null>;
  readonly disabled?: boolean;
}

export function ModuleNavigation({
  currentIndex,
  questionCount,
  isFlagged,
  reviewOpen,
  onPrevious,
  onNext,
  onToggleFlag,
  onReview,
  onSubmit,
  submitButtonRef,
  disabled = false,
}: ModuleNavigationProps): JSX.Element {
  return (
    <nav className="module-navigation" aria-label="Question navigation">
      <div className="question-step-controls">
        <button className="button button-secondary" type="button" disabled={disabled || currentIndex <= 0} onClick={onPrevious}>
          Previous question
        </button>
        <button className="button button-secondary" type="button" disabled={disabled || currentIndex >= questionCount - 1} onClick={onNext}>
          Next question
        </button>
      </div>
      <div className="module-actions">
        <button className="button button-secondary" type="button" aria-pressed={isFlagged} disabled={disabled} onClick={onToggleFlag}>
          Mark for review
        </button>
        <button
          className="button button-secondary"
          type="button"
          aria-expanded={reviewOpen}
          disabled={disabled}
          onClick={onReview}
        >
          Review module
        </button>
        <button
          ref={submitButtonRef}
          className="button button-primary"
          type="button"
          disabled={disabled}
          onClick={onSubmit}
        >
          Submit module
        </button>
      </div>
    </nav>
  );
}
