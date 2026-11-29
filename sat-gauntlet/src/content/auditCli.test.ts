import { describe, expect, it } from 'vitest';
import {
  parseAuditArgs,
  resolveAuditTargets,
  runAudit,
  runAuditCli,
} from '../../scripts/audit-content';
import { validExam } from '../test/fixtures';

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
        return { EXAM_11_MATH_MODULE_1: [], EXAM_11_MATH_MODULE_2: [] };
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
});
