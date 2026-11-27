import { useState, type FormEvent, type JSX } from 'react';
import { AccessibleModal } from '../runner/ReviewDrawer';

export type CalculatorAngleMode = 'degrees' | 'radians';

export type CalculatorResult =
  | { readonly ok: true; readonly value: number }
  | { readonly ok: false; readonly error: string };

interface ExactRational {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

interface ExpressionValue {
  readonly value: number;
  readonly rational: ExactRational | null;
  readonly piMultiple: ExactRational | null;
}

const MAX_EXACT_INTEGER = BigInt(Number.MAX_SAFE_INTEGER);

function greatestCommonDivisor(left: bigint, right: bigint): bigint {
  let a = left < 0n ? -left : left;
  let b = right < 0n ? -right : right;
  while (b !== 0n) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a === 0n ? 1n : a;
}

function exactRational(numerator: bigint, denominator = 1n): ExactRational | null {
  if (denominator === 0n) return null;
  const sign = denominator < 0n ? -1n : 1n;
  const divisor = greatestCommonDivisor(numerator, denominator);
  const reducedNumerator = (numerator / divisor) * sign;
  const reducedDenominator = (denominator / divisor) * sign;
  if (
    reducedNumerator > MAX_EXACT_INTEGER ||
    reducedNumerator < -MAX_EXACT_INTEGER ||
    reducedDenominator > MAX_EXACT_INTEGER
  ) return null;
  return { numerator: reducedNumerator, denominator: reducedDenominator };
}

const EXACT_ZERO = exactRational(0n)!;
const EXACT_ONE = exactRational(1n)!;

function rationalFromDecimal(source: string): ExactRational | null {
  const [mantissa, exponentSource] = source.toLowerCase().split('e');
  if (mantissa === undefined) return null;
  const exponent = exponentSource === undefined ? 0 : Number(exponentSource);
  const decimalPoint = mantissa.indexOf('.');
  const whole = decimalPoint < 0 ? mantissa : mantissa.slice(0, decimalPoint);
  const fraction = decimalPoint < 0 ? '' : mantissa.slice(decimalPoint + 1);
  const digits = `${whole || '0'}${fraction}`;
  let numerator: bigint;
  try {
    numerator = BigInt(digits);
  } catch {
    return null;
  }
  if (numerator === 0n) return EXACT_ZERO;
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > 400) return null;

  const decimalScale = fraction.length - exponent;
  return decimalScale > 0
    ? exactRational(numerator, 10n ** BigInt(decimalScale))
    : exactRational(numerator * 10n ** BigInt(-decimalScale));
}

function addRationals(left: ExactRational, right: ExactRational): ExactRational | null {
  return exactRational(
    left.numerator * right.denominator + right.numerator * left.denominator,
    left.denominator * right.denominator,
  );
}

function negateRational(value: ExactRational): ExactRational {
  return { numerator: -value.numerator, denominator: value.denominator };
}

function multiplyRationals(left: ExactRational, right: ExactRational): ExactRational | null {
  return exactRational(left.numerator * right.numerator, left.denominator * right.denominator);
}

function divideRationals(left: ExactRational, right: ExactRational): ExactRational | null {
  if (right.numerator === 0n) return null;
  return exactRational(left.numerator * right.denominator, left.denominator * right.numerator);
}

function powerRational(base: ExactRational, exponent: ExactRational): ExactRational | null {
  if (exponent.denominator !== 1n || exponent.numerator < -32n || exponent.numerator > 32n) return null;
  if (exponent.numerator === 0n) return EXACT_ONE;
  const magnitude = exponent.numerator < 0n ? -exponent.numerator : exponent.numerator;
  if (base.numerator === 0n && exponent.numerator < 0n) return null;
  const numerator = base.numerator ** magnitude;
  const denominator = base.denominator ** magnitude;
  return exponent.numerator < 0n
    ? exactRational(denominator, numerator)
    : exactRational(numerator, denominator);
}

function powerExpressionValues(base: ExpressionValue, exponent: ExpressionValue): ExpressionValue {
  let rational: ExactRational | null = null;
  let piMultiple: ExactRational | null = null;
  if (exponent.rational) {
    if (base.rational) rational = powerRational(base.rational, exponent.rational);
    else if (base.piMultiple && exponent.rational.denominator === 1n) {
      if (exponent.rational.numerator === 0n) rational = EXACT_ONE;
      else if (exponent.rational.numerator === 1n) piMultiple = base.piMultiple;
    }
  }
  return { value: Math.pow(base.value, exponent.value), rational, piMultiple };
}

