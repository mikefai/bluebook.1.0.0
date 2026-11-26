import { useEffect, useRef, useState, type KeyboardEvent, type JSX } from 'react';
import type { ChoiceLetter } from '../../domain/types';

const LETTERS: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];

interface ChoiceListProps {
  readonly choices: Readonly<Record<ChoiceLetter, string>>;
  readonly selected: string | undefined;
  readonly eliminated: readonly ChoiceLetter[];
  readonly onSelect: (answer: ChoiceLetter) => void;
  readonly onToggleEliminated: (letter: ChoiceLetter) => void;
  readonly disabled?: boolean;
}

export function ChoiceList({
  choices,
  selected,
  eliminated,
  onSelect,
  onToggleEliminated,
  disabled = false,
}: ChoiceListProps): JSX.Element {
  const groupRef = useRef<HTMLDivElement>(null);
  const choiceRefs = useRef(new Map<ChoiceLetter, HTMLButtonElement>());
  const [focusedChoice, setFocusedChoice] = useState<ChoiceLetter>(
    LETTERS.includes(selected as ChoiceLetter) ? selected as ChoiceLetter : 'A',
  );

  useEffect(() => {
    if (LETTERS.includes(selected as ChoiceLetter)) setFocusedChoice(selected as ChoiceLetter);
  }, [selected]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (disabled) return;
    const target = event.target as HTMLElement;
    const isGroup = target === groupRef.current;
    const isRadio = target.matches('[role="radio"][data-choice]');
    if (!isGroup && !isRadio) return;
    const targetChoice = isRadio ? target.dataset.choice as ChoiceLetter : undefined;
    const activeChoice = targetChoice ?? focusedChoice;

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      onSelect(activeChoice);
      return;
    }

    const currentIndex = LETTERS.indexOf(activeChoice);
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % LETTERS.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (currentIndex + LETTERS.length - 1) % LETTERS.length;
    if (nextIndex === null) return;

    event.preventDefault();
    const nextChoice = LETTERS[nextIndex]!;
    setFocusedChoice(nextChoice);
    choiceRefs.current.get(nextChoice)?.focus();
    onSelect(nextChoice);
  };

  return (
    <div
      ref={groupRef}
      className="choice-list"
      role="radiogroup"
      aria-label="Answer choices"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
    >
      {LETTERS.map((letter) => {
        const isSelected = selected === letter;
        const isEliminated = eliminated.includes(letter);
        return (
          <div className={`choice-row${isEliminated ? ' is-eliminated' : ''}`} key={letter}>
            <button
              ref={(button) => {
                if (button) choiceRefs.current.set(letter, button);
                else choiceRefs.current.delete(letter);
              }}
              className="choice-option"
              type="button"
              role="radio"
              aria-label={`Option ${letter}: ${choices[letter]}`}
              aria-checked={isSelected}
              data-choice={letter}
              tabIndex={focusedChoice === letter ? 0 : -1}
              disabled={disabled}
              onFocus={() => setFocusedChoice(letter)}
              onClick={() => {
                setFocusedChoice(letter);
                onSelect(letter);
              }}
            >
              <span className="choice-letter" aria-hidden="true">{letter}</span>
              <span className="choice-copy">{choices[letter]}</span>
            </button>
            <button
              className="choice-eliminate"
              type="button"
              aria-label={`Eliminate option ${letter}`}
              aria-pressed={isEliminated}
              disabled={disabled}
              onClick={() => onToggleEliminated(letter)}
            >
              <span aria-hidden="true">×</span>
              <span>{isEliminated ? 'Restore' : 'Eliminate'}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
