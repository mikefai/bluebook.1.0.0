# Task 20A — Exam 15 Math Module 1 Authoring Record

Scope: 22 original Module 1 questions and their independent validators. Every item uses original synthetic content metadata. The validator arguments contain only displayed givens and, for MC, the displayed choice values; no expected answer is passed to a validator. Validator IDs are assigned by item order in `exam15.ts` and map one-to-one to the module items.

## Item review

| # / validator | Key and independent derivation | MC distractor rationale (SPR: n/a) | Domain / context | Difficulty evidence |
|---|---|---|---|---|
| 01 `exam15.algebra.linear-equation-01` | C, 11: expand to 10x−22=3x+55, then 7x=77. | 9 miscollects after distribution; 77 stops before division; 7 reports the coefficient difference. | Algebra / no | Hard: distribute, collect variables, isolate and check. |
| 02 `exam15.algebra.context-linear-model-02` | B, 55: slope=(43−19)/(7−3)=6; 43+2(6)=55. | 49 advances one day; 61 advances three; 31 starts from the day-3 count and advances two. | Algebra / yes | Very hard: infer a model from separated observations and extrapolate beyond both observed times. |
| 03 `exam15.algebra.system-sum-03` | D, 9: solve inequalities to −2≤x≤6 and count nine integers inclusively. | 7 excludes endpoints; 10 adds one; 8 is 6−(−2), missing inclusive +1. | Algebra / no | Hard: intersect two bounds and count integer values. |
| 04 `exam15.algebra.sequence-sum-04` | A, 252: d=(35−11)/6=4; a₁=−1, a₁₂=43; sum=12(42)/2=252. | 276 treats observed terms as endpoints; 396 treats a₄ as a₁; 42 reports the endpoint sum but omits the term-count factor and average. | Algebra / no | Very hard: infer a progression from nonconsecutive terms, backtrack and advance to both requested endpoints, then sum. |
| 05 `exam15.algebra.rational-linear-05` | A, 13/3: multiply by 8 to obtain 5x+1=2x+14, then 3x=13. | 4 rounds the exact result; 13 reports the numerator; 52 reports the pre-collection right side. | Algebra / no | Hard: clear unequal denominators and preserve signs while collecting terms. |
| 06 `exam15.algebra.inequality-06` | SPR 8: the displayed boundary equation 4x−9=23 gives 4x=32. | n/a | Algebra / no | Hard: identify and solve the equality boundary associated with a strict linear inequality. |
| 07 `exam15.algebra.absolute-branch-07` | C, 13/3: split at −4 and 2/3; domain retains −7/3 and20/3, whose signed sum is13/3. | 9 adds absolute root values; −7/3 reports one root;22/3 copies the RHS offset. Choice labels are exact fractions. | Algebra / no | VH: resolve two absolute values, filter by domain, sum roots. |
| 08 `exam15.algebra.context-model-inverse-08` | D,10 sheets: infer $7 rate/$4 fee; remove tax, 81.40/1.10=74; solve 74=4+7n. | 8.75 uses wrong rate8;11 ignores fee;74 reports pre-tax dollars. | Algebra / yes | VH: infer model, reverse tax, invert price. |
| 09 `exam15.algebra.sequence-term-09` | B, 97: d=(57−22)/(12−5)=5; a₂₀=57+8(5). | 92 advances 7 steps; 102 advances 9 steps; 87 backtracks from a₁₂. | Algebra / no | Hard: use index spacing rather than term values to extrapolate an arithmetic sequence. |
| 10 `exam15.algebra.fractional-linear-10` | A, 5: 11x−8=7x+12 gives 4x=20. | 4 uses the constant difference as x; 20 reports 4x; 3 subtracts 8 instead of adding it. | Algebra / no | Hard: collect variable and constant terms on opposite sides without conflating coefficients and values. |
| 11 `exam15.algebra.context-rate-total-11` | C, 58: first conveyor 5·8=40; second runs 6 minutes for 18; total 58. | 64 lets both run 8 minutes; 18 or 40 omits one conveyor. | Algebra / yes | Hard: distinguish operating durations in a staggered-rate context before combining totals. |
| 12 `exam15.algebra.expression-eval-12` | B,4: substitute to get 2(x−2)²=40; two real roots symmetric about2 sum to4. | 2 reports center;20 squared radius;2√20 root difference rather than sum. | Algebra / no | VH: substitute, isolate square, verify real branches, use symmetry. |
| 13 `exam15.algebra.parameter-system-13` | SPR 28/5: y=2 gives 5x+6=34, hence x=28/5. | n/a | Algebra / no | Very hard: substitute a constrained variable into a system and retain an exact fractional result. |
| 14 `exam15.advanced-math.context-discriminant-14` | B,−7: P(0)=12 supplies the constant; roots−2,3 imply third root2; a=−3,b=−4, so a+b=−7. | 7 reverses both signs;−4 reports b;−3 reports a. | Advanced Math / yes | VH: use measurement for root product, derive third zero, apply two coefficient identities. |
| 15 `exam15.advanced-math.root-square-sum-15` | C, 148/9: Vieta gives sum=14/3 and product=8/3; r²+s²=(r+s)²−2rs=148/9. | 196/9 omits −2rs; 8/3 reports product; 14/3 reports sum. | Advanced Math / no | Hard: combine both Vieta relationships with a symmetric-polynomial identity. |
| 16 `exam15.advanced-math.radical-equation-16` | SPR 4: squaring gives (x−4)(x+1)=0; RHS requires x≥1, leaving 4, which checks. | n/a | Advanced Math / no | Very hard: establish a sign condition before squaring, solve the quadratic, and reject the extraneous candidate. |
| 17 `exam15.advanced-math.context-hole-17` | C,5: calibration gives p=1; target (x+5)/(x−1)=2.5 gives x=5. | 4 repeats calibration input;10/3 drops denominator shift;2.5 copies output as input. | Advanced Math / yes | VH: calibrate parameter then invert rational rule. |
| 18 `exam15.advanced-math.exponential-18` | SPR 4: logs give x=5/4; then 16^x/8=2^5/2^3=4. | n/a | Advanced Math / no | VH: normalize bases, solve exponent, evaluate a second power expression. |
| 19 `exam15.advanced-math.inverse-quadratic-19` | A, 4: roots of (x−4)(x+2)=0 are 4 and −2; x>0 selects 4. | −2 ignores the restriction; 1 is the mean of the roots; 6 sums their absolute values. | Advanced Math / no | Hard: solve both quadratic branches and apply the domain condition. |
| 20 `exam15.advanced-math.vertex-minimum-value-20` | SPR −11: vertex input is −b/(2a)=3; f(3)=18−36+7=−11. | n/a | Advanced Math / no | Hard: determine the vertex input, then evaluate the original quadratic there. |
| 21 `exam15.problem-solving-and-data-analysis.ratio-update-21` | D,100: combined multiplier1.008; original reading=100.8/1.008=100. | 90 reverses only +12%;112.896 multiplies final by1.12;0.8 reports net percent change. | PSDA / yes | VH: combine adjustments and reverse the total multiplier. |
| 22 `exam15.geometry.right-triangle-area-22` | B, 54: missing leg √(15²−9²)=12; area=(9·12)/2=54. | 108 omits the half; 67.5 uses hypotenuse as second leg; 15 reports hypotenuse. | Geometry and Trigonometry / yes | Hard: infer a missing perpendicular side from the hypotenuse before computing area. |

