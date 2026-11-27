import { useEffect, useId, useRef, useState, type JSX } from 'react';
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

interface PassageSelection {
  readonly start: number;
  readonly end: number;
}

type SelectionRead =
  | { readonly kind: 'valid'; readonly selection: PassageSelection }
  | { readonly kind: 'collapsed' }
  | { readonly kind: 'outside' };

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

function pointAtOffset(root: HTMLElement, offset: number): { readonly node: Node; readonly offset: number } | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let position = 0;
  let last: Text | null = null;
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    last = node;
    if (offset <= position + node.length) return { node, offset: offset - position };
    position += node.length;
  }
  if (offset === position && last) return { node: last, offset: last.length };
  if (offset === 0 && !last) return { node: root, offset: 0 };
  return null;
}

function readPassageSelection(root: HTMLElement, passage: string): SelectionRead {
  const activeSelection = document.getSelection();
  if (!activeSelection || activeSelection.rangeCount === 0 || activeSelection.isCollapsed) {
    return { kind: 'collapsed' };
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
    return { kind: 'outside' };
  }
  return { kind: 'valid', selection: { start, end } };
}

export function AnnotationToolbar({
  passage,
  highlights,
  onHighlightsChange,
  disabled = false,
}: AnnotationToolbarProps): JSX.Element {
  const passageRef = useRef<HTMLParagraphElement>(null);
  const highlightButtonRef = useRef<HTMLButtonElement>(null);
  const selectionRef = useRef<PassageSelection | null>(null);
  const toolbarActivationRef = useRef(false);
  const keyboardAnchorRef = useRef<number | null>(null);
  const keyboardCursorRef = useRef(0);
  const selectionHelpId = useId();
  const [selection, setSelection] = useState<PassageSelection | null>(null);
  const validHighlights = highlights.filter((range) => isPassageRange(range, passage));
  const segments = segmentsFor(passage, validHighlights);

  const clearSelection = (): void => {
    selectionRef.current = null;
    setSelection(null);
  };

  const syncSelection = (): void => {
    const root = passageRef.current;
    if (!root || disabled) {
      clearSelection();
      return;
    }
    const current = readPassageSelection(root, passage);
    if (current.kind === 'valid') {
      selectionRef.current = current.selection;
      setSelection(current.selection);
      const nativeSelection = document.getSelection();
      if (root && nativeSelection?.anchorNode && nativeSelection.focusNode) {
        const anchor = offsetAtBoundary(root, nativeSelection.anchorNode, nativeSelection.anchorOffset);
        const focus = offsetAtBoundary(root, nativeSelection.focusNode, nativeSelection.focusOffset);
        if (anchor !== null && focus !== null) {
          keyboardAnchorRef.current = anchor === focus ? null : anchor;
          keyboardCursorRef.current = focus;
        }
      }
    } else if (current.kind === 'outside' || !toolbarActivationRef.current) {
      const nativeSelection = document.getSelection();
      if (
        current.kind === 'collapsed' &&
        root &&
        nativeSelection?.focusNode &&
        (nativeSelection.focusNode === root || root.contains(nativeSelection.focusNode))
      ) {
        const focus = offsetAtBoundary(root, nativeSelection.focusNode, nativeSelection.focusOffset);
        if (focus !== null) keyboardCursorRef.current = focus;
      }
      keyboardAnchorRef.current = null;
      clearSelection();
    }
  };

  useEffect(() => {
    toolbarActivationRef.current = false;
    clearSelection();
    const handleSelectionChange = (): void => syncSelection();
    const handleFocusIn = (event: FocusEvent): void => {
      const target = event.target;
      const passage = passageRef.current;
      if (
        target instanceof Node &&
        (target === highlightButtonRef.current || Boolean(passage?.contains(target)))
      ) return;
      toolbarActivationRef.current = false;
      keyboardAnchorRef.current = null;
      clearSelection();
    };
    document.addEventListener('selectionchange', handleSelectionChange);
    document.addEventListener('focusin', handleFocusIn);
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
      document.removeEventListener('focusin', handleFocusIn);
    };
  }, [passage, disabled]);

  const addSelection = (): void => {
    const selectedRange = selectionRef.current;
    toolbarActivationRef.current = false;
    if (disabled || !selectedRange) return;
    const text = passage.slice(selectedRange.start, selectedRange.end);
    if (!text.trim()) {
      clearSelection();
      return;
    }
    if (validHighlights.some((range) => range.start === selectedRange.start && range.end === selectedRange.end)) {
      clearSelection();
      document.getSelection()?.removeAllRanges();
      return;
    }
    onHighlightsChange([
      ...validHighlights.map(({ start, end, text: rangeText }) => ({ start, end, text: rangeText })),
      { start: selectedRange.start, end: selectedRange.end, text },
    ]);
    clearSelection();
    document.getSelection()?.removeAllRanges();
  };

  const removeHighlight = (index: number): void => {
    if (disabled) return;
    toolbarActivationRef.current = false;
    clearSelection();
    onHighlightsChange(validHighlights
      .filter((_, candidateIndex) => candidateIndex !== index)
      .map(({ start, end, text }) => ({ start, end, text })));
  };

  const clearHighlights = (): void => {
    if (disabled) return;
    toolbarActivationRef.current = false;
    clearSelection();
    onHighlightsChange([]);
  };

  const updateKeyboardSelection = (event: React.KeyboardEvent<HTMLParagraphElement>): void => {
    if (disabled || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const root = passageRef.current;
    if (!root) return;
    event.preventDefault();

    const nativeSelection = document.getSelection();
    const anchor = nativeSelection?.anchorNode
      ? offsetAtBoundary(root, nativeSelection.anchorNode, nativeSelection.anchorOffset)
      : null;
    const focus = nativeSelection?.focusNode
      ? offsetAtBoundary(root, nativeSelection.focusNode, nativeSelection.focusOffset)
      : null;
    const currentFocus = focus ?? keyboardCursorRef.current;
    const nextFocus = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? passage.length
        : Math.max(0, Math.min(passage.length, currentFocus + (event.key === 'ArrowRight' ? 1 : -1)));

    if (event.shiftKey) {
      if (keyboardAnchorRef.current === null) keyboardAnchorRef.current = anchor ?? currentFocus;
      const startPoint = pointAtOffset(root, keyboardAnchorRef.current);
      const endPoint = pointAtOffset(root, nextFocus);
      if (!startPoint || !endPoint || !nativeSelection) return;
      if (nativeSelection.setBaseAndExtent) {
        nativeSelection.setBaseAndExtent(startPoint.node, startPoint.offset, endPoint.node, endPoint.offset);
      } else {
        const range = document.createRange();
        const start = Math.min(keyboardAnchorRef.current, nextFocus);
        const end = Math.max(keyboardAnchorRef.current, nextFocus);
        const orderedStart = pointAtOffset(root, start);
        const orderedEnd = pointAtOffset(root, end);
        if (!orderedStart || !orderedEnd) return;
        range.setStart(orderedStart.node, orderedStart.offset);
        range.setEnd(orderedEnd.node, orderedEnd.offset);
        nativeSelection.removeAllRanges();
        nativeSelection.addRange(range);
      }
    } else {
      keyboardAnchorRef.current = null;
      const caret = pointAtOffset(root, nextFocus);
      if (!caret) return;
      nativeSelection?.collapse(caret.node, caret.offset);
      keyboardCursorRef.current = nextFocus;
      selectionRef.current = null;
      setSelection(null);
    }
    syncSelection();
  };

  const initializeKeyboardCursor = (): void => {
    const root = passageRef.current;
    const nativeSelection = document.getSelection();
    const focus = root && nativeSelection?.focusNode
      ? offsetAtBoundary(root, nativeSelection.focusNode, nativeSelection.focusOffset)
      : null;
    keyboardCursorRef.current = focus ?? 0;
    keyboardAnchorRef.current = null;
  };

  return (
    <section className="annotation-toolbar" aria-label="Highlight controls">
      <div className="annotation-controls">
        <button
          ref={highlightButtonRef}
          className="button button-secondary"
          type="button"
          disabled={disabled || selection === null}
          onPointerDown={() => { toolbarActivationRef.current = true; }}
          onFocus={() => { toolbarActivationRef.current = true; }}
          onBlur={() => {
            toolbarActivationRef.current = false;
            clearSelection();
          }}
          onClick={addSelection}
        >
          Highlight selection
        </button>
        <button
          className="button button-secondary"
          type="button"
          disabled={disabled || validHighlights.length === 0}
          onPointerDown={() => {
            toolbarActivationRef.current = false;
            clearSelection();
          }}
          onClick={clearHighlights}
        >
          Clear highlights
        </button>
      </div>

      <p
        ref={passageRef}
        className="passage-copy annotation-passage"
        tabIndex={0}
        aria-label="Passage text"
        aria-describedby={selectionHelpId}
        onFocus={initializeKeyboardCursor}
        onKeyDown={updateKeyboardSelection}
        onMouseUp={syncSelection}
        onKeyUp={syncSelection}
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
      <p id={selectionHelpId} className="annotation-instructions">
        Select text with the pointer, or focus the passage and use Shift + arrow keys.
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
              onPointerDown={() => {
                toolbarActivationRef.current = false;
                clearSelection();
              }}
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
