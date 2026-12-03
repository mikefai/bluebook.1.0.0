export const GAUNTLET_WRITE_LOCK_NAME = 'sat-gauntlet-11-15-storage-write';

type WriteTask<T> = () => T | Promise<T>;
type LockManagerLike = {
  request<T>(name: string, callback: () => T | Promise<T>): Promise<T>;
};

interface QueuedFallbackTask {
  readonly run: () => void;
}

let fallbackBusy = false;
const fallbackQueue: QueuedFallbackTask[] = [];

function runFallback<T>(task: WriteTask<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const run = (): void => {
      fallbackBusy = true;
      const release = (): void => {
        const next = fallbackQueue.shift();
        if (next) next.run();
        else fallbackBusy = false;
      };

      try {
        Promise.resolve(task()).then(
          (value) => {
            resolve(value);
            release();
          },
          (error: unknown) => {
            reject(error);
            release();
          },
        );
      } catch (error) {
        reject(error);
        release();
      }
    };

    if (fallbackBusy) fallbackQueue.push({ run });
    else run();
  });
}

/** Serializes the complete read/compare/write operation across tabs when Web Locks exist. */
export function withGauntletWriteLock<T>(task: WriteTask<T>): Promise<T> {
  const lockManager = typeof navigator === 'undefined'
    ? undefined
    : (navigator as Navigator & { locks?: LockManagerLike }).locks;
  if (lockManager) return lockManager.request(GAUNTLET_WRITE_LOCK_NAME, task);
  return runFallback(task);
}
