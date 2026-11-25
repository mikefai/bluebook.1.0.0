import type { JSX } from 'react';

interface SprInputProps {
  readonly questionId: string;
  readonly value: string | undefined;
  readonly onChange: (value: string) => void;
}

export function SprInput({ questionId, value, onChange }: SprInputProps): JSX.Element {
  const inputId = `spr-response-${questionId}`;

  return (
    <div className="spr-input-wrap">
      <label htmlFor={inputId}>Student response</label>
      <input
        id={inputId}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value ?? ''}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <p className="spr-input-hint">Enter an integer, decimal, or fraction.</p>
    </div>
  );
}
