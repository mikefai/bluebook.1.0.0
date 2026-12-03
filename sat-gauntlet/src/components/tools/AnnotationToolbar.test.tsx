import { useState, type JSX } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExamRunner } from '../runner/ExamRunner';
import {
  createSession,
  sessionReducer,
  type HighlightRange,
  type SessionStage,
  type SessionState,
} from '../../session/sessionReducer';
import {
  GAUNTLET_STORAGE_KEY,
  loadPersistedState,
  savePersistedState,
} from '../../storage/attemptStore';
import { validExam } from '../../test/fixtures';
import { AnnotationToolbar } from './AnnotationToolbar';

const NOW_MS = 1_800_000_000_000;
const PASSAGE = 'The quick brown fox jumps over the sleeping dog.';

function selectTextRange(root: HTMLElement, start: number, end: number): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  const pointAt = (offset: number): { readonly node: Text; readonly offset: number } => {
    let position = 0;
    for (const node of nodes) {
      if (offset <= position + node.length) return { node, offset: offset - position };
      position += node.length;
    }
    throw new RangeError(`Text offset ${offset} is outside the passage`);
  };

  const range = document.createRange();
  const from = pointAt(start);
  const to = pointAt(end);
  range.setStart(from.node, from.offset);
  range.setEnd(to.node, to.offset);
  const selection = document.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}

interface AnnotationHarnessProps {
  readonly initialHighlights?: readonly HighlightRange[];
  readonly includeNotesControl?: boolean;
}

function AnnotationHarness({
  initialHighlights = [],
  includeNotesControl = false,
}: AnnotationHarnessProps): JSX.Element {
  const [highlights, setHighlights] = useState<readonly HighlightRange[]>(initialHighlights);
  return (
    <>
      <AnnotationToolbar
        passage={PASSAGE}
        highlights={highlights}
        onHighlightsChange={setHighlights}
      />
      <output data-testid="serialized-highlights">{JSON.stringify(highlights)}</output>
      {includeNotesControl && <textarea aria-label="Notes" />}
    </>
  );
}

function sessionAt(target: SessionStage): SessionState {
  let session = createSession(11, 'practice', NOW_MS);
  while (session.stage !== target) {
    if (session.stage === 'break') {
      session = sessionReducer(session, {
        type: 'CONTINUE_BREAK',
        stage: 'break',
        nowMs: NOW_MS + 3,
      });
    } else if (session.stage !== 'complete') {
      session = sessionReducer(session, {
        type: 'SUBMIT_STAGE',
        stage: session.stage,
        nowMs: NOW_MS + 2,
      });
    }
  }
  return session;
}