## Independent validator and answer handling

The validator switch derives each result from the coefficients, observations, restrictions, or dimensions represented by the stem. MC validation recomputes the result and locates it among the displayed choice values. SPR validation recomputes the numeric answer from givens; fractional results are reduced by the shared rational answer comparison. The answer is never supplied as an input to a validator.

## Quota plan for Module 2

| Combined blueprint target | Module 1 | Remaining for Module 2 |
|---|---:|---:|
| Multiple choice / SPR | 17 / 5 | 16 / 6 |
| Algebra / Advanced Math / PSDA / Geometry-Trig | 13 / 7 / 1 / 1 | 2 / 8 / 6 / 6 |
| Contextual | 7 | 7 |
| Substantively Very Hard | 9 substantive | 12 conservative substantive items (Round 3 count) |

Module 1 is assembled with Module 2 in Exam 15. The former 16/7 SPR regression was moved to a direct formatter/evaluator test when items 05 and 09 were converted to MC for the governing 17/5 Module 1 quota. Final focused tests and repository checks are recorded in `task-20-report.md`.

## Exam-wide content audit and Module 2 manual review

The full machine audit is [exam-15.md](exam-15.md): Exam 15 loaded 98 items and has 0 blocking findings. The focused contract also recomputes every Math key independently, checks the 44-question module assembly, quotas, source metadata, answer distribution, repository publication and near-duplicate threshold. The M1 manual appendix above was updated to the governing 17 MC / 5 SPR module quota; M2 has 16 MC / 6 SPR. Module 2 has 2 Algebra, 8 Advanced Math, 6 PSDA and 6 Geometry items; 7 contextual items. The Round 3 conservative review counts 9 substantive VH in M1 and 12 in M2 (21 total); exactly 14 Math items have substantive context.

