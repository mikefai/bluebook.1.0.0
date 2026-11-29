import { EXAM_CATALOG } from '../domain/blueprint';
import { validateExamSet } from '../domain/validation';
import type { Exam, ExamId, ExamRepository, ExamSummary } from '../domain/types';

/** Fail closed: invalid content never becomes available through the runtime repository. */
export function createExamRepository(exams: readonly Exam[]): ExamRepository {
  const report = validateExamSet(exams);
  if (report.blocking.length > 0) {
    const details = report.blocking.map(({ code, message }) => `${code}: ${message}`).join('; ');
    throw new Error(`Blocking content prevents exam repository creation: ${details}`);
  }

  const byId = new Map<ExamId, Exam>();
  for (const exam of exams) byId.set(exam.id, exam);
  const summaries: readonly ExamSummary[] = Object.freeze(
    [...exams]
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
