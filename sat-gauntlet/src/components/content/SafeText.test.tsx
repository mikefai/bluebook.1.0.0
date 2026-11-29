import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SafeText } from './SafeText';

const slash = String.fromCharCode(92);

afterEach(() => cleanup());

function renderedContentOrder(container: HTMLElement): readonly string[] {
  const root = container.querySelector('.safe-text');
  if (!root) return [];

  const parts: string[] = [];
  for (const child of Array.from(root.children)) {
    if (child.classList.contains('safe-math')) {
      parts.push('[math]');
      continue;
    }

    const value = child.textContent ?? '';
    if (parts.length === 0 || parts.at(-1) === '[math]') parts.push(value);
    else parts[parts.length - 1] += value;
  }
  return parts;
}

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

  it('renders country-looking grouped variables after ordinary amount wording', () => {
    const source = 'By what amount does $2 (AB)$ exceed $3 (XY)$?';
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.safe-math')).toHaveLength(2);
    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(2);
    expect(container.textContent).toContain('By what amount does ');
    expect(container.textContent).toContain(' exceed ');
  });

  it('renders a country-looking grouped variable after ordinary raise wording', () => {
    const source = 'If you raise $2 (AB)$ to the third power, what do you get?';
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.safe-math')).toHaveLength(1);
    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
    expect(container.textContent).toContain('If you raise ');
    expect(container.textContent).toContain(' to the third power, what do you get?');
  });

  it.each([
    [`It costs $5 to solve ${slash}(x^2+1${slash}).`, 'paren'],
    [`It costs $5 to solve ${slash}[x^2+1${slash}].`, 'bracket'],
    ['It costs $5 to solve $$x^2+1$$.', 'display dollar'],
    ['It costs $5 to solve $x^2+1$.', 'single dollar'],
    ['It costs $5 to solve $x + y$.', 'spaced single dollar'],
  ])('keeps a price literal before a later %s formula (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toContain('It costs $5 to solve');
    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
    expect(renderedContentOrder(container)).toEqual(['It costs $5 to solve ', '[math]', '.']);
  });

  it('keeps a currency phrase literal and resumes at the later single-dollar formula', () => {
    const source = 'It costs $5 per item ($x+2$).';
    const { container } = render(<SafeText text={source} />);

    expect(renderedContentOrder(container)).toEqual(['It costs $5 per item (', '[math]', ').']);
    expect(container.querySelector('.katex-mathml math')?.textContent).toContain('x+2');
  });

  it('preserves multiple prices around parenthesized and bracketed formulas', () => {
    const source = 'Prices are $5, $10, and $15 today ($x+2$), then [$x+[y/2]$].';
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(2);
    expect(renderedContentOrder(container)).toEqual([
      'Prices are $5, $10, and $15 today (',
      '[math]',
      '), then [',
      '[math]',
      '].',
    ]);
  });

  it.each([
    ['$x+(y/2$', 'unclosed parenthesis'],
    ['$x+(y/2]$', 'mismatched nested grouping'],
    [`$x+${slash}frac{y}{2$`, 'unclosed TeX brace'],
  ])('keeps structurally unbalanced %s literal (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toBe(source);
    expect(container.querySelector('.katex')).toBeNull();
  });

  it('does not treat prose words plus an operator as single-dollar math', () => {
    const source = '$The answer is x+2$';
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toBe(source);
    expect(container.querySelector('.katex')).toBeNull();
  });

  it('renders balanced nested grouping and TeX braces after a currency amount', () => {
    const source = `Price $5; evaluate $f(x)$, $x+(y/(z+1))$, and $x+${slash}frac{y}{2}$.`;
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(3);
    expect(renderedContentOrder(container)).toEqual([
      'Price $5; evaluate ',
      '[math]',
      ', ',
      '[math]',
      ', and ',
      '[math]',
      '.',
    ]);
  });

  it('continues to render a formula after an escaped currency marker', () => {
    const source = `It costs ${slash}$5 per item ($x+2$).`;
    const { container } = render(<SafeText text={source} />);

    expect(renderedContentOrder(container)).toEqual([`It costs ${slash}$5 per item (`, '[math]', ').']);
  });

  it('preserves a currency abbreviation before a superscript formula', () => {
    const source = 'The fee was $5 U.S.$^{a}$ per item.';
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
    expect(renderedContentOrder(container)).toEqual(['The fee was $5 U.S.', '[math]', ' per item.']);
  });

  it.each([
    ['$5 U.S.,$x$, and $10', 'U.S.'],
    ['$5 U.K.,$x$, and $10', 'U.K.'],
    ['$5 No.,$x$, and $10', 'No.'],
    ['$5 Jr.,$x$, and $10', 'Jr.'],
  ])('keeps currency plus an abbreviation literal and resumes at a formula: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
    expect(renderedContentOrder(container)).toEqual([source.slice(0, source.indexOf('$x$')), '[math]', ', and $10']);
    expect(container.querySelector('.katex-mathml math')?.textContent).toContain('x');
  });

  it.each([
    ['The fee was $5 (US)$^{a}$ per item.', 'US', 'a'],
    ['The fee was $5 (UK)$^{a}$ per item.', 'UK', 'a'],
    ['The fee was $5 (EU)$^{a}$ per item.', 'EU', 'a'],
    ['The fee was $5 (US)$x$ per item.', 'US', 'x'],
    ['The fee was $5 (UK)$x$ per item.', 'UK', 'x'],
    ['The fee was $5 (EU)$x$ per item.', 'EU', 'x'],
  ])('keeps parenthesized country label and resumes at formula: %s (%s)', (source, _country, formula) => {
    const { container } = render(<SafeText text={source} />);
    const formulaOpen = source.indexOf('$', source.indexOf('$') + 1);
    const formulaClose = source.indexOf('$', formulaOpen + 1);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
    expect(renderedContentOrder(container)).toEqual([
      source.slice(0, formulaOpen),
      '[math]',
      source.slice(formulaClose + 1),
    ]);
    expect(container.querySelector('.katex-mathml math')?.textContent).toContain(formula);
  });

  it.each([
    ['$5 (US)$x$ per item.', 'US', 'x'],
    ['$5 (UK)$^{a}$', 'UK', 'a'],
    ['$5 (EU)$x$', 'EU', 'x'],
  ])('keeps a line-start country-labelled price literal and resumes at math: %s (%s)', (source, _country, formula) => {
    const priceClose = source.indexOf('$', 1);
    const formulaClose = source.indexOf('$', priceClose + 1);
    const { container } = render(<SafeText text={source} />);
    const expectedOrder = [source.slice(0, priceClose), '[math]'];
    const trailingText = source.slice(formulaClose + 1);
    if (trailingText) expectedOrder.push(trailingText);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
    expect(renderedContentOrder(container)).toEqual(expectedOrder);
    expect(container.querySelector('.katex-mathml math')?.textContent).toContain(formula);
  });

  const generalizedCountryLabels = ['CA', 'AU', 'DE', 'USA'] as const;
  const generalizedCountryPriceCases = generalizedCountryLabels.flatMap((country) =>
    ['', 'The price was '].flatMap((prefix) =>
      ['x', '^{a}'].map((formulaBody) => [
        `${prefix}$5 (${country})$${formulaBody}$${prefix ? ' per item.' : ''}`,
        country,
        formulaBody === 'x' ? 'x' : 'a',
      ] as const),
    ),
  );

  it.each(generalizedCountryPriceCases)(
    'keeps a generalized country-labelled price literal and resumes at math: %s (%s)',
    (source, _country, formula) => {
      const priceClose = source.indexOf('$', source.indexOf('$') + 1);
      const formulaClose = source.indexOf('$', priceClose + 1);
      const { container } = render(<SafeText text={source} />);
      const expectedOrder = [source.slice(0, priceClose), '[math]'];
      const trailingText = source.slice(formulaClose + 1);
      if (trailingText) expectedOrder.push(trailingText);

      expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
      expect(renderedContentOrder(container)).toEqual(expectedOrder);
      expect(container.querySelector('.katex-mathml math')?.textContent).toContain(formula);
    },
  );

  it.each([
    ['$J R (editor)$', 'initials followed by an editorial role'],
    ['$A B (Jr.)$', 'initials followed by a suffix'],
    ['$M K (formerly editor)$', 'initials followed by a parenthetical phrase'],
    ['$5 (editor)$', 'currency followed by a parenthetical word'],
    ['$5 (Jr.)$', 'currency followed by an abbreviated suffix'],
    ['$5 (U.S.)$', 'currency followed by an abbreviation'],
  ])('keeps initials and prose parentheses literal: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toBe(source);
    expect(container.querySelector('.katex')).toBeNull();
  });

  it.each([
    ['$ab = cd$', 'spaced multi-letter equation'],
    ['$xy + z$', 'spaced product and sum'],
    ['$x - y$', 'spaced subtraction'],
    ['$2x + 3y$', 'spaced implicit products'],
    ['$price + tax$', 'spaced named-variable sum'],
    ['$price+tax$', 'compact named-variable sum'],
    ['$cost/tax$', 'compact named-variable ratio'],
    ['$length + width$', 'two long named variables'],
    ['$revenue=price*quantity$', 'compact multi-variable equation'],
    [`$x = ${slash}frac{a}{b}$`, 'TeX equation'],
  ])('renders algebraic tokens with operator spacing: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
  });

  it.each([
    ['$y = m x + b$', 'slope-intercept equation'],
    ['$A = l w$', 'area equation'],
    ['$d = r t$', 'distance equation'],
    ['$F = m a$', 'force equation'],
    ['$P = 2 l + 2 w$', 'perimeter equation'],
    ['$f(x) = a (x-h)^2 + k$', 'function with a parenthesized implicit product'],
    ['$3 x + 2 y = 7$', 'linear equation with spaced numeric coefficients'],
    ['$m x + b$', 'implicit product and sum without an equality sign'],
    ['$P = a b c$', 'three-factor implicit product in an equation'],
    ['$2 x y$', 'numeric coefficient with two spaced variables'],
    [`$${slash}theta = ${slash}omega t$`, 'TeX Greek variables with spaced multiplication'],
  ])('renders spaced implicit products: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
  });

  it.each([
    ['$2(x)$', 'numeric coefficient before a single-variable group'],
    ['$3(xy)$', 'numeric coefficient before an implicit letter product'],
    ['$(x)(y)$', 'adjacent parenthesized variable factors'],
    ['$f (x)$', 'function call with optional whitespace'],
    ['$2 (x+1)$', 'numeric coefficient before a grouped expression'],
    ['$a(x+b)$', 'variable before a parenthesized expression'],
    ['$a (x+b)$', 'variable before a spaced parenthesized expression'],
    ['$(x+1)(x-1)$', 'adjacent grouped expressions'],
    [`$${slash}alpha (x)$`, 'TeX Greek variable before a group'],
    [`$${slash}sin (x)$`, 'TeX function with optional whitespace'],
    ['$(x+(y+1))(z-2)$', 'nested grouped factors'],
    ['$2(x(y+1))$', 'numeric coefficient before a nested group'],
    ['$-2(x)$', 'negative coefficient before a group'],
    ['$2.5(x)$', 'decimal coefficient before a group'],
    ['$-0.5 (x)$', 'negative decimal coefficient before a spaced group'],
  ])('renders grouped mathematical factors: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
  });

  it.each([
    ['$2(A)$', 'uppercase single-variable group'],
    ['$3(X)$', 'uppercase single-variable group with another coefficient'],
    ['$2(AB)$', 'uppercase two-letter variable group'],
    ['$2 (aB)$', 'mixed-case two-letter variable group with whitespace'],
    ['$2 (AB)$', 'standalone spaced uppercase two-letter variable group'],
    ['$3 (XY)$', 'standalone spaced uppercase two-letter variable group with another coefficient'],
    ['$(A)(B)$', 'adjacent uppercase variable groups'],
    ['$f(X)$', 'function call with an uppercase variable'],
  ])('renders uppercase grouped-variable factors: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
  });

  it.each([
    ['The grant was $5 million (2024)$^{a}$ per year.', 'million amount with a superscript note'],
    ['The grant was $5 million (2024)$x$ per year.', 'million amount before a variable formula'],
    ['The city budget was $2 billion (2023)$x$ per year.', 'billion amount before a variable formula'],
    ['The fundraiser brought in $8 thousand (2025)$x$ each year.', 'thousand amount before a variable formula'],
    ['The grant was $5 million (FY 2024)$x$ per year.', 'fiscal-year label before a variable formula'],
  ])('keeps a currency amount followed by a year literal and resumes at math: %s (%s)', (source) => {
    const firstFormula = source.indexOf('$', source.indexOf('$') + 1);
    const formulaEnd = source.indexOf('$', firstFormula + 1);
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
    expect(renderedContentOrder(container)).toEqual([
      source.slice(0, firstFormula),
      '[math]',
      source.slice(formulaEnd + 1),
    ]);
  });

  it.each([
    ['$f(2)$', 'integer function argument'],
    ['$f(2.5)$', 'decimal function argument'],
    ['$f(-2)$', 'negative function argument'],
    ['$f(g(x))$', 'nested function argument'],
    ['$h(x+1)$', 'function with an expression argument'],
    ['$2f(x)$', 'numeric coefficient before a function call'],
    ['$f (2)$', 'spaced integer function argument'],
    ['$f (2.5)$', 'spaced decimal function argument'],
    ['$f (-2)$', 'spaced negative function argument'],
    ['$f (g(x))$', 'spaced nested function argument'],
    ['$2 f(x)$', 'spaced numeric coefficient before a function call'],
    ['$2 f (x)$', 'spaced coefficient and function argument'],
    ['$h (x+1)$', 'spaced function with an expression argument'],
  ])('renders mathematical function arguments: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
  });

  it.each([
    ['$arcsin(x)$', 'inverse trigonometric function'],
    ['$floor(x)$', 'floor function'],
    ['$median(S)$', 'statistical function with an uppercase variable'],
    ['$profit(3)$', 'arbitrary named function with a numeric argument'],
    ['$customTransform(g(x))$', 'arbitrary named function with a nested argument'],
    ['$2profit(3)$', 'compact numeric coefficient before an arbitrary function'],
    ['$2 sin(x)$', 'spaced coefficient before a known math function'],
  ])('renders supported standalone and syntax-aware function forms: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
  });

  it('renders arbitrary multi-letter functions in a formula sequence and preserves source order', () => {
    const source = 'The outputs are $arcsin(x)$ and $f(2)$.';
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(2);
    expect(renderedContentOrder(container)).toEqual(['The outputs are ', '[math]', ' and ', '[math]', '.']);
  });

  it.each([
    ['$2 profit(3)$', 'ambiguous spaced coefficient before an arbitrary word'],
    ['$5 million (2024)$', 'currency amount with a year parenthesis'],
  ])('keeps ambiguous coefficient wording as literal prose: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toBe(source);
    expect(container.querySelector('.katex')).toBeNull();
  });

  it.each([
    ['$a b c$', 'ambiguous three-letter sequence without math syntax'],
    ['$A B C$', 'prose initials without math syntax'],
    ['$M J Lee writes notes + examples$', 'initials and words alongside an operator'],
  ])('keeps ambiguous prose sequences literal: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toBe(source);
    expect(container.querySelector('.katex')).toBeNull();
  });

  it.each([
    ['$The answer is x + 2$', 'a prose lead-in before an expression'],
    ['$The total is 5 + 2$', 'a prose lead-in before numeric arithmetic'],
    ['$cost per unit + tax$', 'several prose identifiers with an operator'],
  ])('keeps prose with operators literal: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toBe(source);
    expect(container.querySelector('.katex')).toBeNull();
  });

  it.each([
    ['$x \\in [0,1)$', 'left-closed, right-open interval'],
    ['$x \\in (0,1]$', 'left-open, right-closed interval'],
    ['$x \\in [0,1]$', 'closed interval'],
    ['$x \\in (0,1)$', 'open interval'],
    [`$x \\in [-${slash}infty, ${slash}frac{1}{2})$`, 'signed, infinite, and TeX endpoints'],
    [`$f(\\left[${slash}frac{1}{2}, ${slash}sqrt{2}\\right)) + y$`, 'interval nested in an expression'],
  ])('renders standard interval notation: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
  });

  it.each([
    ['$x+[y/2)$', 'a mismatched group without an interval comma'],
    ['$x \\in [0,1$', 'an unclosed interval'],
    ['$x+([a,b))]$', 'an extra close after a nested interval'],
  ])('keeps malformed interval grouping literal: %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toBe(source);
    expect(container.querySelector('.katex')).toBeNull();
  });

  it('preserves order across multiple prices and formulas', () => {
    const source = `Price $5, then $10; solve ${slash}(x${slash}), pay $20, then $$y^2$$, and use $xy+2$.`;
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(3);
    expect(renderedContentOrder(container)).toEqual([
      'Price $5, then $10; solve ',
      '[math]',
      ', pay $20, then ',
      '[math]',
      ', and use ',
      '[math]',
      '.',
    ]);
  });

  it.each([
    ['$f(x)$', 'function notation'],
    ['$2x$', 'number-variable product'],
    ['$xy+2$', 'multi-letter variable with an operator'],
    [`$x=${slash}text{constant}$`, 'equation with text'],
    ['$x + y$', 'spaced sum'],
  ])('renders clearly mathematical single-dollar %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.querySelectorAll('.katex-mathml math')).toHaveLength(1);
  });

  it.each([
    ['$10$', 'numeric-only pair'],
    ['$10–$20', 'currency range'],
    ['$5 and $10', 'currency amounts in prose'],
    [`${slash}$5 and ${slash}$10`, 'escaped currency signs'],
  ])('preserves ambiguous single-dollar %s (%s)', (source) => {
    const { container } = render(<SafeText text={source} />);

    expect(container.textContent).toBe(source);
    expect(container.querySelector('.katex')).toBeNull();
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
