import { useCallback, useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { ExamCatalog, reviewResultButtonId, type ExamSelectionIntent } from '../components/catalog/ExamCatalog';
import { ResultsView } from '../components/results/ResultsView';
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
import {
  createRunnerExitCheckpoint,
  readRunnerExitCheckpoint,
  removeRunnerExitCheckpoint,
  writeRunnerExitCheckpoint,
  type RunnerExitCheckpointRead,
} from '../storage/runnerExitCheckpoint';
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

function getBrowserSessionStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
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

function attemptIdentity(examId: ExamId, attemptId: string): string {
  return `${examId}:${attemptId}`;
}

export function AppShell({ repository }: AppShellProps): JSX.Element {
  const initialReadRef = useRef<PersistedStateRead | null>(null);
  const initialCheckpointReadRef = useRef<RunnerExitCheckpointRead | null>(null);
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
  const runnerGenerationRef = useRef(0);
  const runnerMountTokenRef = useRef(0);
  const pendingRunnerExitRef = useRef<{
    readonly attemptId: string;
    readonly sourceGeneration: number;
  } | null>(null);
  const queuedRevisionRef = useRef<{ attemptId: string; revision: number } | null>(null);
  const finalizationQueuedRef = useRef<string | null>(null);
  const checkpointReconciledRef = useRef(false);
  const [checkpointReady, setCheckpointReady] = useState(() => {
    const storage = getBrowserSessionStorage();
    const checkpointRead: RunnerExitCheckpointRead = storage
      ? readRunnerExitCheckpoint(storage)
      : { status: 'unavailable' };
    initialCheckpointReadRef.current = checkpointRead;
    return checkpointRead.status !== 'valid';
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [selectedAttempt, setSelectedAttempt] = useState<{
    readonly examId: ExamId;
    readonly attemptId: string;
  } | null>(null);
  const reviewFocusOnReturnRef = useRef<{ readonly examId: ExamId; readonly attemptId: string } | null>(null);
  const summaries = useMemo(() => repository.list(), [repository]);

  const invalidateRunnerGeneration = useCallback((): number => {
    runnerGenerationRef.current += 1;
    pendingRunnerExitRef.current = null;
    queuedRevisionRef.current = null;
    finalizationQueuedRef.current = null;
    return runnerGenerationRef.current;
  }, []);

  const adoptRead = useCallback((latest: PersistedStateRead, exitRunner = true): void => {
    invalidateRunnerGeneration();
    unsavedStateRef.current = null;
    durableRawRef.current = latest.raw;
    persistedRef.current = latest.state;
    setPersisted(latest.state);
    setSelectedAttempt(null);
    const checkpointStorage = getBrowserSessionStorage();
    if (checkpointStorage) removeRunnerExitCheckpoint(checkpointStorage);
    if (exitRunner) {
      runnerIdentityRef.current = null;
      setActiveExam(null);
    }
  }, [invalidateRunnerGeneration]);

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
      if (!latest.canWrite || !latest.storage) {
        reviewFocusOnReturnRef.current = null;
        setSelectedAttempt(null);
        setNotice('Saved results are hidden while local storage cannot be read.');
        return;
      }
      if (latest.raw === durableRawRef.current) return;
      adoptRead(latest);
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [adoptRead]);

  useEffect(() => {
    if (checkpointReconciledRef.current) return;
    checkpointReconciledRef.current = true;
    const checkpointStorage = getBrowserSessionStorage();
    if (!checkpointStorage) {
      setCheckpointReady(true);
      return;
    }
    const read = initialCheckpointReadRef.current ?? readRunnerExitCheckpoint(checkpointStorage);
    initialCheckpointReadRef.current = null;
    if (read.status === 'missing') {
      setCheckpointReady(true);
      return;
    }
    if (read.status === 'corrupt') {
      removeRunnerExitCheckpoint(checkpointStorage);
      setCheckpointReady(true);
      return;
    }
    if (read.status === 'unavailable') {
      setCheckpointReady(true);
      return;
    }

    const checkpoint = read.checkpoint;
    void withGauntletWriteLock(() => {
      const latest = readPersistedState(persistedRef.current, durableRawRef.current);
      if (!latest.canWrite || !latest.storage) return { status: 'unavailable' as const };
      const durableAttempt = latest.state.activeSession;
      if (
        latest.raw !== checkpoint.baseRaw ||
        durableAttempt?.attemptId !== checkpoint.attemptId ||
        checkpoint.session.revision < durableAttempt.revision
      ) {
        return { status: 'conflict' as const, latest };
      }
      const next: PersistedState = { ...latest.state, activeSession: checkpoint.session };
      if (!savePersistedState(latest.storage, next)) {
        return { status: 'failed' as const, next, baseRaw: latest.raw };
      }
      return { status: 'saved' as const, next };
    }).then((result) => {
      if (result.status === 'saved') {
        const raw = serialized(result.next);
        durableRawRef.current = raw;
        unsavedStateRef.current = null;
        persistedRef.current = result.next;
        setPersisted(result.next);
        removeRunnerExitCheckpoint(checkpointStorage);
      } else if (result.status === 'failed') {
        durableRawRef.current = result.baseRaw;
        unsavedStateRef.current = { state: result.next, baseRaw: result.baseRaw };
        persistedRef.current = result.next;
        setPersisted(result.next);
      } else if (result.status === 'conflict') {
        adoptRead(result.latest);
      }
      setCheckpointReady(true);
    }, () => {
      setCheckpointReady(true);
    });
  }, [adoptRead]);

  const chooseExam = (
    examId: ExamId,
    mode: SessionMode,
    intent: ExamSelectionIntent,
  ): void => {
    setSelectedAttempt(null);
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
      runnerMountTokenRef.current = invalidateRunnerGeneration();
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
      runnerMountTokenRef.current = invalidateRunnerGeneration();
      queuedRevisionRef.current = { attemptId: activeSession.attemptId, revision: activeSession.revision };
      finalizationQueuedRef.current = null;
      setActiveExam(exam);
      setNotice(null);
    });
  };

  const openCompletedResult = (examId: ExamId, attemptId: string): void => {
    const latest = readPersistedState(persistedRef.current, durableRawRef.current);
    if (!latest.canWrite || !latest.storage) {
      setNotice('Saved results are unavailable while local storage cannot be read.');
      return;
    }
    if (latest.state.activeSession !== null) {
      adoptRead(latest);
      setNotice('Finish or leave the active attempt before reviewing a completed result.');
      return;
    }

    const attempt = latest.state.completedAttempts.find(
      (item) => item.attemptId === attemptId && item.examId === examId,
    );
    if (!attempt) {
      adoptRead(latest);
      setNotice('That completed result is no longer in saved history.');
      return;
    }
    const exam = repository.get(examId);
    if (!exam || exam.id !== examId) {
      adoptRead(latest);
      setNotice(`Exam ${examId} content is not available for this saved result.`);
      return;
    }

    adoptRead(latest);
    setSelectedAttempt({ examId: attempt.examId, attemptId: attempt.attemptId });
    setNotice(null);
  };

  const persistRunnerSession = (session: SessionState, generation: number): Promise<void> => {
    const queued = queuedRevisionRef.current;
    if (
      generation !== runnerGenerationRef.current ||
      activeExam === null ||
      session.examId !== activeExam.id ||
      runnerIdentityRef.current?.attemptId !== session.attemptId ||
      (queued?.attemptId === session.attemptId && session.revision <= queued.revision)
    ) return runnerQueueRef.current;

    queuedRevisionRef.current = { attemptId: session.attemptId, revision: session.revision };
    return enqueueRunnerWork(() => withGauntletWriteLock(() => {
      if (generation !== runnerGenerationRef.current) return;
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

  const completeAttempt = (
    result: AttemptResult,
    completedSession: SessionState,
    generation: number,
  ): Promise<void> => {
    if (generation !== runnerGenerationRef.current) return runnerQueueRef.current;
    const completedIdentity = attemptIdentity(completedSession.examId, completedSession.attemptId);
    if (finalizationQueuedRef.current === completedIdentity) return runnerQueueRef.current;
    const identity = runnerIdentityRef.current;
    if (
      identity === null ||
      completedSession.stage !== 'complete' ||
      completedSession.attemptId !== identity.attemptId ||
      completedSession.revision <= identity.revision
    ) return runnerQueueRef.current;

    finalizationQueuedRef.current = completedIdentity;
    queuedRevisionRef.current = { attemptId: completedSession.attemptId, revision: completedSession.revision };
    return enqueueRunnerWork(() => withGauntletWriteLock(() => {
      if (generation !== runnerGenerationRef.current) return;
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
        (attempt) =>
          attempt.attemptId === completedSession.attemptId &&
          attempt.examId === completedSession.examId,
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
      invalidateRunnerGeneration();
      runnerIdentityRef.current = null;
      setActiveExam(null);
      setSelectedAttempt(saveResult === 'saved'
        ? { examId: attempt.examId, attemptId: attempt.attemptId }
        : null);
      setNotice(saveResult === 'saved'
        ? `Exam ${completedSession.examId} completed. Your raw result is saved.`
        : `Exam ${completedSession.examId} completed. The result is available in this session but could not be saved to storage.`);
    }));
  };

  const recoverTerminalSnapshot = useCallback(async (session: SessionState): Promise<boolean> => {
    if (session.stage !== 'complete') return true;
    const existing = persistedRef.current.completedAttempts.some(
      (attempt) => attempt.attemptId === session.attemptId && attempt.examId === session.examId,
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
    setSelectedAttempt(saveResult === 'saved'
      ? { examId: session.examId, attemptId: session.attemptId }
      : null);
    if (saveResult === 'failed') {
      setNotice(`Exam ${session.examId} completed. The result is available in this session but could not be saved to storage.`);
    }
    return true;
  }, [compareAndSave, repository]);

  const recoveredAttemptRef = useRef<string | null>(null);
  useEffect(() => {
    const session = persisted.activeSession;
    if (session?.stage !== 'complete') return;
    const identity = attemptIdentity(session.examId, session.attemptId);
    if (recoveredAttemptRef.current === identity) return;
    void recoverTerminalSnapshot(session).then((recovered) => {
      if (recovered) recoveredAttemptRef.current = identity;
    });
  }, [persisted.activeSession, recoverTerminalSnapshot]);

  const writeExitCheckpoint = (session: SessionState, generation: number): void => {
    const pendingExit = pendingRunnerExitRef.current;
    if (
      (generation !== runnerGenerationRef.current &&
        (pendingExit?.sourceGeneration !== generation || pendingExit.attemptId !== session.attemptId)) ||
      runnerIdentityRef.current?.attemptId !== session.attemptId
    ) return;
    const storage = getBrowserSessionStorage();
    if (!storage) return;
    const checkpoint = createRunnerExitCheckpoint(session, durableRawRef.current);
    if (checkpoint) writeRunnerExitCheckpoint(storage, checkpoint);
  };

  const leaveRunner = (session: SessionState, generation: number): Promise<void> => {
    if (
      generation !== runnerGenerationRef.current ||
      runnerIdentityRef.current?.attemptId !== session.attemptId
    ) return runnerQueueRef.current;
    const exitGeneration = invalidateRunnerGeneration();
    pendingRunnerExitRef.current = {
      attemptId: session.attemptId,
      sourceGeneration: generation,
    };
    const queued = persistRunnerSession(session, exitGeneration);
    return queued.finally(() => {
      if (
        runnerGenerationRef.current === exitGeneration &&
        runnerIdentityRef.current?.attemptId === session.attemptId
      ) {
        const savedSession = persistedRef.current.activeSession;
        if (
          unsavedStateRef.current === null &&
          savedSession?.attemptId === session.attemptId &&
          savedSession.revision >= session.revision
        ) {
          const checkpointStorage = getBrowserSessionStorage();
          if (checkpointStorage) removeRunnerExitCheckpoint(checkpointStorage);
        }
        invalidateRunnerGeneration();
        runnerIdentityRef.current = null;
        setActiveExam(null);
      }
    });
  };

  const activeSession = persisted.activeSession;
  const runnerGeneration = runnerMountTokenRef.current;
  const isRunnerActive = activeExam !== null &&
    activeSession?.examId === activeExam.id &&
    activeSession.attemptId === runnerIdentityRef.current?.attemptId;
  const selectedResultAttempt = selectedAttempt !== null &&
    activeSession === null &&
    unsavedStateRef.current === null
    ? persisted.completedAttempts.find((attempt) =>
        attempt.attemptId === selectedAttempt.attemptId && attempt.examId === selectedAttempt.examId,
      )
    : undefined;
  const selectedResultExam = selectedResultAttempt
    ? repository.get(selectedResultAttempt.examId)
    : undefined;
  const resultsToShow = selectedResultAttempt && selectedResultExam?.id === selectedResultAttempt.examId
    ? { attempt: selectedResultAttempt, exam: selectedResultExam }
    : null;

  useEffect(() => {
    const pending = reviewFocusOnReturnRef.current;
    if (selectedAttempt !== null || !pending) return;
    document.getElementById(reviewResultButtonId(pending.examId, pending.attemptId))?.focus();
    reviewFocusOnReturnRef.current = null;
  }, [selectedAttempt]);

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

      {!checkpointReady ? (
        <p className="catalog-notice" role="status" aria-live="polite">
          Restoring the latest saved progress…
        </p>
      ) : resultsToShow ? (
        <ResultsView
          exam={resultsToShow.exam}
          result={resultsToShow.attempt.result}
          onReturn={() => {
            reviewFocusOnReturnRef.current = selectedAttempt;
            setSelectedAttempt(null);
            setNotice(null);
          }}
        />
      ) : isRunnerActive && activeExam && activeSession ? (
        <ExamRunner
          key={`${activeExam.id}:${activeSession.attemptId}:${runnerGeneration}`}
          exam={activeExam}
          initialSession={activeSession}
          onPersist={(session) => persistRunnerSession(session, runnerGeneration)}
          onExitCheckpoint={(session) => writeExitCheckpoint(session, runnerGeneration)}
          onComplete={(result, session) => completeAttempt(result, session, runnerGeneration)}
          onReturnToCatalog={(session) => leaveRunner(session, runnerGeneration)}
          now={getNowMs}
        />
      ) : (
        <ExamCatalog
          summaries={summaries}
          history={persisted.completedAttempts}
          activeSession={persisted.activeSession}
          canReviewResults={unsavedStateRef.current === null}
          onChoose={chooseExam}
          onReviewResult={openCompletedResult}
        />
      )}
    </main>
  );
}
