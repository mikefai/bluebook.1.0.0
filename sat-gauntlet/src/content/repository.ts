import { EXAM_CATALOG } from '../domain/blueprint';
import { validateExamSet } from '../domain/validation';
import type { Exam, ExamId, ExamRepository, ExamSummary } from '../domain/types';
import { MATH_VALIDATORS, verifyMathQuestion } from './math/validatorRegistry';
import type { ValidatorRegistry } from './math/validatorRegistry';

function immutableSnapshot<T>(value: T): T {
  if (Array.isArray(value)) {
    return Object.freeze(value.map((entry) => immutableSnapshot(entry))) as T;
  }
  if (typeof value === 'object' && value !== null) {
    const copy = Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, immutableSnapshot(entry)]),
    );
    return Object.freeze(copy) as T;
  }
  return value;
}

/** Fail closed: invalid content never becomes available through the runtime repository. */
export function createExamRepository(
  exams: readonly Exam[],
  validators: ValidatorRegistry = MATH_VALIDATORS,
): ExamRepository {
  const snapshots = exams.map((exam) => immutableSnapshot(exam));
  const report = validateExamSet(snapshots);
  const mathIssues = snapshots.flatMap((exam) => exam.questions.flatMap((question) =>
    question.section === 'math' ? verifyMathQuestion(question, validators) : []));
  const blocking = [...report.blocking, ...mathIssues.filter((entry) => entry.severity === 'blocking')];
  if (blocking.length > 0) {
    const details = blocking.map(({ code, message }) => `${code}: ${message}`).join('; ');
    throw new Error(`Blocking content prevents exam repository creation: ${details}`);
  }

  const byId = new Map<ExamId, Exam>();
  for (const exam of snapshots) byId.set(exam.id, exam);
  const summaries: readonly ExamSummary[] = Object.freeze(
    [...snapshots]
      .sort((left, right) => left.id - right.id)
      .map((exam) => {
        const catalog = EXAM_CATALOG.find((entry) => entry.id === exam.id);
        return Object.freeze({
          id: exam.id,
          title: exam.title,
          label: catalog?.label ?? 'Advanced fixed-form practice.',
          questionCount: exam.questions.length,
        });
      }),
  );

  return Object.freeze({
    list: () => summaries,
    get: (id: ExamId) => byId.get(id),
  });
}
