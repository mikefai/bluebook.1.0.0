import type { Exam } from '../../../domain/types';
import { EXAM_15_RW_MODULE_1 } from './readingWritingModule1';
import { EXAM_15_RW_MODULE_2 } from './readingWritingModule2';
import { EXAM_15_MATH_MODULE_1 } from './mathModule1';
import { EXAM_15_MATH_MODULE_2 } from './mathModule2';

export { EXAM_15_RW_MODULE_1 } from './readingWritingModule1';
export { EXAM_15_RW_MODULE_2 } from './readingWritingModule2';
export { EXAM_15_MATH_MODULE_1 } from './mathModule1';
export { EXAM_15_MATH_MODULE_2 } from './mathModule2';

export const EXAM_15: Exam = Object.freeze({
  id: 15,
  title: 'Exam 15',
  questions: Object.freeze([
    ...EXAM_15_RW_MODULE_1,
    ...EXAM_15_RW_MODULE_2,
    ...EXAM_15_MATH_MODULE_1,
    ...EXAM_15_MATH_MODULE_2,
  ]),
});
