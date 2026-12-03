import type { ChoiceLetter } from '../../../domain/types';
import type { MathValidator, MathValidatorResult } from '../validatorRegistry';
import { formatNumericAnswer } from '../formatNumericAnswer';

type Args = Record<string, unknown>;
const LETTERS: readonly ChoiceLetter[] = ['A', 'B', 'C', 'D'];
function obj(value: unknown): Args {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new TypeError('Exam 15 arguments must be an object.');
  return value as Args;
}
function n(a: Args, k: string): number {
  const v = a[k];
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(`Exam 15 ${k} must be finite.`);
  return v;
}
function solve(m: string, a: Args): number {
  const x=n(a,'a'), y=n(a,'b'), z=typeof a.c==='number'?n(a,'c'):0, w=typeof a.d==='number'?n(a,'d'):0;
  switch (m) {
    case 'linear': return (z-y)/x;
    case 'distributed-linear': return (n(a,'e')*n(a,'f')+n(a,'g')-(x*z-n(a,'d')))/(x*y-n(a,'e'));
    case 'inequality-integer-count': { const lo=Math.ceil((n(a,'f')-n(a,'e'))/n(a,'d')), hi=Math.floor((z-y)/x); return Math.max(0,hi-lo+1); }
    case 'compound-inequality-first-integer': { const threshold=(n(a,'e')*n(a,'f')+n(a,'g')-(x*z-n(a,'d')))/(x*y-n(a,'e')); return Math.floor(threshold)+1; }
    case 'absolute-both-branches-sum': {
      const candidates:number[]=[];
      for(const sa of [-1,1]) for(const sb of [-1,1]) {
        const shift=n(a,'d'), q=(sb*shift+z-sa*y)/(sa*x-sb);
        if(q>=n(a,'e') && Math.abs(Math.abs(x*q+y)-Math.abs(q+shift)-z)<1e-9 && !candidates.some(v=>Math.abs(v-q)<1e-9)) candidates.push(q);
      }
      if(candidates.length!==2) throw new RangeError('The displayed domain must retain exactly two absolute-value solutions.');
      return candidates[0]!+candidates[1]!;
    }
    case 'line-through-points': return y+(w-y)*(n(a,'e')-x)/(z-x);
    case 'system-sum': { const e=n(a,'e'), f=n(a,'f'), det=x*e-y*w; return (z*e-y*f+x*f-z*w)/det; }
    case 'sequence-sum': { const d=(w-y)/(z-x), first=y-(x-1)*d; return n(a,'e')*(2*first+(n(a,'e')-1)*d)/2; }
    case 'rational-linear': return (z*w-y*n(a,'e'))/(x*n(a,'e')-z);
    case 'inequality-bound': return (z-y)/x;
    case 'absolute-branch': {
      const candidates=[(z-y)/x,(-z-y)/x].filter(q=>q>n(a,'e'));
      if(candidates.length!==1) throw new RangeError('Restriction must select one absolute-value branch.');
      return candidates[0]!;
    }
    case 'model-inverse': return x+(n(a,'e')-y)*(z-x)/(w-y);
    case 'taxed-model-inverse': { const rate=(w-y)/(z-x), intercept=y-rate*x, preTax=n(a,'e')/(1+n(a,'f')); return (preTax-intercept)/rate; }
    case 'sequence-term': return y+(n(a,'e')-x)*(w-y)/(z-x);
    case 'fractional-linear': return (w-y)/(x-z);
    case 'rate-total': return x*y+z*(y-w);
    case 'expression-eval': return x*(y+z)+w;
    case 'expression-eval-nested': return n(a,'d')*(x+y)**2-n(a,'e')*z;
    case 'quadratic-symmetric-root-sum-from-values': { const radicand=(y*y-n(a,'f')*x+n(a,'e')*z)/n(a,'d'); if(radicand<0) throw new RangeError('The displayed equation has no real roots.'); return radicand===0 ? -x : -2*x; }
    case 'parameter-system': return (z-y*w)/x;
    case 'quadratic-discriminant': { const roots=[x,x+y].filter(k=>k>z); if(roots.length!==1) throw new RangeError('Restriction must select one discriminant solution.'); return roots[0]!; }
    case 'cubic-coefficient-product': { const r=n(a,'e'), s=n(a,'f'), t=-z/(r*s); const coefA=-(r+s+t), coefB=r*s+(r+s)*t; return coefA*coefB; }
    case 'sensor-cubic-coefficient-sum': { const r=n(a,'e'), s=n(a,'f'), measuredConstant=z, t=-measuredConstant/(r*s); const coefA=-(r+s+t), coefB=r*s+(r+s)*t; return coefA+coefB; }
    case 'root-product': return z/x;
    case 'root-square-sum': return (y/x)**2-2*z/x;
    case 'radical': {
      const shift=y, radicandShift=x;
      const linear=2*shift-1, constant=shift*shift-radicandShift, disc=linear*linear-4*constant;
      if(disc<0) throw new RangeError('No real radical-equation candidates.');
      const candidates=[(-linear-Math.sqrt(disc))/2,(-linear+Math.sqrt(disc))/2].filter(q=>q+shift>=0);
      if(candidates.length!==1) throw new RangeError('The radical equation must have one solution after checking the sign condition.');
      return candidates[0]!;
    }
    case 'hole-parameter': return -(x*y*y+z)/y;
    case 'rational-calibrate-inverse': { const parameter=(y*(n(a,'d')*x-n(a,'e'))-z)/x; return (-n(a,'f')*n(a,'e')-z)/(parameter-n(a,'f')*n(a,'d')); }
    case 'compound-percent-change': return ((1+x/100)*(1+y/100)-1)*100;
    case 'reverse-compound-percent-change': return z/((1+x/100)*(1+y/100));
    case 'exponential-expression-from-equal-powers': { const solution=(Math.log(z)*n(a,'e')-Math.log(x)*y)/(Math.log(x)-Math.log(z)*w); return Math.pow(n(a,'f'),solution)/n(a,'g'); }
    case 'exponential': return Math.log(z)/Math.log(x);
    case 'exponential-equal-powers': return (Math.log(z)*n(a,'e')-Math.log(x)*y)/(Math.log(x)-Math.log(z)*w);
    case 'inverse-quadratic': {
      const disc=y*y-4*x*(z-w); if(disc<0) throw new RangeError('No real roots.');
      const roots=[(-y-Math.sqrt(disc))/(2*x),(-y+Math.sqrt(disc))/(2*x)];
      const valid=roots.filter(q=>q>n(a,'e')); if(valid.length!==1) throw new RangeError('Restriction must select one root.'); return valid[0]!;
    }
    case 'vertex': return -y/(2*x);
    case 'quadratic-minimum-value': { const vx=-y/(2*x); return x*vx*vx+y*vx+z; }
    case 'ratio-update': return x*z/(y-x)+w;
    case 'pythagorean-area': return x*Math.sqrt(y*y-x*x)/2;
    case 'system-x': return (z*n(a,'e')-y*n(a,'f'))/(x*n(a,'e')-y*n(a,'d'));
    case 'linear-inverse': return x+(n(a,'e')-y)*(z-x)/(w-y);
    case 'root-difference': return Math.sqrt(y*y-4*x*z)/Math.abs(x);
    case 'root-square-sum-plus-separation': return (y/x)**2-2*z/x+Math.sqrt(y*y-4*x*z)/Math.abs(x);
    case 'rational-hole-value': return (x*x+y*x+z)/(x-w);
    case 'exponential-inverse': return (Math.log(z)-Math.log(y))/Math.log(x);
    case 'exp-observation-inverse': { const rate=Math.pow(z/x,1/(w-y)); return w+Math.log(n(a,'e')/z)/Math.log(rate); }
    case 'quadratic-vertex-value': return z-y*y/(4*x);
    case 'quadratic-integer-count': { const d=n(a,'d'), disc=y*y-4*x*(z-d); if(disc<0) return 0; const lo=Math.ceil((-y-Math.sqrt(disc))/(2*x)), hi=Math.floor((-y+Math.sqrt(disc))/(2*x)); return Math.max(0,hi-lo+1); }
    case 'context-quadratic-threshold-duration': {
      const threshold=n(a,'d'), start=n(a,'e'), end=n(a,'f');
      const c0=z-threshold, disc=y*y-4*x*c0;
      if(disc<0) return x>0 ? end-start : 0;
      if(disc===0) return x>0 ? end-start : 0;
      const r1=(-y-Math.sqrt(disc))/(2*x), r2=(-y+Math.sqrt(disc))/(2*x);
      const lo=Math.min(r1,r2), hi=Math.max(r1,r2);
      if(x<0) return Math.max(0,Math.min(end,hi)-Math.max(start,lo));
      return Math.max(0,Math.min(end,lo)-start)+Math.max(0,end-Math.max(start,hi));
    }
    case 'composition-inverse': { const candidates=[(Math.sqrt(z-w)-y)/x,(-Math.sqrt(z-w)-y)/x]; const valid=candidates.filter(q=>q>=n(a,'e')); if(valid.length!==1) throw new RangeError('The displayed domain boundary must select exactly one branch.'); return valid[0]!; }
    case 'composition-output-expression': { const candidates=[(Math.sqrt(z-w)-y)/x,(-Math.sqrt(z-w)-y)/x]; const valid=candidates.filter(q=>q>=n(a,'e')); if(valid.length!==1) throw new RangeError('The displayed domain boundary must select exactly one branch.'); return valid[0]!**2+z; }
    case 'discriminant-parameter': { const candidates=[y+Math.sqrt(4*x*z),y-Math.sqrt(4*x*z)]; const valid=candidates.filter(q=>q>n(a,'d')); if(valid.length!==1) throw new RangeError('The displayed parameter boundary must select one root.'); return valid[0]!; }
    case 'weighted-mean': return (x*y+z*w)/(y+w);
    case 'without-replacement': return x*(x-1)/(y*(y-1));
    case 'rate-comparison': return x/z-y/w;
    case 'pump-lead-doubling': { const rateA=x/z, rateB=y/w, lead=rateA*n(a,'e'); return lead/(rateA-rateB); }
    case 'linear-interpolation': return y+(w-y)*(n(a,'e')-x)/(z-x);
    case 'relative-frequency': return x/(x+y);
    case 'context-complement': return (x-y-z)*w/x;
    case 'mean-replacement': return x+(y-z)/w;
    case 'median-combined': return (x+y)/2;
    case 'median-affine': { const data=[x,y,z,w,n(a,'e'),n(a,'f')].map(v=>n(a,'g')*v*v+n(a,'h')*v).sort((p,q)=>p-q); return (data[2]!+data[3]!)/2; }
    case 'conditional-bayes': return (x*y)/(x*y+(1-x)*z);
    case 'circle-sector-area': return y*(x*x-n(a,'c')*n(a,'c'))/360;
    case 'similarity-scale': { const scale=y/x; return n(a,'c')*(scale*scale-1); }
    case 'triangle-perimeter': { const third=Math.sqrt(x*x+y*y-2*x*y*Math.cos(z*Math.PI/180)); return x+y+third; }
    case 'triangle-median-from-included-angle': { const oppositeSquared=x*x+y*y-2*x*y*Math.cos(z*Math.PI/180); return Math.sqrt(2*x*x+2*y*y-oppositeSquared)/2; }
    case 'trig-height': return x*Math.sin(y*Math.PI/180);
    case 'trig-area': return x*x*y*z/2;
    case 'cylinder-volume': return Math.PI*x*x*y;
    case 'cylinder-height': return y/(x*x);
    case 'cylinder-combined-volume': return y*(1+z*z);
    case 'triangle-side': return Math.sqrt(x*x+y*y-2*x*y*Math.cos(z*Math.PI/180));
    case 'coordinate-distance': return Math.sqrt((z-x)**2+(w-y)**2);
    case 'prism-surface-area': return 2*(x*y+x*z+y*z);
    case 'prism-material-cost': return 2*(x*y+x*z+y*z)*w*n(a,'e');
    default: throw new RangeError(`Unknown Exam 15 calculation ${m}.`);
  }
}
function validate(method: string): MathValidator {
  return (input): MathValidatorResult => {
    const a=obj(input), answer=solve(method,a);
    if (!Number.isFinite(answer)) throw new RangeError('Exam 15 calculation is not finite.');
    if (a.format==='spr') return {format:'spr',acceptedAnswers:[formatNumericAnswer(answer)]};
    const options=a.optionValues;
    if (typeof options!=='object'||options===null||Array.isArray(options)) throw new TypeError('Exam 15 MC option values are required.');
    const entries=options as Record<string,unknown>;
    const key=LETTERS.find(letter=>typeof entries[letter]==='number'&&Number(entries[letter])===Number(answer.toPrecision(12)));
    if(!key) throw new RangeError(`Exam 15 computed answer ${answer} is absent from the choices.`);
    return {format:'mc',correctAnswer:key};
  };
}
const ids = [
  'exam15.algebra.linear-equation-01','exam15.algebra.context-linear-model-02','exam15.algebra.system-sum-03','exam15.algebra.sequence-sum-04',
  'exam15.algebra.rational-linear-05','exam15.algebra.inequality-06','exam15.algebra.absolute-branch-07','exam15.algebra.context-model-inverse-08',
  'exam15.algebra.sequence-term-09','exam15.algebra.fractional-linear-10','exam15.algebra.context-rate-total-11','exam15.algebra.expression-eval-12',
  'exam15.algebra.parameter-system-13','exam15.advanced-math.context-discriminant-14','exam15.advanced-math.root-square-sum-15','exam15.advanced-math.radical-equation-16',
  'exam15.advanced-math.context-hole-17','exam15.advanced-math.exponential-18','exam15.advanced-math.inverse-quadratic-19','exam15.advanced-math.vertex-minimum-value-20',
  'exam15.problem-solving-and-data-analysis.ratio-update-21','exam15.geometry.right-triangle-area-22',
  'exam15.algebra.system-x-23','exam15.algebra.linear-inverse-24',
  'exam15.advanced-math.root-difference-25','exam15.advanced-math.rational-hole-value-26','exam15.advanced-math.exponential-inverse-27','exam15.advanced-math.quadratic-vertex-value-28',
  'exam15.advanced-math.composition-inverse-29','exam15.advanced-math.discriminant-parameter-30','exam15.advanced-math.restricted-quadratic-root-31','exam15.advanced-math.exponential-equation-32',
  'exam15.problem-solving-and-data-analysis.context-rate-difference-33','exam15.problem-solving-and-data-analysis.linear-interpolation-34','exam15.problem-solving-and-data-analysis.context-complement-35',
  'exam15.problem-solving-and-data-analysis.median-affine-36','exam15.problem-solving-and-data-analysis.weighted-mean-37','exam15.problem-solving-and-data-analysis.conditional-bayes-38',
  'exam15.geometry-and-trigonometry.circle-sector-area-39','exam15.geometry-and-trigonometry.similarity-scale-40','exam15.geometry-and-trigonometry.trig-area-41',
  'exam15.geometry-and-trigonometry.combined-cylinder-volume-42','exam15.geometry-and-trigonometry.triangle-side-43','exam15.geometry-and-trigonometry.prism-material-cost-44',
];
const methods = ['distributed-linear', 'line-through-points', 'inequality-integer-count', 'sequence-sum', 'rational-linear', 'compound-inequality-first-integer', 'absolute-both-branches-sum', 'taxed-model-inverse', 'sequence-term', 'fractional-linear', 'rate-total', 'quadratic-symmetric-root-sum-from-values', 'parameter-system', 'sensor-cubic-coefficient-sum', 'root-square-sum', 'radical', 'rational-calibrate-inverse', 'exponential-expression-from-equal-powers', 'inverse-quadratic', 'quadratic-minimum-value', 'reverse-compound-percent-change', 'pythagorean-area', 'system-x', 'linear-inverse', 'root-square-sum-plus-separation', 'rational-hole-value', 'exp-observation-inverse', 'quadratic-integer-count', 'composition-output-expression', 'context-quadratic-threshold-duration', 'inverse-quadratic', 'exponential-equal-powers', 'pump-lead-doubling', 'linear-interpolation', 'context-complement', 'median-affine', 'weighted-mean', 'conditional-bayes', 'circle-sector-area', 'similarity-scale', 'trig-area', 'cylinder-combined-volume', 'triangle-median-from-included-angle', 'prism-material-cost'];
export const EXAM_15_MATH_VALIDATORS: Readonly<Record<string, MathValidator>> = Object.freeze(Object.fromEntries(ids.map((id,i)=>[id,validate(methods[i]!)])));
export const EXAM_15_VALIDATOR_IDS = Object.freeze(ids);
