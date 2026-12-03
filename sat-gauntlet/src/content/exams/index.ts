import type { Exam } from '../../domain/types';
import { EXAM_11 } from './11';
import { EXAM_12 } from './12';
import { EXAM_13 } from './13';
import { EXAM_14 } from './14';
import { EXAM_15 } from './15';

export { EXAM_11 } from './11';
export { EXAM_12 } from './12';
export { EXAM_13 } from './13';
export { EXAM_14 } from './14';
export { EXAM_15 } from './15';

/** Exam modules register here as they are authored; the repository validates this bank before use. */
export const EXAMS: readonly Exam[] = Object.freeze([EXAM_11, EXAM_12, EXAM_13, EXAM_14, EXAM_15]);
