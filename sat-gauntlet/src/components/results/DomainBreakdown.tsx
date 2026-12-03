import type { JSX } from 'react';
import type { AttemptResult, DomainId, Exam } from '../../domain/types';

const DOMAIN_ORDER: readonly DomainId[] = [
  'craft-and-structure',
  'information-and-ideas',
  'expression-of-ideas',
  'standard-english-conventions',
  'algebra',
  'advanced-math',
  'problem-solving-and-data-analysis',
  'geometry-and-trigonometry',
];

const DOMAIN_LABELS: Readonly<Record<DomainId, string>> = {
  'craft-and-structure': 'Craft and Structure',
  'information-and-ideas': 'Information and Ideas',
  'expression-of-ideas': 'Expression of Ideas',
  'standard-english-conventions': 'Standard English Conventions',
  algebra: 'Algebra',
  'advanced-math': 'Advanced Math',
  'problem-solving-and-data-analysis': 'Problem Solving and Data Analysis',
  'geometry-and-trigonometry': 'Geometry and Trigonometry',
};

interface BreakdownRow {
  readonly key: string;
  readonly label: string;
  readonly correct: number;
  readonly total: number;
  readonly percent: string;
}

function skillLabel(skill: string): string {
  return skill
    .split(/[-_\s]+/u)
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toLocaleUpperCase()}${part.slice(1)}`)
    .join(' ');
}

function percentageLabel(correct: number, total: number): string {
  if (total <= 0) return '0%';
  return `${((correct / total) * 100).toFixed(1).replace(/\.0$/u, '')}%`;
}

function AccuracyTable({ label, rows }: { readonly label: string; readonly rows: readonly BreakdownRow[] }): JSX.Element {
  return (
    <div className="results-table-wrap">
      <table className="results-accuracy-table" aria-label={label}>
        <thead>
          <tr>
            <th scope="col">{label === 'Domain accuracy' ? 'Domain' : 'Skill'}</th>
            <th scope="col">Correct</th>
            <th scope="col">Accuracy</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.label}</th>
              <td>{row.correct} / {row.total}</td>
              <td>
                <span>{row.percent}</span>
                <progress
                  className="results-accuracy-progress"
                  value={row.correct}
                  max={Math.max(1, row.total)}
                  aria-label={`${row.label}: ${row.correct} of ${row.total} correct`}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface DomainBreakdownProps {
  readonly exam: Exam;
  readonly result: AttemptResult;
}

export function DomainBreakdown({ exam, result }: DomainBreakdownProps): JSX.Element {
  const domainRows = DOMAIN_ORDER.flatMap((domain) => {
    const questions = exam.questions.filter((question) => question.domain === domain);
    if (questions.length === 0) return [];
    const summary = result.domainAccuracy[domain];
    const correct = summary?.correct ?? 0;
    return [{
      key: domain,
      label: DOMAIN_LABELS[domain],
      correct,
      total: questions.length,
      percent: percentageLabel(correct, questions.length),
    }];
  });

  const skills = [...new Set(exam.questions.map((question) => question.skill))].sort((left, right) =>
    left.localeCompare(right),
  );
  const skillRows = skills.map((skill) => {
    const questions = exam.questions.filter((question) => question.skill === skill);
    const summary = result.skillAccuracy[skill];
    const correct = summary?.correct ?? 0;
    return {
      key: skill,
      label: skillLabel(skill),
      correct,
      total: questions.length,
      percent: percentageLabel(correct, questions.length),
    };
  });

  return (
    <section className="results-panel domain-breakdown" aria-labelledby="domain-breakdown-heading">
      <div className="results-panel-heading">
        <p className="section-eyebrow">Accuracy</p>
        <h2 id="domain-breakdown-heading">Domain and skill breakdown</h2>
        <p>Counts use the questions in this completed exam. Every represented domain and skill is listed.</p>
      </div>
      <AccuracyTable label="Domain accuracy" rows={domainRows} />
      <h3 className="results-subheading">Skills</h3>
      <AccuracyTable label="Skill accuracy" rows={skillRows} />
    </section>
  );
}
