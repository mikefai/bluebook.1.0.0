import type { JSX } from 'react';
import { evaluateSpr } from '../../domain/evaluateSpr';
import type { AttemptAnswers, AttemptResult, Exam, MultipleChoiceQuestion, Question } from '../../domain/types';
import { SafeText } from '../content/SafeText';

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

type ReviewStatus = 'Correct' | 'Incorrect' | 'Omitted';

function hasResponse(answer: string | undefined): answer is string {
  return typeof answer === 'string' && answer.trim().length > 0;
}

function isCorrectResponse(question: Question, answer: string): boolean {
  return question.format === 'mc'
    ? answer.trim().toUpperCase() === question.correctAnswer
    : evaluateSpr(answer, question.acceptedAnswers).correct;
}

function responseStatus(question: Question, answer: string | undefined): ReviewStatus {
  if (!hasResponse(answer)) return 'Omitted';
  return isCorrectResponse(question, answer) ? 'Correct' : 'Incorrect';
}

function correctAnswerLabel(question: Question): string {
  return question.format === 'mc' ? question.correctAnswer : question.acceptedAnswers.join(' or ');
}

function ChoiceReview({
  question,
  answer,
}: {
  readonly question: MultipleChoiceQuestion;
  readonly answer: string | undefined;
}): JSX.Element {
  const selectedLetter = hasResponse(answer) ? answer.trim().toUpperCase() : null;
  return (
    <ul className="answer-review-choices" aria-label="Answer choices and distractor explanations">
      {CHOICE_LETTERS.map((letter) => {
        const isKeyedAnswer = letter === question.correctAnswer;
        const isSelected = letter === selectedLetter;
        const rationale = isKeyedAnswer ? undefined : question.distractorRationales[letter];
        return (
          <li
            className={`answer-review-choice${isKeyedAnswer ? ' is-keyed-answer' : ''}${isSelected ? ' is-selected-answer' : ''}`}
            key={letter}
          >
            <div className="answer-review-choice-copy">
              <strong>Choice {letter}{isKeyedAnswer ? ' · Correct answer' : ''}{isSelected ? ' · Your answer' : ''}</strong>
              <SafeText text={question.choices[letter]} />
            </div>
            {rationale && (
              <p className="answer-review-rationale">
                <strong>Why this option is not correct:</strong>{' '}
                <SafeText text={rationale} />
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function questionDomainLabel(question: Question): string {
  return question.domain.replaceAll('-', ' ');
}

function answerLabel(question: Question, answer: string | undefined): string {
  if (!hasResponse(answer)) return 'Omitted';
  return question.format === 'mc' ? answer.trim().toUpperCase() : answer;
}

function ReviewItem({
  question,
  number,
  answer,
}: {
  readonly question: Question;
  readonly number: number;
  readonly answer: string | undefined;
}): JSX.Element {
  const status = responseStatus(question, answer);
  const headingId = `answer-review-question-${number}`;
  return (
    <article className={`answer-review-item is-${status.toLowerCase()}`} aria-labelledby={headingId}>
      <header className="answer-review-item-header">
        <div>
          <p className="question-domain">{questionDomainLabel(question)}</p>
          <h3 id={headingId}>Question {number}</h3>
        </div>
        <span className={`answer-review-status is-${status.toLowerCase()}`}>{status}</span>
      </header>
      {question.section === 'reading-writing' && (
        <details className="answer-review-passage">
          <summary>Read passage</summary>
          <p><SafeText text={question.passage} /></p>
        </details>
      )}
      <p className="answer-review-stem"><SafeText text={question.stem} /></p>
      <div className="answer-review-response-summary">
        <p>Your answer: {answerLabel(question, answer)}</p>
        <p>Correct answer: {correctAnswerLabel(question)}</p>
      </div>
      {question.format === 'mc' && <ChoiceReview question={question} answer={answer} />}
      <section className="answer-review-explanation" aria-label={`Question ${number} explanation`}>
        <h4>Solution</h4>
        <p><SafeText text={question.solution} /></p>
      </section>
      <p className="answer-review-strategy">
        <strong>Strategy:</strong> <SafeText text={question.strategy} />
      </p>
    </article>
  );
}

export interface AnswerReviewProps {
  readonly exam: Exam;
  readonly result: AttemptResult;
}

export function AnswerReview({ exam, result }: AnswerReviewProps): JSX.Element {
  const answers: AttemptAnswers = result.answers;
  return (
    <section className="results-panel answer-review" role="region" aria-labelledby="answer-review-heading">
      <div className="results-panel-heading">
        <p className="section-eyebrow">Review</p>
        <h2 id="answer-review-heading">Answer review</h2>
        <p>Review each response, the keyed answer, and the reasoning after completing the exam.</p>
      </div>
      <div className="answer-review-list">
        {exam.questions.map((question, index) => (
          <ReviewItem
            answer={answers[question.id]}
            key={question.id}
            number={index + 1}
            question={question}
          />
        ))}
      </div>
    </section>
  );
}
