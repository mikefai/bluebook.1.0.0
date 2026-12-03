import { describe, expect, it } from 'vitest';
import {
  parseAuditArgs,
  resolveAuditTargets,
  runAudit,
  runAuditCli,
} from '../../scripts/audit-content';
import { validExam } from '../test/fixtures';
import { EXAMS } from './exams';
import { MATH_VALIDATORS } from './math/validatorRegistry';
import type { MathValidator } from './math/validatorRegistry';
import { tokenTrigramJaccard } from '../domain/similarity';
import type {
  ChoiceLetter,
  Exam,
  Question,
  ReadingWritingMultipleChoiceQuestion,
} from '../domain/types';

type MathQuestion = Extract<Question, { readonly section: 'math' }>;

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

function runReadingWritingAudit(module1: unknown, module2: unknown, extraArgs: readonly string[] = []) {
  return runAuditCli(['--exam', '11', '--section', 'reading-writing', ...extraArgs], async (specifier) =>
    specifier.endsWith('readingWritingModule1.ts') ? module1 : module2);
}

function runMathAudit(module1: unknown, module2: unknown) {
  return runAuditCli(['--exam', '11', '--section', 'math'], async (specifier) =>
    specifier.endsWith('mathModule1.ts') ? module1 : module2);
}

const numericChoiceSolver: MathValidator = (input) => {
  const args = input as {
    readonly left: number;
    readonly right: number;
    readonly choiceValues: Readonly<Record<ChoiceLetter, number>>;
  };
  const answer = Object.entries(args.choiceValues)
    .find(([, value]) => args.left * args.right === value)?.[0];
  if (!answer) throw new Error('No Math choice matches the calculated product.');
  return { format: 'mc', correctAnswer: answer as ChoiceLetter };
};

function independentlySolvableMathQuestions(exam: Exam = validExam()): MathQuestion[] {
  const choiceValues: Readonly<Record<ChoiceLetter, number>> = { A: 1, B: 2, C: 3, D: 4 };
  return exam.questions.filter((question): question is MathQuestion => question.section === 'math').map((question) => {
    if (question.format === 'mc') {
      return {
        ...question,
        validatorId: 'test.section.numeric-choice',
        validatorArgs: {
          left: 1,
          right: choiceValues[question.correctAnswer],
          choiceValues,
        },
      };
    }
    const answer = question.acceptedAnswers[0]!;
    return {
      ...question,
      validatorId: 'algebra.linear-equation',
      validatorArgs: { a: 1, b: `-${answer}` },
    };
  });
}

