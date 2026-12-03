import { describe, expect, it } from 'vitest';
import { createSession, sessionReducer } from '../session/sessionReducer';
import {
  RUNNER_EXIT_CHECKPOINT_KEY,
  createRunnerExitCheckpoint,
  parseRunnerExitCheckpoint,
  readRunnerExitCheckpoint,
  removeRunnerExitCheckpoint,
  writeRunnerExitCheckpoint,
  type RunnerExitCheckpoint,
} from './runnerExitCheckpoint';

class CheckpointStorage implements Storage {
  private value: string | null = null;

  get length(): number { return this.value === null ? 0 : 1; }
  clear(): void { this.value = null; }
  key(index: number): string | null { return index === 0 ? RUNNER_EXIT_CHECKPOINT_KEY : null; }
  getItem(key: string): string | null { return key === RUNNER_EXIT_CHECKPOINT_KEY ? this.value : null; }
  setItem(key: string, value: string): void { if (key === RUNNER_EXIT_CHECKPOINT_KEY) this.value = String(value); }
  removeItem(key: string): void { if (key === RUNNER_EXIT_CHECKPOINT_KEY) this.value = null; }
}

function checkpoint(): RunnerExitCheckpoint {
  const session = createSession(11, 'practice', 1_700_000_000_000);
  return {
    version: 1,
    attemptId: session.attemptId,
    revision: session.revision,
    baseRaw: JSON.stringify({ version: 1, activeSession: session, completedAttempts: [] }),
    session,
  };
}

describe('runner exit checkpoint', () => {
  it('round-trips an exact, strictly valid attempt snapshot', () => {
    const value = checkpoint();
    expect(createRunnerExitCheckpoint(value.session, value.baseRaw)).toEqual(value);
    expect(parseRunnerExitCheckpoint(JSON.stringify(value))).toEqual(value);
    expect(createRunnerExitCheckpoint({ ...value.session, currentQuestionIndex: 99 }, value.baseRaw)).toBeNull();
  });

  it('rejects mismatched identity/revision, malformed sessions, extra keys, and corrupt JSON', () => {
    const value = checkpoint();
    expect(parseRunnerExitCheckpoint('{')).toBeNull();
    expect(parseRunnerExitCheckpoint(JSON.stringify({ ...value, attemptId: 'another-attempt' }))).toBeNull();
    expect(parseRunnerExitCheckpoint(JSON.stringify({ ...value, revision: value.revision + 1 }))).toBeNull();
    expect(parseRunnerExitCheckpoint(JSON.stringify({ ...value, unexpected: true }))).toBeNull();
    expect(parseRunnerExitCheckpoint(JSON.stringify({
      ...value,
      session: { ...value.session, currentQuestionIndex: 99 },
    }))).toBeNull();
  });

  it('reads, writes, removes, and reports denied storage without throwing', () => {
    const storage = new CheckpointStorage();
    const value = checkpoint();
    expect(writeRunnerExitCheckpoint(storage, value)).toBe(true);
    expect(readRunnerExitCheckpoint(storage)).toEqual({ status: 'valid', checkpoint: value });
    expect(removeRunnerExitCheckpoint(storage)).toBe(true);
    expect(readRunnerExitCheckpoint(storage)).toEqual({ status: 'missing' });
    storage.setItem(RUNNER_EXIT_CHECKPOINT_KEY, '{');
    expect(readRunnerExitCheckpoint(storage)).toEqual({ status: 'corrupt' });

    const denied = {
      getItem: () => { throw new DOMException('denied', 'SecurityError'); },
      setItem: () => { throw new DOMException('denied', 'SecurityError'); },
      removeItem: () => { throw new DOMException('denied', 'SecurityError'); },
    } as unknown as Storage;
    expect(readRunnerExitCheckpoint(denied)).toEqual({ status: 'unavailable' });
    expect(writeRunnerExitCheckpoint(denied, value)).toBe(false);
    expect(removeRunnerExitCheckpoint(denied)).toBe(false);
  });

  it('does not let a lower revision overwrite a checkpoint for the same attempt and durable base', () => {
    const storage = new CheckpointStorage();
    const lower = checkpoint();
    const higherSession = sessionReducer(lower.session, {
      type: 'ADD_QUESTION_TIME',
      stage: 'rw-m1',
      questionId: 'sat11-rw-m1-01',
      elapsedSeconds: 9,
    });
    const higher = createRunnerExitCheckpoint(higherSession, lower.baseRaw);
    expect(higher).not.toBeNull();
    if (higher === null) throw new Error('Expected a valid higher-revision checkpoint');

    expect(writeRunnerExitCheckpoint(storage, higher)).toBe(true);
    expect(writeRunnerExitCheckpoint(storage, lower)).toBe(false);
    expect(readRunnerExitCheckpoint(storage)).toEqual({ status: 'valid', checkpoint: higher });
  });
});
