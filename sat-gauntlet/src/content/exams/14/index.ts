import type { Exam } from '../../../domain/types';
import { EXAM_14_RW_MODULE_1 } from './readingWritingModule1';
import { EXAM_14_RW_MODULE_2 } from './readingWritingModule2';
import { EXAM_14_MATH_MODULE_1 } from './mathModule1';
import { EXAM_14_MATH_MODULE_2 } from './mathModule2';

export { EXAM_14_RW_MODULE_1 } from './readingWritingModule1';
export { EXAM_14_RW_MODULE_2 } from './readingWritingModule2';
export { EXAM_14_MATH_MODULE_1 } from './mathModule1';
export { EXAM_14_MATH_MODULE_2 } from './mathModule2';

export const EXAM_14: Exam = Object.freeze({
  id: 14,
  title: 'Exam 14',
  questions: Object.freeze([
    ...EXAM_14_RW_MODULE_1,
    ...EXAM_14_RW_MODULE_2,
    ...EXAM_14_MATH_MODULE_1,
    ...EXAM_14_MATH_MODULE_2,
  ]),
});
