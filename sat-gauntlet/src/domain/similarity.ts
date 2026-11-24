import type { Question } from './types';

export const DEFAULT_SIMILARITY_THRESHOLD = 0.78;

export interface SimilarityFinding {
  readonly questionIdA: string;
  readonly questionIdB: string;
  readonly similarity: number;
  readonly severity: 'blocking';
  readonly message: string;
}

const SAT_STEM_BOILERPLATE: readonly RegExp[] = [
  /\bwhich choice (?:most logically completes|best completes) the text(?: with the most logical and precise word or phrase)?\b/g,
  /\bwhich choice completes the text with the most logical and precise word or phrase\b/g,
  /\bwhich choice best supports the (?:claim|conclusion|answer to the previous question)\b/g,
  /\bwhich choice best states the main idea of the text\b/g,
  /\bwhich choice best describes (?:the )?(?:function|purpose|structure|organization)\b/g,
  /\bwhich choice most effectively uses relevant information from the notes to accomplish the goal\b/g,
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Normalize user-facing text before both exact-content and trigram comparison. */
export function normalizeSimilarityText(value: string): string {
  let normalized = value
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('en-US')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/gu, ' ');

  for (const boilerplate of SAT_STEM_BOILERPLATE) {
    normalized = normalized.replace(boilerplate, ' ').replace(/\s+/gu, ' ').trim();
  }

  return normalized;
}

/** Extract normalized passage-and-stem text without trusting runtime input shape. */
export function normalizedQuestionContent(question: unknown): string {
  if (!isRecord(question)) return '';

  const parts: string[] = [];
  if (question.section === 'reading-writing' && typeof question.passage === 'string') {
    parts.push(question.passage);
  }
  if (typeof question.stem === 'string') parts.push(question.stem);
  return normalizeSimilarityText(parts.join(' '));
}

function tokenTrigrams(normalized: string): Set<string> {
  const tokens = normalized ? normalized.split(' ') : [];
  const trigrams = new Set<string>();
  for (let index = 0; index + 2 < tokens.length; index += 1) {
    trigrams.add(`${tokens[index]}\u0001${tokens[index + 1]}\u0001${tokens[index + 2]}`);
  }
  return trigrams;
}

function jaccardFromNormalized(a: string, b: string): number {
  if (a === b && a.length > 0) return 1;

  return jaccardFromTrigrams(tokenTrigrams(a), tokenTrigrams(b));
}

function jaccardFromTrigrams(left: ReadonlySet<string>, right: ReadonlySet<string>): number {
  const unionSize = left.size + right.size;
  if (unionSize === 0) return 0;

  const [smaller, larger] = left.size <= right.size ? [left, right] : [right, left];
  let intersectionSize = 0;
  for (const trigram of smaller) {
    if (larger.has(trigram)) intersectionSize += 1;
  }
  return intersectionSize / (unionSize - intersectionSize);
}

/** Return token-trigram Jaccard similarity after the content normalization rules. */
export function tokenTrigramJaccard(a: string, b: string): number {
  return jaccardFromNormalized(normalizeSimilarityText(a), normalizeSimilarityText(b));
}

/** Find blocking cross-item similarities at or above the inclusive threshold. */
export function findNearDuplicates(
  questions: readonly Question[],
  threshold = DEFAULT_SIMILARITY_THRESHOLD,
): SimilarityFinding[] {
  if (!Array.isArray(questions) || !Number.isFinite(threshold)) return [];

  const prepared = questions.map((question, index) => {
    const record = isRecord(question) ? question : {};
    const id = typeof record.id === 'string' && record.id.trim() ? record.id : `question-${index + 1}`;
    const content = normalizedQuestionContent(question);
    return { id, content, trigrams: tokenTrigrams(content) };
  });

  const findings: SimilarityFinding[] = [];
  for (let leftIndex = 0; leftIndex < prepared.length; leftIndex += 1) {
    const left = prepared[leftIndex]!;
    if (!left.content) continue;

    for (let rightIndex = leftIndex + 1; rightIndex < prepared.length; rightIndex += 1) {
      const right = prepared[rightIndex]!;
      if (!right.content) continue;

      const similarity = left.content === right.content
        ? 1
        : jaccardFromTrigrams(left.trigrams, right.trigrams);
      if (similarity >= threshold) {
        findings.push({
          questionIdA: left.id,
          questionIdB: right.id,
          similarity,
          severity: 'blocking',
          message: `Questions ${left.id} and ${right.id} have token-trigram similarity ${similarity.toFixed(4)} (threshold ${threshold}).`,
        });
      }
    }
  }

  return findings;
}
