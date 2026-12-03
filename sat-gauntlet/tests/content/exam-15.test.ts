import { describe, expect, it } from 'vitest';
import { EXAM_15 } from '../../src/content/exams/15';
import { EXAM_15_MATH_MODULE_1 } from '../../src/content/exams/15/mathModule1';
import { EXAM_15_MATH_MODULE_2 } from '../../src/content/exams/15/mathModule2';
import { EXAM_15_RW_MODULE_1 } from '../../src/content/exams/15/readingWritingModule1';
import { EXAM_15_RW_MODULE_2 } from '../../src/content/exams/15/readingWritingModule2';
import { EXAMS } from '../../src/content/exams';
import { MATH_VALIDATORS } from '../../src/content/math/validatorRegistry';
import { EXAM_15_MATH_VALIDATORS } from '../../src/content/math/validators/exam15';
import { createExamRepository } from '../../src/content/repository';
import { validateExam } from '../../src/domain/validation';
import { findNearDuplicates } from '../../src/domain/similarity';
import { EXAM_11 } from '../../src/content/exams/11';
import { EXAM_12 } from '../../src/content/exams/12';
import { EXAM_13 } from '../../src/content/exams/13';
import { EXAM_14 } from '../../src/content/exams/14';
import { verifyEveryMathQuestion, sortedAnswerCounts } from './assertions';
import { evaluateSpr } from '../../src/domain/evaluateSpr';
import { formatNumericAnswer } from '../../src/content/math/formatNumericAnswer';

