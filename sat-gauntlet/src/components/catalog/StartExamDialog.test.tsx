import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SessionMode } from '../../session/sessionReducer';
import { StartExamDialog } from './StartExamDialog';

afterEach(cleanup);

describe('StartExamDialog', () => {
  it.each([
    ['Practice', 'practice'],
    ['Timed', 'timed'],
  ] as const)('offers accessible %s mode selection for the selected exam', async (label, mode) => {
    const user = userEvent.setup();
    const onStart = vi.fn<(selectedMode: SessionMode) => void>();
    const onCancel = vi.fn();
    render(<StartExamDialog examId={14} onStart={onStart} onCancel={onCancel} />);

    const dialog = screen.getByRole('dialog', { name: /choose exam mode/i });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByRole('heading', { name: /exam 14/i })).toBeVisible();
    expect(within(dialog).getByRole('button', { name: new RegExp(label, 'i') })).toBeVisible();

    await user.click(within(dialog).getByRole('button', { name: new RegExp(label, 'i') }));

    expect(onStart).toHaveBeenCalledExactlyOnceWith(mode);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('provides an accessible cancel action without starting a session', async () => {
    const user = userEvent.setup();
    const onStart = vi.fn();
    const onCancel = vi.fn();
    render(<StartExamDialog examId={11} onStart={onStart} onCancel={onCancel} />);
    const dialog = screen.getByRole('dialog', { name: /choose exam mode/i });

    await user.click(within(dialog).getByRole('button', { name: /cancel/i }));

    expect(onCancel).toHaveBeenCalledExactlyOnceWith();
    expect(onStart).not.toHaveBeenCalled();
  });
});
