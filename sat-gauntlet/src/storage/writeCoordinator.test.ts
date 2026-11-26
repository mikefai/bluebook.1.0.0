import { describe, expect, it } from 'vitest';
import { withGauntletWriteLock } from './writeCoordinator';

describe('withGauntletWriteLock fallback', () => {
  it('runs asynchronous same-document writes in invocation order without blocking the first write', async () => {
    const previousLocks = Object.getOwnPropertyDescriptor(navigator, 'locks');
    Object.defineProperty(navigator, 'locks', { configurable: true, value: undefined });
    const events: string[] = [];
    let releaseFirst: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => { releaseFirst = resolve; });

    try {
      const first = withGauntletWriteLock(async () => {
        events.push('first:start');
        await gate;
        events.push('first:finish');
      });
      const second = withGauntletWriteLock(() => {
        events.push('second:finish');
      });

      expect(events).toEqual(['first:start']);
      releaseFirst?.();
      await Promise.all([first, second]);
      expect(events).toEqual(['first:start', 'first:finish', 'second:finish']);
    } finally {
      if (previousLocks) Object.defineProperty(navigator, 'locks', previousLocks);
      else Reflect.deleteProperty(navigator, 'locks');
    }
  });
});
