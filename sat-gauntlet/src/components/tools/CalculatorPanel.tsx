import { useState, type FormEvent, type JSX } from 'react';
import { AccessibleModal } from '../runner/ReviewDrawer';

export type CalculatorAngleMode = 'degrees' | 'radians';

export type CalculatorResult =
  | { readonly ok: true; readonly value: number }
  | { readonly ok: false; readonly error: string };

type Token =
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'identifier'; readonly value: string }
  | { readonly kind: 'operator'; readonly value: '+' | '-' | '*' | '/' | '^' }
  | { readonly kind: 'parenthesis'; readonly value: '(' | ')' };

const MAX_EXPRESSION_LENGTH = 160;
const MAX_TOKEN_COUNT = 96;
const MAX_NESTING_DEPTH = 32;

type TrigFunction = 'sin' | 'cos' | 'tan';

function exactQuadrantValue(name: TrigFunction, quadrant: number): number {
  const normalizedQuadrant = ((quadrant % 4) + 4) % 4;
  if (name === 'sin') return [0, 1, 0, -1][normalizedQuadrant]!;
  if (name === 'cos') return [1, 0, -1, 0][normalizedQuadrant]!;
  if (normalizedQuadrant % 2 === 1) throw new Error('Tangent is undefined at this angle.');
  return 0;
}

function calculateTrig(name: TrigFunction, angle: number, angleMode: CalculatorAngleMode): number {
  let radians: number;
  if (angleMode === 'degrees') {
    const normalizedDegrees = ((angle % 360) + 360) % 360;
    const quadrant = normalizedDegrees / 90;
    if (Number.isInteger(quadrant)) return exactQuadrantValue(name, quadrant);
    radians = normalizedDegrees * Math.PI / 180;
  } else {
    const normalizedRadians = angle % (2 * Math.PI);
    const quarterTurn = Math.PI / 2;
    const quadrant = Math.round(normalizedRadians / quarterTurn);
    if (normalizedRadians === quadrant * quarterTurn) return exactQuadrantValue(name, quadrant);
    radians = normalizedRadians;
  }

  if (name === 'sin') return Math.sin(radians);
  if (name === 'cos') return Math.cos(radians);
  return Math.tan(radians);
}

function tokenize(expression: string): readonly Token[] {
  if (expression.trim().length === 0) throw new Error('Enter an expression.');
  if (expression.length > MAX_EXPRESSION_LENGTH) throw new Error('Expression is too long.');

  const tokens: Token[] = [];
  let index = 0;
  while (index < expression.length) {
    const rest = expression.slice(index);
    const character = expression[index]!;
    if (/\s/.test(character)) {
      index += 1;
      continue;
    }

    const numberMatch = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest);
    if (numberMatch) {
      const value = Number(numberMatch[0]);
      if (!Number.isFinite(value)) throw new Error('Numbers must be finite.');
      tokens.push({ kind: 'number', value });
      index += numberMatch[0].length;
    } else if (/[a-z]/i.test(character)) {
      const identifierMatch = /^[a-z]+/i.exec(rest);
      if (!identifierMatch) throw new Error('Invalid identifier.');
      tokens.push({ kind: 'identifier', value: identifierMatch[0].toLowerCase() });
      index += identifierMatch[0].length;
    } else if (character === 'π') {
      tokens.push({ kind: 'identifier', value: 'pi' });
      index += 1;
    } else if ('+-*/^'.includes(character)) {
      tokens.push({ kind: 'operator', value: character as '+' | '-' | '*' | '/' | '^' });
      index += 1;
    } else if (character === '(' || character === ')') {
      tokens.push({ kind: 'parenthesis', value: character });
      index += 1;
    } else if (character === '√') {
      tokens.push({ kind: 'identifier', value: 'sqrt' });
      index += 1;
    } else {
      throw new Error(`Invalid token “${character}”.`);
    }

    if (tokens.length > MAX_TOKEN_COUNT) throw new Error('Expression contains too many tokens.');
  }
  return tokens;
}

class ExpressionParser {
  private index = 0;
  private nestingDepth = 0;

  constructor(
    private readonly tokens: readonly Token[],
    private readonly angleMode: CalculatorAngleMode,
  ) {}

  parse(): number {
    const value = this.parseAdditive();
    if (this.index !== this.tokens.length) throw new Error('Unexpected token after the expression.');
    return this.requireFinite(value);
  }

  private peek(): Token | undefined {
    return this.tokens[this.index];
  }

  private take(): Token | undefined {
    const token = this.peek();
    if (token) this.index += 1;
    return token;
  }

  private acceptOperator(operator: '+' | '-' | '*' | '/' | '^'): boolean {
    const token = this.peek();
    if (token?.kind !== 'operator' || token.value !== operator) return false;
    this.index += 1;
    return true;
  }

  private acceptParenthesis(parenthesis: '(' | ')'): boolean {
    const token = this.peek();
    if (token?.kind !== 'parenthesis' || token.value !== parenthesis) return false;
    this.index += 1;
    return true;
  }

  private parseAdditive(): number {
    let value = this.parseMultiplicative();
    while (true) {
      if (this.acceptOperator('+')) value = this.requireFinite(value + this.parseMultiplicative());
      else if (this.acceptOperator('-')) value = this.requireFinite(value - this.parseMultiplicative());
      else return value;
    }
  }

