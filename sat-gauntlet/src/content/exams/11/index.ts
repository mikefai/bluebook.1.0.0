import type { Exam } from '../../../domain/types';
import { EXAM_11_RW_MODULE_1 } from './readingWritingModule1';
import { EXAM_11_RW_MODULE_2 } from './readingWritingModule2';
import { EXAM_11_MATH_MODULE_1 } from './mathModule1';
import { EXAM_11_MATH_MODULE_2 } from './mathModule2';

export { EXAM_11_RW_MODULE_1 } from './readingWritingModule1';
export { EXAM_11_RW_MODULE_2 } from './readingWritingModule2';
export { EXAM_11_MATH_MODULE_1 } from './mathModule1';
export { EXAM_11_MATH_MODULE_2 } from './mathModule2';

export const EXAM_11: Exam = Object.freeze({
  id: 11,
  title: 'Exam 11',
  questions: Object.freeze([
    ...EXAM_11_RW_MODULE_1,
    ...EXAM_11_RW_MODULE_2,
    ...EXAM_11_MATH_MODULE_1,
    ...EXAM_11_MATH_MODULE_2,
  ]),
});
