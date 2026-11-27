import { useEffect, useRef, useState, type JSX } from 'react';
import type { HighlightRange } from '../../session/sessionReducer';

interface AnnotationToolbarProps {
  readonly passage: string;
  readonly highlights: readonly HighlightRange[];
  readonly onHighlightsChange: (highlights: readonly HighlightRange[]) => void;
  readonly disabled?: boolean;
}

interface PassageSegment {
  readonly start: number;
  readonly end: number;
  readonly highlighted: boolean;
}

function isPassageRange(range: HighlightRange, passage: string): boolean {
  return Number.isSafeInteger(range.start) &&
    Number.isSafeInteger(range.end) &&
    range.start >= 0 &&
    range.end > range.start &&
    range.end <= passage.length &&
    range.text === passage.slice(range.start, range.end);
}

function segmentsFor(passage: string, ranges: readonly HighlightRange[]): readonly PassageSegment[] {
  const boundaries = new Set<number>([0, passage.length]);
  for (const range of ranges) {
    boundaries.add(range.start);
    boundaries.add(range.end);
  }
  const sorted = [...boundaries].sort((left, right) => left - right);
  const segments: PassageSegment[] = [];
  for (let index = 0; index < sorted.length - 1; index += 1) {
    const start = sorted[index]!;
    const end = sorted[index + 1]!;
    if (end <= start) continue;
    segments.push({
      start,
      end,
      highlighted: ranges.some((range) => range.start < end && range.end > start),
    });
  }
  return segments;
}

function offsetAtBoundary(root: HTMLElement, node: Node, offset: number): number | null {
  if (node !== root && !root.contains(node)) return null;
  try {
    const prefix = document.createRange();
    prefix.selectNodeContents(root);
    prefix.setEnd(node, offset);
    return prefix.toString().length;
  } catch {
    return null;
  }
}

export function AnnotationToolbar({
  passage,
  highlights,
  onHighlightsChange,
  disabled = false,
}: AnnotationToolbarProps): JSX.Element {
  const passageRef = useRef<HTMLParagraphElement>(null);
  const [selection, setSelection] = useState<{ readonly start: number; readonly end: number } | null>(null);
  const validHighlights = highlights.filter((range) => isPassageRange(range, passage));
  const segments = segmentsFor(passage, validHighlights);

  useEffect(() => {
    setSelection(null);
  }, [passage]);

  const captureSelection = (): void => {
    const root = passageRef.current;
    const activeSelection = document.getSelection();
    if (!root || !activeSelection || activeSelection.rangeCount === 0 || activeSelection.isCollapsed) {
      setSelection(null);
      return;
    }
    const range = activeSelection.getRangeAt(0);
    const start = offsetAtBoundary(root, range.startContainer, range.startOffset);
    const end = offsetAtBoundary(root, range.endContainer, range.endOffset);
    if (
      start === null ||
      end === null ||
      end <= start ||
      range.toString() !== passage.slice(start, end) ||
      passage.slice(start, end).trim().length === 0
    ) {
      setSelection(null);
      return;
    }
    setSelection({ start, end });
  };

  const addSelection = (): void => {
    if (disabled || !selection) return;
    const text = passage.slice(selection.start, selection.end);
    if (!text.trim()) return;
    if (validHighlights.some((range) => range.start === selection.start && range.end === selection.end)) {
      setSelection(null);
      return;
    }
    onHighlightsChange([
      ...validHighlights.map(({ start, end, text: rangeText }) => ({ start, end, text: rangeText })),
      { start: selection.start, end: selection.end, text },
    ]);
    setSelection(null);
  };

  const removeHighlight = (index: number): void => {
    if (disabled) return;
    onHighlightsChange(validHighlights
      .filter((_, candidateIndex) => candidateIndex !== index)
      .map(({ start, end, text }) => ({ start, end, text })));
  };

  const clearHighlights = (): void => {
    if (!disabled) onHighlightsChange([]);
  };

  return (
    <section className="annotation-toolbar" aria-label="Highlight controls">
      <div className="annotation-controls">
        <button
          className="button button-secondary"
          type="button"
          disabled={disabled || selection === null}
          onClick={addSelection}
        >
          Highlight selection
        </button>
        <button
          className="button button-secondary"
          type="button"
          disabled={disabled || validHighlights.length === 0}
          onClick={clearHighlights}
        >
          Clear highlights
        </button>
      </div>

      <p
        ref={passageRef}
        className="passage-copy annotation-passage"
        onMouseUp={captureSelection}
        onKeyUp={captureSelection}
      >
        {validHighlights.length === 0
          ? passage
          : segments.map((segment) => {
              const text = passage.slice(segment.start, segment.end);
              return segment.highlighted
                ? <mark className="passage-highlight" key={`${segment.start}-${segment.end}`}>{text}</mark>
                : <span key={`${segment.start}-${segment.end}`}>{text}</span>;
            })}
      </p>

      <ul className="annotation-highlight-list" aria-label="Saved highlights">
        {validHighlights.map((range, index) => (
          <li key={`${range.start}-${range.end}-${index}`}>
            <span>“{range.text}”</span>
            <button
              className="annotation-remove-button"
              type="button"
              disabled={disabled}
              aria-label={`Remove highlight: ${range.text}`}
              onClick={() => removeHighlight(index)}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
