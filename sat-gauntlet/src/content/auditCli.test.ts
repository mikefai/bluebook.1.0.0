import { describe, expect, it } from 'vitest';
import {
  parseAuditArgs,
  resolveAuditTargets,
  runAudit,
  runAuditCli,
} from '../../scripts/audit-content';
import { validExam } from '../test/fixtures';
import type {
  ChoiceLetter,
  Exam,
  ReadingWritingMultipleChoiceQuestion,
} from '../domain/types';

const letters: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];

function readingWritingQuestions(exam: Exam = validExam()): ReadingWritingMultipleChoiceQuestion[] {
  return exam.questions.filter((question): question is ReadingWritingMultipleChoiceQuestion =>
    question.section === 'reading-writing' && question.format === 'mc');
}

function rationalesFor(correctAnswer: ChoiceLetter): Partial<Record<ChoiceLetter, string>> {
  return Object.fromEntries(
    letters.filter((letter) => letter !== correctAnswer).map((letter) => [letter, `Rationale for ${letter}.`]),
  ) as Partial<Record<ChoiceLetter, string>>;
}

function runReadingWritingAudit(module1: unknown, module2: unknown) {
  return runAuditCli(['--exam', '11', '--section', 'reading-writing'], async (specifier) =>
    specifier.endsWith('readingWritingModule1.ts') ? module1 : module2);
}

