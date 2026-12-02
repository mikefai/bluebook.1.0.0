import { buildMcQuestion } from '../../builders';
import type { ChoiceLetter, ReadingWritingMultipleChoiceQuestion } from '../../../domain/types';

interface WrongOption {
  readonly text: string;
  readonly trap: string;
  readonly explanation: string;
}

type ItemDraft = Omit<
  ReadingWritingMultipleChoiceQuestion,
  'id' | 'examId' | 'section' | 'module' | 'format' | 'choices' | 'correctAnswer' | 'distractorRationales' | 'source'
> & {
  readonly key: ChoiceLetter;
  readonly answer: string;
  readonly wrongOptions: readonly [WrongOption, WrongOption, WrongOption];
};

const SOURCE: ReadingWritingMultipleChoiceQuestion['source'] = Object.freeze({
  kind: 'original',
  label: 'Original hypothetical passage written for this exam; all people, institutions, and events are invented.',
});

function buildItem(index: number, draft: ItemDraft): ReadingWritingMultipleChoiceQuestion {
  const choices = {} as Record<ChoiceLetter, string>;
  const distractorRationales: Partial<Record<ChoiceLetter, string>> = {};
  let wrongIndex = 0;

  for (const letter of ['A', 'B', 'C', 'D'] as const) {
    if (letter === draft.key) choices[letter] = draft.answer;
    else {
      const wrong = draft.wrongOptions[wrongIndex++]!;
      choices[letter] = wrong.text;
      distractorRationales[letter] = 'Trap: ' + wrong.trap + ' — ' + wrong.explanation;
    }
  }

  const { key, answer: _answer, wrongOptions: _wrongOptions, ...content } = draft;
  const question = buildMcQuestion({
    ...content,
    id: 'sat14-rw-m2-' + String(index).padStart(2, '0'),
    examId: 14,
    section: 'reading-writing',
    module: 2,
    source: SOURCE,
    choices,
    correctAnswer: key,
    distractorRationales,
  });
  if (question.section !== 'reading-writing') throw new Error('Exam 14 RW builder returned a non-RW question.');
  return question;
}

