import type { Exam, Question } from '../domain/types';
import type { ValidationIssue } from '../domain/validation';

function cell(value: unknown): string {
  const text = typeof value === 'string' ? value : value === undefined || value === null ? '—' : String(value);
  return text.replace(/\|/gu, '\\|').replace(/[\r\n]+/gu, '<br>').trim();
}

function answerLabel(question: Question): string {
  if (question.format === 'mc') return cell(question.correctAnswer);
  return Array.isArray(question.acceptedAnswers)
    ? question.acceptedAnswers.map(cell).join(', ')
    : 'Missing accepted answers';
}

function sourceStatus(question: Question): string {
  const source = question.source as unknown;
  if (typeof source !== 'object' || source === null || Array.isArray(source)) return 'Missing or invalid source metadata';
  const metadata = source as Record<string, unknown>;
  if (metadata.kind === 'original') {
    const label = typeof metadata.label === 'string' && metadata.label.trim()
      ? cell(metadata.label)
      : 'missing label';
    return `Original — ${label}`;
  }
  if (metadata.kind === 'public-domain') {
    return `Public domain — ${cell(metadata.title)} by ${cell(metadata.author)} (${cell(metadata.publicationYear)}) — ${cell(metadata.url)}`;
  }
  return 'Unknown source kind';
}

function itemRow(question: Question): string {
  const evidence = Array.isArray(question.difficultyEvidence)
    ? question.difficultyEvidence.map(cell).join('<br>')
    : 'Missing difficulty evidence';
  const solver = question.section === 'math' ? question.validatorId : '—';
  return `| ${cell(question.id)} | ${question.section} | ${question.module} | ${question.domain} | ${cell(question.skill)} | ${question.difficulty}: ${evidence} | ${cell(answerLabel(question))} | ${cell(sourceStatus(question))} | ${cell(solver)} |`;
}

/** Render a stable item-by-item Markdown report suitable for review and source control. */
export function createReviewReport(exam: Exam, issues: readonly ValidationIssue[] = []): string {
  const sortedIssues = [...issues].sort((left, right) => {
    const a = `${left.questionId ?? ''}\0${left.code}\0${left.message}`;
    const b = `${right.questionId ?? ''}\0${right.code}\0${right.message}`;
    return a < b ? -1 : a > b ? 1 : 0;
  });
  const lines = [
    `# ${exam.title} content review`,
    '',
    `- Exam ID: ${exam.id}`,
    `- Loaded questions: ${exam.questions.length}`,
    `- Blocking findings: ${sortedIssues.filter((issue) => issue.severity === 'blocking').length}`,
    '',
    '| ID | Section | Module | Domain | Skill | Difficulty evidence | Stored answer | Source status | Independent validator |',
    '|---|---|---:|---|---|---|---|---|---|',
    ...exam.questions.map(itemRow),
    '',
    '## Findings',
    '',
  ];

  if (sortedIssues.length === 0) {
    lines.push('No findings.');
  } else {
    lines.push('| Severity | Code | Question ID | Message |', '|---|---|---|---|');
    for (const issue of sortedIssues) {
      lines.push(`| ${issue.severity} | ${cell(issue.code)} | ${cell(issue.questionId ?? '—')} | ${cell(issue.message)} |`);
    }
  }
  return `${lines.join('\n')}\n`;
}
