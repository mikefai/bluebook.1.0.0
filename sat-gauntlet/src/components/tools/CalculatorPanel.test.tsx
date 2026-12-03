import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalculatorPanel, evaluateCalculator, type CalculatorAngleMode } from './CalculatorPanel';

const PROBE_KEY = '__satGauntletCalculatorProbe';

function expectCalculatorValue(
  expression: string,
  expected: number,
  angleMode: CalculatorAngleMode = 'degrees',
): void {
  const result = evaluateCalculator(expression, angleMode);
  expect(result.ok).toBe(true);
  if (result.ok) expect(result.value).toBeCloseTo(expected, 10);
}

function expectCalculatorError(expression: string, angleMode: CalculatorAngleMode = 'degrees'): void {
  expect(evaluateCalculator(expression, angleMode).ok).toBe(false);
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

  it('recognizes exact degree poles after reducing large angles and keeps nearby degrees valid', () => {
    expectCalculatorError('1 / cos(90)');
    expectCalculatorError('tan(9000090)');

    const nearby = evaluateCalculator('tan(89.99999999999)');
    expect(nearby.ok).toBe(true);
    if (nearby.ok) {
      expect(Number.isFinite(nearby.value)).toBe(true);
      expect(nearby.value).toBeGreaterThan(1e10);
    }
  });

  it('recognizes numeric degree quadrants when exact metadata is unavailable', () => {
    expectCalculatorError('tan(81^0.5*10)');
    expectCalculatorError('1/cos(81^0.5*10)');

    const nearby = evaluateCalculator('tan(89.99999999999)');
    expect(nearby.ok).toBe(true);
    if (nearby.ok) expect(Number.isFinite(nearby.value)).toBe(true);
  });

  it('recognizes exact radian poles and distinguishes nearby representable radians', () => {
    expectCalculatorError('1 / cos(pi / 2)', 'radians');
    expectCalculatorError('tan(5 * pi / 2)', 'radians');

    const nearby = evaluateCalculator('tan(pi / 2 - 1e-12)', 'radians');
    expect(nearby.ok).toBe(true);
    if (nearby.ok) {
      expect(Number.isFinite(nearby.value)).toBe(true);
      expect(nearby.value).toBeGreaterThan(1e11);
    }
  });

  it('preserves signed degree remainders for tiny and exact negative angles', () => {
    expectCalculatorValue('sin(-90)', -1);
    expectCalculatorError('tan(-90)');

    const tinyPositive = evaluateCalculator('1 / sin(1e-14)');
    const tinyNegative = evaluateCalculator('1 / sin(-1e-14)');
    expect(tinyPositive.ok).toBe(true);
    expect(tinyNegative.ok).toBe(true);
    if (tinyPositive.ok && tinyNegative.ok) {
      const expectedMagnitude = 1 / Math.sin(1e-14 * Math.PI / 180);
      expect(Math.abs(tinyPositive.value - expectedMagnitude)).toBeLessThan(expectedMagnitude * 1e-14);
      expect(Math.abs(tinyNegative.value + expectedMagnitude)).toBeLessThan(expectedMagnitude * 1e-14);
    }
  });

  it('returns exact radian quadrant values while preserving native reduction for huge inputs', () => {
    expectCalculatorValue('sin(pi / 2)', 1, 'radians');
    expectCalculatorValue('cos(pi)', -1, 'radians');
    expectCalculatorValue('sin(3 * pi / 2)', -1, 'radians');

    for (const name of ['sin', 'cos', 'tan'] as const) {
      const result = evaluateCalculator(`${name}(1e20)`, 'radians');
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value).toBe(Math[name](1e20));
    }
  });

  it.each([
    { name: 'sin', angle: 1e16 },
    { name: 'tan', angle: 10000000000000002 },
  ] as const)('uses native $name for ordinary radian input $angle', ({ name, angle }) => {
    const result = evaluateCalculator(`${name}(${angle})`, 'radians');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBe(Math[name](angle));
  });

  it('does not infer exact radian quadrants from numeric values', () => {
    const tangent = evaluateCalculator('tan(81^0.5*10)', 'radians');
    const reciprocalCosine = evaluateCalculator('1/cos(81^0.5*10)', 'radians');

    expect(tangent).toEqual({ ok: true, value: Math.tan(90) });
    expect(reciprocalCosine).toEqual({ ok: true, value: 1 / Math.cos(90) });
  });

  it('recognizes exact signed and periodic symbolic multiples of pi over two', () => {
    expectCalculatorError('tan(11 * pi / 2)', 'radians');
    expectCalculatorError('tan(-3 * pi / 2)', 'radians');
    expectCalculatorValue('sin((11 * pi + 2 * pi) / 2)', 1, 'radians');
    expectCalculatorValue('sin(-7 * pi / 2)', 1, 'radians');
  });

  it('retains exact pi through rational-term cancellation around a quadrant', () => {
    expectCalculatorError('tan(pi / 2 + 1 - 1)', 'radians');
    expectCalculatorError('tan(pi / 2 + 7 / 3 - 7 / 3)', 'radians');
  });

  it('reduces bounded pi powers and preserves signed periodic quadrants', () => {
    expectCalculatorError('tan(pi^2 / (2 * pi))', 'radians');
    expectCalculatorError('tan(-pi^2 / (2 * pi))', 'radians');
    expectCalculatorError('tan(5 * pi^3 / (2 * pi^2))', 'radians');
    expectCalculatorValue('sin(3 * pi^3 / (2 * pi^2))', -1, 'radians');
  });

  it('drops unsupported mixed symbolic provenance and uses native numeric trig', () => {
    const expression = 'tan(pi / 2 + sqrt(2) - sqrt(2))';
    const expected = Math.tan(Math.PI / 2 + Math.sqrt(2) - Math.sqrt(2));
    const result = evaluateCalculator(expression, 'radians');

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toBe(expected);
      expect(Number.isFinite(result.value)).toBe(true);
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