| M2 item / validator | Key and independent derivation | Distractor arithmetic | Domain / context | Difficulty evidence |
|---|---|---|---|---|
| 01 `system-x-23` | C, $23/5: set m=d+2 in 3m+2d=19, giving 5d=13 and m=23/5. | $13/5 is d; 19/3 ignores drink tickets; 5 is the price difference. | Algebra / yes | VH: translate both facts, substitute, solve, then recover requested price. |
| 02 `linear-inverse-24` | C, 7: slope=(55−13)/(9−3)=7; intercept=−8; 41=7x−8 gives x=7. | 5 and 6 use wrong slope steps; 8 advances too far. | Algebra / no | Hard: infer slope and intercept from observations, then invert the model. |
| 03 `root-difference-25` | D,32: Vieta gives r²+s²=49−20=29; discriminant gives |r−s|=3; total32. | 29 omits separation;3 omits square sum;49 squares root sum only. | Advanced Math / no | VH: synthesize a Vieta identity and discriminant root separation. |
| 04 `rational-hole-value-26` | B, 8: factor x²+2x−8=(x+4)(x−2); cancel only for x≠2; evaluate 4+4. | 6 uses denominator as result; 12 multiplies factors without dividing; 4 repeats input. | Advanced Math / no | Hard: factor, respect excluded input and evaluate the reduced expression. |
| 05 `exponential-inverse-27` | A, 4: Q(3)/Q(1)=9 over two steps, so b=3; A=4; 324/4=81=3⁴. | 3 repeats the observation time; 5 adds a step without checking output; 81 is the normalized output. | Advanced Math / no | VH: infer per-step factor, initial scale and solve a new exponential output. |
| 06 `quadratic-vertex-value-28` | A, −5: complete square 2(x−2)²−5, whose minimum is −5. | 3 is f(0); −8 is coefficient; 5 loses the sign. | Advanced Math / no | VH: complete square, use nonnegative term and identify attained minimum. |
| 07 `composition-inverse-29` | D,61: domain selects x=3; evaluate x²+f(x)=9+52. | 55 uses x+f(x);49 uses f(x)−x;52 reports f(x) alone. | Advanced Math / no | VH: undo composition, choose branch, evaluate combined quantity. |
| 08 `discriminant-parameter-30` | B,4 seconds: −2t²+12t+5>15 ⇔ −t²+6t−5>0 ⇔ t²−6t+5<0 ⇔ (t−1)(t−5)<0; interval (1,5) lies in 0–6. | 5 reports later crossing;1 reports first;6 reports full window. | Advanced Math / yes | VH: translate threshold, solve interval, clip to window, measure duration. |
| 09 `quadratic-root-difference-31` | C, 3: roots of x²−5x+6 are 2 and 3; strict x>2 selects 3. | 2 is boundary; 2.5 averages roots; 5 sums roots. | Advanced Math / no | Hard: factor, solve two roots, apply strict inequality and check survivor. |
| 10 `exponential-equation-32` | B, −8/3: 4^(2x+5)=2^(4x+10); equate x+2=4x+10. | −8 omits division by 3; −3 divides by wrong difference; 8/3 loses sign. | Advanced Math / no | Hard: normalize bases, equate exponents and solve a signed fractional linear equation. |
| 11 `context-rate-difference-33` | D,115 min: rates23 and22.4; initial lead69; difference0.6; additional69/0.6=115. | 72 raw volume difference;14 uses112/8;0.6 reports rate, not elapsed time. | PSDA / yes | VH: derive rates and staggered lead, then solve elapsed time. |
| 12 `linear-interpolation-34` | D, 18.2: slope=12/5; y=11+(5−2)(12/5)=91/5. | 14 uses slope 1; 17 rounds slope to 2; 30.2 extrapolates past x=7. | PSDA / no | Hard: derive rate from two spaced points, then interpolate at a third input. |
| 13 `context-complement-35` | A, 5/16: remaining=80−18−12=50; half=25; 25/80=5/16. | .5 is conditional rate; .25 applies it to half total; .3 rounds exact fraction. | PSDA / yes | VH: form complement group, apply conditional percentage and convert to full-sample frequency. |
| 14 `median-affine-36` | D,−25.5: transform all values by x²−20x, sort −96,−84,−51,0,189,800; average middle pair. | 17 is untransformed median;−51 transforms17 alone;−42 assumes original ordering. | PSDA / no | VH: nonmonotonic transform, reorder, compute even-sample median. |
| 15 `weighted-mean-37` | D, 69.5: first total 7·68=476; add 80 to get 556; divide by 8. | 68 ignores new item; 70 rounds; 74 averages group summaries without weighting. | PSDA / no | Hard: infer total from mean and count, update total and denominator, then divide. |
| 16 `conditional-bayes-38` | B, .6: wireless and rechargeable share=.4·.75=.3; nonwireless rechargeable share=.6·1/3=.2; conditional=.3/(.3+.2)=.6. | .3 is joint share only; .5 is total rechargeable share; .4 is overall wireless share. | PSDA / yes | VH: calculate two joint shares, combine the conditional denominator and divide. |
| 17 `circle-sector-area-39` | SPR 30: 75/360=5/24; full area=144π; sector=30π, then divide by π. | n/a | Geometry and Trigonometry / yes | VH: angle fraction, full-circle area, sector product and coefficient extraction. |
| 18 `similarity-scale-40` | SPR 96: side scale=36/12=3; area scale=9; large area=108; increase=108−12=96. | n/a | Geometry and Trigonometry / no | VH: transfer linear scale to area, calculate larger area, subtract original. |
| 19 `trig-area-41` | SPR 150: legs=25(3/5)=15 and 25(4/5)=20; area=15·20/2=150. | n/a | Geometry and Trigonometry / no | Hard: recover two perpendicular legs from complementary ratios, then find area. |
| 20 `combined-cylinder-volume-42` | SPR 90: h=72/3²=8; second radius=1.5 gives 18π; combined coefficients 72+18=90. | n/a | Geometry and Trigonometry / no | VH: infer common height, scale radius, calculate second volume and combine. |
| 21 `triangle-side-43` | SPR √129/2: Law of Cosines gives third side²49; median identity gives m²=(50+128−49)/4=129/4. | n/a | Geometry and Trigonometry / no | VH: combine Law of Cosines with median-length identity. |
| 22 `prism-material-cost-44` | SPR $22.56: one box area=94; three require 282 cm²; cost=282(.08)=$22.56. | n/a | Geometry and Trigonometry / yes | Hard: find all face-pair area, scale to three boxes, then multiply by material rate. |