describe('Exam 15 Math and assembly', () => {
  it('assembles the preserved 54-item RW form before 44 verified Math items', () => {
    const math = [...EXAM_15_MATH_MODULE_1, ...EXAM_15_MATH_MODULE_2];
    expect(EXAM_15.questions).toHaveLength(98);
    expect(EXAM_15.questions.slice(0, 54)).toEqual([...EXAM_15_RW_MODULE_1, ...EXAM_15_RW_MODULE_2]);
    expect(EXAM_15.questions.slice(54)).toEqual(math);
    expect(math).toHaveLength(44);
    expect(math.map((q) => q.id)).toEqual(Array.from({length:44},(_,i)=>`sat15-math-m${i<22?1:2}-${String(i%22+1).padStart(2,'0')}`));
    expect(math.filter((q) => q.format === 'mc')).toHaveLength(33);
    expect(math.filter((q) => q.format === 'spr')).toHaveLength(11);
    expect(Object.fromEntries(['algebra','advanced-math','problem-solving-and-data-analysis','geometry-and-trigonometry'].map(d=>[d,math.filter(q=>q.domain===d).length]))).toEqual({'algebra':15,'advanced-math':15,'problem-solving-and-data-analysis':7,'geometry-and-trigonometry':7});
    expect(math.filter((q)=>q.isContextual)).toHaveLength(14);
    expect(math.filter((q)=>q.difficulty==='very-hard').length).toBeGreaterThanOrEqual(18);
    expect(verifyEveryMathQuestion(EXAM_15,MATH_VALIDATORS)).toEqual([]);
    expect(validateExam(EXAM_15).blocking).toEqual([]);
    expect(sortedAnswerCounts(EXAM_15)).toEqual([21,22,22,22]);
  });

  it('keeps one validator per item, publishes Exam 15, and avoids near copies of prior exams', () => {
    const math=[...EXAM_15_MATH_MODULE_1,...EXAM_15_MATH_MODULE_2];
    const ids=math.map(q=>q.validatorId);
    const repository=createExamRepository(EXAMS);
    expect(new Set(ids).size).toBe(44);
    expect(Object.keys(EXAM_15_MATH_VALIDATORS).sort()).toEqual([...ids].sort());
    expect(ids.every(id=>MATH_VALIDATORS.has(id))).toBe(true);
    expect(ids.slice(0,22)).not.toEqual(ids.slice(22));
    expect(repository.list().map(x=>x.id)).toEqual([11,12,13,14,15]);
    expect(repository.get(15)).toEqual(EXAM_15);
    expect(findNearDuplicates([...EXAM_11.questions,...EXAM_12.questions,...EXAM_13.questions,...EXAM_14.questions,...EXAM_15.questions],0.78)).toEqual([]);
  });

  it('preserves exact SPR fractions and audits authored MC distractors', () => {
    const exact= formatNumericAnswer(16/7);
    expect(exact).toBe('16/7');
    expect(evaluateSpr('16/7',[exact]).correct).toBe(true);
    expect(evaluateSpr('2.286',[exact]).correct).toBe(true);
    expect(evaluateSpr('2.29',[exact]).correct).toBe(false);
    for(const q of [...EXAM_15_MATH_MODULE_1,...EXAM_15_MATH_MODULE_2]) {
      if(q.format!=='mc') continue;
      expect(new Set(Object.values(q.choices)).size,q.id).toBe(4);
      for(const letter of ['A','B','C','D'] as const) if(letter!==q.correctAnswer) expect(q.distractorRationales[letter].trim().length,`${q.id} ${letter}`).toBeGreaterThan(20);
    }
  });

  it('checks selected branch, exact-choice, and geometry solver contracts from displayed values', () => {
    const m1=EXAM_15_MATH_MODULE_1;
    const m2=EXAM_15_MATH_MODULE_2;
    expect(m2[0]?.validatorId).toContain('system-x-23');
    expect(m2[0]?.validatorArgs).toMatchObject({a:3,b:2,c:19,d:1,e:-1,f:2});
    expect(m2[11]?.format==='mc'&&m2[11].choices.D).toBe('18.2');
    expect(m2[19]?.validatorId).toContain('combined-cylinder-volume-42');
    expect(m2[13]?.format==='mc'&&m2[13].solution).toContain('−96, −84, −51, 0, 189, 800');
    expect(m2[15]?.format==='mc'&&m2[15].solution).toContain('0.3/0.5');
    expect(m2[18]?.format==='spr'&&m2[18].solution).toContain('15·20');
    expect(m2[21]?.format==='spr'&&m2[21].solution).toContain('$22.56');
    expect(m2[20]?.format==='spr'&&m2[20].acceptedAnswers).toEqual([formatNumericAnswer(Math.sqrt(129)/2)]);
    expect(m1[4]?.format==='mc'&&m1[4].choices.A).toBe('13/3');
    expect(m1[6]?.format==='mc'&&m1[6].choices.C).toBe('13/3');
    expect(m1[6]?.format==='mc'&&m1[6].choices.B).toBe('−7/3');
    expect(m1[6]?.format==='mc'&&m1[6].choices.D).toBe('22/3');
    expect(m1[14]?.format==='mc'&&m1[14].choices.C).toBe('148/9');
    expect(m1[16]?.format==='mc'&&m1[16].correctAnswer).toBe('C');
    expect(m1[16]?.format==='mc'&&m1[16].choices.C).toBe('5');
    expect(m1[2]?.format==='mc'&&m1[2].choices.C).toBe('8');
    expect(m1[2]?.format==='mc'&&m1[2].distractorRationales.C).toContain('6−(−2)=8');
    expect(m1[4]?.format==='mc'&&m1[4].distractorRationales.D).toContain('2·7=14');
    expect(m1[6]?.validatorArgs).toMatchObject({d:4});
    expect(m1[6]?.format==='mc'&&m1[6].distractorRationales.A).toContain('7/3+20/3=9');
    expect(m1[13]?.format==='mc'&&m1[13].choices.B).toBe('-7');
    expect(m1[13]?.format==='mc'&&m1[13].distractorRationales.C).toContain('b alone, which is −4');
    expect(m2[6]?.format==='mc'&&m2[6].choices.C).toBe('52');
    expect(m2[2]?.format==='mc'&&m2[2].correctAnswer).toBe('D');
    expect(m2[2]?.format==='mc'&&m2[2].choices.D).toBe('32');
    expect(m1[20]?.format==='mc'&&m1[20].distractorRationales.A).toContain('100.8/1.12=90');
    expect(m1[20]?.format==='mc'&&m1[20].distractorRationales.B).toContain('100.8·1.12=112.896');
    expect(m2[10]?.format==='mc'&&m2[10].choices.C).toBe('0.6');
    expect(m2[10]?.format==='mc'&&m2[10].distractorRationales.C).toContain('rate difference');
    expect(m2[7]?.isContextual).toBe(true);
    expect(m2[9]?.format==='mc'&&m2[9].choices.B).toBe('−8/3');
    expect(m1[3]?.distractorRationales.D).toContain('−1+43=42');
    expect(m1[8]?.choices.D).toBe('17');
    expect(m2[0]?.choices.D).toBe('2');
    expect(m2[3]?.choices.A).toBe('2');
    expect(m2[10]?.solution).toContain('69/0.6=115');
  });

  it('recomputes answers from each displayed restriction and data set', () => {
    const branch=EXAM_15_MATH_MODULE_2[6]!;
    const branchValidator=MATH_VALIDATORS.get(branch.validatorId)!;
    const adjustedOptions={A:55,B:49,C:52,D:13};
    expect(branchValidator({...branch.validatorArgs,c:12,optionValues:adjustedOptions})).toEqual({format:'mc',correctAnswer:'D'});
    expect(()=>branchValidator({...branch.validatorArgs,e:3.1})).toThrow();

    const parameter=EXAM_15_MATH_MODULE_2[7]!;
    const parameterValidator=MATH_VALIDATORS.get(parameter.validatorId)!;
    expect(parameterValidator({...parameter.validatorArgs,a:1,b:-6,c:5,d:0,e:0,f:6,optionValues:{A:2,B:4,C:1,D:6}})).toEqual({format:'mc',correctAnswer:'A'});
    expect(parameterValidator({...parameter.validatorArgs,a:1,b:0,c:1,d:0,e:0,f:6,optionValues:{A:2,B:4,C:1,D:6}})).toEqual({format:'mc',correctAnswer:'D'});
    expect(parameterValidator({...parameter.validatorArgs,a:1,b:0,c:0,d:0,e:0,f:6,optionValues:{A:2,B:4,C:1,D:6}})).toEqual({format:'mc',correctAnswer:'D'});
    expect(parameterValidator({...parameter.validatorArgs,a:-1,b:6,c:-5,d:0,e:4,f:6,optionValues:{A:1,B:4,C:2,D:6}})).toEqual({format:'mc',correctAnswer:'A'});

    const median=EXAM_15_MATH_MODULE_2[13]!;
    const medianValidator=MATH_VALIDATORS.get(median.validatorId)!;
    expect(medianValidator({...median.validatorArgs,e:13,optionValues:{A:17,B:-51,C:-67.5,D:-25.5}})).toEqual({format:'mc',correctAnswer:'C'});

    const similarity=EXAM_15_MATH_MODULE_2[17]!;
    const similarityValidator=MATH_VALIDATORS.get(similarity.validatorId)!;
    expect(similarityValidator({...similarity.validatorArgs,b:24})).toEqual({format:'spr',acceptedAnswers:['36']});

    const abs=EXAM_15_MATH_MODULE_1[6]!;
    const absValidator=MATH_VALIDATORS.get(abs.validatorId)!;
    expect(absValidator({...abs.validatorArgs,d:3,optionValues:{A:9,B:-7/3,C:Number((49/12).toPrecision(12)),D:22/3}})).toEqual({format:'mc',correctAnswer:'C'});

    const expression=EXAM_15_MATH_MODULE_1[11]!;
    const expressionValidator=MATH_VALIDATORS.get(expression.validatorId)!;
    expect(expressionValidator({...expression.validatorArgs,a:-3,optionValues:{A:2,B:6,C:20,D:0}})).toEqual({format:'mc',correctAnswer:'B'});
    expect(expressionValidator({...expression.validatorArgs,e:-31/3,optionValues:{A:0,B:2,C:20,D:4}})).toEqual({format:'mc',correctAnswer:'B'});
    expect(expressionValidator({...expression.validatorArgs,f:-17,optionValues:{A:0,B:2,C:20,D:4}})).toEqual({format:'mc',correctAnswer:'B'});
    expect(()=>expressionValidator({...expression.validatorArgs,d:-2})).toThrow();
    expect(()=>expressionValidator({...expression.validatorArgs,e:-20})).toThrow();
  });
});
