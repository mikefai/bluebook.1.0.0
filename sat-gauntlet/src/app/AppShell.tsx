import { useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { ExamCatalog, type ExamSelectionIntent } from '../components/catalog/ExamCatalog';
import { ExamRunner } from '../components/runner/ExamRunner';
import type { AttemptResult, Exam, ExamId, ExamRepository } from '../domain/types';
import { createSession, type SessionMode, type SessionState } from '../session/sessionReducer';
import {
  GAUNTLET_STORAGE_KEY,
  loadPersistedState,
  savePersistedState,
  type CompletedAttempt,
  type PersistedState,
} from '../storage/attemptStore';

interface AppShellProps {
  /** Injected so the catalog stays independent from exam-question imports. */
  readonly repository: ExamRepository;
}

interface PersistedStateRead {
  readonly state: PersistedState;
  readonly storage: Storage | null;
  readonly canWrite: boolean;
}

function emptyPersistedState(): PersistedState {
  return { version: 1, activeSession: null, completedAttempts: [] };
}

function getBrowserStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function getNowMs(): number {
  return Date.now();
}

function readPersistedState(fallback: PersistedState): PersistedStateRead {
  const storage = getBrowserStorage();
  if (!storage) return { state: fallback, storage: null, canWrite: false };

  try {
    const serialized = storage.getItem(GAUNTLET_STORAGE_KEY);
    const snapshot = {
      getItem: (key: string) => (key === GAUNTLET_STORAGE_KEY ? serialized : null),
    } as Storage;
    return { state: loadPersistedState(snapshot), storage, canWrite: true };
  } catch {
    return { state: fallback, storage: null, canWrite: false };
  }
}

function preferUnsavedSession(
  latest: PersistedStateRead,
  unsaved: PersistedState | null,
): { readonly state: PersistedState; readonly clearUnsaved: boolean } {
  if (unsaved === null) return { state: latest.state, clearUnsaved: false };
  if (!latest.canWrite) return { state: unsaved, clearUnsaved: false };

  const storedSession = latest.state.activeSession;
  const unsavedSession = unsaved.activeSession;
  if (
    storedSession !== null &&
    unsavedSession !== null &&
    storedSession.stageStartedAtMs >= unsavedSession.stageStartedAtMs
  ) {
    return { state: latest.state, clearUnsaved: true };
  }

  return { state: unsaved, clearUnsaved: false };
}

export function AppShell({ repository }: AppShellProps): JSX.Element {
  const [persisted, setPersisted] = useState(() => readPersistedState(emptyPersistedState()).state);
  const persistedRef = useRef(persisted);
  persistedRef.current = persisted;
  const unsavedStateRef = useRef<PersistedState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const summaries = useMemo(() => repository.list(), [repository]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorage = (event: StorageEvent): void => {
      if (event.key !== GAUNTLET_STORAGE_KEY) return;
      const latest = readPersistedState(persistedRef.current);
      if (!latest.canWrite) return;
      const reconciled = preferUnsavedSession(latest, unsavedStateRef.current);
      if (reconciled.clearUnsaved) unsavedStateRef.current = null;
      persistedRef.current = reconciled.state;
      setPersisted(reconciled.state);
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const chooseExam = (
    examId: ExamId,
    mode: SessionMode,
    intent: ExamSelectionIntent,
  ): void => {
    const latest = readPersistedState(persistedRef.current);
    const reconciled = preferUnsavedSession(latest, unsavedStateRef.current);
    if (reconciled.clearUnsaved) unsavedStateRef.current = null;
    const currentState = reconciled.state;
    persistedRef.current = currentState;
    setPersisted(currentState);

    const savedSession = currentState.activeSession;
    if (intent === 'resume') {
      if (
        savedSession === null ||
        savedSession.examId !== examId ||
        savedSession.mode !== mode
      ) {
        setNotice(`Exam ${examId} is no longer active. Start it again if you want a new attempt.`);
        return;
      }

      const exam: Exam | undefined = repository.get(examId);
      if (!exam) {
        setNotice(`Exam ${examId} content is not available yet.`);
        return;
      }

      setActiveExam(exam);
      setNotice(null);
      return;
    }

    if (savedSession && savedSession.examId !== examId) {
      setNotice(`Resume Exam ${savedSession.examId} before starting another exam.`);
      return;
    }

    if (savedSession?.examId === examId) {
      setNotice(`Exam ${examId} is already active in ${savedSession.mode} mode. Resume it to continue.`);
      return;
    }

    const exam: Exam | undefined = repository.get(examId);
    if (!exam) {
      setNotice(`Exam ${examId} content is not available yet.`);
      return;
    }

    const activeSession = createSession(examId, mode, Date.now());
    const nextState = { ...currentState, activeSession };
    persistedRef.current = nextState;
    setPersisted(nextState);
    setActiveExam(exam);
    const saved = latest.canWrite && latest.storage
      ? savePersistedState(latest.storage, nextState)
      : false;
    unsavedStateRef.current = saved ? null : nextState;
    setNotice(null);
  };

  const persistRunnerSession = (session: SessionState): void => {
    if (activeExam === null || session.examId !== activeExam.id) return;
    const latest = readPersistedState(persistedRef.current);
    const reconciled = preferUnsavedSession(latest, unsavedStateRef.current);
    if (reconciled.clearUnsaved) unsavedStateRef.current = null;
    const nextState = { ...reconciled.state, activeSession: session };
    persistedRef.current = nextState;
    setPersisted(nextState);
    const saved = latest.canWrite && latest.storage
      ? savePersistedState(latest.storage, nextState)
      : false;
    unsavedStateRef.current = saved ? null : nextState;
  };

  const completeAttempt = (result: AttemptResult, completedSession: SessionState): void => {
    if (activeExam === null || completedSession.examId !== activeExam.id) return;
    const latest = readPersistedState(persistedRef.current);
    const reconciled = preferUnsavedSession(latest, unsavedStateRef.current);
    if (reconciled.clearUnsaved) unsavedStateRef.current = null;
    const completedAtMs = Date.now();
    const attempt: CompletedAttempt = {
      attemptId: `exam-${completedSession.examId}-${completedAtMs}-${reconciled.state.completedAttempts.length + 1}`,
      examId: completedSession.examId,
      mode: completedSession.mode,
      completedAtMs,
      result,
    };
    const nextState: PersistedState = {
      version: 1,
      activeSession: null,
      completedAttempts: [...reconciled.state.completedAttempts, attempt],
    };
    persistedRef.current = nextState;
    setPersisted(nextState);
    const saved = latest.canWrite && latest.storage
      ? savePersistedState(latest.storage, nextState)
      : false;
    unsavedStateRef.current = saved ? null : nextState;
    setActiveExam(null);
    setNotice(`Exam ${completedSession.examId} completed. Your raw result is saved.`);
  };

  const activeSession = persisted.activeSession;
  const isRunnerActive = activeExam !== null && activeSession?.examId === activeExam.id;

  return (
    <main className="app-shell">
      <header className="app-header">
        <p className="eyebrow">Unofficial advanced practice</p>
        <h1>SAT Gauntlet 11–15</h1>
        <p className="app-intro">
          Five challenging practice exams for focused SAT preparation. Results show raw practice
          diagnostics and are not official or calibrated scores.
        </p>
      </header>

      {!isRunnerActive && notice && (
        <p className="catalog-notice" role="status" aria-live="polite">
          {notice}
        </p>
      )}

      {isRunnerActive && activeSession ? (
        <>
          <div className="runner-return-row">
            <button className="button button-secondary" type="button" onClick={() => setActiveExam(null)}>
              Return to exam catalog
            </button>
          </div>
          <ExamRunner
            key={activeExam.id}
            exam={activeExam}
            initialSession={activeSession}
            onPersist={persistRunnerSession}
            onComplete={completeAttempt}
            now={getNowMs}
          />
        </>
      ) : (
        <ExamCatalog
          summaries={summaries}
          history={persisted.completedAttempts}
          activeSession={persisted.activeSession}
          onChoose={chooseExam}
        />
      )}
    </main>
  );
}
