import { useEffect, useMemo, useReducer, useRef, useState, type JSX } from 'react';
import { scoreAttempt } from '../../domain/scoreAttempt';
import type { AttemptResult, ChoiceLetter, Exam, ModuleId, Question } from '../../domain/types';
import {
  sessionReducer,
  type HighlightRange,
  type ModuleStage,
  type SessionAction,
  type SessionMode,
  type SessionStage,
  type SessionState,
} from '../../session/sessionReducer';
import { AnnotationToolbar } from '../tools/AnnotationToolbar';
import { CalculatorPanel } from '../tools/CalculatorPanel';
import { MathReference } from '../tools/MathReference';
import { NotesPanel } from '../tools/NotesPanel';
import { isWithinNotesAndHighlightsBudget } from '../../storage/attemptStore';
import { RunnerHeader } from './RunnerHeader';
import { QuestionPane } from './QuestionPane';
import { ModuleNavigation } from './ModuleNavigation';
import { AccessibleModal, ReviewDrawer } from './ReviewDrawer';

export interface ExamRunnerProps {
  readonly exam: Exam;
  readonly initialSession: SessionState;
  readonly onPersist: (session: SessionState) => void | Promise<void>;
  readonly onExitCheckpoint: (session: SessionState) => void;
  readonly onComplete: (result: AttemptResult, completedSession: SessionState) => void | Promise<void>;
  readonly onReturnToCatalog: (session: SessionState) => void | Promise<void>;
  readonly now: () => number;
}

function isModuleStage(stage: SessionStage): stage is ModuleStage {
  return stage === 'rw-m1' || stage === 'rw-m2' || stage === 'math-m1' || stage === 'math-m2';
}

function questionsForStage(exam: Exam, stage: SessionStage): readonly Question[] {
  if (!isModuleStage(stage)) return [];
  const section: Question['section'] = stage.startsWith('rw-') ? 'reading-writing' : 'math';
  const module: ModuleId = stage.endsWith('-m1') ? 1 : 2;
  return exam.questions.filter((question) => question.section === section && question.module === module);
}

function currentAnswer(question: Question | undefined, answers: SessionState['answers']): string | undefined {
  return question ? answers[question.id] : undefined;
}

function stageLabel(stage: SessionStage): string {
  const labels: Readonly<Record<SessionStage, string>> = {
    'rw-m1': 'Reading and Writing Module 1',
    'rw-m2': 'Reading and Writing Module 2',
    break: 'Scheduled break',
    'math-m1': 'Math Module 1',
    'math-m2': 'Math Module 2',
    complete: 'Exam complete',
  };
  return labels[stage];
}

function unansweredCount(questions: readonly Question[], answers: SessionState['answers']): number {
  return questions.filter((question) => {
    const answer = answers[question.id];
    return typeof answer !== 'string' || answer.trim().length === 0;
  }).length;
}

