import { renderToString } from 'katex';
import 'katex/dist/katex.min.css';
import type { JSX } from 'react';

type Delimiter = {
  readonly open: string;
  readonly close: string;
  readonly displayMode: boolean;
};

type TextSegment = { readonly kind: 'text'; readonly value: string };
type MathSegment = {
  readonly kind: 'math';
  readonly value: string;
  readonly source: string;
  readonly displayMode: boolean;
};
type Segment = TextSegment | MathSegment;

const DELIMITERS: readonly Delimiter[] = [
  { open: '\\[', close: '\\]', displayMode: true },
  { open: '\\(', close: '\\)', displayMode: false },
  { open: '$$', close: '$$', displayMode: true },
  { open: '$', close: '$', displayMode: false },
];

const TRUST_REQUIRED_COMMAND = /\\(?:href|url|includegraphics|htmlClass|htmlId|htmlStyle|htmlData)\b/u;
const COMMON_MATH_FUNCTIONS = new Set([
  'abs', 'cos', 'cosh', 'cot', 'csc', 'exp', 'ln', 'log', 'max', 'min', 'sec', 'sin', 'sinh', 'sqrt', 'tan', 'tanh',
]);
const CURRENCY_CONTEXT = /\b(?:amount|budget|charge|cost|dollar|donation|expense|fee|fund|grant|income|paid|payment|price|raise|revenue|spend|tax)\w*\b/iu;

function isEscapedAt(text: string, index: number): boolean {
  let slashes = 0;
  for (let cursor = index - 1; cursor >= 0 && text[cursor] === '\\'; cursor -= 1) slashes += 1;
  return slashes % 2 === 1;
}

function findOpening(text: string, from: number): { readonly index: number; readonly delimiter: Delimiter } | null {
  for (let index = from; index < text.length; index += 1) {
    if (isEscapedAt(text, index)) continue;
    for (const delimiter of DELIMITERS) {
      if (!text.startsWith(delimiter.open, index)) continue;
      if (
        delimiter.open === '$' &&
        (text[index - 1] === '$' || text[index + 1] === '$' || /\s/u.test(text[index + 1] ?? ''))
      ) continue;
      return { index, delimiter };
    }
  }
  return null;
}

function findClosing(text: string, from: number, delimiter: Delimiter): number {
  for (let index = from; index <= text.length - delimiter.close.length; index += 1) {
    if (
      delimiter.open === '$' &&
      !isEscapedAt(text, index) &&
      (text.startsWith('$$', index) || text.startsWith('\\(', index) || text.startsWith('\\[', index))
    ) {
      return -1;
    }
    if (!isEscapedAt(text, index) && text.startsWith(delimiter.close, index)) {
      if (
        delimiter.close === '$' &&
        (text[index - 1] === '$' || text[index + 1] === '$' || /\s/u.test(text[index - 1] ?? ''))
      ) continue;
      return index;
    }
  }
  return -1;
}

function hasBalancedGrouping(value: string): boolean {
  const openings = new Set(['(', '[', '{']);
  const stack: Array<{ readonly opening: string; hasIntervalComma: boolean }> = [];

  for (let index = 0; index < value.length; index += 1) {
    if (isEscapedAt(value, index)) continue;

    const character = value[index];
    if (openings.has(character)) {
      stack.push({ opening: character, hasIntervalComma: false });
      continue;
    }

    if (character === ',') {
      const current = stack.at(-1);
      if (current?.opening === '(' || current?.opening === '[') current.hasIntervalComma = true;
      continue;
    }

    if (character === ')' || character === ']' || character === '}') {
      const current = stack.at(-1);
      if (!current) return false;

      const matchingOpening = character === ')' ? '(' : character === ']' ? '[' : '{';
      if (current.opening === matchingOpening) {
        stack.pop();
        continue;
      }

      const isHalfOpenInterval =
        current.hasIntervalComma &&
        (current.opening === '(' || current.opening === '[') &&
        (character === ')' || character === ']');
      if (!isHalfOpenInterval) return false;
      stack.pop();
    }
  }

  return stack.length === 0;
}

