import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SafeText } from './SafeText';

const slash = String.fromCharCode(92);

afterEach(() => cleanup());

describe('SafeText', () => {
  it('keeps ordinary currency ranges as literal text', () => {
    const sources = [
      'Prices run from $10–$20.',
      'Prices are $5, $10, and $20.',
      'A ticket costs $5/$10 at two locations.',
      'The estimate changed from $10 to $20.',
      'An unmatched amount is $10 today.',
    ];
    for (const source of sources) {
      const { container, unmount } = render(<SafeText text={source} />);
      expect(container.textContent).toBe(source);
      expect(container.querySelector('.katex')).toBeNull();
      unmount();
    }
  });

  it('renders paired single-dollar variable expressions and TeX as MathML', () => {
    const variable = '$x^2+1$';
    const tex = `$${slash}frac{a}{b}=${slash}sqrt{c}$`;
    const { container } = render(
      <>
        <SafeText text={variable} />
        <SafeText text={tex} />
      </>,
    );

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(2);
  });

  it('keeps unmatched single-dollar delimiters as literal text', () => {
    const source = 'Unmatched expression: $x^2 + 1 and $10 today.';
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toBe(source);
    expect(container.querySelector('.katex')).toBeNull();
  });

  it('keeps paired single-dollar invalid TeX and trust-denied links intact', () => {
    const invalid = `Invalid: $${slash}notACommand{x}$`;
    const benignHref = `$${slash}href{https://example.test}{benign link}$`;
    const unsafeHref = `$${slash}href{javascript:alert(1)}{unsafe link}$`;
    const { container } = render(
      <>
        <SafeText text={invalid} />
        <SafeText text={benignHref} />
        <SafeText text={unsafeHref} />
      </>,
    );

    expect(container.textContent).toContain(invalid);
    expect(container.textContent).toContain(benignHref);
    expect(container.textContent).toContain(unsafeHref);
    expect(container.querySelector('a')).toBeNull();
  });

  it('keeps the other explicit math delimiters rendering correctly', () => {
    const displayBracket = `${slash}[x+1${slash}]`;
    const displayDollar = '$$y^2$$';
    const inlineParen = `${slash}(z=3${slash})`;
    const { container } = render(
      <>
        <SafeText text={displayBracket} />
        <SafeText text={displayDollar} />
        <SafeText text={inlineParen} />
      </>,
    );

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(3);
  });

  it('keeps malformed delimiters and rejected TeX source intact', () => {
    const malformed = `Unfinished expression: ${slash}(x + 1`;
    const invalid = `Invalid expression: ${slash}(${slash}notACommand{x}${slash})`;
    const { container } = render(
      <>
        <SafeText text={malformed} />
        <SafeText text={invalid} />
      </>,
    );

    expect(container.textContent).toContain(malformed);
    expect(container.textContent).toContain(invalid);
  });

  it.each([
    [`${slash}href{https://example.test}{benign link}`, 'https://example.test'],
    [`${slash}href{javascript:alert(1)}{unsafe link}`, 'javascript:alert(1)'],
  ])('preserves denied link source without creating an anchor: %s', (formula) => {
    const source = `Link formula: ${slash}(${formula}${slash})`;
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toContain(source);
    expect(container.querySelector('a')).toBeNull();
  });

  it('renders valid explicitly delimited formulas with bundled KaTeX', () => {
    const source = `Solve ${slash}(x^2 + 1 = 10${slash}).`;
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelector('.katex')).toBeInTheDocument();
  });
});