function integerSquareRoot(value: bigint): bigint {
  if (value < 2n) return value;
  let estimate = value;
  let next = (estimate + 1n) / 2n;
  while (next < estimate) {
    estimate = next;
    next = (estimate + value / estimate) / 2n;
  }
  return estimate;
}

function squareRootRational(value: ExactRational): ExactRational | null {
  if (value.numerator < 0n) return null;
  const numerator = integerSquareRoot(value.numerator);
  const denominator = integerSquareRoot(value.denominator);
  return numerator * numerator === value.numerator && denominator * denominator === value.denominator
    ? exactRational(numerator, denominator)
    : null;
}

function addExpressionValues(
  left: ExpressionValue,
  right: ExpressionValue,
  subtract: boolean,
): ExpressionValue {
  const signedRightRational = right.rational && subtract ? negateRational(right.rational) : right.rational;
  const signedRightPi = right.piMultiple && subtract ? negateRational(right.piMultiple) : right.piMultiple;
  let piMultiple: ExactRational | null = null;
  if (left.piMultiple && signedRightPi) piMultiple = addRationals(left.piMultiple, signedRightPi);
  else if (left.piMultiple && right.rational?.numerator === 0n) piMultiple = left.piMultiple;
  else if (signedRightPi && left.rational?.numerator === 0n) piMultiple = signedRightPi;

  return {
    value: subtract ? left.value - right.value : left.value + right.value,
    rational: left.rational && signedRightRational
      ? addRationals(left.rational, signedRightRational)
      : null,
    piMultiple,
  };
}

function multiplyExpressionValues(left: ExpressionValue, right: ExpressionValue): ExpressionValue {
  let piMultiple: ExactRational | null = null;
  if (left.piMultiple && right.rational) piMultiple = multiplyRationals(left.piMultiple, right.rational);
  else if (right.piMultiple && left.rational) piMultiple = multiplyRationals(right.piMultiple, left.rational);

  return {
    value: left.value * right.value,
    rational: left.rational && right.rational
      ? multiplyRationals(left.rational, right.rational)
      : null,
    piMultiple,
  };
}

function divideExpressionValues(left: ExpressionValue, right: ExpressionValue): ExpressionValue {
  let piMultiple: ExactRational | null = null;
  if (left.piMultiple && right.rational) piMultiple = divideRationals(left.piMultiple, right.rational);
  return {
    value: left.value / right.value,
    rational: left.rational && right.rational
      ? divideRationals(left.rational, right.rational)
      : left.piMultiple && right.piMultiple
        ? divideRationals(left.piMultiple, right.piMultiple)
        : null,
    piMultiple,
  };
}

function negateExpressionValue(value: ExpressionValue): ExpressionValue {
  return {
    value: -value.value,
    rational: value.rational ? negateRational(value.rational) : null,
    piMultiple: value.piMultiple ? negateRational(value.piMultiple) : null,
  };
}

function numberExpressionValue(value: number, rational: ExactRational | null = null): ExpressionValue {
  return { value, rational, piMultiple: null };
}

type Token =
  | { readonly kind: 'number'; readonly value: number; readonly rational: ExactRational | null }
  | { readonly kind: 'identifier'; readonly value: string }
  | { readonly kind: 'operator'; readonly value: '+' | '-' | '*' | '/' | '^' }
  | { readonly kind: 'parenthesis'; readonly value: '(' | ')' };

const MAX_EXPRESSION_LENGTH = 160;
const MAX_TOKEN_COUNT = 96;
const MAX_NESTING_DEPTH = 32;

type TrigFunction = 'sin' | 'cos' | 'tan';

function exactQuadrantValue(name: TrigFunction, quadrant: number | bigint): number {
  const normalizedQuadrant = typeof quadrant === 'bigint'
    ? Number(((quadrant % 4n) + 4n) % 4n)
    : ((quadrant % 4) + 4) % 4;
  if (name === 'sin') return [0, 1, 0, -1][normalizedQuadrant]!;
  if (name === 'cos') return [1, 0, -1, 0][normalizedQuadrant]!;
  if (normalizedQuadrant % 2 === 1) throw new Error('Tangent is undefined at this angle.');
  return 0;
}

