import { buildMcQuestion, buildSprQuestion } from '../../builders';
import type { ChoiceLetter, MathDomainId } from '../../../domain/types';
import { EXAM_15_VALIDATOR_IDS } from '../../math/validators/exam15';
import { formatNumericAnswer } from '../../math/formatNumericAnswer';

const source = Object.freeze({kind:'original' as const,label:'Original synthetic Math context; values and scenario are invented.'});
type Draft = {
  domain: MathDomainId; skill: string; contextual: boolean; method: string; args: Readonly<Record<string,number>>;
  answer: number; key?: ChoiceLetter; format: 'mc'|'spr'; stem: string; solution: string; vh: boolean;
  strategy: string; evidence: readonly [string,string,string]; wrong?: readonly [number,number,number]; rationales?: readonly [string,string,string];
  choiceDisplays?: Partial<Record<ChoiceLetter,string>>;
};
const letters: readonly ChoiceLetter[]=['A','B','C','D'];
export function makeExam15Math(module:1|2,index:number,d:Draft) {
  const validatorId=EXAM_15_VALIDATOR_IDS[(module === 1 ? 0 : 22) + index - 1]!;
  const common={id:`sat15-math-m${module}-${String(index).padStart(2,'0')}`,examId:15 as const,section:'math' as const,module,domain:d.domain,skill:d.skill,
    stem:d.stem,difficulty:d.vh?'very-hard' as const:'hard' as const,difficultyEvidence:d.evidence,strategy:d.strategy,solution:d.solution,
    source,isContextual:d.contextual,validatorId,validatorArgs:{...d.args,format:d.format,...(d.format==='mc'?{optionValues:undefined}:{})}};
  if(d.format==='spr') return buildSprQuestion({...common,validatorArgs:{...d.args,format:'spr'},acceptedAnswers:[formatNumericAnswer(d.answer)]});
  if(!d.key||!d.wrong||!d.rationales) throw new Error(`Exam 15 ${d.skill} needs a key, three distractors, and rationales.`);
  const options=[d.answer,...d.wrong];
  if(new Set(options).size!==4) throw new Error(`Exam 15 ${d.skill} has duplicate choices.`);
  const values={} as Record<ChoiceLetter,number>, choices={} as Record<ChoiceLetter,string>, distractorRationales={} as Record<ChoiceLetter,string>;
  let w=0;
  for(const l of letters){ if(l===d.key){values[l]=Number(d.answer.toPrecision(12));choices[l]=d.choiceDisplays?.[l]??String(d.answer);} else {const j=w++;values[l]=Number(d.wrong[j]!.toPrecision(12));choices[l]=d.choiceDisplays?.[l]??String(d.wrong[j]!);distractorRationales[l]=d.rationales[j]!;} }
  return buildMcQuestion({...common,validatorArgs:{...d.args,format:'mc',optionValues:values},choices,correctAnswer:d.key,distractorRationales});
}
