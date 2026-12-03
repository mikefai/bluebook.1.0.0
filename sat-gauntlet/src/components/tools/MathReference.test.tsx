import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MathReference } from './MathReference';

function focusableElements(dialog: HTMLElement): HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
  ));
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('MathReference', () => {
  it('provides core algebra, geometry, and data formulas in an accessible Math reference', async () => {
    const user = userEvent.setup();
    render(<MathReference />);
    await user.click(screen.getByRole('button', { name: /math reference|formula reference/i }));

    const dialog = screen.getByRole('dialog', { name: /math reference|formula reference/i });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveTextContent(/quadratic formula/i);
    expect(dialog).toHaveTextContent(/b²\s*[-−]\s*4ac/);
    expect(dialog).toHaveTextContent(/pythagorean theorem/i);
    expect(dialog).toHaveTextContent(/a²\s*\+\s*b²\s*=\s*c²/);
    expect(dialog).toHaveTextContent(/area of a circle/i);
    expect(dialog).toHaveTextContent(/πr²/);
    expect(dialog).toHaveTextContent(/mean|average/i);
  });

  it('traps keyboard focus, closes on Escape, and restores focus to its launcher', async () => {
    const user = userEvent.setup();
    render(<MathReference />);
    const launcher = screen.getByRole('button', { name: /math reference|formula reference/i });
    await user.click(launcher);

    const dialog = screen.getByRole('dialog', { name: /math reference|formula reference/i });
    const focusable = focusableElements(dialog);
    expect(focusable.length).toBeGreaterThan(1);
    focusable.at(-1)?.focus();
    fireEvent.keyDown(focusable.at(-1)!, { key: 'Tab' });
    expect(focusable[0]).toHaveFocus();
    focusable[0]?.focus();
    fireEvent.keyDown(focusable[0]!, { key: 'Tab', shiftKey: true });
    expect(focusable.at(-1)).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: /math reference|formula reference/i })).not.toBeInTheDocument();
    expect(launcher).toHaveFocus();
  });
});
