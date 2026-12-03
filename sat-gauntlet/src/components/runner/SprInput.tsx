import type { JSX } from 'react';

interface SprInputProps {
  readonly questionId: string;
  readonly value: string | undefined;
  readonly onChange: (value: string) => void;
  readonly disabled?: boolean;
}

export function SprInput({ questionId, value, onChange, disabled = false }: SprInputProps): JSX.Element {
  const inputId = `spr-response-${questionId}`;

  return (
    <div className="spr-input-wrap">
      <label htmlFor={inputId}>Student response</label>
      <input
        id={inputId}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        disabled={disabled}
        value={value ?? ''}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <p className="spr-input-hint">Enter an integer, decimal, or fraction.</p>
    </div>
  );
}