## Independent solver and exact-answer review

Each validator receives only the displayed numeric givens and the MC choice values. No expected answer is provided to any validator. Module 2 validator indices are offset by 22 in the factory, so Module 2 cannot receive an M1 validator. MC values are normalized to 12 significant digits consistently with solver comparison; exact displayed choices remain in the stems/options. SPR answers use a reduced nearby rational formatter; 16/7 is covered directly by formatter and evaluator regression for exact, 3-place accepted, and rejected 2-place inputs.

## Verification results

- `npm run test:run -- tests/content/exam-15.test.ts` — PASS, 5 tests.
- `npm run audit:content -- --exam 15 --write-report` — PASS; 98 questions loaded, 0 blocking findings. Audit output: [exam-15.md](exam-15.md).
- `npm run typecheck` — PASS (`tsc --noEmit`).
- `npm run guard:current` — PASS; all 19 protected files unchanged.
- `git diff --check` — PASS; no whitespace errors.

## Round 1 review corrections (supersede affected rows above)

| M2 item | Current derivation and distractor/check notes | Context / difficulty |
|---|---|---|
| 01 | Correct meal-ticket price remains 23/5; the distractor 2 is the stated price difference. | Contextual; two-equation substitution and requested-variable recovery. |
| 02 | Correct input remains 7; distractors are 41/7 (drops intercept), 9 (copies observed input), and 13 (copies output). | Noncontextual; downgraded from VH because inverse linear modeling is routine. |
| 04 | Correct value remains 8; distractors 2, 16 and 4 respectively report denominator, undivided numerator-factor product and input. | Noncontextual; factor, respect exclusion, evaluate. |
| 05 | Exponential model question is now stated without a scenario label. The first observation is at t=1; solve target Q(t)=324 to obtain t=4. | Noncontextual; infer base and scale, then invert. |
| 06 | Count integer x satisfying 2x²−8x+3≤−1. Completing square gives (x−2)²≤2; integers 1,2,3, count 3. | Noncontextual VH; completing square, interval conversion and integer count. |
| 07 | Function inverse uses displayed x≥−1/2 to select x=3. The validator receives this boundary; altered target/domain assertions exercise it. | Noncontextual VH; undo vertical shift/square, branch select, solve inner linear expression. |
| 08 | Tangency gives (k−4)²−48=0; the displayed k>4 selects 4+√48, authored as `4+4√3`. Validator receives the boundary. | Contextual VH; discriminant, two branches and restriction. |
| 10 | Bare equation 2^(x+2)=4^(2x+5) solves to −8/3, authored as `−8/3`; removed calibration label and contextual tag. | Noncontextual Hard; normalize bases and solve. |
| 11 | A starts 3 minutes earlier, giving 69 L lead. Rates are 23 and 22.4 L/min; gaining another 69 L at 0.6 L/min takes 115 minutes. Distractors 72 (raw volume difference), 14 (112/8), and 1 (rounded rates). | Contextual VH; staggered lead plus relative rate. |
| 12 | Interpolation key remains 18.2; downgraded from VH after review. | Noncontextual Hard. |
| 14 | All six displayed values are passed to the validator. Sorted middle pair 14,20 transforms to 37,55; median is 46. Altering one displayed value changes the validator result. | Noncontextual VH; select middle pair, apply affine map, recompute median. |
| 16 | Rechargeable-device probability question now describes stock selection. Joint shares .3 and .2 give conditional probability .3/.5=.6. | Contextual VH; combine strata and condition on total. |
| 17 | Annular garden sector uses radii 12,5 and angle 75°: (75/360)(12²−5²)=595/24 after division by π. | Contextual VH; subtract disk areas, apply angular fraction and retain exact coefficient. |
| 18 | Validator receives both side lengths, including the displayed 36; scale 36/12=3, area increase 12(3²−1)=96. An altered 24 side produces 36. | Noncontextual VH; derive scale, square for area, subtract original. |
| 20 | Shared height is 72/3²=8; halved radius 1.5 gives second volume 18π; combined coefficient is 90. | Noncontextual VH; derive height, scale radius, combine volumes. |
| 21 | Law of Cosines gives third side 7; adding 5+8+7 gives perimeter 20. | Noncontextual VH; derive side from included angle, take positive root, sum sides. |
| 22 | Gift-box setting is retained as a substantive context: surface area 94 cm² per box, 282 cm² total, cost $22.56. | Contextual Hard; area, quantity and unit cost. |

