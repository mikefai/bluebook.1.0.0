import { useId, type RefObject, type JSX } from 'react';
import { evaluateSpr } from '../../domain/evaluateSpr';
import type { ChoiceLetter, Question } from '../../domain/types';
import type { SessionMode } from '../../session/sessionReducer';
import { ChoiceList } from './ChoiceList';
import { SprInput } from './SprInput';

interface QuestionPaneProps {
  readonly question: Question;
  readonly questionNumber: number;
  readonly answer: string | undefined;
  readonly mode: SessionMode;
  readonly eliminated: readonly ChoiceLetter[];
  readonly solutionChecked: boolean;
  readonly headingRef: RefObject<HTMLHeadingElement | null>;
  readonly onAnswer: (answer: string) => void;
  readonly onToggleEliminated: (letter: ChoiceLetter) => void;
  readonly onCheckAnswer: () => void;
  readonly disabled?: boolean;
}

export function QuestionPane({
  question,
  questionNumber,
  answer,
  mode,
  eliminated,
  solutionChecked,
  headingRef,
  onAnswer,
  onToggleEliminated,
  onCheckAnswer,
  disabled = false,
}: QuestionPaneProps): JSX.Element {
  const headingId = useId();
  const hasAnswer = typeof answer === 'string' && answer.trim().length > 0;
  const isCorrect = solutionChecked && hasAnswer && answer !== undefined && (
    question.format === 'mc'
      ? answer.trim().toUpperCase() === question.correctAnswer
      : evaluateSpr(answer, question.acceptedAnswers).correct
  );

  return (
    <section className="question-pane" role="region" aria-labelledby={headingId}>
      <div className="question-pane-heading">
        <p className="question-domain">{question.domain.replaceAll('-', ' ')}</p>
        <h2 id={headingId} ref={headingRef} tabIndex={-1}>Question {questionNumber}</h2>
      </div>
      <p className="question-stem">{question.stem}</p>

      {question.format === 'mc' ? (
        <ChoiceList
          choices={question.choices}
          selected={answer}
          eliminated={eliminated}
          onSelect={onAnswer}
          onToggleEliminated={onToggleEliminated}
          disabled={disabled}
        />
      ) : (
        <SprInput questionId={question.id} value={answer} onChange={onAnswer} disabled={disabled} />
      )}

      {mode === 'practice' && hasAnswer && !solutionChecked && (
        <button className="button button-primary check-answer-button" type="button" disabled={disabled} onClick={onCheckAnswer}>
          Check answer
        </button>
      )}

      {solutionChecked && mode === 'practice' && (
        <div className={`answer-feedback${isCorrect ? ' is-correct' : ' is-incorrect'}`} role="status">
          <strong>{isCorrect ? 'Correct' : 'Review this solution'}</strong>
          <h3>Solution</h3>
          <p>{question.solution}</p>
        </div>
      )}
    </section>
  );
}
