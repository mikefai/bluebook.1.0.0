import { useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { ExamCatalog } from '../components/catalog/ExamCatalog';
import type { Exam, ExamId, ExamRepository } from '../domain/types';
import { createSession, type SessionMode } from '../session/sessionReducer';
import {
  GAUNTLET_STORAGE_KEY,
  loadPersistedState,
  savePersistedState,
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

export function AppShell({ repository }: AppShellProps): JSX.Element {
  const [persisted, setPersisted] = useState(() => readPersistedState(emptyPersistedState()).state);
  const persistedRef = useRef(persisted);
  persistedRef.current = persisted;
  const [notice, setNotice] = useState<string | null>(null);
  const summaries = useMemo(() => repository.list(), [repository]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorage = (event: StorageEvent): void => {
      if (event.key !== GAUNTLET_STORAGE_KEY) return;
      const latest = readPersistedState(persistedRef.current);
      if (!latest.canWrite) return;
      persistedRef.current = latest.state;
      setPersisted(latest.state);
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const chooseExam = (examId: ExamId, mode: SessionMode): void => {
    const current = readPersistedState(persistedRef.current);
    const currentState = current.state;
    persistedRef.current = currentState;
    setPersisted(currentState);

    const savedSession = currentState.activeSession;
    if (savedSession && savedSession.examId !== examId) {
      setNotice(`Resume Exam ${savedSession.examId} before starting another exam.`);
      return;
    }

    if (savedSession?.examId === examId && savedSession.mode !== mode) {
      setNotice(`Exam ${examId} is already active in ${savedSession.mode} mode. Resume it to continue.`);
      return;
    }

    const exam: Exam | undefined = repository.get(examId);
    if (!exam) {
      setNotice(`Exam ${examId} content is not available yet.`);
      return;
    }

    if (savedSession?.examId === examId) {
      setNotice(`Exam ${examId} resumed. Your saved progress is ready.`);
      return;
    }

    const activeSession = createSession(examId, mode, Date.now());
    const nextState = { ...currentState, activeSession };
    persistedRef.current = nextState;
    setPersisted(nextState);
    if (current.canWrite && current.storage) savePersistedState(current.storage, nextState);
    setNotice(`Exam ${examId} started in ${mode} mode.`);
  };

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

      {notice && (
        <p className="catalog-notice" role="status" aria-live="polite">
          {notice}
        </p>
      )}

      <ExamCatalog
        summaries={summaries}
        history={persisted.completedAttempts}
        activeSession={persisted.activeSession}
        onChoose={chooseExam}
      />
    </main>
  );
}
