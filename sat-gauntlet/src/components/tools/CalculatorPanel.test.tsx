import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalculatorPanel, evaluateCalculator } from './CalculatorPanel';

const PROBE_KEY = '__satGauntletCalculatorProbe';

function expectCalculatorValue(expression: string, expected: number): void {
  const result = evaluateCalculator(expression);
  expect(result.ok).toBe(true);
  if (result.ok) expect(result.value).toBeCloseTo(expected, 10);
}

function expectCalculatorError(expression: string): void {
  expect(evaluateCalculator(expression).ok).toBe(false);
}

function focusableElements(dialog: HTMLElement): HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
  ));
}

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(globalThis, PROBE_KEY);
  vi.restoreAllMocks();
});

describe('evaluateCalculator', () => {
  it('uses ordinary precedence, unary signs, parentheses, roots, and right-associative exponents', () => {
    expectCalculatorValue('2 + 3 * 4', 14);
    expectCalculatorValue('(2 + 3) * 4', 20);
    expectCalculatorValue('-2 + +3', 1);
    expectCalculatorValue('sqrt(81)', 9);
    expectCalculatorValue('2^3^2', 512);
  });

  it('rejects division by zero, invalid domains, nonfinite results, and malformed tokens', () => {
    for (const expression of [
      '1 / 0',
      'sqrt(-1)',
      '10^10000',
      '2 +',
      '2 3',
      '2 @ 3',
      'unknown(4)',
    ]) {
      expectCalculatorError(expression);
    }
  });

  it('treats script-like input as invalid data without running it', () => {
    Reflect.deleteProperty(globalThis, PROBE_KEY);
    const expression = `globalThis.${PROBE_KEY} = 31`;

    expectCalculatorError(expression);
    expect(Reflect.has(globalThis, PROBE_KEY)).toBe(false);
  });
});

describe('CalculatorPanel', () => {
  it('is keyboard operable in degree and radian modes', async () => {
    const user = userEvent.setup();
    render(<CalculatorPanel />);
    await user.click(screen.getByRole('button', { name: /calculator/i }));

    const dialog = screen.getByRole('dialog', { name: /calculator/i });
    const expression = within(dialog).getByRole('textbox', { name: /expression/i });
    const angleMode = within(dialog).getByRole('combobox', { name: /angle mode/i });
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    await user.type(expression, 'sin(30)');
    await user.keyboard('{Enter}');
    expect(dialog).toHaveTextContent(/0\.5/);

    await user.clear(expression);
    await user.selectOptions(angleMode, 'radians');
    await user.type(expression, 'sin(pi / 6)');
    await user.keyboard('{Enter}');
    expect(dialog).toHaveTextContent(/0\.5/);
  });

  it('traps focus, closes on Escape, and restores focus to its launcher', async () => {
    const user = userEvent.setup();
    render(<CalculatorPanel />);
    const launcher = screen.getByRole('button', { name: /calculator/i });
    await user.click(launcher);

    const dialog = screen.getByRole('dialog', { name: /calculator/i });
    const focusable = focusableElements(dialog);
    expect(focusable.length).toBeGreaterThan(1);
    focusable.at(-1)?.focus();
    fireEvent.keyDown(focusable.at(-1)!, { key: 'Tab' });
    expect(focusable[0]).toHaveFocus();
    focusable[0]?.focus();
    fireEvent.keyDown(focusable[0]!, { key: 'Tab', shiftKey: true });
    expect(focusable.at(-1)).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: /calculator/i })).not.toBeInTheDocument();
    expect(launcher).toHaveFocus();
  });
});
