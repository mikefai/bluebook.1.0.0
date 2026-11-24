import type { JSX } from 'react';

export function App(): JSX.Element {
  return (
    <main className="app-shell">
      <header className="app-header">
        <p className="eyebrow">Unofficial advanced practice</p>
        <h1>SAT Gauntlet 11–15</h1>
        <p className="app-intro">
          Five challenging practice exams for focused SAT preparation.
        </p>
      </header>
    </main>
  );
}
