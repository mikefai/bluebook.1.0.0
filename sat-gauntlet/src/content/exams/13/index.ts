import type { Exam } from '../../../domain/types';
import { EXAM_13_RW_MODULE_1 } from './readingWritingModule1';
import { EXAM_13_RW_MODULE_2 } from './readingWritingModule2';
import { EXAM_13_MATH_MODULE_1 } from './mathModule1';
import { EXAM_13_MATH_MODULE_2 } from './mathModule2';

export { EXAM_13_RW_MODULE_1 } from './readingWritingModule1';
export { EXAM_13_RW_MODULE_2 } from './readingWritingModule2';
export { EXAM_13_MATH_MODULE_1 } from './mathModule1';
export { EXAM_13_MATH_MODULE_2 } from './mathModule2';

export const EXAM_13: Exam = Object.freeze({
  id: 13,
  title: 'Exam 13',
  questions: Object.freeze([
    ...EXAM_13_RW_MODULE_1,
    ...EXAM_13_RW_MODULE_2,
    ...EXAM_13_MATH_MODULE_1,
    ...EXAM_13_MATH_MODULE_2,
  ]),
});