describe('content audit CLI result semantics', () => {
  it('fails the all-exam CLI for aggregate-only score-conversion claims', async () => {
    const exams = EXAMS.map((exam) => exam.id === 11
      ? {
          ...exam,
          questions: exam.questions.map((question, index) => index === 0
            ? { ...question, solution: `${question.solution} This test converts raw points to a 400–1600 result.` }
            : question),
        }
      : exam);
    const result = await runAuditCli(['--all', '--write-report'], async () => ({ EXAMS: exams }));
    const fullReport = result.reports['reports/content/full-audit.md']!;

    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('1 blocking content findings.');
    expect(result.output).not.toContain('All loaded exams pass');
    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'UNOFFICIAL_SCORE_CLAIM', questionId: exams[0]!.questions[0]!.id }),
    ]));
    expect(fullReport).toContain('UNOFFICIAL_SCORE_CLAIM');
    expect(fullReport).not.toContain('No findings.');
    const fullJson = JSON.parse(result.reports['reports/content/full-audit.json']!) as {
      status: string;
      findings: readonly { code: string; questionId?: string }[];
    };
    expect(fullJson.status).toBe('failed');
    expect(fullJson.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'UNOFFICIAL_SCORE_CLAIM', questionId: exams[0]!.questions[0]!.id }),
    ]));
  }, 20_000);

  it('reports empty all-exam audits as failed in the CLI result and JSON report', async () => {
    const result = await runAuditCli(['--all', '--write-report'], async () => ({ EXAMS: [] }));
    const json = JSON.parse(result.reports['reports/content/full-audit.json']!) as {
      status: string;
      findings: readonly { code: string; severity: string }[];
    };
    const markdown = result.reports['reports/content/full-audit.md']!;

    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('Loaded exams: 0');
    expect(result.output).toMatch(/\d+ blocking content findings/);
    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'EXAM_COUNT', severity: 'blocking' }),
    ]));
    expect(json.status).toBe('failed');
    expect(json.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'EXAM_COUNT', severity: 'blocking' }),
      expect.objectContaining({ code: 'SOURCE_METADATA', severity: 'blocking' }),
    ]));
    expect(markdown).toContain('Status: **FAILED**');
    expect(markdown).toContain('EXAM_COUNT');
    expect(markdown).not.toContain('pending');
    expect(markdown).not.toContain('No findings.');
  });

  it('reports schema-invalid all-exam questions without crashing the aggregate CLI', async () => {
    const exams = EXAMS.map((exam) => exam.id === 11
      ? {
          ...exam,
          questions: exam.questions.map((question, index) => {
            if (index === 0) {
              const { source: _source, ...withoutSource } = question;
              return withoutSource;
            }
            if (index === 1) return { ...question, difficultyEvidence: undefined };
            return question;
          }),
        } as unknown as Exam
      : exam);
    const result = await runAuditCli(['--all', '--write-report'], async () => ({ EXAMS: exams }));
    const json = JSON.parse(result.reports['reports/content/full-audit.json']!) as {
      status: string;
      findings: readonly { code: string; questionId?: string }[];
    };

    expect(result.exitCode).toBe(1);
    expect(result.output).toContain('blocking content findings');
    expect(result.issues.map((issue) => issue.code)).toContain('INVALID_SOURCE');
    expect(result.issues.map((issue) => issue.code)).toContain('INVALID_DIFFICULTY_EVIDENCE');
    expect(result.issues.find((issue) => issue.code === 'SOURCE_METADATA')?.message)
      .toBe('1 question has incomplete or invalid source metadata.');
    expect(json.status).toBe('failed');
    expect(json.findings.map((finding) => finding.code)).toContain('INVALID_SOURCE');
    expect(json.findings.map((finding) => finding.code)).toContain('INVALID_DIFFICULTY_EVIDENCE');
  });

  it('counts only recognized source kinds while retaining source rows for evidence-invalid items', async () => {
    let unknownKindQuestionId = '';
    let evidenceInvalidQuestionId = '';
    const exams = EXAMS.map((exam) => exam.id === 11
      ? {
          ...exam,
          questions: exam.questions.map((question, index) => {
            if (index === 0) {
              unknownKindQuestionId = question.id;
              return { ...question, source: { kind: 'unrecognized', label: 'Unknown source kind' } };
            }
            if (index === 1) {
              evidenceInvalidQuestionId = question.id;
              return { ...question, difficultyEvidence: undefined };
            }
            return question;
          }),
        } as unknown as Exam
      : exam);
    const result = await runAuditCli(['--all', '--write-report'], async () => ({ EXAMS: exams }));
    const json = JSON.parse(result.reports['reports/content/full-audit.json']!) as {
      status: string;
      sourceMetadata: {
        complete: boolean;
        originalCount: number;
        publicDomainCount: number;
        entries: readonly { questionId: string; kind: string }[];
      };
    };

    expect(result.exitCode).toBe(1);
    expect(result.issues.map((issue) => issue.code)).toContain('INVALID_SOURCE');
    expect(json.status).toBe('failed');
    expect(json.sourceMetadata.complete).toBe(false);
    expect(json.sourceMetadata.entries).toHaveLength(489);
    expect(json.sourceMetadata.originalCount + json.sourceMetadata.publicDomainCount).toBe(489);
    expect(json.sourceMetadata.entries.map((entry) => entry.questionId)).not.toContain(unknownKindQuestionId);
    expect(json.sourceMetadata.entries).toEqual(expect.arrayContaining([
      expect.objectContaining({ questionId: evidenceInvalidQuestionId, kind: 'original' }),
    ]));
  });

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

  it('rejects a three-answer streak even when total key counts stay balanced', async () => {
    const questions = readingWritingQuestions();
    const keys = questions.map((question) => question.correctAnswer);
    keys[0] = 'A';
    keys[1] = 'A';
    keys[2] = 'A';
    keys[4] = 'B';
    keys[8] = 'C';
    const balanced = questions.map((question, index) => ({
      ...question,
      correctAnswer: keys[index]!,
      distractorRationales: rationalesFor(keys[index]!),
    }));
    const counts = (items: readonly ReadingWritingMultipleChoiceQuestion[]) =>
      Object.fromEntries(letters.map((letter) => [letter, items.filter((question) => question.correctAnswer === letter).length]));

    expect(counts(balanced)).toEqual(counts(questions));
    const result = await runReadingWritingAudit(
      { EXAM_11_RW_MODULE_1: balanced.filter((question) => question.module === 1) },
      { EXAM_11_RW_MODULE_2: balanced.filter((question) => question.module === 2) },
    );

    expect(result.issues.map((issue) => issue.code)).toContain('ANSWER_STREAK');
  });

  it('compares near-identical passage text independently of different stems', async () => {
    const questions = readingWritingQuestions();
    const words = Array.from({ length: 35 }, (_, index) => `passageword${index}`);
    const firstPassage = words.join(' ');
    const changedWords = [...words];
    changedWords[15] = 'replacementalpha';
    changedWords[16] = 'replacementbravo';
    const secondPassage = changedWords.join(' ');
    expect(tokenTrigramJaccard(firstPassage, secondPassage)).toBeGreaterThanOrEqual(0.78);
    const nearDuplicates = questions.map((question, index) => index === 0
      ? { ...question, passage: firstPassage, stem: 'Which relation follows from the cited evidence?' }
      : index === 1
        ? { ...question, passage: secondPassage, stem: 'What conclusion does the experimental record support?' }
        : question);

    const result = await runReadingWritingAudit(
      { EXAM_11_RW_MODULE_1: nearDuplicates.filter((question) => question.module === 1) },
      { EXAM_11_RW_MODULE_2: nearDuplicates.filter((question) => question.module === 2) },
    );

    expect(result.exitCode).toBe(1);
    expect(result.issues.some((issue) =>
      issue.code === 'RW_PASSAGE_SIMILARITY' || issue.code === 'SIMILARITY_THRESHOLD')).toBe(true);
  });

  it('reports Math template reuse for number-swapped stems in section mode', async () => {
    const questions = independentlySolvableMathQuestions().map((question, index) => index === 0
      ? { ...question, stem: 'Solve 2x + 3 = 7.' }
      : index === 1
        ? { ...question, stem: 'Solve 5x + 6 = 16.' }
        : question);

    const result = await runMathAudit(
      { EXAM_11_MATH_MODULE_1: questions.filter((question) => question.module === 1) },
      { EXAM_11_MATH_MODULE_2: questions.filter((question) => question.module === 2) },
    );

    expect(result.issues.map((issue) => issue.code)).toContain('MATH_TEMPLATE_REUSE');
  });

  it('accepts a quota-valid Math allocation without requiring each module to cover every domain', async () => {
    const validatorId = 'test.section.numeric-choice';
    const mutableRegistry = MATH_VALIDATORS as unknown as Map<string, MathValidator>;
    mutableRegistry.set(validatorId, numericChoiceSolver);
    try {
      const questions = independentlySolvableMathQuestions();
      const module1 = questions.filter((question) => question.module === 1);
      const module2 = questions.filter((question) => question.module === 2);
      const movedGeometryIds = new Set(module1
        .filter((question) => question.domain === 'geometry-and-trigonometry')
        .slice(0, 3)
        .map((question) => question.id));
      const movedAlgebraIds = new Set(module2
        .filter((question) => question.domain === 'algebra')
        .slice(0, 3)
        .map((question) => question.id));
      const rebalancedModule1 = module1.map((question) => movedGeometryIds.has(question.id)
        ? { ...question, domain: 'algebra' as const }
        : question);
      const rebalancedModule2 = module2.map((question) => movedAlgebraIds.has(question.id)
        ? { ...question, domain: 'geometry-and-trigonometry' as const }
        : question);
      const result = await runMathAudit(
        { EXAM_11_MATH_MODULE_1: rebalancedModule1 },
        { EXAM_11_MATH_MODULE_2: rebalancedModule2 },
      );

      expect(result.issues.map((issue) => issue.code)).not.toContain('MATH_MODULE_DOMAIN_COVERAGE');
      expect(result.exitCode).toBe(0);
    } finally {
      mutableRegistry.delete(validatorId);
    }
  });

  it('returns a blocking report instead of throwing for a missing passage', async () => {
    const questions = readingWritingQuestions().map((question, index) => index === 0
      ? { ...question, passage: undefined as unknown as string }
      : question);
    const result = await runReadingWritingAudit(
      { EXAM_11_RW_MODULE_1: questions.filter((question) => question.module === 1) },
      { EXAM_11_RW_MODULE_2: questions.filter((question) => question.module === 2) },
      ['--write-report'],
    );

    expect(result.exitCode).toBe(1);
    expect(result.issues.map((issue) => issue.code)).toContain('INVALID_PASSAGE');
    expect(result.reports['reports/content/exam-11-reading-writing.md']).toContain('INVALID_PASSAGE');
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

  it('keeps a local invalid-source finding in its owning report when question IDs collide', async () => {
    const exam11 = validExam(11);
    const exam12 = validExam(12);
    const sharedId = exam11.questions[0]!.id;
    const invalidExam11 = {
      ...exam11,
      questions: exam11.questions.map((question, index) => index === 0
        ? { ...question, source: { kind: 'original', label: '' } }
        : question),
    };
    const collidingExam12 = {
      ...exam12,
      questions: exam12.questions.map((question, index) => index === 0
        ? { ...question, id: sharedId }
        : question),
    };
    const result = await runAuditCli(['--all', '--write-report'], async () => ({ EXAMS: [invalidExam11, collidingExam12] }));
    const report11 = result.reports['reports/content/exam-11.md']!;
    const report12 = result.reports['reports/content/exam-12.md']!;

    expect(report11.includes('INVALID_SOURCE')).toBe(true);
    expect(report12.includes('INVALID_SOURCE')).toBe(false);
  });

  it('includes cross-exam copied-content findings in both reports when IDs differ', async () => {
    const exam11 = validExam(11);
    const exam12 = validExam(12);
    const sourceQuestion = exam11.questions[0]!;
    const copiedQuestion = {
      ...sourceQuestion,
      id: 'sat12-cross-copy-rw-01',
      examId: 12,
    } as Question;
    const copiedExam12 = {
      ...exam12,
      questions: exam12.questions.map((question, index) => index === 0 ? copiedQuestion : question),
    };
    const result = await runAuditCli(['--all', '--write-report'], async () => ({ EXAMS: [exam11, copiedExam12] }));
    const report11 = result.reports['reports/content/exam-11.md']!;
    const report12 = result.reports['reports/content/exam-12.md']!;
    const crossExamCodes = ['DUPLICATE_CONTENT', 'RW_PASSAGE_REUSE', 'SIMILARITY_THRESHOLD'];

    expect(copiedQuestion.id).not.toBe(sourceQuestion.id);
    for (const code of crossExamCodes) {
      expect(report11.includes(code)).toBe(true);
      expect(report12.includes(code)).toBe(true);
    }
  });

  it.each([
    ['prefix-like', (questionId: string) => questionId.slice(0, -1)],
    ['exact', (questionId: string) => questionId],
  ] as const)('keeps cross-exam findings out of an unrelated third report with a %s ID collision', async (_kind, collidedId) => {
    const exam11 = validExam(11);
    const exam12 = validExam(12);
    const exam13 = validExam(13);
    const sourceQuestion = exam11.questions[0]!;
    const copiedQuestion = {
      ...sourceQuestion,
      id: 'sat12-cross-copy-rw-01',
      examId: 12,
    } as Question;
    const copiedExam12 = {
      ...exam12,
      questions: exam12.questions.map((question, index) => index === 0 ? copiedQuestion : question),
    };
    const unrelatedExam13 = {
      ...exam13,
      questions: exam13.questions.map((question, index) => index === 0
        ? { ...question, id: collidedId(sourceQuestion.id) }
        : question),
    };
    const result = await runAuditCli(['--all', '--write-report'], async () => ({
      EXAMS: [exam11, copiedExam12, unrelatedExam13],
    }));
    const report11 = result.reports['reports/content/exam-11.md']!;
    const report12 = result.reports['reports/content/exam-12.md']!;
    const report13 = result.reports['reports/content/exam-13.md']!;
    const crossExamCodes = ['DUPLICATE_CONTENT', 'RW_PASSAGE_REUSE', 'SIMILARITY_THRESHOLD'];

    for (const code of crossExamCodes) {
      expect(report11.includes(code)).toBe(true);
      expect(report12.includes(code)).toBe(true);
      expect(report13.includes(code)).toBe(false);
    }
  }, 20_000);
});
