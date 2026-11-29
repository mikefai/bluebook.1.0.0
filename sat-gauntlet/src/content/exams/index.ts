import type { Exam } from '../../domain/types';
import { EXAM_11 } from './11';

export { EXAM_11 } from './11';

/** Exam modules register here as they are authored; the repository validates this bank before use. */
export const EXAMS: readonly Exam[] = Object.freeze([EXAM_11]);
