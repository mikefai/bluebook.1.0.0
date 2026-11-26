import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { ExamCatalog, type ExamSelectionIntent } from '../components/catalog/ExamCatalog';
import { ExamRunner } from '../components/runner/ExamRunner';
import { scoreAttempt } from '../domain/scoreAttempt';
import type { AttemptResult, Exam, ExamId, ExamRepository } from '../domain/types';
import { createSession, type SessionMode, type SessionState } from '../session/sessionReducer';
import {
  GAUNTLET_STORAGE_KEY,
  loadPersistedState,
  savePersistedState,
  type CompletedAttempt,
  type PersistedState,
} from '../storage/attemptStore';
import { withGauntletWriteLock } from '../storage/writeCoordinator';

interface AppShellProps {
  /** Injected so the catalog stays independent from exam-question imports. */
  readonly repository: ExamRepository;
}

interface PersistedStateRead {
  readonly state: PersistedState;
  readonly storage: Storage | null;
  readonly canWrite: boolean;
  readonly raw: string | null;
}

interface UnsavedSnapshot {
  readonly state: PersistedState;
  /** Raw durable value this local-only state was based on. */
  readonly baseRaw: string | null;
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

function readPersistedState(
  fallback: PersistedState,
  lastKnownRaw: string | null = null,
): PersistedStateRead {
  const storage = getBrowserStorage();
  if (!storage) return { state: fallback, storage: null, canWrite: false, raw: lastKnownRaw };

  try {
    const raw = storage.getItem(GAUNTLET_STORAGE_KEY);
    const snapshot = {
      getItem: (key: string) => (key === GAUNTLET_STORAGE_KEY ? raw : null),
    } as Storage;
    return { state: loadPersistedState(snapshot), storage, canWrite: true, raw };
  } catch {
    return { state: fallback, storage: null, canWrite: false, raw: lastKnownRaw };
  }
}

function serialized(state: PersistedState): string | null {
  try {
    return JSON.stringify(state);
  } catch {
    return null;
  }
}

export function AppShell({ repository }: AppShellProps): JSX.Element {
  const initialReadRef = useRef<PersistedStateRead | null>(null);
  const [persisted, setPersisted] = useState(() => {
    const initial = readPersistedState(emptyPersistedState());
    initialReadRef.current = initial;
    return initial.state;
  });
  const persistedRef = useRef(persisted);
  persistedRef.current = persisted;
  const durableRawRef = useRef<string | null>(initialReadRef.current?.raw ?? null);
  const unsavedStateRef = useRef<UnsavedSnapshot | null>(null);
  const runnerIdentityRef = useRef<{ attemptId: string; revision: number } | null>(null);
  const runnerQueueRef = useRef<Promise<void>>(Promise.resolve());
  const queuedRevisionRef = useRef<{ attemptId: string; revision: number } | null>(null);
  const finalizationQueuedRef = useRef<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const summaries = useMemo(() => repository.list(), [repository]);

  const adoptRead = useCallback((latest: PersistedStateRead, exitRunner = true): void => {
    unsavedStateRef.current = null;
    durableRawRef.current = latest.raw;
    persistedRef.current = latest.state;
    setPersisted(latest.state);
    if (exitRunner) {
      runnerIdentityRef.current = null;
      setActiveExam(null);
    }
  }, []);

  const reconcile = useCallback((latest: PersistedStateRead): PersistedState => {
    const unsaved = unsavedStateRef.current;
    if (unsaved === null) {
      if (latest.canWrite) durableRawRef.current = latest.raw;
      return latest.state;
    }
    if (!latest.canWrite || latest.raw === unsaved.baseRaw) return unsaved.state;
    adoptRead(latest);
    return latest.state;
  }, [adoptRead]);

  const compareAndSave = useCallback((
    next: PersistedState,
    expectedRaw: string | null,
  ): Promise<'saved' | 'failed' | 'conflict'> => {
    return withGauntletWriteLock(() => {
      const latest = readPersistedState(persistedRef.current, durableRawRef.current);
      if (!latest.canWrite || !latest.storage) return 'failed';
      if (latest.raw !== expectedRaw) {
        adoptRead(latest);
        return 'conflict';
      }
      if (!savePersistedState(latest.storage, next)) return 'failed';
      durableRawRef.current = serialized(next);
      unsavedStateRef.current = null;
      return 'saved';
    });
  }, [adoptRead]);

  const enqueueRunnerWork = useCallback((work: () => Promise<void>): Promise<void> => {
    const pending = runnerQueueRef.current.then(work, work);
    runnerQueueRef.current = pending.then(() => undefined, () => undefined);
    return pending;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorage = (event: StorageEvent): void => {
      if (event.key !== GAUNTLET_STORAGE_KEY && event.key !== null) return;
      const latest = readPersistedState(persistedRef.current, durableRawRef.current);
      if (!latest.canWrite || latest.raw === durableRawRef.current) return;
      adoptRead(latest);
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [adoptRead]);

  const chooseExam = (
    examId: ExamId,
    mode: SessionMode,
    intent: ExamSelectionIntent,
  ): void => {
    const latest = readPersistedState(persistedRef.current, durableRawRef.current);
    const currentState = reconcile(latest);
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

      runnerIdentityRef.current = { attemptId: savedSession.attemptId, revision: savedSession.revision };
      queuedRevisionRef.current = { attemptId: savedSession.attemptId, revision: savedSession.revision };
      finalizationQueuedRef.current = null;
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
    const expectedRaw = latest.raw;
    void compareAndSave(nextState, expectedRaw).then((saveResult) => {
      if (saveResult === 'conflict') {
        setNotice('The saved attempt changed in another tab. Review the current session before starting.');
        return;
      }
      if (saveResult === 'failed') unsavedStateRef.current = { state: nextState, baseRaw: expectedRaw };
      persistedRef.current = nextState;
      setPersisted(nextState);
      runnerIdentityRef.current = { attemptId: activeSession.attemptId, revision: activeSession.revision };
      queuedRevisionRef.current = { attemptId: activeSession.attemptId, revision: activeSession.revision };
      finalizationQueuedRef.current = null;
      setActiveExam(exam);
      setNotice(null);
    });
  };

  const persistRunnerSession = (session: SessionState): Promise<void> => {
    const queued = queuedRevisionRef.current;
    if (
      activeExam === null ||
      session.examId !== activeExam.id ||
      runnerIdentityRef.current?.attemptId !== session.attemptId ||
      (queued?.attemptId === session.attemptId && session.revision <= queued.revision)
    ) return runnerQueueRef.current;

    queuedRevisionRef.current = { attemptId: session.attemptId, revision: session.revision };
    return enqueueRunnerWork(() => withGauntletWriteLock(() => {
      const identity = runnerIdentityRef.current;
      if (
        identity === null ||
        identity.attemptId !== session.attemptId ||
        session.revision <= identity.revision
      ) return;

      const latest = readPersistedState(persistedRef.current, durableRawRef.current);
      const pending = unsavedStateRef.current;
      const pendingForAttempt = pending?.state.activeSession?.attemptId === session.attemptId;
      const expectedRaw = pendingForAttempt ? pending!.baseRaw : durableRawRef.current;
      if (latest.canWrite && latest.raw !== expectedRaw) {
        adoptRead(latest);
        setNotice('This attempt changed in another tab. The newer saved session is open in the catalog.');
        return;
      }

      const baseState = pendingForAttempt && pending!.baseRaw === expectedRaw
        ? pending!.state
        : latest.state;
      const nextState = { ...baseState, activeSession: session };
      const saveResult = latest.canWrite && latest.storage && latest.raw === expectedRaw
        ? (savePersistedState(latest.storage, nextState) ? 'saved' : 'failed')
        : 'failed';
      if (saveResult === 'saved') {
        durableRawRef.current = serialized(nextState);
        unsavedStateRef.current = null;
      } else {
        unsavedStateRef.current = { state: nextState, baseRaw: expectedRaw };
      }
      runnerIdentityRef.current = { attemptId: session.attemptId, revision: session.revision };
      persistedRef.current = nextState;
      setPersisted(nextState);
    }));
  };

  const completeAttempt = (result: AttemptResult, completedSession: SessionState): Promise<void> => {
    if (finalizationQueuedRef.current === completedSession.attemptId) return runnerQueueRef.current;
    const identity = runnerIdentityRef.current;
    if (
      identity === null ||
      completedSession.stage !== 'complete' ||
      completedSession.attemptId !== identity.attemptId ||
      completedSession.revision <= identity.revision
    ) return runnerQueueRef.current;

    finalizationQueuedRef.current = completedSession.attemptId;
    queuedRevisionRef.current = { attemptId: completedSession.attemptId, revision: completedSession.revision };
    return enqueueRunnerWork(() => withGauntletWriteLock(() => {
      const currentIdentity = runnerIdentityRef.current;
      if (
        currentIdentity === null ||
        currentIdentity.attemptId !== completedSession.attemptId ||
        completedSession.revision <= currentIdentity.revision
      ) return;

      const latest = readPersistedState(persistedRef.current, durableRawRef.current);
      const pending = unsavedStateRef.current;
      const pendingForAttempt = pending?.state.activeSession?.attemptId === completedSession.attemptId;
      const expectedRaw = pendingForAttempt ? pending!.baseRaw : durableRawRef.current;
      if (latest.canWrite && latest.raw !== expectedRaw) {
        adoptRead(latest);
        setNotice('This attempt changed in another tab. The newer saved session is open in the catalog.');
        return;
      }

      const baseState = pendingForAttempt && pending!.baseRaw === expectedRaw
        ? pending!.state
        : latest.state;
      const prior = baseState.completedAttempts.find(
        (attempt) => attempt.attemptId === completedSession.attemptId,
      );
      const attempt: CompletedAttempt = prior ?? {
        attemptId: completedSession.attemptId,
        examId: completedSession.examId,
        mode: completedSession.mode,
        completedAtMs: Date.now(),
        result,
      };
      const nextState: PersistedState = {
        version: 1,
        activeSession: null,
        completedAttempts: prior
          ? [...baseState.completedAttempts]
          : [...baseState.completedAttempts, attempt],
      };
      const saveResult = latest.canWrite && latest.storage && latest.raw === expectedRaw
        ? (savePersistedState(latest.storage, nextState) ? 'saved' : 'failed')
        : 'failed';
      if (saveResult === 'saved') {
        durableRawRef.current = serialized(nextState);
        unsavedStateRef.current = null;
      } else {
        unsavedStateRef.current = { state: nextState, baseRaw: expectedRaw };
      }
      persistedRef.current = nextState;
      setPersisted(nextState);
      runnerIdentityRef.current = null;
      setActiveExam(null);
      setNotice(saveResult === 'saved'
        ? `Exam ${completedSession.examId} completed. Your raw result is saved.`
        : `Exam ${completedSession.examId} completed. The result is available in this session but could not be saved to storage.`);
    }));
  };

  const recoverTerminalSnapshot = useCallback(async (session: SessionState): Promise<boolean> => {
    if (session.stage !== 'complete') return true;
    const existing = persistedRef.current.completedAttempts.some(
      (attempt) => attempt.attemptId === session.attemptId,
    );
    const exam = repository.get(session.examId);
    if (!exam) return false;
    const result = scoreAttempt(exam, session.answers, session.secondsByQuestion);
    const history = existing
      ? persistedRef.current.completedAttempts
      : [...persistedRef.current.completedAttempts, {
          attemptId: session.attemptId,
          examId: session.examId,
          mode: session.mode,
          completedAtMs: session.stageStartedAtMs,
          result,
        }];
    const nextState: PersistedState = { version: 1, activeSession: null, completedAttempts: history };
    const expectedRaw = durableRawRef.current;
    const saveResult = await compareAndSave(nextState, expectedRaw);
    if (saveResult === 'conflict') return false;
    if (saveResult === 'failed') unsavedStateRef.current = { state: nextState, baseRaw: expectedRaw };
    persistedRef.current = nextState;
    setPersisted(nextState);
    if (saveResult === 'failed') {
      setNotice(`Exam ${session.examId} completed. The result is available in this session but could not be saved to storage.`);
    }
    return true;
  }, [compareAndSave, repository]);

  const recoveredAttemptRef = useRef<string | null>(null);
  useEffect(() => {
    const session = persisted.activeSession;
    if (session?.stage !== 'complete' || recoveredAttemptRef.current === session.attemptId) return;
    void recoverTerminalSnapshot(session).then((recovered) => {
      if (recovered) recoveredAttemptRef.current = session.attemptId;
    });
  }, [persisted.activeSession, recoverTerminalSnapshot]);

  const leaveRunner = (session: SessionState): Promise<void> => {
    const queued = persistRunnerSession(session);
    return queued.finally(() => {
      if (runnerIdentityRef.current?.attemptId === session.attemptId) {
        runnerIdentityRef.current = null;
        setActiveExam(null);
      }
    });
  };

  const activeSession = persisted.activeSession;
  const isRunnerActive = activeExam !== null &&
    activeSession?.examId === activeExam.id &&
    activeSession.attemptId === runnerIdentityRef.current?.attemptId;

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

      {isRunnerActive && activeExam && activeSession ? (
        <ExamRunner
          key={`${activeExam.id}:${activeSession.attemptId}`}
          exam={activeExam}
          initialSession={activeSession}
          onPersist={persistRunnerSession}
          onComplete={completeAttempt}
          onReturnToCatalog={leaveRunner}
          now={getNowMs}
        />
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
