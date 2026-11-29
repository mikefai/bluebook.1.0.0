import { EXAM_BLUEPRINT, EXAM_IDS } from '../src/domain/blueprint';
import { normalizedMathTemplate, validateExam, validateExamSet, validateQuestion } from '../src/domain/validation';
import {
  DEFAULT_SIMILARITY_THRESHOLD,
  findNearDuplicates,
  findSimilarTextPairs,
  normalizeSimilarityText,
} from '../src/domain/similarity';
import type { Exam, ExamId, Question, SectionId } from '../src/domain/types';
import type { ValidationIssue } from '../src/domain/validation';
import { createReviewReport } from '../src/content/reviewReport';
import { MATH_VALIDATORS, verifyMathQuestion } from '../src/content/math/validatorRegistry';

export interface AuditOptions {
  readonly all: boolean;
  readonly examId?: ExamId;
  readonly section?: SectionId;
  readonly writeReport: boolean;
}

export interface AuditRunResult {
  readonly exitCode: number;
  readonly output: string;
  readonly issues: readonly ValidationIssue[];
}

export interface AuditCliResult extends AuditRunResult {
  readonly reports: Readonly<Record<string, string>>;
}

export type AuditModuleLoader = (specifier: string) => Promise<unknown>;

function isSection(value: string): value is SectionId {
  return value === 'reading-writing' || value === 'math';
}

/** Parse supported CLI flags without loading content modules or touching the filesystem. */
export function parseAuditArgs(argv: readonly string[]): AuditOptions {
  if (!Array.isArray(argv)) throw new TypeError('Audit arguments must be an array of strings.');
  const seen = new Set<string>();
  let all = false;
  let examId: ExamId | undefined;
  let section: SectionId | undefined;
  let writeReport = false;

  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index]!;
    if (seen.has(flag)) throw new Error(`Duplicate audit option: ${flag}`);
    seen.add(flag);
    if (flag === '--all') {
      all = true;
      continue;
    }
    if (flag === '--write-report') {
      writeReport = true;
      continue;
    }
    if (flag === '--exam') {
      const rawId = argv[index + 1];
      if (!rawId || !/^\d+$/u.test(rawId)) throw new Error('--exam requires an exam ID from 11 through 15.');
      const parsed = Number(rawId);
      if (!EXAM_IDS.some((candidate) => candidate === parsed)) {
        throw new Error(`Unknown exam ID ${rawId}; expected 11, 12, 13, 14, or 15.`);
      }
      examId = parsed as ExamId;
      index += 1;
      continue;
    }
    if (flag === '--section') {
      const rawSection = argv[index + 1];
      if (!rawSection || !isSection(rawSection)) {
        throw new Error('--section requires reading-writing or math.');
      }
      section = rawSection;
      index += 1;
      continue;
    }
    throw new Error(`Unknown audit option: ${flag}`);
  }

  if (all && (examId !== undefined || section !== undefined)) {
    throw new Error('--all cannot be combined with --exam or --section.');
  }
  if (section !== undefined && examId === undefined) {
    throw new Error('--section requires --exam ID.');
  }
  if (examId === undefined && section === undefined) all = true;
  return Object.freeze({ all, ...(examId !== undefined ? { examId } : {}), ...(section ? { section } : {}), writeReport });
}

/** Return app-relative module paths. Section mode deliberately bypasses exam index modules. */
export function resolveAuditTargets(options: AuditOptions): readonly string[] {
  if (options.section) {
    if (options.examId === undefined) throw new Error('--section requires --exam ID.');
    const prefix = `src/content/exams/${options.examId}/`;
    const names = options.section === 'reading-writing'
      ? ['readingWritingModule1.ts', 'readingWritingModule2.ts']
      : ['mathModule1.ts', 'mathModule2.ts'];
    return Object.freeze(names.map((name) => `${prefix}${name}`));
  }
  if (options.examId !== undefined) return Object.freeze([`src/content/exams/${options.examId}/index.ts`]);
  if (options.all) return Object.freeze(['src/content/exams/index.ts']);
  throw new Error('Audit target must select --all, --exam ID, or --exam ID --section SECTION.');
}