const DRAFTS: readonly ItemDraft[] = [
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'word-in-context', difficulty: 'hard', key: 'A',
    passage: 'During a fictional volcanic survey, a geologist calls a lava seam “vesicular.” Close images show small rounded cavities where gas bubbles escaped before the rock hardened; the seam’s outer surface is smooth, and its mineral mix matches adjacent rock.',
    stem: 'As used in the text, “vesicular” most nearly means',
    answer: 'marked by many small cavities',
    wrongOptions: [
      { text: 'composed of several distinct minerals', trap: 'confusing visible cavities with mineral composition', explanation: 'The seam’s mineral mix matches adjacent rock; the images show cavities left by escaped gas.' },
      { text: 'cut through by long fractures', trap: 'confusing rounded cavities with cracks', explanation: 'The images show small rounded cavities rather than long breaks in the rock.' },
      { text: 'polished by water after the rock hardened', trap: 'mistaking a smooth exterior for the texture inside the seam', explanation: 'The passage describes cavities inside the lava seam and gives no evidence that water polished it.' },
    ],
    solution: 'The images show small rounded openings left by gas bubbles before the lava hardened. “Vesicular” therefore describes rock containing cavities, not a difference in mineral composition, fractures, or a polished surface.',
    strategy: 'Use the image description to identify the rock feature named by the geologist.',
    difficultyEvidence: ['The reader must map a technical geological term to the feature described in the images.', 'The smooth exterior and matching mineral mix distinguish the cavities from surface texture or composition.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'rhetorical-purpose', difficulty: 'hard', key: 'B',
    passage: 'A fictional historian quotes a guild rule that limited how many apprentices one master could supervise. The historian then notes that the rule exempted workshops whose apprentices were relatives of the master, a clause omitted from later summaries of the rule.',
    stem: 'Why does the historian mention the exemption?',
    answer: 'To show that the rule’s formal limit applied differently across workshops',
    wrongOptions: [
      { text: 'To prove that every master supervised only relatives', trap: 'generalizing one exemption to all workshops', explanation: 'the clause exempts some workshops; it does not say every apprentice was related to a master.' },
      { text: 'To establish that later summaries were written by apprentices', trap: 'inventing the summaries’ authorship', explanation: 'the passage says what the summaries omit, not who wrote them.' },
      { text: 'To show that the guild abolished the supervision limit after adopting the rule', trap: 'turning an exception into repeal', explanation: 'the limit remains in the rule for workshops that do not meet the exemption.' },
    ],
    solution: 'The exemption narrows the rule’s reach: workshops with related apprentices were treated differently from other workshops. The historian uses it to complicate a summary that presents the limit as universal.',
    strategy: 'Compare the general rule with the specific group excluded from it.',
    difficultyEvidence: ['The reader must distinguish a rule’s general limit from a named exception.', 'The passage says summaries omit the exception but gives no evidence about their authors or a later repeal.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'compare-author-claims', difficulty: 'very-hard', key: 'A',
    passage: 'Two fictional philosophers discuss idealized models. Ren argues that a model can clarify a principle by removing details that vary from case to case. Lior accepts that use but warns that readers may mistake the simplified model for a full description of how people actually behave.',
    stem: 'How does Lior’s position relate to Ren’s?',
    answer: 'Lior accepts simplification’s value but warns that a model leaves out details of actual behavior.',
    wrongOptions: [
      { text: 'Lior accepts simplified models for clarity but suggests that omitted details usually have little effect on the behavior being modeled.', trap: 'understating the limit Lior places on a simplified account', explanation: 'Lior warns that readers may mistake the model for a full description of actual behavior.' },
      { text: 'Lior argues that models should preserve every variation, even if doing so obscures the principle.', trap: 'reversing the stated benefit and inventing a recommendation', explanation: 'Ren says models clarify by removing varying details, and Lior does not reject that use.' },
      { text: 'Lior believes a clear principle lets the model predict people’s behavior in every case.', trap: 'reversing a limit on scope into universal prediction', explanation: 'Lior warns against treating the simplified model as a complete account of behavior.' },
    ],
    solution: 'Lior shares Ren’s view that removing variable details can clarify a principle, but adds that a simplified model should not be mistaken for a complete account of how people behave. The scope warning neither rejects the model nor makes it universally predictive.',
    strategy: 'Separate the use Ren and Lior share from the limit Lior adds, then reject options that reverse either part.',
    difficultyEvidence: ['The reader must preserve both the shared claim about clarity and Lior’s separate warning about scope.', 'Each alternative changes one relation: it dismisses omitted details, rejects simplification, or expands the model into a universal predictor.', 'The answer requires comparing a benefit with a qualification rather than matching one repeated phrase.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'rhetorical-purpose', difficulty: 'hard', key: 'D',
    passage: 'In a fictional story, a climber tells her brother that the summit was not as difficult as the descent. At dinner she describes every loose stone on the path down, yet when he asks about the view from the top, she says only that the clouds moved quickly.',
    stem: 'Why does the author give much more detail about the descent than about the summit view?',
    answer: 'To foreground the part of the climb the climber describes as more difficult while keeping the summit in the account.',
    wrongOptions: [
      { text: 'To show that the brother witnessed the descent and can confirm the climber’s account.', trap: 'assigning an observation to the brother', explanation: 'The brother asks about the view but is not described as joining or witnessing the climb.' },
      { text: 'To cast doubt on whether the climber reached the summit by making her account of the view brief.', trap: 'treating a short description as evidence of an event that did not occur', explanation: 'The climber discusses the view from the summit; the passage gives no reason to doubt she reached it.' },
      { text: 'To shift the narration to the brother’s perspective during the dinner conversation.', trap: 'confusing dialogue with a change in narrative perspective', explanation: 'The account remains focused on the climber’s experience and gives no access to the brother’s thoughts.' },
    ],
    solution: 'The climber says the descent was more difficult and then describes its loose stones in detail, while giving only a brief account of the view. The contrast foregrounds the more demanding part without removing the summit from the story.',
    strategy: 'Connect the detail the author emphasizes to the climber’s explicit comparison, and avoid adding a new viewpoint or event.',
    difficultyEvidence: ['The reader must connect the explicit comparison of difficulty with the unequal descriptive detail.', 'The short summit description remains part of the account, so the contrast foregrounds the descent rather than erasing the summit.', 'The question asks about the author’s selection of detail, not an unsupported feeling or event.'],
  },
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'function-of-sentence', difficulty: 'hard', key: 'D',
    passage: 'A fictional biologist explains that some desert lizards change the angle of their bodies during the day. The behavior does not lower the surrounding air temperature; instead, it changes how much of the lizard’s surface is exposed to direct sunlight at different hours.',
    stem: 'What role does the second sentence play in the text?',
    answer: 'It rejects air temperature as the mechanism and points to changing sunlight exposure instead.',
    wrongOptions: [
      { text: 'It introduces evidence that the lizards alter the temperature of the desert air.', trap: 'reversing the explicit denial', explanation: 'the sentence says the behavior does not lower the surrounding air temperature.' },
      { text: 'It explains why the lizards migrate to a cooler region at midday.', trap: 'inventing migration and a destination', explanation: 'the passage describes a change in body angle, not movement to another region.' },
      { text: 'It gives an example of the lizards changing their color to match the ground.', trap: 'confusing orientation with coloration', explanation: 'the stated mechanism is changing surface exposure, not changing color.' },
    ],
    solution: 'The second sentence rules out changing the surrounding air as the mechanism and names a different effect: altering exposure to direct sunlight. It narrows the explanation of the behavior.',
    strategy: 'Identify the rejected explanation first, then state the mechanism the sentence supplies.',
    difficultyEvidence: ['The reader must separate air temperature from the lizard’s exposure to sunlight.', 'The sentence both rejects a plausible mechanism and specifies the supported one.', 'The passage gives no evidence for migration or color change.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'word-in-context', difficulty: 'hard', key: 'B',
    passage: 'A fictional treaty called the coastal province’s annual payment “nominal.” The historian explains that the sum was small compared with the province’s revenue, yet the treaty still required the payment each year as a sign of political dependence.',
    stem: 'As used in the text, “nominal” most nearly means',
    answer: 'small but required',
    wrongOptions: [
      { text: 'small in amount but subject to annual negotiation by provincial leaders', trap: 'adding a negotiable condition to a fixed treaty obligation', explanation: 'The treaty requires the payment each year and does not describe annual negotiation.' },
      { text: 'a substantial share of the province’s annual revenue', trap: 'reversing the stated comparison of scale', explanation: 'The historian says the sum was small compared with provincial revenue.' },
      { text: 'a discretionary payment offered after provincial leaders made a request', trap: 'treating the payment as optional rather than a standing obligation', explanation: 'The treaty specifies an annual payment rather than a payment triggered by a request.' },
    ],
    solution: 'The treaty made the payment mandatory, although its amount was small relative to provincial revenue. “Nominal” therefore describes a small formal payment, not an optional or uncollected one.',
    strategy: 'Reconcile the size of the payment with the treaty’s stated obligation.',
    difficultyEvidence: ['The reader must keep the payment’s small scale separate from its legal requirement.', 'The political meaning of the payment does not make it optional or equal to total revenue.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'text-structure', difficulty: 'hard', key: 'C',
    passage: 'A fictional essay about old harbor charts opens with a curator examining a map drawn decades earlier. It then reproduces an explorer’s field journal, where a local guide calls a pale blank area marshland. A final note, written years later by another surveyor, says the area was left unmeasured because the tides made crossing dangerous; no source verifies the guide’s description.',
    stem: 'How does the essay’s sequence shape the reader’s interpretation of the blank area on the chart?',
    answer: 'The later note reframes the blank as a limit of measurement, while leaving the guide’s description of the terrain unverified.',
    wrongOptions: [
      { text: 'It confirms that the guide’s description was accurate because the later surveyor crossed the area at a safe tide.', trap: 'turning an unverified description into a confirmed measurement', explanation: 'The later note says the area remained unmeasured because of the tides.' },
      { text: 'It establishes that the curator had read the surveyor’s note before examining the chart.', trap: 'assigning knowledge from a later passage to the opening scene', explanation: 'The essay presents the curator first and introduces the surveyor’s note only in its final section.' },
      { text: 'It shows that the surveyor rejected the guide’s account and identified the blank as open water.', trap: 'inventing a competing terrain description', explanation: 'The later note explains why the area was unmeasured but does not identify its terrain.' },
    ],
    solution: 'The essay first offers the guide’s description, then supplies a later surveyor’s reason that the area was never measured. This sequence changes the blank from a simple omission into evidence of an observational limit, without proving that the guide’s label was correct.',
    strategy: 'Track the chart, the guide’s interpretation, and the later note separately before deciding what the sequence establishes.',
    difficultyEvidence: ['The reader must connect the surveyor’s explanation of the blank to the guide’s separate terrain description.', 'The note explains why the chart lacks a measurement but does not verify what the blank area contained.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'interpret-results', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional astronomy team counted small craters on two regions of the same moon. Region X had more craters per measured area, but its surface also contained several overlapping lava flows. The team notes that a later flow can cover older craters and that the two regions have not been dated independently.',
    stem: 'Which conclusion is best supported by the observations?',
    answer: 'The crater counts alone cannot establish which region has the older surface.',
    wrongOptions: [
      { text: 'Region X is older because it has more visible craters per area.', trap: 'applying a simple count without accounting for resurfacing', explanation: 'overlapping lava flows can cover older craters, and the regions were not independently dated.' },
      { text: 'Region X is younger because any lava flow erases every crater.', trap: 'turning a partial masking effect into total removal', explanation: 'the passage says a later flow can cover older craters, not that it erases all craters.' },
      { text: 'Both regions formed at exactly the same time because they are on one moon.', trap: 'assuming a shared body implies a shared surface age', explanation: 'the team has not dated the regions and does not claim they formed together.' },
    ],
    solution: 'A larger crater count might suggest an older surface, but lava flows can hide earlier craters. Because the regions also lack independent dates, the counts do not settle which surface is older.',
    strategy: 'Consider how resurfacing changes the visible evidence before treating crater counts as a clock.',
    difficultyEvidence: ['The reader must combine crater density with the masking effect of later lava flows.', 'The counts are per area, but unequal visibility and absent independent dates prevent a chronological ranking.', 'The evidence limits both a simple older-surface inference and the opposite claim that every crater was erased.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'scope-of-evidence', difficulty: 'hard', key: 'B',
    passage: 'In a fictional field study, two populations of alpine insects were observed during one unusually warm week. The lower-meadow population’s median emergence date fell earlier within that week than the ridge population’s, but the researchers did not measure temperatures from previous years or track the same insects over time.',
    stem: 'Which statement is best supported by the study?',
    answer: 'The lower-meadow population’s median emergence date was earlier during the one observed week.',
    wrongOptions: [
      { text: 'The unusually warm week caused the lower-meadow population to emerge earlier than the ridge population.', trap: 'turning a population comparison into a causal conclusion', explanation: 'The study reports a timing difference during one warm week but does not show that warmth caused the difference.' },
      { text: 'Every insect in the lower meadow emerged before every insect on the ridge.', trap: 'turning a population comparison into a universal individual claim', explanation: 'the passage reports population timing but does not describe every individual’s emergence.' },
      { text: 'The same insects moved from the ridge to the lower meadow before emerging.', trap: 'inventing movement and individual tracking', explanation: 'the researchers did not track the same insects over time.' },
    ],
    solution: 'The study directly reports earlier emergence in the lower-meadow population during the observed week. It does not establish a yearly pattern, a cause, or movement by the same insects.',
    strategy: 'Keep the conclusion within the study’s location, time, and measurement limits.',
    difficultyEvidence: ['The reader must distinguish a population-level observation from a universal claim about individuals.', 'The single-week design cannot establish a recurring pattern, cause, or individual movement.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'evaluate-claims', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional historian argues that a new insurance requirement caused more small businesses to close. A registry records 120 closures in the year before the requirement and 138 the year after it began, while a tax report shows that raw-material costs rose during the same period; neither source identifies why a particular business closed.',
    stem: 'Which assessment of the historian’s claim is most accurate?',
    answer: 'Closures rose from 120 to 138 after the requirement, but material costs also rose, so the records cannot isolate its effect.',
    wrongOptions: [
      { text: 'The tax report shows that higher material costs caused the entire increase from 120 to 138 closures.', trap: 'assigning the whole change to a factor with no business-level links', explanation: 'The report shows material costs rose but does not connect them to particular closures.' },
      { text: 'The registry proves the insurance requirement caused all 18 additional closures because they occurred in the next year.', trap: 'equating a temporal difference with a single cause', explanation: 'The registry counts closures but gives no reason for any individual business closing.' },
      { text: 'The registry recorded fewer closures after the requirement began, weakening the historian’s claim.', trap: 'reversing the reported counts', explanation: 'The count rose from 120 in the prior year to 138 in the following year.' },
    ],
    solution: 'The registry count rose by 18, from 120 to 138, while raw-material costs also increased. Neither source links a particular closure to one factor, so the historical comparison cannot isolate the requirement’s effect.',
    strategy: 'Separate timing from causation and account for another factor changing during the same period.',
    difficultyEvidence: ['The reader must calculate the direction and size of the count difference and compare it with a concurrent cost change.', 'Neither aggregate source identifies reasons for individual closures, so causal attribution remains unresolved.', 'The evidence supports a before-and-after increase but neither assigns all 18 additional closures to the requirement nor proves it had no effect.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'compare-sources', difficulty: 'hard', key: 'B',
    passage: 'A fictional surveyor’s report calls a boundary line “straight” because it follows the shortest route between two marked stones. A landowner’s testimony says the line bends around a spring, but the testimony gives no measurements and may refer to a path used after the markers were moved.',
    stem: 'Which conclusion about the original boundary is best supported by the evidence?',
    answer: 'The report locates a straight line between two stones, while the testimony does not determine whether the spring path followed the boundary or came later.',
    wrongOptions: [
      { text: 'The original boundary curved around the spring, and the stones marked a later route chosen for easier travel.', trap: 'treating the landowner’s account as a dated survey', explanation: 'The testimony gives no measurements or secure date for the route it describes.' },
      { text: 'The straight line between the stones marked the original boundary, and the spring path appeared only after the markers moved.', trap: 'choosing one possible chronology as established', explanation: 'The report describes a straight boundary, but the testimony does not date the spring path.' },
      { text: 'The markers were shifted before the report was written, so the straight line records a later alignment rather than the earlier boundary.', trap: 'inferring a marker move from an uncertain path description', explanation: 'The testimony says the path may postdate a move, but does not establish when or whether one occurred.' },
    ],
    solution: 'The report identifies a straight line between the marked stones. The landowner describes a bend near the spring, but gives no measurements and cannot establish whether that route was the boundary or a later path. The evidence therefore leaves the original boundary’s relation to the spring unresolved.',
    strategy: 'Identify what the survey locates, then limit the conclusion to what the testimony can date or measure.',
    difficultyEvidence: ['The reader must distinguish the surveyed line from a route that may have been used after the markers moved.', 'The testimony supplies a plausible competing geography but no measurement or chronology that settles it.', 'The best-supported conclusion keeps the report’s measured claim and the testimony’s uncertainty in view.'],
  },
  {
    domain: 'information-and-ideas', subject: 'humanities', skill: 'inference-from-claims', difficulty: 'very-hard', key: 'C',
    passage: 'Two fictional music historians examine marked orchestral parts from a theater’s 1912 revival. Dara argues that repeated wedges above brass measures record the composer’s desired accents. Min notes that the parts were copied thirty years after the composer died and that the stage manager used the same wedge in a separate lighting key; no original score survives.',
    stem: 'Which conclusion about the wedges in the surviving parts is best supported by the evidence?',
    answer: 'The posthumous copies and the wedge’s use in a lighting key leave both the marks’ authorship and their musical function unresolved.',
    wrongOptions: [
      { text: 'Their repeated placement above brass measures makes it likely that the wedges functioned as accents, even though the surviving copy does not identify who added them.', trap: 'treating placement as stronger evidence than the competing notation use', explanation: 'The placement is relevant, but the later copy date and lighting key prevent the marks from establishing a musical function.' },
      { text: 'The stage manager likely introduced the wedges as lighting cues, which a later copyist placed above the brass measures.', trap: 'turning a documented alternate use into a specific history of the marks', explanation: 'The lighting key shows another use for the symbol but does not reveal who placed the wedges in the parts.' },
      { text: 'Because the same wedge appears in a lighting key, the orchestra probably used the marks to follow changes in stage brightness.', trap: 'assuming the symbol has the same function in both records', explanation: 'The parts’ placement above brass measures and the separate key do not show that the orchestra followed lighting changes.' },
    ],
    solution: 'The 1912 parts were copied decades after the composer’s death, so they cannot directly establish that he added the wedges. The same mark also appears in a lighting key, making its function in the parts uncertain. Neither detail settles who added the marks or what they meant there.',
    strategy: 'Use the copy date to assess authorship and the second notation key to limit claims about function.',
    difficultyEvidence: ['The reader must combine a chronological limit on authorship with an independent source that gives the symbol another possible function.', 'The repeated placement above brass measures is relevant but does not resolve the competing use shown in the lighting key.', 'The strongest conclusion preserves uncertainty about both who added the marks and what they meant in these parts.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'central-idea', difficulty: 'hard', key: 'D',
    passage: 'In a fictional story, Mara enters a regional baking contest with a loaf she has made for years. When the judges ask what makes it different, she describes the flour’s texture and the long rest between kneading and baking, then asks whether they noticed the crust’s uneven color.',
    stem: 'Which choice best states the central idea of the passage?',
    answer: 'Mara explains how she makes the loaf while asking whether the judges noticed its uneven crust.',
    wrongOptions: [
      { text: 'Mara believes the judges selected her loaf as the winner before they have finished asking questions.', trap: 'inventing a result before judging is complete', explanation: 'the judges are still asking questions, and no result is given.' },
      { text: 'Mara changed the recipe because she disliked its traditional flavor, although she has made the loaf for years.', trap: 'inventing a change and dissatisfaction', explanation: 'the passage says she has made the loaf for years but does not describe a recipe change.' },
      { text: 'Mara links the loaf’s uneven crust to the long rest between kneading and baking.', trap: 'turning two details in her explanation into a stated cause', explanation: 'Mara describes the rest and asks about the crust, but does not say one caused the other.' },
    ],
    solution: 'Mara shares the process behind a familiar recipe, then asks about the crust’s uneven color. The passage centers on both her explanation and her uncertainty about whether that detail registered with the judges.',
    strategy: 'Combine the procedural details with the question Mara chooses to ask.',
    difficultyEvidence: ['The reader must integrate how Mara describes the method with the specific feature she highlights.', 'The passage does not report the judges’ reactions or a contest result.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'interpret-comparison', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional materials team placed three ceramic tiles at 200°C in the same room. Tile R, the thinnest, reached 100°C after 5 minutes; equal-thickness tiles S and T reached 100°C after 12 and 10 minutes, respectively. Their exposed areas and starting temperatures were equal, but the team did not measure heat capacity.',
    stem: 'Which conclusion is best supported by the comparison?',
    answer: 'T averaged 10°C per minute, while S averaged about 8.3°C per minute under the same conditions.',
    wrongOptions: [
      { text: 'Tile R’s composition caused it to cool fastest because it reached 100°C in the shortest time.', trap: 'attributing R’s short time to composition despite its different thickness', explanation: 'R was the thinnest tile, and the team did not measure heat capacity.' },
      { text: 'Tile S cooled faster than T because it required two more minutes to reach 100°C.', trap: 'reversing the relationship between cooling time and average rate', explanation: 'Both tiles lost 100°C; the shorter 10-minute interval gives T the higher average rate.' },
      { text: 'The equal-thickness tiles must have equal heat capacities because their starting temperatures matched.', trap: 'inferring an unmeasured material property from a shared starting point', explanation: 'the team did not measure heat capacity, and equal starting temperatures do not establish equal capacities.' },
    ],
    solution: 'Each tile lost 100°C, so S averaged about 8.3°C per minute (100 ÷ 12) and T averaged 10°C per minute (100 ÷ 10). Their equal thickness and exposed area make that comparison useful, but the result does not identify a material cause.',
    strategy: 'Calculate the average temperature drop per minute, compare only the matched pair, and keep the cause separate from the measured rate.',
    difficultyEvidence: ['The reader must calculate average cooling rates from equal temperature changes over different times.', 'S and T have matched thickness and area, while R’s thinner profile prevents the same comparison.', 'The calculation supports a rate comparison but cannot establish the unmeasured heat-capacity explanation.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'A',
    passage: 'A student is writing about a fictional novelist’s two endings. Notes: in the first draft, the protagonist accepts a promotion; in the published ending, she stays in her current role; both endings include her repairing a broken stair rail; the author’s interview says the rail matters because neighbors use the stairs, not because it symbolizes career ambition. The student wants to compare the endings without overinterpreting the rail.',
    stem: 'Which choice best accomplishes the student’s goal?',
    answer: 'The endings change the protagonist’s career choice, but both include her repair of a stair rail used by neighbors.',
    wrongOptions: [
      { text: 'The broken rail may echo the protagonist’s career decision in the published ending, while the interview connects its repair to neighborhood use.', trap: 'assigning the shared practical detail an added symbolic role', explanation: 'The interview explains the rail through neighbor use, not the protagonist’s career decision.' },
      { text: 'The published ending omits the rail repair, shifting the scene’s attention from the neighbors to the protagonist’s career choice.', trap: 'carrying the ending’s career change into a detail that stays the same', explanation: 'Both endings include the protagonist repairing the rail.' },
      { text: 'Both endings keep the rail repair, and the published ending also has the protagonist accept the promotion.', trap: 'carrying the first draft’s career choice into the published version', explanation: 'The notes say the published ending keeps the protagonist in her current role.' },
    ],
    solution: 'The career decision changes between drafts, while the rail repair remains in both. The author’s interview grounds the repair in practical neighbor use, so the sentence avoids assigning it a career-related symbolic meaning.',
    strategy: 'State the contrast that changes, preserve the shared detail, and respect the author’s explanation of that detail.',
    difficultyEvidence: ['The reader must compare one changed plot point with a scene shared by both versions.', 'The interview gives a specific practical reason that limits symbolic interpretation.', 'The correct sentence avoids treating a recurring detail as proof of an unstated motive.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'humanities', skill: 'logical-transition', difficulty: 'hard', key: 'C',
    passage: 'A fictional historian of mathematics praises a new edition for preserving the layout of a medieval proof. The editor also modernized several symbols to make the steps easier to follow. ____ readers can compare the original arrangement with notation that is more familiar today.',
    stem: 'Which choice completes the text with the most logical transition?',
    answer: 'Consequently,',
    wrongOptions: [
      { text: 'Nevertheless,', trap: 'introducing a contrast where the second sentence states a consequence', explanation: 'the preserved layout and updated notation work together toward the stated comparison.' },
      { text: 'For instance,', trap: 'treating the outcome as an example of the editor’s changes', explanation: 'the final clause describes the combined result rather than a specific example.' },
      { text: 'Instead,', trap: 'suggesting the edition chose one approach instead of the other', explanation: 'the editor both preserved the layout and modernized some symbols.' },
    ],
    solution: 'The preserved layout and more familiar notation jointly enable readers to compare the historical arrangement with current symbols. The final sentence states the consequence of the two editorial choices.',
    strategy: 'Check whether the final sentence contrasts with, exemplifies, replaces, or follows from both editing choices.',
    difficultyEvidence: ['The reader must integrate two simultaneous editorial decisions rather than treat them as alternatives.', 'The final sentence expresses their combined result, not a contrast or an example.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'precise-summary', difficulty: 'very-hard', key: 'B',
    passage: 'A student is summarizing a fictional customs dispute. One merchant says the new inspection queue delayed shipments by several days; an official says most cargo cleared within a day, but adds that the report excludes goods held for missing paperwork. The student wants to summarize both accounts without deciding which is more representative.',
    stem: 'Which choice best accomplishes the student’s goal?',
    answer: 'The merchant reports multiday delays; the official says most recorded cargo cleared within a day, excluding paperwork holds.',
    wrongOptions: [
      { text: 'The merchant observed multiday delays, while the official’s count includes every shipment that entered the inspection queue.', trap: 'extending the official’s reported count to excluded cargo', explanation: 'The official’s report excludes goods held for missing paperwork.' },
      { text: 'The official says most recorded cargo cleared within a day, so the merchant’s account may describe a smaller group of exceptional shipments.', trap: 'inferring representativeness from the official’s count', explanation: 'The passage does not identify how many shipments the merchant observed or whether they were typical.' },
      { text: 'Both accounts place the queue’s usual delay near one day, with a few paperwork holds extending longer.', trap: 'combining the accounts into an average they do not report', explanation: 'The merchant gives a multiday delay and the official gives a count for most recorded cargo, not a combined average.' },
    ],
    solution: 'The sentence preserves both accounts and the official report’s exclusion. It avoids treating either source as representative of every shipment or claiming they agree.',
    strategy: 'Keep each speaker’s claim attached to its source and include the official’s stated denominator.',
    difficultyEvidence: ['The reader must compare two different reported patterns without choosing one as universal.', 'The official’s one-day claim excludes a specific class of shipments.', 'The goal is neutral summary, so neither account can be converted into proof about all cargo.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'humanities', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'D',
    passage: 'A student is drafting an exhibit note about a fictional sculptor. Notes: the clay figure shrank by small, uneven amounts for several days; measurements on two successive mornings recorded the same height; the face surface was still cool and damp; the sculptor postponed carving the face. A workshop note says that carving damp clay can leave ragged edges. The student wants to explain why the sculptor waited without implying that every part had stopped changing.',
    stem: 'Which choice best accomplishes the student’s goal?',
    answer: 'Although the figure’s height was unchanged on two mornings, its cool, damp face surface risked ragged edges if the sculptor carved it.',
    wrongOptions: [
      { text: 'Because the height was unchanged on two mornings, the sculptor knew the entire figure had stopped shrinking and was ready to carve.', trap: 'generalizing a height measurement to the whole figure', explanation: 'The same height readings do not establish that every part of the clay had stopped changing or was ready for carving.' },
      { text: 'The sculptor delayed carving because the whole figure was still shrinking, as shown by its cool, damp face surface.', trap: 'conflating local dampness with continued change in the figure’s overall height', explanation: 'The height was unchanged on two mornings, and the notes identify a damp surface rather than continued shrinkage.' },
      { text: 'The sculptor postponed carving until every part of the figure was dry enough to prevent ragged edges.', trap: 'extending a local condition and workshop warning to the whole figure', explanation: 'The notes identify a damp face surface and say damp clay can leave ragged edges; they do not describe every part as damp.' },
    ],
    solution: 'The repeated height readings show that the figure’s measured height was stable, but the face surface was still cool and damp. Combined with the workshop note about ragged edges, that local condition supports an inference about the risk of carving it; it does not show that the whole figure kept shrinking.',
    strategy: 'Synthesize the overall measurement and the remaining local condition without treating them as equivalent.',
    difficultyEvidence: ['The reader must combine unchanged height readings from two mornings with a separate observation about the face surface and a workshop warning about carving damp clay.', 'No note directly links the sculptor’s delay to a cause; the reason must be inferred across the measurement, surface, and workshop evidence.', 'The alternatives overgeneralize stable height, conflate moisture with height change, or extend a local carving risk to the whole figure.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'revise-for-precision', difficulty: 'very-hard', key: 'D',
    passage: 'A student is writing a short report about a fictional bird study. The study followed one population in two springs: the daily mean temperature reached 10°C on April 4 in the first spring and April 12 in the second; median nesting began April 22 and April 30, respectively. The researchers did not measure food availability or follow other populations. The student wants to report the timing pattern without presenting a cause as established.',
    stem: 'Which sentence best accomplishes the student’s goal?',
    answer: 'For this population, median nesting began eight days earlier in the spring when the 10°C threshold arrived sooner; the two seasons do not identify why.',
    wrongOptions: [
      { text: 'For this population, the earlier 10°C threshold caused median nesting to begin eight days sooner.', trap: 'turning the observed association into a causal claim', explanation: 'The study did not isolate temperature from other possible influences.' },
      { text: 'Food availability accounts for the eight-day difference in median nesting, even though the study followed the same population in both springs.', trap: 'assigning a cause the study did not measure', explanation: 'The researchers did not record food availability.' },
      { text: 'Across bird populations, median nesting began eight days later in the spring when the 10°C threshold came sooner.', trap: 'reversing the dated pattern and extending it to other populations', explanation: 'The dates show the opposite direction for the one population studied.' },
    ],
    solution: 'The dated comparison shows that the population’s median nesting began eight days earlier in the spring when the threshold arrived eight days earlier. The revision preserves both benchmarks and avoids claiming that temperature caused the shift, since food availability was not measured.',
    strategy: 'State the observed dates and direction precisely, then separate the association from an untested cause.',
    difficultyEvidence: ['The reader must compare the two threshold dates with the two nesting dates and preserve the eight-day direction.', 'The sample covers one population and two springs, so the claim cannot be generalized to all birds or years.', 'Food availability is unmeasured, which blocks attributing the matched timing shift to temperature alone.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'logical-transition', difficulty: 'hard', key: 'A',
    passage: 'A fictional geologist finds that most fragments in a lower deposit are angular and match rock from a nearby stream bed. ____ the upper layer contains rounded quartz grains that match an exposed ridge; prevailing winds could have carried them there, so the layers preserve evidence of different transport routes.',
    stem: 'Which choice completes the text with the most logical transition?',
    answer: 'By contrast,',
    wrongOptions: [
      { text: 'Similarly,', trap: 'implying that the two deposits share a relevant feature', explanation: 'the lower fragments are angular and stream-matched, whereas the upper grains are rounded and ridge-matched.' },
      { text: 'As a result,', trap: 'presenting the upper-layer description as an effect of the lower deposit', explanation: 'the passage compares two origins; it does not say the lower deposit caused the upper one.' },
      { text: 'For example,', trap: 'presenting the upper layer as an instance of the lower-layer finding', explanation: 'the second layer has different grain shape and a different likely source.' },
    ],
    solution: 'The passage first describes angular stream-matched fragments in the lower deposit, then contrasts them with rounded ridge-matched grains in the upper layer. “By contrast” marks that difference without suggesting the lower deposit caused the upper one.',
    strategy: 'Compare the properties and origins of the two deposits to identify how the second sentence relates to the first.',
    difficultyEvidence: ['The reader must track two distinct grain shapes and source locations across the deposits.', 'The transition signals contrast between descriptions rather than an example, similarity, or causal result.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'semicolon-with-conjunctive-adverb', difficulty: 'hard', key: 'B',
    passage: 'A fictional historian compares a treaty’s stated border with the route merchants used in practice. The route crossed a neighboring valley, and the report gives no evidence that officials formally changed the treaty line.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “Merchants regularly crossed the neighboring valley ____ the treaty’s written border remained unchanged.”',
    answer: '; however,',
    wrongOptions: [
      { text: ', however,', trap: 'joining independent clauses with a comma alone', explanation: 'both clauses are independent; “however” does not make a comma splice grammatical.' },
      { text: ': however,', trap: 'using a colon where the second clause contrasts rather than explains', explanation: 'the second clause contrasts with the route merchants used.' },
      { text: '; because,', trap: 'combining a semicolon with a subordinating conjunction', explanation: '“because” introduces a dependent clause and cannot follow the semicolon in this structure.' },
    ],
    solution: 'Each clause is independent, and the written border contrasts with merchants’ route. The semicolon links the clauses while “however” marks the contrast.',
    strategy: 'Check clause independence first, then match the connector to the contrast.',
    difficultyEvidence: ['The reader must recognize two complete clauses with different subjects and verbs.', 'The logical relationship is contrast, which rules out causal or explanatory punctuation.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'agreement-with-relative-clause', difficulty: 'hard', key: 'A',
    passage: 'A fictional linguist compares the spellings in two editions of a regional dictionary. The first edition includes forms collected before a language reform, whereas the later edition also lists forms that speakers adopted afterward.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “The later forms, which the dictionary ____ alongside older spellings, are marked with a date.”',
    answer: 'lists',
    wrongOptions: [
      { text: 'list', trap: 'mistaking the plural main-clause subject for the relative clause’s subject', explanation: '“Which” is the object of “lists”; the relative clause’s singular subject is “dictionary,” while “forms” is the main-clause subject.' },
      { text: 'listing', trap: 'using a participle where the clause needs a finite verb', explanation: 'the relative clause needs a conjugated verb to complete “which the dictionary ___.”' },
      { text: 'have listed', trap: 'using a plural auxiliary with a singular subject', explanation: '“dictionary” is singular and takes “has” if the present perfect is used.' },
    ],
    solution: 'Inside the relative clause, “dictionary” is the singular subject and “which” is the object of “lists.” In the main clause, “forms” is the subject of “are marked.” The relative-clause verb must therefore be singular: “lists.”',
    strategy: 'Reorder the relative clause mentally as “the dictionary lists the forms” to find its subject.',
    difficultyEvidence: ['The reader must distinguish the relative clause’s object “which” from the main-clause subject “forms.”', 'The singular subject “dictionary” sits inside a relative clause embedded between the main subject and its verb.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'agreement-with-compound-subject', difficulty: 'very-hard', key: 'D',
    passage: 'A fictional legal essay distinguishes a claim that a northern parcel is common land from surveyors’ later notes about its boundary. The map offers no fixed marker for the eastern edge, and the essay treats those field notes as the strongest available evidence.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “Neither the claim that the northern parcel is common land nor the surveyors’ later field notes ____ sufficient to locate its eastern boundary, although the map includes no fixed marker.”',
    answer: 'are',
    wrongOptions: [
      { text: 'is', trap: 'matching the verb to the farther singular subject', explanation: 'in “neither … nor,” the verb agrees with the nearer subject, the plural noun “field notes.”' },
      { text: 'has been', trap: 'using a singular verb with the nearer plural subject', explanation: 'the nearer subject “field notes” is plural, so it does not agree with “has.”' },
      { text: 'was', trap: 'using a singular past-tense verb and shifting from the essay’s present assessment', explanation: 'the nearest subject is plural “field notes,” and the sentence describes the essay’s current argument.' },
    ],
    solution: 'With “neither … nor,” the verb agrees with the nearer subject, “the surveyors’ later field notes,” which is plural. “Are” also fits the present-tense description of what the essay argues.',
    strategy: 'Identify both sides of the neither-nor subject, then match the verb to the noun phrase closest to it.',
    difficultyEvidence: ['The reader must apply proximity agreement when the two coordinated subjects have different numbers.', 'The singular noun inside the first subject competes with the plural subject phrase “field notes,” which immediately precedes the verb.', 'The concession clause has its own singular subject, but it does not control agreement in the main clause.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'relative-clause-completeness-and-reference', difficulty: 'hard', key: 'B',
    passage: 'A fictional historian studies an inventor’s patent and a later court opinion. The patent names the inventor’s assistant, who kept the trial notebook, but the opinion credits the inventor with the device’s central mechanism.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “The assistant, ____, kept a notebook of the trials.”',
    answer: 'who is named in the patent',
    wrongOptions: [
      { text: 'which is named in the patent', trap: 'using a relative pronoun for a person', explanation: 'the referent is the assistant, so “who” is required.' },
      { text: 'named in the patent who', trap: 'placing the relative pronoun after the phrase it introduces', explanation: 'the clause should begin with “who” before its verb.' },
      { text: 'who the patent names him', trap: 'adding a redundant object pronoun', explanation: '“who” already serves as the object of “names,” so “him” is unnecessary.' },
    ],
    solution: 'The commas are already supplied around the added clause. “Who” refers to the assistant, and “is named in the patent” forms a complete clause; the other choices use the wrong pronoun, leave the clause incomplete, or repeat an object.',
    strategy: 'Use the antecedent and the words around the blank to check the relative clause’s reference and completeness.',
    difficultyEvidence: ['The reader must identify that the clause refers to the assistant, not the inventor or patent.', 'Both comma boundaries are supplied, so the choice depends on relative-pronoun reference and clause completeness.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'past-perfect-sequence-across-clauses', difficulty: 'hard', key: 'B',
    passage: 'A fictional conservator compares a 1974 photograph, a 1986 condition sketch, and notes from a 1990 restoration. The blue border looks pale in both earlier records, while only the 1990 notes describe mineral streaks near the lower frame. A later laboratory report identifies soot in the border pigment and water salts in the streaks; the roof leak is dated to 1988.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “When the conservator compared the records in 1990, she concluded that years of soot exposure ____ the blue border; the lab traced the lower-frame streaks to a separate water leak.”',
    answer: 'had altered',
    wrongOptions: [
      { text: 'has altered', trap: 'using a present-perfect form with a past reference point', explanation: 'The comparison takes place in 1990, so the verb must locate the change before that past point.' },
      { text: 'was altering', trap: 'presenting the change as ongoing at the time of the 1990 comparison', explanation: 'The 1974 photograph and 1986 condition sketch show the border already pale before the water streaks appeared.' },
      { text: 'would alter', trap: 'using a conditional form for a documented past change', explanation: 'The records describe a change that had occurred, not a hypothetical result.' },
    ],
    solution: 'The 1990 comparison is the past reference point. The 1974 photograph and 1986 condition sketch show that the border’s color had changed before the separate 1988 water damage was recorded, so the past perfect “had altered” marks the earlier completed change relative to the conservator’s later conclusion.',
    strategy: 'Use the dated records to place the pigment change before the past comparison, then keep it separate from the later water damage.',
    difficultyEvidence: ['The reader must integrate the 1974 photograph and 1986 condition sketch with the 1990 comparison and distinguish pigment change from separate water damage.', 'The photograph and condition sketch place the border change before the conservator’s 1990 conclusion, which supplies the past reference point for the verb.', 'The stem avoids an explicit “before” cue, so chronology across the records must support the past-perfect choice.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'possessive-apostrophe-with-plural-nouns', difficulty: 'hard', key: 'D',
    passage: 'A fictional literary editor compares three poets’ notebooks from the same residency. The notes record revisions made in different inks, while an exhibition label identifies which pages belong to each writer.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “The archivist cataloged the ____ marginal revisions separately because all three notebooks came from the residency.”',
    answer: 'poets’',
    wrongOptions: [
      { text: 'poets', trap: 'using the plural noun without marking ownership', explanation: 'The revisions belong to the three poets, so the plural noun needs a possessive apostrophe.' },
      { text: 'poet’s', trap: 'using singular possessive form for several writers', explanation: 'The passage refers to three poets, not one.' },
      { text: 'poets’s', trap: 'adding a second possessive ending to a plural noun', explanation: 'The plural noun “poets” takes an apostrophe after its final s.' },
    ],
    solution: 'The notebooks belong to three poets, so the noun is plural and possessive. For a regular plural noun ending in s, the apostrophe follows the final s: “poets’ marginal revisions.”',
    strategy: 'Identify how many writers own the revisions, then place the apostrophe for a plural possessive.',
    difficultyEvidence: ['The reader must distinguish a plural noun from singular and plural possessive forms.', 'The passage establishes that all three notebooks belong to different poets, so the ownership is plural.', 'The options test the position of the apostrophe and avoid pronoun-case or compound-subject cues.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'punctuation-with-nonessential-appositive', difficulty: 'hard', key: 'C',
    passage: 'A fictional essay on the history of navigation compares local place-names with symbols used on early route charts. It cites a surveyor who argued that naming a point made a route easier to remember, although his chart omitted some local names.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English? “The essay cites Lio, ____ in its discussion of how travelers remember routes.”',
    answer: 'a surveyor,',
    wrongOptions: [
      { text: 'a surveyor, who', trap: 'beginning a relative clause without supplying its predicate', explanation: 'the fixed continuation “in its discussion” does not provide a verb for “who.”' },
      { text: 'who a retired cartographer,', trap: 'combining a relative pronoun with an incomplete predicate', explanation: '“who a retired cartographer” lacks a verb.' },
      { text: 'a surveyor;', trap: 'using a semicolon before a prepositional phrase rather than an independent clause', explanation: '“In its discussion of how travelers remember routes” is not an independent clause and cannot follow a semicolon.' },
    ],
    solution: '“A surveyor” renames Lio and is nonessential because Lio is already named. It must be closed with a comma before the prepositional phrase describing where the essay cites him.',
    strategy: 'Find the main clause, then set off the renaming phrase without breaking its sentence structure.',
    difficultyEvidence: ['The reader must identify the complete main clause around an appositive and a prepositional phrase.', 'The correct choice needs punctuation on both sides of the nonessential renaming phrase.', 'The semicolon distractor creates an invalid boundary before a dependent prepositional phrase.'],
  },
];

export const EXAM_14_RW_MODULE_2: readonly ReadingWritingMultipleChoiceQuestion[] = Object.freeze(
  DRAFTS.map((draft, index) => buildItem(index + 1, draft)),
);
