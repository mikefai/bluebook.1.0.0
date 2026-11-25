import { useEffect, useMemo, useState, type JSX } from 'react';
import { createSession, type SessionMode } from '../session/sessionReducer';
import { loadPersistedState, savePersistedState } from '../storage/attemptStore';
import type { Exam, ExamId, ExamRepository } from '../domain/types';
import { ExamCatalog } from '../components/catalog/ExamCatalog';

interface AppShellProps {
  /** Injected so the catalog stays independent from exam-question imports. */
  readonly repository: ExamRepository;
}

export function AppShell({ repository }: AppShellProps): JSX.Element {
  const [persisted, setPersisted] = useState(() => loadPersistedState(window.localStorage));
  const [notice, setNotice] = useState<string | null>(null);
  const summaries = useMemo(() => repository.list(), [repository]);

  useEffect(() => {
    savePersistedState(window.localStorage, persisted);
  }, [persisted]);

  const chooseExam = (examId: ExamId, mode: SessionMode): void => {
    const savedSession = persisted.activeSession;
    if (savedSession && savedSession.examId !== examId) {
      setNotice(`Resume Exam ${savedSession.examId} before starting another exam.`);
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
    const nextState = { ...persisted, activeSession };
    setPersisted(nextState);
    savePersistedState(window.localStorage, nextState);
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