function findFunctionCallArgument(value: string): string | null {
  const prefix = /^\s*(\p{L}+)\s*\(/u.exec(value);
  if (!prefix) return null;

  const openingIndex = prefix[0].lastIndexOf('(');
  let depth = 0;
  for (let index = openingIndex; index < value.length; index += 1) {
    if (isEscapedAt(value, index)) continue;
    if (value[index] === '(') depth += 1;
    if (value[index] !== ')') continue;

    depth -= 1;
    if (depth !== 0) continue;
    if (value.slice(index + 1).trim().length > 0) return null;
    return value.slice(openingIndex + 1, index);
  }

  return null;
}

function findOuterParenthesizedContent(value: string): string | null {
  const candidate = value.trim();
  if (!candidate.startsWith('(') || !candidate.endsWith(')')) return null;

  let depth = 0;
  for (let index = 0; index < candidate.length; index += 1) {
    if (isEscapedAt(candidate, index)) continue;
    if (candidate[index] === '(') depth += 1;
    if (candidate[index] !== ')') continue;

    depth -= 1;
    if (depth === 0 && index !== candidate.length - 1) return null;
  }

  return depth === 0 ? candidate.slice(1, -1) : null;
}

function isValidMathArgument(value: string, depth = 0): boolean {
  const candidate = value.trim();
  if (!candidate || depth > 12) return false;
  if (/^[+-]?\d+(?:\.\d+)?$/u.test(candidate) || /^\p{L}$/u.test(candidate) || /^\p{Ll}{2}$/u.test(candidate)) {
    return true;
  }

  const functionArgument = findFunctionCallArgument(candidate);
  if (functionArgument !== null && isValidMathArgument(functionArgument, depth + 1)) return true;

  const parenthesizedContent = findOuterParenthesizedContent(candidate);
  if (parenthesizedContent !== null && isValidMathArgument(parenthesizedContent, depth + 1)) return true;

  const tuple = /^\s*(?:[+-]?\d+(?:\.\d+)?|\p{L})(?:\s*,\s*(?:[+-]?\d+(?:\.\d+)?|\p{L}))+\s*$/u;
  if (tuple.test(candidate)) return true;

  const hasMathOperator = /[+\-*/=<>^_]/u.test(candidate);
  const allowedMathCharacters = /^[\p{L}\p{N}\s.,+\-*/=<>^_()[\]{}]+$/u.test(candidate);
  return hasMathOperator && allowedMathCharacters && !hasAdjacentIdentifiers(candidate, true);
}

function hasNumericCoefficientFunction(value: string): boolean {
  const coefficient = /^\s*[+-]?\d+(?:\.\d+)?/u.exec(value);
  if (!coefficient) return false;

  const remaining = value.slice(coefficient[0].length);
  const functionPrefix = /^\s*(\p{L}+)\s*\(/u.exec(remaining);
  if (!functionPrefix) return false;

  const hasSpacedFunctionName = /^\s/u.test(remaining);
  const functionName = functionPrefix[1];
  if (
    hasSpacedFunctionName &&
    Array.from(functionName).length > 1 &&
    !COMMON_MATH_FUNCTIONS.has(functionName.toLowerCase())
  ) return false;

  const argument = findFunctionCallArgument(remaining);
  return argument !== null && isValidMathArgument(argument);
}

function isNumericCoefficientVariableGroup(value: string): boolean {
  return /^\s*[+-]?\d+(?:\.\d+)?\s*\(\s*\p{L}{1,2}\s*\)\s*$/u.test(value);
}

function hasMathematicalGrouping(value: string): boolean {
  const functionArgument = findFunctionCallArgument(value);
  const functionCall = functionArgument !== null && isValidMathArgument(functionArgument);
  const adjacentVariableGroups = /^\s*\(\s*\p{L}\s*\)\s*\(\s*\p{L}\s*\)\s*$/u;
  const variableOrNumericTuple = /(?:\(|\[)\s*(?:[+-]?\d+(?:\.\d+)?|\p{L})(?:\s*,\s*(?:[+-]?\d+(?:\.\d+)?|\p{L}))+\s*(?:\)|\])/u;
  return (
    functionCall ||
    hasNumericCoefficientFunction(value) ||
    isNumericCoefficientVariableGroup(value) ||
    adjacentVariableGroups.test(value) ||
    variableOrNumericTuple.test(value)
  );
}

function isMathSyntax(character: string): boolean {
  return /[+\-*/=<>^_()[\]{}]/u.test(character);
}

function isMathSyntaxBesideIdentifier(value: string, index: number, length: number): boolean {
  let before = index - 1;
  while (before >= 0 && /\s/u.test(value[before])) before -= 1;

  let after = index + length;
  while (after < value.length && /\s/u.test(value[after])) after += 1;

  return isMathSyntax(value[before] ?? '') || isMathSyntax(value[after] ?? '');
}

function hasAdjacentIdentifiers(value: string, allowImplicitMultiplication: boolean): boolean {
  const identifiers = Array.from(value.matchAll(/\p{L}+/gu));
  return identifiers.some(([identifier], index) => {
    const start = identifiers[index].index ?? 0;
    const end = start + identifier.length;
    const nextMatch = identifiers[index + 1];
    if (!nextMatch) return false;
    const nextIdentifier = nextMatch[0];
    const nextStart = nextMatch.index;

    if (!/^\s+$/u.test(value.slice(end, nextStart))) return false;

    const isSingleLetterProduct =
      allowImplicitMultiplication &&
      Array.from(identifier).length === 1 &&
      Array.from(nextIdentifier).length === 1;
    return !isSingleLetterProduct;
  });
}

function hasAdjacentSingleDollarFormula(suffix: string): boolean {
  const nextDollar = suffix.indexOf('$');
  if (nextDollar <= 0) return false;

  return isUnambiguousSingleDollarMath(suffix.slice(0, nextDollar), suffix.slice(nextDollar + 1), '');
}

function isCurrencyCountryLabel(value: string, prefix: string, suffix: string): boolean {
  if (!/^\s*[+-]?\d+(?:\.\d+)?\s+\(\p{Lu}{2,3}\)\s*$/u.test(value)) return false;

  const contextStart = Math.max(prefix.lastIndexOf('.'), prefix.lastIndexOf(';'), prefix.lastIndexOf('\n')) + 1;
  const precedingText = prefix.slice(contextStart);
  return CURRENCY_CONTEXT.test(precedingText) ||
    hasAdjacentSingleDollarFormula(suffix);
}

function isUnambiguousSingleDollarMath(value: string, suffix: string, prefix: string): boolean {
  const candidate = value.trim();
  if (
    !candidate ||
    candidate.includes('$') ||
    !hasBalancedGrouping(candidate) ||
    /\d/u.test(suffix[0] ?? '') ||
    isCurrencyCountryLabel(candidate, prefix, suffix)
  ) return false;

  const textCommands = /\\text\s*\{[^{}]*\}/gu;
  const withoutText = candidate.replace(textCommands, '');
  const hasOtherTexCommand = /\\(?!text\b)[A-Za-z]+/u.test(candidate);
  if (hasOtherTexCommand) return true;

  const remaining = withoutText.trim();
  if (!remaining) return false;
  const mathSyntax = /[+\-*/=<>^_]/u.test(remaining) || hasMathematicalGrouping(remaining);

  const allowedMathCharacters = /^[\p{L}\p{N}\s.,+\-*/=<>^_()[\]{}]+$/u.test(remaining);
  if (!allowedMathCharacters || !/\p{L}/u.test(remaining)) return false;
  const isNumericCoefficientProduct = /^\d+(?:\.\d+)?\s*\p{L}(?:\s+\p{L})+$/u.test(remaining);
  if (hasAdjacentIdentifiers(remaining, mathSyntax || isNumericCoefficientProduct)) return false;

  const identifiers = Array.from(remaining.matchAll(/\p{L}+/gu));
  const standaloneWords = identifiers.filter(([word], index, all) => {
    if (Array.from(word).length <= 1) return false;
    const start = all[index].index ?? 0;
    return !isMathSyntaxBesideIdentifier(remaining, start, word.length);
  });

  if (standaloneWords.length > 0 && identifiers.length > 1) return false;

  if (/^\p{L}$/u.test(remaining)) return true;
  if (/^\d+(?:\.\d+)?\s*\p{L}+$/u.test(remaining)) return true;
  if (/^\p{L}+\s*\d+(?:\.\d+)?$/u.test(remaining)) return true;
  return mathSyntax || isNumericCoefficientProduct;
}

function splitText(text: string): readonly Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const opening = findOpening(text, cursor);
    if (!opening) {
      segments.push({ kind: 'text', value: text.slice(cursor) });
      break;
    }
    if (opening.index > cursor) segments.push({ kind: 'text', value: text.slice(cursor, opening.index) });

    const bodyStart = opening.index + opening.delimiter.open.length;
    const closingIndex = findClosing(text, bodyStart, opening.delimiter);
    if (closingIndex < 0) {
      if (opening.delimiter.open === '$') {
        segments.push({ kind: 'text', value: '$' });
        cursor = opening.index + 1;
        continue;
      }
      segments.push({ kind: 'text', value: text.slice(opening.index) });
      break;
    }

    const value = text.slice(bodyStart, closingIndex);
    const source = text.slice(opening.index, closingIndex + opening.delimiter.close.length);
    if (
      value.trim().length === 0 ||
      (
        opening.delimiter.open === '$' &&
        !isUnambiguousSingleDollarMath(value, text.slice(closingIndex + 1), text.slice(0, opening.index))
      )
    ) {
      if (opening.delimiter.open === '$') {
        segments.push({ kind: 'text', value: '$' });
        cursor = opening.index + 1;
        continue;
      }
      segments.push({ kind: 'text', value: source });
    } else {
      segments.push({
        kind: 'math',
        value,
        source,
        displayMode: opening.delimiter.displayMode,
      });
    }
    cursor = closingIndex + opening.delimiter.close.length;
  }

  if (text.length === 0) return [{ kind: 'text', value: '' }];
  return segments;
}

function renderMath(value: string, displayMode: boolean): string | null {
  try {
    return renderToString(value, {
      displayMode,
      output: 'htmlAndMathml',
      throwOnError: true,
      strict: 'error',
      trust: false,
      maxSize: 20,
      maxExpand: 1000,
    });
  } catch {
    return null;
  }
}

export interface SafeTextProps {
  readonly text: string;
  readonly className?: string;
}

/** Render plain strings as text and explicitly delimited formulas with bundled, untrusted KaTeX. */
export function SafeText({ text, className }: SafeTextProps): JSX.Element {
  return (
    <span className={className ? `safe-text ${className}` : 'safe-text'}>
      {splitText(text).map((segment, index) => {
        if (segment.kind === 'text') return <span key={index}>{segment.value}</span>;
        const html = renderMath(segment.value, segment.displayMode);
        if (html === null || TRUST_REQUIRED_COMMAND.test(segment.value)) {
          return <span className="safe-math-error" key={index}>{segment.source}</span>;
        }
        return (
          <span
            className={segment.displayMode ? 'safe-math safe-math-display' : 'safe-math'}
            key={index}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
}
