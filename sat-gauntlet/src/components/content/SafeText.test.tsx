import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SafeText } from './SafeText';

const slash = String.fromCharCode(92);

afterEach(() => cleanup());

describe('SafeText', () => {
  it('keeps ordinary currency ranges as literal text', () => {
    const source = 'Prices run from $10–$20.';
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toBe(source);
    expect(container.querySelector('.katex')).toBeNull();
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