function renderRunner(initialSession: SessionState, onPersist = vi.fn()) {
  const exam = validExam(11);
  const onExitCheckpoint = vi.fn();
  const onComplete = vi.fn();
  const onReturnToCatalog = vi.fn();
  const view = render(
    <ExamRunner
      exam={exam}
      initialSession={initialSession}
      onPersist={onPersist}
      onExitCheckpoint={onExitCheckpoint}
      onComplete={onComplete}
      onReturnToCatalog={onReturnToCatalog}
      now={() => NOW_MS + 10}
    />,
  );
  return { ...view, exam, onPersist };
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('AnnotationToolbar', () => {
  it('keeps immutable passage offsets when highlights overlap, are removed, or are cleared', async () => {
    const user = userEvent.setup();
    render(<AnnotationHarness />);
    const passage = screen.getByText(PASSAGE, { exact: true });
    const firstStart = PASSAGE.indexOf('brown fox jumps');
    const firstEnd = firstStart + 'brown fox jumps'.length;
    const secondStart = PASSAGE.indexOf('fox jumps over');
    const secondEnd = secondStart + 'fox jumps over'.length;

    act(() => selectTextRange(passage, firstStart, firstEnd));
    fireEvent.mouseUp(passage);
    await user.click(screen.getByRole('button', { name: /highlight selection/i }));

    expect(passage.textContent).toBe(PASSAGE);
    expect(JSON.parse(screen.getByTestId('serialized-highlights').textContent ?? '[]')).toEqual([
      { start: firstStart, end: firstEnd, text: 'brown fox jumps' },
    ]);

    act(() => selectTextRange(passage, secondStart, secondEnd));
    fireEvent.mouseUp(passage);
    await user.click(screen.getByRole('button', { name: /highlight selection/i }));

    const overlapping = JSON.parse(screen.getByTestId('serialized-highlights').textContent ?? '[]') as HighlightRange[];
    expect(overlapping).toEqual([
      { start: firstStart, end: firstEnd, text: 'brown fox jumps' },
      { start: secondStart, end: secondEnd, text: 'fox jumps over' },
    ]);
    expect(overlapping.every((range) => PASSAGE.slice(range.start, range.end) === range.text)).toBe(true);
    expect(overlapping.every((range) => Object.keys(range).sort().join(',') === 'end,start,text')).toBe(true);
    expect(JSON.stringify(overlapping)).not.toContain('<');
    expect(passage.textContent).toBe(PASSAGE);

    await user.click(screen.getByRole('button', { name: /remove.*brown fox jumps/i }));
    expect(JSON.parse(screen.getByTestId('serialized-highlights').textContent ?? '[]')).toEqual([
      { start: secondStart, end: secondEnd, text: 'fox jumps over' },
    ]);
    expect(passage.textContent).toBe(PASSAGE);

    await user.click(screen.getByRole('button', { name: /clear highlights/i }));
    expect(screen.getByTestId('serialized-highlights')).toHaveTextContent('[]');
    expect(passage.textContent).toBe(PASSAGE);
  });

  it('tracks backward and touch-style selections across existing marks without mouseup', async () => {
    const user = userEvent.setup();
    const first = {
      start: PASSAGE.indexOf('brown fox jumps'),
      end: PASSAGE.indexOf('brown fox jumps') + 'brown fox jumps'.length,
      text: 'brown fox jumps',
    };
    const secondStart = PASSAGE.indexOf('fox jumps over');
    const secondEnd = secondStart + 'fox jumps over'.length;
    const { container } = render(<AnnotationHarness initialHighlights={[first]} />);
    const passage = container.querySelector('.annotation-passage') as HTMLElement;
    const walker = document.createTreeWalker(passage, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    const pointAt = (offset: number): { readonly node: Text; readonly offset: number } => {
      let position = 0;
      for (const node of nodes) {
        if (offset <= position + node.length) return { node, offset: offset - position };
        position += node.length;
      }
      throw new RangeError(`Text offset ${offset} is outside the passage`);
    };
    const start = pointAt(secondStart);
    const end = pointAt(secondEnd);
    const nativeSelection = document.getSelection();
    if (!nativeSelection?.setBaseAndExtent) throw new Error('Backward Selection API is required');

    act(() => {
      nativeSelection.setBaseAndExtent(end.node, end.offset, start.node, start.offset);
      document.dispatchEvent(new Event('selectionchange'));
    });
    const highlightButton = screen.getByRole('button', { name: /highlight selection/i });
    expect(highlightButton).toBeEnabled();
    expect(passage).toHaveAttribute('tabindex', '0');
    expect(screen.getByText(/shift.*arrow keys/i)).toBeVisible();
    await user.click(highlightButton);

    expect(JSON.parse(screen.getByTestId('serialized-highlights').textContent ?? '[]')).toEqual([
      first,
      { start: secondStart, end: secondEnd, text: 'fox jumps over' },
    ]);
  });

  it('lets keyboard users apply two highlights without pointer input', async () => {
    const user = userEvent.setup();
    const { container } = render(<AnnotationHarness />);
    const passage = container.querySelector('.annotation-passage') as HTMLElement;
    const highlightButton = screen.getByRole('button', { name: /highlight selection/i });

    await user.tab();
    expect(passage).toHaveFocus();
    await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect(highlightButton).toBeEnabled();
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(highlightButton).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(JSON.parse(screen.getByTestId('serialized-highlights').textContent ?? '[]')).toEqual([
      { start: 0, end: 1, text: 'T' },
    ]);
    expect(passage).toHaveFocus();

    await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect(document.getSelection()?.toString()).toBe('h');
    expect(highlightButton).toBeEnabled();
    await user.keyboard('{Shift>}{Tab}{/Shift}');
    expect(highlightButton).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(JSON.parse(screen.getByTestId('serialized-highlights').textContent ?? '[]')).toEqual([
      { start: 0, end: 1, text: 'T' },
      { start: 1, end: 2, text: 'h' },
    ]);
  });

  it('clears a selected range when selection moves to Notes or outside the passage', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <>
        <AnnotationHarness includeNotesControl />
        <p data-testid="outside-selection">This text is outside the passage.</p>
      </>,
    );
    const passage = container.querySelector('.annotation-passage') as HTMLElement;
    const highlightButton = screen.getByRole('button', { name: /highlight selection/i });
    const start = PASSAGE.indexOf('quick brown');
    act(() => {
      selectTextRange(passage, start, start + 'quick brown'.length);
      document.dispatchEvent(new Event('selectionchange'));
    });
    expect(highlightButton).toBeEnabled();

    await user.click(screen.getByRole('textbox', { name: /notes/i }));
    act(() => {
      document.getSelection()?.removeAllRanges();
      document.dispatchEvent(new Event('selectionchange'));
    });
    expect(highlightButton).toBeDisabled();

    act(() => {
      selectTextRange(screen.getByTestId('outside-selection'), 0, 4);
      document.dispatchEvent(new Event('selectionchange'));
    });
    expect(highlightButton).toBeDisabled();
    expect(screen.getByTestId('serialized-highlights')).toHaveTextContent('[]');
  });

  it('offers calculator and Math reference controls only while a Math module is active', () => {
    const reading = renderRunner(createSession(11, 'practice', NOW_MS));
    expect(screen.queryByRole('button', { name: /calculator/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /math reference|formula reference/i })).not.toBeInTheDocument();
    reading.unmount();

    const breakView = renderRunner(sessionAt('break'));
    expect(screen.queryByRole('button', { name: /calculator/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /math reference|formula reference/i })).not.toBeInTheDocument();
    breakView.unmount();

    renderRunner(sessionAt('math-m1'));
    expect(screen.getByRole('button', { name: /calculator/i })).toBeVisible();
    expect(screen.getByRole('button', { name: /math reference|formula reference/i })).toBeVisible();
  });

  it('persists note and range edits from ExamRunner through onPersist and validated storage', async () => {
    const user = userEvent.setup();
    const exam = validExam(11);
    const question = exam.questions.find((candidate) => candidate.section === 'reading-writing');
    if (!question) throw new Error('Expected a Reading and Writing fixture question');
    const onPersist = vi.fn((session: SessionState) => {
      const previous = loadPersistedState(localStorage);
      savePersistedState(localStorage, { ...previous, activeSession: session });
    });
    renderRunner(createSession(11, 'practice', NOW_MS), onPersist);

    await user.type(
      screen.getByRole('textbox', { name: new RegExp(question.id, 'i') }),
      'Compare the claim with the final sentence.',
    );
    await waitFor(() => {
      expect(loadPersistedState(localStorage).activeSession?.notes[question.id]).toBe(
        'Compare the claim with the final sentence.',
      );
    });

    const passage = screen.getByText(question.passage, { exact: true });
    const start = question.passage.indexOf('passageword3');
    const end = start + 'passageword3'.length;
    act(() => selectTextRange(passage, start, end));
    fireEvent.mouseUp(passage);
    await user.click(screen.getByRole('button', { name: /highlight selection/i }));

    await waitFor(() => {
      const stored = loadPersistedState(localStorage).activeSession;
      expect(stored?.highlights[question.id]).toEqual([
        { start, end, text: question.passage.slice(start, end) },
      ]);
    });
    expect(onPersist).toHaveBeenCalled();
    expect(localStorage.getItem(GAUNTLET_STORAGE_KEY)).not.toMatch(/<\/?(?:mark|span)\b/i);
  });
});
