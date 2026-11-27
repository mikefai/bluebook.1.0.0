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
];

const TRUST_REQUIRED_COMMAND = /\\(?:href|url|includegraphics|htmlClass|htmlId|htmlStyle|htmlData)\b/u;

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
      return { index, delimiter };
    }
  }
  return null;
}

function findClosing(text: string, from: number, delimiter: Delimiter): number {
  for (let index = from; index <= text.length - delimiter.close.length; index += 1) {
    if (!isEscapedAt(text, index) && text.startsWith(delimiter.close, index)) {
      return index;
    }
  }
  return -1;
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
      segments.push({ kind: 'text', value: text.slice(opening.index) });
      break;
    }

    const value = text.slice(bodyStart, closingIndex);
    if (value.trim().length === 0) {
      segments.push({ kind: 'text', value: text.slice(opening.index, closingIndex + opening.delimiter.close.length) });
    } else {
      segments.push({
        kind: 'math',
        value,
        source: text.slice(opening.index, closingIndex + opening.delimiter.close.length),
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
