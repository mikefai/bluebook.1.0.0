import type { Exam } from '../../../domain/types';
import { EXAM_12_RW_MODULE_1 } from './readingWritingModule1';
import { EXAM_12_RW_MODULE_2 } from './readingWritingModule2';
import { EXAM_12_MATH_MODULE_1 } from './mathModule1';
import { EXAM_12_MATH_MODULE_2 } from './mathModule2';

export { EXAM_12_RW_MODULE_1 } from './readingWritingModule1';
export { EXAM_12_RW_MODULE_2 } from './readingWritingModule2';
export { EXAM_12_MATH_MODULE_1 } from './mathModule1';
export { EXAM_12_MATH_MODULE_2 } from './mathModule2';

export const EXAM_12: Exam = Object.freeze({
  id: 12,
  title: 'Exam 12',
  questions: Object.freeze([
    ...EXAM_12_RW_MODULE_1,
    ...EXAM_12_RW_MODULE_2,
    ...EXAM_12_MATH_MODULE_1,
    ...EXAM_12_MATH_MODULE_2,
  ]),
});