M2 source flags mark 7 contextual items: 01, 08, 11, 13, 16, 17 and 22. The conservative substantive VH tally is 12: 01, 03, 05, 06, 07, 08, 11, 14, 16, 17, 20 and 21. It excludes routine inverse modeling, root filtering, base normalization, interpolation, weighted averaging, complement-only calculation and formula-only items. Combined with 9 substantive M1 items, the conservative total is 21; both modules have 7 contextual items (14 total). Focused contract has 5 tests, including altered-input coverage for M2-07, M2-08, M2-14 and M2-18.

## Round 2 correction (supersedes affected manual rows)

| Item | Updated key and checked derivation | Review classification |
|---|---|---|
| M1-03 | Key9; inclusive integer interval [−2,6]. Distractor8 is the endpoint distance without +1. | Hard. |
| M1-05 | Key13/3; distractor14 is the expanded RHS constant2·7. | Hard. |
| M1-07 | Key13/3; absolute-value branches with the displayed x+4 shift yield −7/3 and20/3. Validator receives shift4. | VH. |
| M1-08 | Key10; derive rate/fee, divide taxed bill81.40 by1.10, solve for sheet count. | VH, contextual. |
| M1-12 | Key4; substituted equation gives (x−2)²=20, two real roots centered at2 sum to4; coefficients2 and3 are validator givens. | VH. |
| M1-14 | Key10; zero-error settings1,−2 and cubic constant imply third root3; a=−2,b=−5. Distractor5 is |b|. | VH, contextual. |
| M1-17 | KeyD=5; p=1 and (x+5)/(x−1)=2.5 yield x=5. | VH, contextual. |
| M1-18 | SPR4 after solving x=5/4 and evaluating16^x/8. | VH. |
| M1-21 | KeyC=100; combined adjustment1.008, reverse from100.8 to starting value100. | VH, contextual. |
| M2-07 | KeyD=61; selected x=3, then x²+f(x)=9+52. Distractor52 reports f(x) only. | VH. |
| M2-08 | KeyB=4 seconds: fountain threshold inequality gives1<t<5 in the 0–6 test window. | VH, contextual; distinct from repeated-root/discriminant work. |
| M2-11 | Distractor0.6 is the rate difference, not elapsed time. Other distractors 72=184−112 and14=112/8. | VH, contextual. |
| M2-14 | KeyD=−25.5: transform six values with x²−20x, sort outputs, average −51 and0. | VH; nonmonotonic transform plus median. |
| M2-21 | SPR √129/2: third side squared49; median squared129/4. | VH; Law of Cosines plus median identity. |

Round 3 conservative substantive VH counts: 9 M1 and 12 M2 (21 total). The M2 count is the 11 previously credited items plus upgraded M2-03; context remains 7 per module, 14 total, with M1-14 grounded in a measured sensor deviation and M2-08 in the fountain operating window.