function stableIssues(issues: readonly ValidationIssue[]): ValidationIssue[] {
  const unique = new Map<string, ValidationIssue>();
  for (const issue of issues) {
    const key = issueKey(issue);
    if (!unique.has(key)) unique.set(key, issue);
  }
  return [...unique.values()].sort((left, right) => {
    const a = `${left.questionId ?? ''}\0${left.code}\0${left.message}`;
    const b = `${right.questionId ?? ''}\0${right.code}\0${right.message}`;
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

function issueKey(issue: ValidationIssue): string {
  return `${issue.code}\0${issue.questionId ?? ''}\0${issue.message}`;
}

function crossExamIssueOwners(
  exams: readonly Exam[],
  fullAuditIssues: readonly ValidationIssue[],
): Map<string, Set<ExamId>> {
  const fullAuditKeys = new Set(fullAuditIssues.map(issueKey));
  const ownersByIssue = new Map<string, Set<ExamId>>();

  // Re-run the shared validator for each structural exam pair. This preserves the actual
  // participants for cross-exam findings without inferring ownership from IDs in prose.
  for (let leftIndex = 0; leftIndex < exams.length; leftIndex += 1) {
    const left = exams[leftIndex]!;
    for (let rightIndex = leftIndex + 1; rightIndex < exams.length; rightIndex += 1) {
      const right = exams[rightIndex]!;
      for (const issue of validateExamSet([left, right]).issues) {
        const key = issueKey(issue);
        if (!fullAuditKeys.has(key)) continue;
        const owners = ownersByIssue.get(key) ?? new Set<ExamId>();
        owners.add(left.id);
        owners.add(right.id);
        ownersByIssue.set(key, owners);
      }
    }
  }

  return ownersByIssue;
}

/** Audit an already-loaded exam list. This is also the CLI's deterministic result/exit policy. */
export function runAudit(exams: readonly Exam[]): AuditRunResult {
  if (exams.length === 0) {
    return {
      exitCode: 0,
      output: 'Loaded exams: 0\nNo exam content has been authored yet; audit completion is pending.',
      issues: [],
    };
  }

  const issues: ValidationIssue[] = [...validateExamSet(exams).issues];
  for (const exam of exams) {
    for (const question of exam.questions) {
      if (question.section === 'math') issues.push(...verifyMathQuestion(question, MATH_VALIDATORS));
    }
  }
  const sorted = stableIssues(issues);
  const blockingCount = sorted.filter((issue) => issue.severity === 'blocking').length;
  const status = blockingCount === 0 ? 'All loaded exams pass the blocking content audit.' : `${blockingCount} blocking content findings.`;
  return {
    exitCode: blockingCount === 0 ? 0 : 1,
    output: `Loaded exams: ${exams.length}\n${status}`,
    issues: sorted,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isExam(value: unknown, expectedId?: ExamId): value is Exam {
  return isRecord(value) && typeof value.id === 'number' && EXAM_IDS.includes(value.id as ExamId) &&
    (expectedId === undefined || value.id === expectedId) && Array.isArray(value.questions);
}

function collectExams(moduleValue: unknown, options: AuditOptions): readonly Exam[] {
  if (!isRecord(moduleValue)) throw new TypeError('Exam module did not export an object.');
  if (options.all) {
    const exams = moduleValue.EXAMS ?? moduleValue.default;
    if (!Array.isArray(exams)) throw new TypeError('Exam bank module must export an EXAMS array.');
    if (!exams.every((exam) => isExam(exam))) throw new TypeError('Exam bank contains a malformed exam.');
    return exams;
  }
  const exam = Object.values(moduleValue).find((value) => isExam(value, options.examId));
  if (!exam) throw new TypeError(`Exam ${options.examId} module did not export its exam object.`);
  return [exam];
}

interface SectionQuestionCollection {
  readonly questions: readonly Question[];
  readonly issues: readonly ValidationIssue[];
}

function collectSectionQuestions(
  moduleValues: readonly unknown[],
  examId: ExamId,
  section: SectionId,
): SectionQuestionCollection {
  const questions: Question[] = [];
  const issues: ValidationIssue[] = [];
  for (let moduleIndex = 0; moduleIndex < moduleValues.length; moduleIndex += 1) {
    const moduleValue = moduleValues[moduleIndex];
    if (!isRecord(moduleValue)) throw new TypeError('Section module did not export an object.');
    const arrays = [...new Set(Object.values(moduleValue).filter(Array.isArray) as unknown[][])];
    if (arrays.length > 1) {
      throw new TypeError('Ambiguous section exports: module has multiple distinct question arrays.');
    }
    const expectedModule = (moduleIndex + 1) as 1 | 2;
    for (const question of arrays[0] ?? []) {
      if (!isRecord(question) || question.examId !== examId || question.section !== section) {
        throw new TypeError(`Section module contains a malformed or misplaced question for Exam ${examId}.`);
      }
      if (question.module !== expectedModule) {
        issues.push({
          code: 'SECTION_FILE_OWNERSHIP',
          severity: 'blocking',
          ...(typeof question.id === 'string' ? { questionId: question.id } : {}),
          message: `Question ${String(question.id)} is tagged for module ${String(question.module)} but is exported by module ${expectedModule}'s section file.`,
        });
      }
      questions.push(question as unknown as Question);
    }
  }
  return { questions, issues };
}

function sectionAudit(
  questions: readonly Question[],
  examId: ExamId,
  section: SectionId,
  sectionIssues: readonly ValidationIssue[] = [],
): AuditRunResult {
  const issues: ValidationIssue[] = [...sectionIssues];
  const makeIssue = (code: string, message: string, questionId?: string): ValidationIssue => ({
    code,
    severity: 'blocking',
    ...(questionId ? { questionId } : {}),
    message,
  });
  if (questions.length === 0) issues.push(makeIssue('EMPTY_SECTION', `Exam ${examId} ${section} content is empty.`));
  for (const question of questions) {
    issues.push(...validateQuestion(question));
    if (section === 'math') issues.push(...verifyMathQuestion(question, MATH_VALIDATORS));
  }
  const ids = new Set<string>();
  for (const question of questions) {
    if (ids.has(question.id)) issues.push(makeIssue('DUPLICATE_QUESTION_ID', `Question ID ${question.id} is repeated.`, question.id));
    ids.add(question.id);
  }
  for (const finding of findNearDuplicates(questions)) {
    issues.push(makeIssue('SIMILARITY_THRESHOLD', finding.message, finding.questionIdA));
  }

  const expectedTotal = section === 'reading-writing' ? EXAM_BLUEPRINT.readingWriting.total : EXAM_BLUEPRINT.math.total;
  if (questions.length !== expectedTotal) {
    issues.push(makeIssue('SECTION_COUNT', `${section} requires ${expectedTotal} questions; found ${questions.length}.`));
  }
  const byModule = [1, 2].map((module) => questions.filter((question) => question.module === module).length);
  const expectedModule = section === 'reading-writing' ? 27 : 22;
  if (byModule.some((count) => count !== expectedModule)) {
    issues.push(makeIssue('MODULE_COUNT', `${section} requires ${expectedModule} questions in each module; found ${byModule.join('/')}.`));
  }
  const domainQuotas = section === 'reading-writing' ? EXAM_BLUEPRINT.readingWriting.domains : EXAM_BLUEPRINT.math.domains;
  for (const [domain, expected] of Object.entries(domainQuotas)) {
    const actual = questions.filter((question) => question.domain === domain).length;
    if (actual !== expected) issues.push(makeIssue('DOMAIN_QUOTA', `${domain} requires ${expected} questions; found ${actual}.`));
  }
  for (const module of [1, 2] as const) {
    if (section === 'reading-writing') {
      const presentDomains = new Set(questions
        .filter((question) => question.module === module)
        .map((question) => question.domain));
      const missingDomains = Object.keys(domainQuotas).filter((domain) =>
        !presentDomains.has(domain as Question['domain']));
      if (missingDomains.length > 0) {
        issues.push(makeIssue('RW_MODULE_DOMAIN_COVERAGE', `reading-writing module ${module} is missing domain coverage for: ${missingDomains.join(', ')}.`));
      }
    }
  }

  const mcKeys = questions
    .filter((question) => question.format === 'mc')
    .map((question) => ({ key: question.correctAnswer, id: question.id }));
  for (let index = 0; index + 7 < mcKeys.length; index += 1) {
    if ([0, 1, 2, 3].every((offset) => mcKeys[index + offset]!.key === mcKeys[index + 4 + offset]!.key)) {
      issues.push(makeIssue('ANSWER_CYCLE', 'An answer-letter sequence repeats as a four-letter cycle.', mcKeys[index]!.id));
      break;
    }
  }
  for (let index = 0; index < mcKeys.length; index += 1) {
    let streakEnd = index + 1;
    while (streakEnd < mcKeys.length && mcKeys[streakEnd]!.key === mcKeys[index]!.key) streakEnd += 1;
    if (streakEnd - index > 2) {
      issues.push(makeIssue('ANSWER_STREAK', `Answer key ${mcKeys[index]!.key} appears ${streakEnd - index} times consecutively.`, mcKeys[index]!.id));
      index = streakEnd - 1;
    }
  }

  if (section === 'reading-writing') {
    const passages = new Map<string, string>();
    const passageTexts: { id: string; text: string }[] = [];
    for (const question of questions) {
      if (question.section !== 'reading-writing' || typeof question.passage !== 'string') continue;
      const normalized = normalizeSimilarityText(question.passage);
      const previous = normalized ? passages.get(normalized) : undefined;
      if (previous) {
        issues.push(makeIssue('RW_PASSAGE_REUSE', `Question ${question.id} reuses a normalized passage from ${previous}.`, question.id));
      } else if (normalized) {
        passages.set(normalized, question.id);
      }
      if (normalized) passageTexts.push({ id: question.id, text: question.passage });
    }
    for (const pair of findSimilarTextPairs(passageTexts, DEFAULT_SIMILARITY_THRESHOLD)) {
      if (!pair.exact) {
        issues.push(makeIssue(
          'RW_PASSAGE_SIMILARITY',
          `Passages for ${pair.idA} and ${pair.idB} have trigram similarity ${pair.similarity.toFixed(4)} (threshold ${DEFAULT_SIMILARITY_THRESHOLD}).`,
          pair.idB,
        ));
      }
    }
  } else {
    const templates = new Map<string, string>();
    for (const question of questions) {
      const template = normalizedMathTemplate(question.stem);
      if (!template) continue;
      const previous = templates.get(template);
      if (previous) {
        issues.push(makeIssue('MATH_TEMPLATE_REUSE', `Question ${question.id} reuses a number-normalized Math stem template from ${previous}.`, question.id));
      } else {
        templates.set(template, question.id);
      }
    }
  }

  if (section === 'math') {
    const mcCount = questions.filter((question) => question.format === 'mc').length;
    const sprCount = questions.filter((question) => question.format === 'spr').length;
    if (mcCount !== EXAM_BLUEPRINT.math.formats.multipleChoice || sprCount !== EXAM_BLUEPRINT.math.formats.spr) {
      issues.push(makeIssue('FORMAT_QUOTA', `Math requires 33 MC and 11 SPR items; found ${mcCount} and ${sprCount}.`));
    }
    for (const module of [1, 2] as const) {
      const moduleQuestions = questions.filter((question) => question.module === module);
      const expected = EXAM_BLUEPRINT.math.moduleFormats[module];
      const moduleMcCount = moduleQuestions.filter((question) => question.format === 'mc').length;
      const moduleSprCount = moduleQuestions.filter((question) => question.format === 'spr').length;
      if (moduleMcCount !== expected.multipleChoice || moduleSprCount !== expected.spr) {
        issues.push(makeIssue('FORMAT_QUOTA', `Math module ${module} requires ${expected.multipleChoice} MC and ${expected.spr} SPR items; found ${moduleMcCount} and ${moduleSprCount}.`));
      }
    }
    const contextual = questions.filter((question) => question.section === 'math' && question.isContextual).length;
    if (contextual !== EXAM_BLUEPRINT.math.contextual) issues.push(makeIssue('CONTEXTUAL_QUOTA', `Math requires 14 contextual items; found ${contextual}.`));
    const veryHard = questions.filter((question) => question.difficulty === 'very-hard').length;
    if (veryHard < 18) issues.push(makeIssue('VERY_HARD_QUOTA', `Math requires at least 18 very-hard items; found ${veryHard}.`));
  } else {
    const subjectQuotas = {
      science: 14,
      'history-social-studies': 14,
      humanities: 13,
      literature: 13,
    } as const;
    for (const [subject, expected] of Object.entries(subjectQuotas)) {
      const actual = questions.filter((question) => question.section === 'reading-writing' && question.subject === subject).length;
      if (actual !== expected) issues.push(makeIssue('SUBJECT_QUOTA', `${subject} requires ${expected} questions; found ${actual}.`));
    }
    const veryHard = questions.filter((question) => question.difficulty === 'very-hard').length;
    if (veryHard < 22) issues.push(makeIssue('VERY_HARD_QUOTA', `Reading and Writing requires at least 22 very-hard items; found ${veryHard}.`));
  }

  const sorted = stableIssues(issues);
  const blockingCount = sorted.filter((issue) => issue.severity === 'blocking').length;
  return {
    exitCode: blockingCount === 0 ? 0 : 1,
    output: `Loaded Exam ${examId} ${section} section: ${questions.length} questions\n${blockingCount === 0 ? 'No blocking content findings.' : `${blockingCount} blocking content findings.`}`,
    issues: sorted,
  };
}

function reportFileName(options: AuditOptions): string | undefined {
  if (options.section && options.examId !== undefined) return `reports/content/exam-${options.examId}-${options.section}.md`;
  if (options.examId !== undefined) return `reports/content/exam-${options.examId}.md`;
  return undefined;
}

/** Load CLI targets through the supplied module loader; section files are loaded directly. */
export async function runAuditCli(argv: readonly string[], loadModule: AuditModuleLoader): Promise<AuditCliResult> {
  let options: AuditOptions;
  try {
    options = parseAuditArgs(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { exitCode: 2, output: `Invalid audit arguments: ${message}`, issues: [], reports: {} };
  }

  const targets = resolveAuditTargets(options);
  let modules: unknown[];
  try {
    modules = await Promise.all(targets.map((target) => loadModule(`/${target}`)));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { exitCode: 1, output: `Unable to load audit content: ${message}`, issues: [], reports: {} };
  }

  if (options.section && options.examId !== undefined) {
    let collection: SectionQuestionCollection;
    try {
      collection = collectSectionQuestions(modules, options.examId, options.section);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { exitCode: 1, output: `Unable to load audit content: ${message}`, issues: [], reports: {} };
    }
    const result = sectionAudit(collection.questions, options.examId, options.section, collection.issues);
    const reports = options.writeReport
      ? { [reportFileName(options)!]: createReviewReport({ id: options.examId, title: `Exam ${options.examId} ${options.section}`, questions: collection.questions }, result.issues) }
      : {};
    return { ...result, reports };
  }

  let exams: readonly Exam[];
  try {
    exams = collectExams(modules[0], options);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { exitCode: 1, output: `Unable to load audit content: ${message}`, issues: [], reports: {} };
  }
  const result = runAudit(exams);
  const reports: Record<string, string> = {};
  if (options.writeReport && exams.length > 0) {
    const localIssues = new Map<ExamId, ValidationIssue[]>();
    const localIssueOwners = new Map<string, Set<ExamId>>();
    for (const exam of exams) {
      const issues = [...validateExam(exam).issues];
      for (const question of exam.questions) {
        if (question.section === 'math') issues.push(...verifyMathQuestion(question, MATH_VALIDATORS));
      }
      localIssues.set(exam.id, issues);
      for (const issue of issues) {
        const key = issueKey(issue);
        const owners = localIssueOwners.get(key) ?? new Set<ExamId>();
        owners.add(exam.id);
        localIssueOwners.set(key, owners);
      }
    }
    const crossIssueOwners = crossExamIssueOwners(exams, result.issues);
    for (const exam of exams) {
      const examIssues = [...(localIssues.get(exam.id) ?? [])];
      for (const issue of result.issues) {
        const localOwners = localIssueOwners.get(issueKey(issue));
        if (localOwners) {
          if (localOwners.has(exam.id)) examIssues.push(issue);
          continue;
        }

        const implicatedExams = crossIssueOwners.get(issueKey(issue));
        if (implicatedExams?.has(exam.id)) {
          examIssues.push(issue);
        } else if (!implicatedExams && !issue.questionId) {
          // No-questionId quota findings are attached by validateExam above;
          // only truly set-wide findings are shared across the reports.
          examIssues.push(issue);
        }
      }
      const file = options.all ? `reports/content/exam-${exam.id}.md` : reportFileName(options)!;
      reports[file] = createReviewReport(exam, stableIssues(examIssues));
    }
  } else if (options.writeReport && exams.length === 0) {
    reports['reports/content/full-audit.md'] = '# Content audit\n\nLoaded exams: 0\nNo exam content has been authored yet; audit completion is pending.\n';
  }
  return { ...result, reports };
}