function exactTrigValue(name: TrigFunction, quadrant: number | bigint): ExpressionValue {
  const value = exactQuadrantValue(name, quadrant);
  return numberExpressionValue(value, exactRational(BigInt(value)));
}

function calculateTrig(
  name: TrigFunction,
  angle: ExpressionValue,
  angleMode: CalculatorAngleMode,
): ExpressionValue {
  let radians: number;
  if (angleMode === 'degrees') {
    const normalizedDegrees = angle.value % 360;
    const quadrant = normalizedDegrees / 90;
    if (Number.isInteger(quadrant)) return exactTrigValue(name, quadrant);
    radians = normalizedDegrees * Math.PI / 180;
  } else {
    if (angle.piMultiple) {
      const quarterTurnsNumerator = angle.piMultiple.numerator * 2n;
      if (quarterTurnsNumerator % angle.piMultiple.denominator === 0n) {
        return exactTrigValue(name, quarterTurnsNumerator / angle.piMultiple.denominator);
      }
    }
    radians = angle.value;
  }

  if (name === 'sin') return numberExpressionValue(Math.sin(radians));
  if (name === 'cos') return numberExpressionValue(Math.cos(radians));
  return numberExpressionValue(Math.tan(radians));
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
      tokens.push({ kind: 'number', value, rational: rationalFromDecimal(numberMatch[0]) });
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
    return this.requireFinite(value.value);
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

  private parseAdditive(): ExpressionValue {
    let value = this.parseMultiplicative();
    while (true) {
      if (this.acceptOperator('+')) {
        value = this.requireFiniteExpression(addExpressionValues(value, this.parseMultiplicative(), false));
      } else if (this.acceptOperator('-')) {
        value = this.requireFiniteExpression(addExpressionValues(value, this.parseMultiplicative(), true));
      }
      else return value;
    }
  }

  private parseMultiplicative(): ExpressionValue {
    let value = this.parseUnary();
    while (true) {
      if (this.acceptOperator('*')) {
        value = this.requireFiniteExpression(multiplyExpressionValues(value, this.parseUnary()));
      }
      else if (this.acceptOperator('/')) {
        const divisor = this.parseUnary();
        if (divisor.value === 0) throw new Error('Division by zero is undefined.');
        value = this.requireFiniteExpression(divideExpressionValues(value, divisor));
      } else return value;
    }
  }

  private parseUnary(depth = 0): ExpressionValue {
    if (depth > MAX_NESTING_DEPTH) throw new Error('Expression nesting is too deep.');
    if (this.acceptOperator('+')) return this.parseUnary(depth + 1);
    if (this.acceptOperator('-')) {
      return this.requireFiniteExpression(negateExpressionValue(this.parseUnary(depth + 1)));
    }
    return this.parsePower();
  }

  private parsePower(): ExpressionValue {
    const base = this.parsePrimary();
    if (!this.acceptOperator('^')) return base;
    return this.requireFiniteExpression(powerExpressionValues(base, this.parseUnary()));
  }

  private parsePrimary(): ExpressionValue {
    const token = this.take();
    if (!token) throw new Error('Expected a number, constant, or parenthesized expression.');
    if (token.kind === 'number') return numberExpressionValue(token.value, token.rational);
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

  private parseIdentifier(name: string): ExpressionValue {
    if (name === 'pi') return { value: Math.PI, rational: null, piMultiple: EXACT_ONE };
    if (name === 'e') return numberExpressionValue(Math.E);
    if (!['sqrt', 'sin', 'cos', 'tan'].includes(name)) throw new Error(`Unknown function or constant “${name}”.`);
    if (!this.acceptParenthesis('(')) throw new Error(`Function “${name}” needs parentheses.`);

    this.enterNesting();
    const argument = this.parseAdditive();
    if (!this.acceptParenthesis(')')) throw new Error('Missing closing parenthesis.');
    this.leaveNesting();

    if (name === 'sqrt') {
      if (argument.value < 0) throw new Error('Square roots require a nonnegative value.');
      return this.requireFiniteExpression(numberExpressionValue(
        Math.sqrt(argument.value),
        argument.rational ? squareRootRational(argument.rational) : null,
      ));
    }

    return this.requireFiniteExpression(calculateTrig(name as TrigFunction, argument, this.angleMode));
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

  private requireFiniteExpression(value: ExpressionValue): ExpressionValue {
    return { ...value, value: this.requireFinite(value.value) };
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