  private parseMultiplicative(): number {
    let value = this.parseUnary();
    while (true) {
      if (this.acceptOperator('*')) value = this.requireFinite(value * this.parseUnary());
      else if (this.acceptOperator('/')) {
        const divisor = this.parseUnary();
        if (divisor === 0) throw new Error('Division by zero is undefined.');
        value = this.requireFinite(value / divisor);
      } else return value;
    }
  }

  private parseUnary(depth = 0): number {
    if (depth > MAX_NESTING_DEPTH) throw new Error('Expression nesting is too deep.');
    if (this.acceptOperator('+')) return this.parseUnary(depth + 1);
    if (this.acceptOperator('-')) return this.requireFinite(-this.parseUnary(depth + 1));
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePrimary();
    if (!this.acceptOperator('^')) return base;
    return this.requireFinite(Math.pow(base, this.parseUnary()));
  }

  private parsePrimary(): number {
    const token = this.take();
    if (!token) throw new Error('Expected a number, constant, or parenthesized expression.');
    if (token.kind === 'number') return token.value;
    if (token.kind === 'parenthesis' && token.value === '(') {
      this.enterNesting();
      const value = this.parseAdditive();
      if (!this.acceptParenthesis(')')) throw new Error('Missing closing parenthesis.');
      this.leaveNesting();
      return value;
    }
    if (token.kind === 'identifier') return this.parseIdentifier(token.value);
    throw new Error('Expected a number, constant, or parenthesized expression.');
  }

  private parseIdentifier(name: string): number {
    if (name === 'pi') return Math.PI;
    if (name === 'e') return Math.E;
    if (!['sqrt', 'sin', 'cos', 'tan'].includes(name)) throw new Error(`Unknown function or constant “${name}”.`);
    if (!this.acceptParenthesis('(')) throw new Error(`Function “${name}” needs parentheses.`);

    this.enterNesting();
    const argument = this.parseAdditive();
    if (!this.acceptParenthesis(')')) throw new Error('Missing closing parenthesis.');
    this.leaveNesting();

    if (name === 'sqrt') {
      if (argument < 0) throw new Error('Square roots require a nonnegative value.');
      return this.requireFinite(Math.sqrt(argument));
    }

    return this.requireFinite(calculateTrig(name as TrigFunction, argument, this.angleMode));
  }

  private enterNesting(): void {
    this.nestingDepth += 1;
    if (this.nestingDepth > MAX_NESTING_DEPTH) throw new Error('Expression nesting is too deep.');
  }

  private leaveNesting(): void {
    this.nestingDepth -= 1;
  }

  private requireFinite(value: number): number {
    if (!Number.isFinite(value)) throw new Error('The result is outside the calculator range.');
    return value;
  }
}

export function evaluateCalculator(
  expression: string,
  angleMode: CalculatorAngleMode = 'degrees',
): CalculatorResult {
  try {
    if (angleMode !== 'degrees' && angleMode !== 'radians') throw new Error('Choose degrees or radians.');
    const parser = new ExpressionParser(tokenize(expression), angleMode);
    const value = parser.parse();
    return { ok: true, value: Object.is(value, -0) ? 0 : value };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'The expression could not be calculated.',
    };
  }
}

interface CalculatorPanelProps {
  readonly disabled?: boolean;
}

function formatResult(value: number): string {
  return Number(value.toPrecision(12)).toString();
}

export function CalculatorPanel({ disabled = false }: CalculatorPanelProps): JSX.Element {
  const [open, setOpen] = useState(false);
  const [expression, setExpression] = useState('');
  const [angleMode, setAngleMode] = useState<CalculatorAngleMode>('degrees');
  const [result, setResult] = useState<CalculatorResult | null>(null);

  const calculate = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setResult(evaluateCalculator(expression, angleMode));
  };

  return (
    <>
      <button
        className="button button-secondary tool-trigger"
        type="button"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        Scientific calculator
      </button>
      {open && (
        <AccessibleModal
          title="Scientific calculator"
          className="tool-dialog calculator-dialog"
          onClose={() => setOpen(false)}
          disabled={disabled}
        >
          <p className="tool-dialog-description">Use arithmetic, parentheses, powers, square roots, and trigonometry.</p>
          <form className="calculator-form" onSubmit={calculate}>
            <label htmlFor="calculator-expression">Expression</label>
            <input
              id="calculator-expression"
              className="calculator-expression"
              type="text"
              autoComplete="off"
              spellCheck={false}
              maxLength={MAX_EXPRESSION_LENGTH}
              value={expression}
              disabled={disabled}
              onChange={(event) => setExpression(event.currentTarget.value)}
            />
            <label htmlFor="calculator-angle-mode">Angle mode</label>
            <select
              id="calculator-angle-mode"
              value={angleMode}
              disabled={disabled}
              onChange={(event) => setAngleMode(event.currentTarget.value as CalculatorAngleMode)}
            >
              <option value="degrees">Degrees</option>
              <option value="radians">Radians</option>
            </select>
            <button className="button button-primary" type="submit" disabled={disabled}>Calculate</button>
          </form>
          <output className={`calculator-result${result?.ok === false ? ' is-error' : ''}`} role="status" aria-label="Calculator result" aria-live="polite">
            {result === null
              ? 'Enter an expression and calculate the result.'
              : result.ok
                ? `Result: ${formatResult(result.value)}`
                : `Error: ${result.error}`}
          </output>
          <div className="tool-dialog-actions">
            <button className="button button-secondary" type="button" disabled={disabled} onClick={() => setOpen(false)}>
              Close calculator
            </button>
          </div>
        </AccessibleModal>
      )}
    </>
  );
}