describe('content audit CLI result semantics', () => {
  it.each([
    [['--all'], { all: true, writeReport: false }],
    [['--exam', '11'], { all: false, examId: 11, writeReport: false }],
    [['--all', '--write-report'], { all: true, writeReport: true }],
    [['--exam', '12', '--section', 'reading-writing'], {
      all: false,
      examId: 12,
      section: 'reading-writing',
      writeReport: false,
    }],
    [['--exam', '15', '--section', 'math', '--write-report'], {
      all: false,
      examId: 15,
      section: 'math',
      writeReport: true,
    }],
  ] as const)('parses supported CLI arguments %j', (argv, expected) => {
    expect(parseAuditArgs(argv)).toMatchObject(expected);
  });

  it.each([
    [['--exam', '10']],
    [['--exam', '11', '--section', 'verbal']],
    [['--section', 'math']],
    [['--all', '--exam', '11']],
    [['--exam', '15', '--exam', '11']],
  ] as const)('rejects invalid CLI arguments %j', (argv) => {
    expect(() => parseAuditArgs(argv)).toThrow();
  });

  it('resolves section mode to the two section files without importing the exam index', () => {
    expect(resolveAuditTargets(parseAuditArgs(['--exam', '11', '--section', 'reading-writing'])))
      .toEqual([
        'src/content/exams/11/readingWritingModule1.ts',
        'src/content/exams/11/readingWritingModule2.ts',
      ]);
    expect(resolveAuditTargets(parseAuditArgs(['--exam', '11', '--section', 'math'])))
      .toEqual([
        'src/content/exams/11/mathModule1.ts',
        'src/content/exams/11/mathModule2.ts',
      ]);
    expect(resolveAuditTargets(parseAuditArgs(['--exam', '11', '--section', 'math']))
      .every((target) => !target.endsWith('/index.ts'))).toBe(true);
  });

  it('resolves all-exam and single-exam modes through their index files', () => {
    expect(resolveAuditTargets(parseAuditArgs(['--all'])))
      .toEqual(['src/content/exams/index.ts']);
    expect(resolveAuditTargets(parseAuditArgs(['--exam', '11'])))
      .toEqual(['src/content/exams/11/index.ts']);
  });

  it('loads section module files directly through the CLI loader', async () => {
    const loaded: string[] = [];
    const result = await runAuditCli(
      ['--exam', '11', '--section', 'math'],
      async (specifier) => {
        loaded.push(specifier);
        return specifier.endsWith('mathModule1.ts')
          ? { EXAM_11_MATH_MODULE_1: [] }
          : { EXAM_11_MATH_MODULE_2: [] };
      },
    );

    expect(loaded).toEqual([
      '/src/content/exams/11/mathModule1.ts',
      '/src/content/exams/11/mathModule2.ts',
    ]);
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('0 questions');
  });

  it('returns a nonzero CLI status for an invalid loaded exam fixture', async () => {
    const exam = validExam();
    const invalidExam = {
      ...exam,
      questions: exam.questions.map((question, index) =>
        index === 0 ? { ...question, source: { kind: 'original', label: '' } } : question,
      ),
    };

    const result = await runAuditCli(
      ['--exam', '11', '--write-report'],
      async () => ({ EXAM_11: invalidExam }),
    );
    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('blocking content findings');
    expect(Object.values(result.reports).join('\n')).toContain('Original — missing label');
  });

  it('returns a nonzero exit status when an invalid exam fixture has blocking issues', () => {
    const exam = validExam();
    const invalidExam = {
      ...exam,
      questions: exam.questions.map((question, index) =>
        index === 0 ? { ...question, source: { kind: 'original', label: '' } } : question,
      ),
    };

    expect(runAudit([invalidExam as never]).exitCode).toBe(1);
  });

  it('reports an empty repository as zero loaded exams without claiming completion', () => {
    const result = runAudit([]);

    expect(result.exitCode).toBe(0);
    expect(result.output).toMatch(/0 (loaded )?exams?|loaded exams: 0/i);
    expect(result.output).not.toMatch(/all (five|5) exams passed|audit complete|completed successfully/i);
  });

  it('checks Reading and Writing domain coverage in each module when aggregate quotas remain valid', async () => {
    const questions = readingWritingQuestions();
    const module1 = questions.filter((question) => question.module === 1);
    const module2 = questions.filter((question) => question.module === 2);
    const moveOutOfModule1 = new Set(module1
      .filter((question) => question.domain === 'expression-of-ideas')
      .slice(0, 6)
      .map((question) => question.id));
    const moveIntoModule2 = new Set(module2
      .filter((question) => question.domain === 'craft-and-structure')
      .slice(0, 6)
      .map((question) => question.id));
    const rebalancedModule1 = module1.map((question) => moveOutOfModule1.has(question.id)
      ? { ...question, domain: 'craft-and-structure' as const }
      : question);
    const rebalancedModule2 = module2.map((question) => moveIntoModule2.has(question.id)
      ? { ...question, domain: 'expression-of-ideas' as const }
      : question);

    const result = await runReadingWritingAudit(
      { EXAM_11_RW_MODULE_1: rebalancedModule1 },
      { EXAM_11_RW_MODULE_2: rebalancedModule2 },
    );

    expect(result.issues.map((issue) => issue.code)).toContain('RW_MODULE_DOMAIN_COVERAGE');
  });

  it('rejects a repeated Reading and Writing passage even when the stems differ', async () => {
    const questions = readingWritingQuestions();
    const reused = questions.map((question, index) => index === 1
      ? { ...question, passage: questions[0]!.passage }
      : question);

    const result = await runReadingWritingAudit(
      { EXAM_11_RW_MODULE_1: reused.filter((question) => question.module === 1) },
      { EXAM_11_RW_MODULE_2: reused.filter((question) => question.module === 2) },
    );

    expect(result.issues.map((issue) => issue.code)).toContain('RW_PASSAGE_REUSE');
  });

  it('rejects a four-letter answer cycle in a section audit', async () => {
    const cycle = ['A', 'B', 'C', 'D', 'A', 'B', 'C', 'D'] as const;
    const questions = readingWritingQuestions().map((question, index) => index < cycle.length
      ? {
          ...question,
          correctAnswer: cycle[index]!,
          distractorRationales: rationalesFor(cycle[index]!),
        }
      : question);

    const result = await runReadingWritingAudit(
      { EXAM_11_RW_MODULE_1: questions.filter((question) => question.module === 1) },
      { EXAM_11_RW_MODULE_2: questions.filter((question) => question.module === 2) },
    );

    expect(result.issues.map((issue) => issue.code)).toContain('ANSWER_CYCLE');
  });

  it('enforces section-file ownership when all tagged questions are placed in module 1', async () => {
    const questions = readingWritingQuestions();
    const result = await runReadingWritingAudit(
      { EXAM_11_RW_MODULE_1: questions },
      { EXAM_11_RW_MODULE_2: [] },
    );

    expect(result.exitCode).toBe(1);
    expect(result.issues.map((issue) => issue.code)).toContain('SECTION_FILE_OWNERSHIP');
  });

  it('does not double-count a section array exported through named and default aliases', async () => {
    const questions = readingWritingQuestions();
    const module1 = questions.filter((question) => question.module === 1);
    const module2 = questions.filter((question) => question.module === 2);
    const result = await runReadingWritingAudit(
      { EXAM_11_RW_MODULE_1: module1, default: module1 },
      { EXAM_11_RW_MODULE_2: module2, default: module2 },
    );

    expect(result.exitCode).toBe(0);
    expect(result.output).toContain('54 questions');
  });

  it('fails clearly when a section file exposes distinct competing question arrays', async () => {
    const questions = readingWritingQuestions();
    const module1 = questions.filter((question) => question.module === 1);
    const module2 = questions.filter((question) => question.module === 2);
    const result = await runReadingWritingAudit(
      { EXAM_11_RW_MODULE_1: module1, default: [...module1] },
      { EXAM_11_RW_MODULE_2: module2 },
    );

    expect(result.exitCode).toBe(1);
    expect(result.output).toMatch(/ambiguous|competing distinct arrays/i);
  });

  it('keeps no-questionId Exam 11 quota findings out of the Exam 12 report', async () => {
    const exam11 = validExam(11);
    const exam12 = validExam(12);
    const shortExam11 = { ...exam11, questions: exam11.questions.slice(0, -1) };
    const result = await runAuditCli(['--all', '--write-report'], async () => ({
      EXAMS: [shortExam11, exam12],
    }));
    const report11 = result.reports['reports/content/exam-11.md']!;
    const report12 = result.reports['reports/content/exam-12.md']!;

    expect(report11).toContain('QUESTION_COUNT');
    expect(report12).not.toContain('QUESTION_COUNT');
  });

  it('assigns repeated-ID findings to both exams implicated by the collision', async () => {
    const exam11 = validExam(11);
    const exam12 = validExam(12);
    const sharedId = exam11.questions[0]!.id;
    const exam12WithRepeatedId = {
      ...exam12,
      questions: exam12.questions.map((question, index) => index === 0
        ? { ...question, id: sharedId }
        : question),
    };
    const result = await runAuditCli(['--all', '--write-report'], async () => ({
      EXAMS: [exam11, exam12WithRepeatedId],
    }));
    const report11 = result.reports['reports/content/exam-11.md']!;
    const report12 = result.reports['reports/content/exam-12.md']!;

    expect(report11).toContain('DUPLICATE_QUESTION_ID');
    expect(report11).toContain(sharedId);
    expect(report12).toContain('DUPLICATE_QUESTION_ID');
    expect(report12).toContain(sharedId);
  });
});
