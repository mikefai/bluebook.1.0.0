import type { JSX } from 'react';

interface NotesPanelProps {
  readonly questionId: string;
  readonly note: string;
  readonly onChange: (note: string) => void;
  readonly disabled?: boolean;
}

export function NotesPanel({ questionId, note, onChange, disabled = false }: NotesPanelProps): JSX.Element {
  const controlId = `notes-for-${questionId}`;
  return (
    <div className="notes-panel">
      <label htmlFor={controlId}>Notes for {questionId}</label>
      <textarea
        id={controlId}
        value={note}
        rows={3}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </div>
  );
}