export function ExamRunner({
  exam,
  initialSession,
  onPersist,
  onExitCheckpoint,
  onComplete,
  onReturnToCatalog,
  now,
}: ExamRunnerProps): JSX.Element {
  const [session, dispatch] = useReducer(sessionReducer, initialSession);
  const [nowMs, setNowMs] = useState(() => now());
  const [reviewOpen, setReviewOpen] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [reviewStage, setReviewStage] = useState<ModuleStage | null>(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmStage, setConfirmStage] = useState<ModuleStage | null>(null);
  const [checkedQuestionIds, setCheckedQuestionIds] = useState<ReadonlySet<string>>(() => new Set());
  const [eliminatedByQuestion, setEliminatedByQuestion] = useState<Readonly<Record<string, readonly ChoiceLetter[]>>>(() => ({}));
  const [toolEditNotice, setToolEditNotice] = useState<string | null>(null);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const breakHeadingRef = useRef<HTMLHeadingElement>(null);
  const reviewButtonRef = useRef<HTMLButtonElement>(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  const lastPersistedSessionRef = useRef(initialSession);
  const previousLocationRef = useRef(`${initialSession.stage}:${initialSession.currentQuestionIndex}`);
  const previousStageRef = useRef(initialSession.stage);
  const completionSentRef = useRef(false);
  const activeTimingRef = useRef<{ stage: SessionStage; questionId: string | null; startedAtMs: number } | null>(null);
  const currentSessionRef = useRef(session);
  const checkpointSessionRef = useRef(session);
  const onPersistRef = useRef(onPersist);
  const onExitCheckpointRef = useRef(onExitCheckpoint);
  const nowRef = useRef(now);
  if (session.revision >= checkpointSessionRef.current.revision) {
    checkpointSessionRef.current = session;
  }
  currentSessionRef.current = checkpointSessionRef.current;
  onPersistRef.current = onPersist;
  onExitCheckpointRef.current = onExitCheckpoint;
  nowRef.current = now;

  const moduleQuestions = useMemo(() => questionsForStage(exam, session.stage), [exam, session.stage]);
  const question = moduleQuestions[session.currentQuestionIndex];
  const answer = currentAnswer(question, session.answers);
  const isFlagged = question !== undefined && session.flaggedQuestionIds.includes(question.id);
  const checked = question !== undefined && checkedQuestionIds.has(question.id);
  const eliminated = question ? eliminatedByQuestion[question.id] ?? [] : [];

  if (activeTimingRef.current === null) {
    activeTimingRef.current = {
      stage: session.stage,
      questionId: question?.id ?? null,
      startedAtMs: now(),
    };
  }

  const checkpointQuestionTime = (
    throughMs: number,
    sourceSession: SessionState = session,
  ): { readonly action: SessionAction; readonly session: SessionState } | null => {
    const timing = activeTimingRef.current;
    if (
      !timing ||
      !isModuleStage(sourceSession.stage) ||
      timing.stage !== sourceSession.stage ||
      timing.questionId === null
    ) return null;
    const endMs = Math.max(timing.startedAtMs, Math.min(throughMs,
      sourceSession.mode === 'timed' && sourceSession.deadlineMs !== null
        ? sourceSession.deadlineMs
        : throughMs));
    const elapsedSeconds = (endMs - timing.startedAtMs) / 1_000;
    if (elapsedSeconds <= 0) return null;
    const action: SessionAction = {
        type: 'ADD_QUESTION_TIME',
        stage: sourceSession.stage,
        questionId: timing.questionId,
        elapsedSeconds,
      };
    timing.startedAtMs = endMs;
    return { action, session: sessionReducer(sourceSession, action) };
  };

  const accrueQuestionTime = (throughMs: number, sourceSession: SessionState = session): SessionState => {
    const checkpoint = checkpointQuestionTime(throughMs, sourceSession);
    if (!checkpoint) return sourceSession;
    dispatch(checkpoint.action);
    return checkpoint.session;
  };

  const expireAtUserBoundary = (): number | null => {
    const currentTime = now();
    setNowMs(currentTime);
    if (
      session.mode !== 'timed' ||
      session.deadlineMs === null ||
      session.stage === 'complete' ||
      currentTime < session.deadlineMs
    ) return currentTime;
    accrueQuestionTime(session.deadlineMs);
    dispatch({ type: 'EXPIRE_STAGE', stage: session.stage, nowMs: currentTime });
    setConfirmSubmitOpen(false);
    setConfirmStage(null);
    setReviewOpen(false);
    setReviewStage(null);
    return null;
  };

  useEffect(() => {
    const checkpoint = (): void => {
      const sourceSession = currentSessionRef.current;
      const saved = checkpointQuestionTime(nowRef.current(), sourceSession);
      const checkpointSession = saved?.session ?? sourceSession;
      if (saved) dispatch(saved.action);
      checkpointSessionRef.current = checkpointSession;
      currentSessionRef.current = checkpointSession;
      onExitCheckpointRef.current(checkpointSession);
      if (saved) void onPersistRef.current(checkpointSession);
    };
    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'hidden') checkpoint();
    };
    window.addEventListener('pagehide', checkpoint);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', checkpoint);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      checkpoint();
    };
  }, []);

  useEffect(() => {
    if (session === lastPersistedSessionRef.current) return;
    lastPersistedSessionRef.current = session;
    if (session.stage !== 'complete') void onPersist(session);
  }, [onPersist, session]);

  useEffect(() => {
    const location = `${session.stage}:${session.currentQuestionIndex}`;
    if (location === previousLocationRef.current) return;
    previousLocationRef.current = location;
    if (session.stage === 'break') breakHeadingRef.current?.focus();
    else questionHeadingRef.current?.focus();
    activeTimingRef.current = {
      stage: session.stage,
      questionId: moduleQuestions[session.currentQuestionIndex]?.id ?? null,
      startedAtMs: now(),
    };
  }, [session.currentQuestionIndex, session.stage]);

  useEffect(() => {
    if (reviewStage !== session.stage) {
      setReviewOpen(false);
      setReviewStage(null);
    }
    if (confirmSubmitOpen && confirmStage !== session.stage) {
      setConfirmSubmitOpen(false);
      setConfirmStage(null);
    }
  }, [confirmStage, confirmSubmitOpen, reviewStage, session.stage]);

  useEffect(() => {
    const previousStage = previousStageRef.current;
    previousStageRef.current = session.stage;
    if (
      session.stage !== 'complete' ||
      previousStage === 'complete' ||
      completionSentRef.current
    ) {
      return;
    }
    completionSentRef.current = true;
    onComplete(scoreAttempt(exam, session.answers, session.secondsByQuestion), session);
  }, [exam, onComplete, session]);

  useEffect(() => {
    if (isExiting || session.mode !== 'timed' || session.deadlineMs === null || session.stage === 'complete') return;
    const timerStage = session.stage;
    const updateClock = (): void => {
      const currentTime = now();
      setNowMs(currentTime);
      if (session.deadlineMs !== null && currentTime >= session.deadlineMs) {
        accrueQuestionTime(session.deadlineMs);
        dispatch({ type: 'EXPIRE_STAGE', stage: timerStage, nowMs: currentTime });
      }
    };

    updateClock();
    const interval = window.setInterval(updateClock, 1_000);
    return () => window.clearInterval(interval);
  }, [isExiting, now, session.deadlineMs, session.mode, session.stage]);

  const navigate = (index: number): void => {
    if (isExiting) return;
    const actionTime = expireAtUserBoundary();
    if (actionTime === null || !isModuleStage(session.stage)) return;
    accrueQuestionTime(actionTime);
    dispatch({ type: 'NAVIGATE', stage: session.stage, index });
  };

  const setAnswer = (nextAnswer: string): void => {
    if (isExiting) return;
    if (expireAtUserBoundary() === null || !question || !isModuleStage(session.stage)) return;
    dispatch({
      type: 'SET_ANSWER',
      stage: session.stage,
      questionId: question.id,
      answer: nextAnswer,
    });
    setCheckedQuestionIds((previous) => {
      const next = new Set(previous);
      next.delete(question.id);
      return next;
    });
  };

  const setNote = (note: string): void => {
    if (
      isExiting ||
      !question ||
      !isModuleStage(session.stage) ||
      session.submittedStages.includes(session.stage)
    ) return;
    if (expireAtUserBoundary() === null) return;
    const proposedNotes = { ...session.notes };
    if (note.length === 0) delete proposedNotes[question.id];
    else proposedNotes[question.id] = note;
    if (!isWithinNotesAndHighlightsBudget({ notes: proposedNotes, highlights: session.highlights })) {
      setToolEditNotice('This change exceeds the 5 MiB combined notes and highlights limit. Your previous edit was kept.');
      return;
    }
    setToolEditNotice(null);
    dispatch({
      type: 'SET_NOTE',
      stage: session.stage,
      questionId: question.id,
      note,
    });
  };

  const setHighlights = (highlights: readonly HighlightRange[]): void => {
    if (
      isExiting ||
      !question ||
      question.section !== 'reading-writing' ||
      !isModuleStage(session.stage) ||
      session.submittedStages.includes(session.stage)
    ) return;
    if (expireAtUserBoundary() === null) return;
    const proposedHighlights = { ...session.highlights };
    if (highlights.length === 0) delete proposedHighlights[question.id];
    else proposedHighlights[question.id] = highlights.map(({ start, end, text }) => ({ start, end, text }));
    if (!isWithinNotesAndHighlightsBudget({ notes: session.notes, highlights: proposedHighlights })) {
      setToolEditNotice('This change exceeds the 5 MiB combined notes and highlights limit. Your previous edit was kept.');
      return;
    }
    setToolEditNotice(null);
    dispatch({
      type: 'SET_HIGHLIGHTS',
      stage: session.stage,
      questionId: question.id,
      highlights,
    });
  };

  const toggleFlag = (): void => {
    if (isExiting) return;
    if (expireAtUserBoundary() === null || !question || !isModuleStage(session.stage)) return;
    dispatch({ type: 'TOGGLE_FLAG', stage: session.stage, questionId: question.id });
  };

  const toggleEliminated = (letter: ChoiceLetter): void => {
    if (isExiting) return;
    if (expireAtUserBoundary() === null || !question) return;
    setEliminatedByQuestion((previous) => {
      const nextLetters = new Set(previous[question.id] ?? []);
      if (nextLetters.has(letter)) nextLetters.delete(letter);
      else nextLetters.add(letter);
      return { ...previous, [question.id]: [...nextLetters] };
    });
  };

  const checkAnswer = (): void => {
    if (isExiting) return;
    if (expireAtUserBoundary() === null || !question || !answer || session.mode !== 'practice') return;
    setCheckedQuestionIds((previous) => new Set(previous).add(question.id));
  };

  const submitActiveModule = (): void => {
    if (isExiting) return;
    const actionTime = expireAtUserBoundary();
    if (actionTime === null || !isModuleStage(session.stage)) return;
    if (unansweredCount(moduleQuestions, session.answers) > 0) {
      setConfirmStage(session.stage);
      setReviewOpen(false);
      setConfirmSubmitOpen(true);
      return;
    }
    accrueQuestionTime(actionTime);
    dispatch({ type: 'SUBMIT_STAGE', stage: session.stage, nowMs: actionTime });
    setReviewOpen(false);
  };

  const confirmSubmit = (): void => {
    if (isExiting) return;
    const actionTime = expireAtUserBoundary();
    if (actionTime === null || !isModuleStage(session.stage) || confirmStage !== session.stage) {
      setConfirmSubmitOpen(false);
      setConfirmStage(null);
      return;
    }
    accrueQuestionTime(actionTime);
    dispatch({ type: 'SUBMIT_STAGE', stage: session.stage, nowMs: actionTime });
    setConfirmSubmitOpen(false);
    setConfirmStage(null);
    setReviewOpen(false);
  };

  const closeSubmitConfirmation = (): void => {
    if (isExiting) return;
    setConfirmSubmitOpen(false);
    setConfirmStage(null);
  };

  const continueBreak = (): void => {
    if (isExiting) return;
    const currentTime = now();
    setNowMs(currentTime);
    if (session.stage !== 'break') return;
    if (session.mode === 'timed' && session.deadlineMs !== null && currentTime < session.deadlineMs) return;
    dispatch({ type: 'CONTINUE_BREAK', stage: 'break', nowMs: currentTime });
  };

  const returnToCatalog = (): void => {
    if (isExiting) return;
    setIsExiting(true);
    setReviewOpen(false);
    setConfirmSubmitOpen(false);
    const currentTime = now();
    setNowMs(currentTime);
    const checkpoint = checkpointQuestionTime(currentTime, session);
    let nextSession = checkpoint?.session ?? session;
    if (session.mode === 'timed' && session.deadlineMs !== null && currentTime >= session.deadlineMs) {
      nextSession = sessionReducer(nextSession, {
        type: 'EXPIRE_STAGE',
        stage: session.stage,
        nowMs: currentTime,
      });
    }
    checkpointSessionRef.current = nextSession;
    currentSessionRef.current = nextSession;
    onExitCheckpointRef.current(nextSession);
    if (nextSession.stage === 'complete') {
      void onComplete(scoreAttempt(exam, nextSession.answers, nextSession.secondsByQuestion), nextSession);
      return;
    }
    void Promise.resolve(onReturnToCatalog(nextSession)).catch(() => setIsExiting(false));
  };

  const blockExitingInteraction = (event: { preventDefault: () => void; stopPropagation: () => void }): void => {
    if (!isExiting) return;
    event.preventDefault();
    event.stopPropagation();
  };

  if (session.stage === 'complete') {
    return (
      <section className="exam-runner runner-complete" aria-labelledby="runner-complete-title">
        <h2 id="runner-complete-title">Exam complete</h2>
        <p>Your responses have been saved for review.</p>
      </section>
    );
  }

  if (session.stage === 'break') {
    const remaining = session.deadlineMs === null ? null : Math.max(0, Math.ceil((session.deadlineMs - nowMs) / 1_000));
    return (
      <section
        className="exam-runner break-panel"
        aria-labelledby="break-heading"
        aria-disabled={isExiting}
        inert={isExiting}
        onClickCapture={blockExitingInteraction}
        onKeyDownCapture={blockExitingInteraction}
        onChangeCapture={blockExitingInteraction}
      >
        <div className="runner-return-row">
          <button className="button button-secondary" type="button" disabled={isExiting} onClick={returnToCatalog}>
            Return to exam catalog
          </button>
        </div>
        <p className="section-eyebrow">Exam {exam.id}</p>
        <h2 id="break-heading" ref={breakHeadingRef} tabIndex={-1}>Scheduled break</h2>
        <p>Reading and Writing is submitted. You cannot return to those modules.</p>
        {remaining === null ? (
          <button className="button button-primary" type="button" disabled={isExiting} onClick={continueBreak}>
            Continue to Math
          </button>
        ) : (
          <>
            <p>Math opens in <span role="timer" aria-label="Break time remaining">{remaining}</span> seconds.</p>
            <button className="button button-primary" type="button" disabled={isExiting || remaining > 0} onClick={continueBreak}>
              Continue to Math
            </button>
          </>
        )}
      </section>
    );
  }

  const activeModuleStage = session.stage as ModuleStage;
  const questionNumber = session.currentQuestionIndex + 1;
  const returnFocusRef = reviewButtonRef;
  const toolEditingDisabled =
    isExiting || !isModuleStage(session.stage) || session.submittedStages.includes(session.stage as ModuleStage);

  return (
    <section
      className="exam-runner"
      aria-label="Exam runner"
      aria-disabled={isExiting}
      inert={isExiting}
      onClickCapture={blockExitingInteraction}
      onKeyDownCapture={blockExitingInteraction}
      onChangeCapture={blockExitingInteraction}
    >
      <div className="runner-return-row">
        <button className="button button-secondary" type="button" disabled={isExiting} onClick={returnToCatalog}>
          Return to exam catalog
        </button>
      </div>
      <RunnerHeader
        examId={exam.id}
        stage={activeModuleStage}
        mode={session.mode}
        currentQuestion={questionNumber}
        questionCount={moduleQuestions.length}
        deadlineMs={session.deadlineMs}
        nowMs={nowMs}
      />

      {question ? (
        <div className={`runner-layout${question.section === 'reading-writing' ? ' runner-layout--split' : ' runner-layout--centered'}`}>
          {question.section === 'reading-writing' && (
            <aside className="passage-pane" role="region" aria-label="Passage">
              <p className="section-eyebrow">Passage</p>
              {question.passage.length > 0 && (
                <AnnotationToolbar
                  key={question.id}
                  passage={question.passage}
                  highlights={session.highlights[question.id] ?? []}
                  onHighlightsChange={setHighlights}
                  disabled={toolEditingDisabled}
                />
              )}
            </aside>
          )}
          <QuestionPane
            key={question.id}
            question={question}
            questionNumber={questionNumber}
            answer={answer}
            mode={session.mode as SessionMode}
            eliminated={eliminated}
            solutionChecked={checked}
            headingRef={questionHeadingRef}
            onAnswer={setAnswer}
            onToggleEliminated={toggleEliminated}
            onCheckAnswer={checkAnswer}
            disabled={isExiting}
          />
        </div>
      ) : (
        <p className="runner-empty" role="alert">No question is available for {stageLabel(session.stage)}.</p>
      )}

      {question && (
        <div className="runner-study-tools">
          <NotesPanel
            questionId={question.id}
            note={session.notes[question.id] ?? ''}
            onChange={setNote}
            disabled={toolEditingDisabled}
          />
          {question.section === 'math' && (
            <div className="math-tool-launchers" aria-label="Math tools">
              <CalculatorPanel key={`calculator-${session.stage}`} disabled={isExiting} />
              <MathReference key={`reference-${session.stage}`} disabled={isExiting} />
            </div>
          )}
        </div>
      )}
      {toolEditNotice && <p className="tool-edit-alert" role="alert">{toolEditNotice}</p>}

      <ModuleNavigation
        currentIndex={session.currentQuestionIndex}
        questionCount={moduleQuestions.length}
        isFlagged={isFlagged}
        reviewOpen={reviewOpen}
        onPrevious={() => navigate(session.currentQuestionIndex - 1)}
        onNext={() => navigate(session.currentQuestionIndex + 1)}
        onToggleFlag={toggleFlag}
        onReview={() => {
          setReviewStage(activeModuleStage);
          setReviewOpen(true);
        }}
        onSubmit={() => submitActiveModule()}
        submitButtonRef={submitButtonRef}
        disabled={isExiting}
      />

      {reviewOpen && reviewStage === session.stage && (
        <ReviewDrawer
          questions={moduleQuestions}
          session={session}
          currentIndex={session.currentQuestionIndex}
          onClose={() => setReviewOpen(false)}
          onNavigate={(index) => {
            navigate(index);
            setReviewOpen(false);
          }}
          onSubmit={() => submitActiveModule()}
          returnFocusRef={returnFocusRef}
          disabled={isExiting}
        />
      )}

      {confirmSubmitOpen && confirmStage === session.stage && (
        <AccessibleModal
          title="Unanswered questions"
          role="alertdialog"
          className="runner-confirm-dialog"
          onClose={closeSubmitConfirmation}
          returnFocusRef={submitButtonRef}
          disabled={isExiting}
        >
          <p>
            {unansweredCount(moduleQuestions, session.answers)} unanswered question(s) remain in this module. Submit anyway?
          </p>
          <div className="dialog-actions">
            <button className="button button-secondary" type="button" disabled={isExiting} onClick={closeSubmitConfirmation}>
              Cancel
            </button>
            <button className="button button-primary" type="button" disabled={isExiting} onClick={confirmSubmit}>
              Submit anyway
            </button>
          </div>
        </AccessibleModal>
      )}
    </section>
  );
}
