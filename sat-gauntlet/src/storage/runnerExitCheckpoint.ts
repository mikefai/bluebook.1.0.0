import { isValidSessionSnapshot } from './attemptStore';
import type { SessionState } from '../session/sessionReducer';

export const RUNNER_EXIT_CHECKPOINT_KEY = 'SAT_GAUNTLET_RUNNER_EXIT_CHECKPOINT_V1';

export interface RunnerExitCheckpoint {
  readonly version: 1;
  readonly attemptId: string;
  readonly revision: number;
  readonly baseRaw: string | null;
  readonly session: SessionState;
}

export type RunnerExitCheckpointRead =
  | { readonly status: 'missing' }
  | { readonly status: 'valid'; readonly checkpoint: RunnerExitCheckpoint }
  | { readonly status: 'corrupt' }
  | { readonly status: 'unavailable' };

function hasExactKeys(value: unknown, expected: readonly string[]): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const ownKeys = Reflect.ownKeys(value);
  if (
    ownKeys.length !== expected.length ||
    ownKeys.some((key) => typeof key !== 'string') ||
    !expected.every((key) => Object.hasOwn(value, key))
  ) return false;
  return ownKeys.every((key) => {
    if (typeof key !== 'string') return false;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return Boolean(descriptor?.enumerable && 'value' in descriptor);
  });
}

export function parseRunnerExitCheckpoint(raw: string | null): RunnerExitCheckpoint | null {
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!hasExactKeys(parsed, ['version', 'attemptId', 'revision', 'baseRaw', 'session'])) return null;
    if (
      parsed.version !== 1 ||
      typeof parsed.attemptId !== 'string' ||
      !Number.isSafeInteger(parsed.revision) ||
      (parsed.revision as number) < 0 ||
      (parsed.baseRaw !== null && typeof parsed.baseRaw !== 'string') ||
      !isValidSessionSnapshot(parsed.session)
    ) return null;

    const session = parsed.session;
    if (parsed.attemptId !== session.attemptId || parsed.revision !== session.revision) return null;
    return {
      version: 1,
      attemptId: session.attemptId,
      revision: session.revision,
      baseRaw: parsed.baseRaw as string | null,
      session,
    };
  } catch {
    return null;
  }
}

export function createRunnerExitCheckpoint(
  session: SessionState,
  baseRaw: string | null,
): RunnerExitCheckpoint | null {
  try {
    return parseRunnerExitCheckpoint(JSON.stringify({
      version: 1,
      attemptId: session.attemptId,
      revision: session.revision,
      baseRaw,
      session,
    }));
  } catch {
    return null;
  }
}

export function readRunnerExitCheckpoint(storage: Storage): RunnerExitCheckpointRead {
  try {
    const raw = storage.getItem(RUNNER_EXIT_CHECKPOINT_KEY);
    if (raw === null) return { status: 'missing' };
    const checkpoint = parseRunnerExitCheckpoint(raw);
    return checkpoint ? { status: 'valid', checkpoint } : { status: 'corrupt' };
  } catch {
    return { status: 'unavailable' };
  }
}

export function writeRunnerExitCheckpoint(storage: Storage, checkpoint: RunnerExitCheckpoint): boolean {
  try {
    const serialized = JSON.stringify(checkpoint);
    const validated = parseRunnerExitCheckpoint(serialized);
    if (validated === null) return false;
    const current = parseRunnerExitCheckpoint(storage.getItem(RUNNER_EXIT_CHECKPOINT_KEY));
    if (
      current !== null &&
      current.attemptId === validated.attemptId &&
      current.baseRaw === validated.baseRaw &&
      current.revision > validated.revision
    ) return false;
    storage.setItem(RUNNER_EXIT_CHECKPOINT_KEY, JSON.stringify(validated));
    return true;
  } catch {
    return false;
  }
}

export function removeRunnerExitCheckpoint(storage: Storage): boolean {
  try {
    storage.removeItem(RUNNER_EXIT_CHECKPOINT_KEY);
    return true;
  } catch {
    return false;
  }
}
