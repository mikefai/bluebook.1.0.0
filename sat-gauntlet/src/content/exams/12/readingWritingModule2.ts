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
  readonly source?: ReadingWritingMultipleChoiceQuestion['source'];
};

const SYNTHETIC_SOURCE: ReadingWritingMultipleChoiceQuestion['source'] = Object.freeze({
  kind: 'original',
  label: 'Original synthetic passage; all people, records, and scenarios are invented.',
});

function item(index: number, draft: ItemDraft): ReadingWritingMultipleChoiceQuestion {
  const choices = {} as Record<ChoiceLetter, string>;
  const distractorRationales: Partial<Record<ChoiceLetter, string>> = {};
  let wrongIndex = 0;

  for (const letter of ['A', 'B', 'C', 'D'] as const) {
    if (letter === draft.key) {
      choices[letter] = draft.answer;
    } else {
      const wrong = draft.wrongOptions[wrongIndex]!;
      wrongIndex += 1;
      choices[letter] = wrong.text;
      distractorRationales[letter] = `Trap: ${wrong.trap} — ${wrong.explanation}`;
    }
  }

  const { key, answer: _answer, wrongOptions: _wrongOptions, source, ...content } = draft;
  const question = buildMcQuestion({
    ...content,
    id: `sat12-rw-m2-${String(index).padStart(2, '0')}`,
    examId: 12,
    section: 'reading-writing',
    module: 2,
    source: source ?? SYNTHETIC_SOURCE,
    choices,
    correctAnswer: key,
    distractorRationales,
  });
  if (question.section !== 'reading-writing') throw new Error('Exam 12 RW builder returned a non-RW question.');
  return question;
}

const MODULE_2_DRAFTS: readonly ItemDraft[] = [
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'rhetorical-purpose', difficulty: 'hard', key: 'C',
    passage: 'A fictional historian reviews a judge’s claim that a clerk drafted a disputed decree. A later copy bears a different handwriting style, but it was produced after the trial had ended. The historian cites the copy to complicate the judge’s certainty, while noting that it cannot identify who wrote the decree first.',
    stem: 'Why does the historian mention the later copy?',
    answer: 'To show the later copy complicates the judge’s confident attribution without identifying the first drafter or proving when the decree originated.',
    wrongOptions: [
      { text: 'To prove that the clerk forged the decree after trial and inserted disputed clauses into the surviving copy, rather than merely rewriting it.', trap: 'treating different handwriting as proof of authorship and timing', explanation: 'the later copy has a different hand, but it does not identify who drafted or altered the text.' },
      { text: 'To confirm the judge identified the clerk as first writer, since the later hand could be the clerk’s revision.', trap: 'treating the claim under review as established', explanation: 'the later copy makes authorship less certain rather than confirming the judge.' },
      { text: 'To show the decree itself was created only after the trial, because the surviving copy was produced later.', trap: 'confusing the date of a copy with the date of the text', explanation: 'the copy was made later, but the passage does not say the decree itself was new.' },
    ],
    solution: 'The copy differs in handwriting and is later than the trial, but neither fact identifies the original drafter. The historian uses it to question a confident attribution, not to settle authorship or date the decree’s creation.',
    strategy: 'Separate what the later copy shows from the authorship claim the historian is evaluating.',
    difficultyEvidence: ['The reader must distinguish the copy’s date from the decree’s origin and the hand visible on one version.', 'The historian uses evidence to qualify a confident claim without replacing it with a new unsupported attribution.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'compare-author-claims', difficulty: 'very-hard', key: 'D',
    passage: 'Two fictional editors defend the index in an anthology. Sela says its alphabetical entries let readers find a subject quickly. Oren agrees, but notes that cross-references also reveal how one topic connects to others; their repetition is deliberate, not redundant. He argues that the index rewards browsing as well as lookup.',
    stem: 'How does Oren’s claim differ from Sela’s?',
    answer: 'He accepts that alphabetical entries help lookup, but says cross-references also help readers discover relationships among subjects while browsing the anthology.',
    wrongOptions: [
      { text: 'He rejects alphabetical entries as a quick way to locate subjects, although readers can still scan the ordered list efficiently.', trap: 'erasing the point of agreement', explanation: 'Oren agrees that the alphabetical entries help readers find subjects.' },
      { text: 'He says readers should ignore the cross-references and rely on main entries when they want to follow an anthology’s topics.', trap: 'reversing his additional claim', explanation: 'Oren says the cross-references are deliberate and reveal connections.' },
      { text: 'He believes the index ranks topics by editorial importance, using repeated cross-references to signal which subjects matter most.', trap: 'assigning a ranking purpose not described', explanation: 'the passage describes alphabetical lookup and connected topics, not a hierarchy.' },
    ],
    solution: 'Both editors recognize alphabetical lookup as useful. Oren adds that links between entries help readers notice relationships and browse, so he treats the index as more than a retrieval tool.',
    strategy: 'Identify the point the editors share, then state the extra purpose Oren assigns to the index.',
    difficultyEvidence: ['The answer preserves the shared retrieval benefit while distinguishing Oren’s additional interpretive purpose.', 'The repeated cross-references are described as deliberate, supporting discovery rather than a mere formatting flaw.', 'The distractors either erase the point of agreement or reverse Oren’s claim.'],
  },
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'word-in-context', difficulty: 'hard', key: 'B',
    passage: 'In a fictional optics trial, a prism separated a narrow beam into a broad arc of colors. As lamp power rose from its lowest setting, the arc grew wider as well as brighter. Beyond a threshold, further increases made it brighter but did not change its measured width. The report says the width response had plateaued, describing a stable result rather than a complete shutdown.',
    stem: 'As used in the text, “plateaued” most nearly means',
    answer: 'leveled off after increasing',
    wrongOptions: [
      { text: 'collapsed suddenly and stopped appearing', trap: 'confusing stability with failure', explanation: 'the arc remained visible and its measured width stopped changing.' },
      { text: 'reached its greatest possible brightness', trap: 'substituting another measured property', explanation: 'the report discusses the arc’s width, not a maximum brightness.' },
      { text: 'became broader at every higher setting', trap: 'reversing the observed trend', explanation: 'the measured width no longer changed when power rose further.' },
    ],
    solution: 'The width first responds to increased power and then remains unchanged even as power rises. “Plateaued” means the response leveled off, not that the display disappeared or kept growing.',
    strategy: 'Track the measured quantity before and after the point where further input changes nothing.',
    difficultyEvidence: ['The reader must distinguish brightness from width, the two measured properties in the passage.', 'The later stable result follows an earlier increase, so the term describes a change in trend rather than total failure.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'layered-inference', difficulty: 'very-hard', key: 'A',
    passage: 'In a fictional story, sculptor Rima dismantles a clay model after deciding that its proportions are wrong. She keeps one small thumbprint pressed into the base, although the rest of the surface is smoothed away. When a student asks whether the mark belongs in the finished work, Rima says it belongs to the day she changed her mind.',
    stem: 'What does Rima’s decision most strongly suggest?',
    answer: 'She rejects the model as a finished design but keeps its thumbprint to record when she reconsidered its flawed proportions during that session.',
    wrongOptions: [
      { text: 'She plans to reproduce the flawed proportions in a later sculpture, treating the mistake as a deliberate feature of the finished work.', trap: 'treating one retained mark as approval of the whole model', explanation: 'she dismantles the model because its proportions are wrong.' },
      { text: 'She wants the student to finish the model for her, since keeping the thumbprint shows she has not abandoned the design.', trap: 'turning an explanation into a request', explanation: 'Rima explains why she keeps the mark and gives no instruction to the student.' },
      { text: 'She believes every unfinished mark improves a sculpture, even when the maker has not reconsidered its proportions.', trap: 'generalizing from one personal choice', explanation: 'the passage gives a specific reason tied to this mark and this decision.' },
    ],
    solution: 'Rima removes the model’s overall form but preserves the thumbprint because it records the moment she reconsidered it. The mark matters as a trace of process, not as evidence that she accepts the flawed design.',
    strategy: 'Compare what Rima removes with the one detail she preserves and the reason she gives for it.',
    difficultyEvidence: ['The inference depends on contrasting the rejected object with a carefully retained detail.', 'Rima’s explanation assigns the mark a personal historical function rather than an aesthetic one.', 'The close alternatives wrongly extend approval of one trace to the entire model or to a general rule.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'text-structure', difficulty: 'hard', key: 'C',
    passage: 'A fictional essay opens with a city official’s claim that a new apprenticeship rule immediately widened access to skilled work. It next describes a registry showing that most apprentices entered after the rule’s first year. The final paragraph notes that the registry lists dates of entry but not applicants who were turned away.',
    stem: 'What is the role of the final paragraph?',
    answer: 'It identifies why entry dates alone cannot establish the rule’s effect on access: the registry omits applicants turned away.',
    wrongOptions: [
      { text: 'It proves the official’s entire claim false and every applicant seeking skilled work was excluded entirely under the new rule.', trap: 'turning incomplete evidence into a verdict', explanation: 'the registry lacks information about rejected applicants and cannot settle the broad claim.' },
      { text: 'It gives the exact number rejected by the rule, although the registry records only those who entered apprenticeships.', trap: 'claiming a statistic the passage omits', explanation: 'the registry does not list applicants who were turned away.' },
      { text: 'It shifts the essay from apprentice access to city finances, though the registry records entry dates rather than expenses.', trap: 'inventing a topic shift', explanation: 'the paragraph remains focused on the registry and access to apprenticeships.' },
    ],
    solution: 'The registry can show when apprentices entered, but without rejected applicants it cannot fully measure access. The final paragraph qualifies what can be concluded from the earlier timing evidence.',
    strategy: 'Ask what question the record can answer and what missing information prevents it from answering.',
    difficultyEvidence: ['The reader must connect entry dates to the broader claim about access.', 'The missing applicant data limits the registry without disproving the official’s claim outright.'],
  },
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'synthesize-two-texts', difficulty: 'very-hard', key: 'B',
    passage: 'Two fictional teams analyzed a fossil shell with a ridged rim. Team One argues that the ridges helped the animal grip sediment, citing wear concentrated on the underside. Team Two accepts the wear pattern but notes that similar ridges remain intact along the upper rim. It compares that symmetry with shells whose surface markings are used in display, though no living relative of the fossil has been found.',
    stem: 'Which statement best describes the relationship between the teams’ claims?',
    answer: 'Team One treats underside wear as evidence of grip; Team Two cites intact upper ridges and considers display as another function too.',
    wrongOptions: [
      { text: 'Team Two proves the ridges served only for display, not grip, despite underside wear, because intact upper ridges remain on the fossil.', trap: 'turning a comparative suggestion into proof of an exclusive function', explanation: 'Team Two offers a possible comparison but does not establish the shell’s function or rule out grip.' },
      { text: 'Team One rejects the underside wear pattern and argues that the upper rim alone can identify the shell’s function.', trap: 'denying the observation used by the first team', explanation: 'Team One cites underside wear as evidence for its interpretation.' },
      { text: 'Both teams conclude that the ridges had no function because the fossil has no living relative for comparison.', trap: 'inventing agreement from missing comparative evidence', explanation: 'Team One proposes a grip function, while Team Two introduces a possible display comparison.' },
    ],
    solution: 'Team One interprets wear on the underside as evidence for gripping sediment. Team Two accepts that wear but points to intact ridges on the upper rim and introduces display as another possible function. The teams therefore share evidence while drawing different implications from the shell’s pattern.',
    strategy: 'Identify the evidence both teams accept, then compare the different functions they infer from its distribution.',
    difficultyEvidence: ['The reader must separate the shared wear observation from the teams’ different functional interpretations.', 'The upper-rim ridges complicate an explanation based only on contact with sediment.', 'Team Two’s comparison suggests an alternative but does not establish display as the sole function.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'word-in-context', difficulty: 'very-hard', key: 'D',
    passage: 'A fictional critic calls the opening chapter of a novel “spare.” The chapter names only the room, the hour, and the visitor’s unasked question; it supplies no description of clothing or weather. The critic argues that this restraint leaves space for readers to weigh the visitor’s silence instead of attending to decorative detail.',
    stem: 'As used in the text, “spare” most nearly means',
    answer: 'deliberately economical in detail',
    wrongOptions: [
      { text: 'extra and available for later use', trap: 'choosing the surplus sense', explanation: 'the chapter omits details rather than providing extras.' },
      { text: 'severe because it describes a painful event', trap: 'inferring emotional harshness from tone', explanation: 'the passage describes a restrained style, not a painful event.' },
      { text: 'incomplete because the author forgot to finish it', trap: 'confusing deliberate omission with an error', explanation: 'the critic presents the lack of detail as an intentional choice with a purpose.' },
    ],
    solution: 'The chapter includes only a few selected details and intentionally omits others so readers focus on the visitor’s silence. “Spare” describes an economical style, not extra material or an unfinished draft.',
    strategy: 'Use the details included and excluded, along with the critic’s stated purpose, to identify the relevant sense.',
    difficultyEvidence: ['The reader must infer a stylistic meaning from both the limited inventory of details and the effect it creates.', 'The same word has plausible everyday senses that conflict with the passage’s description of intentional restraint.', 'The choice requires distinguishing purposeful omission from accidental incompleteness.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'interpret-results', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional materials lab tested three glazes on ceramic tiles. After dry-brushing, the mica-rich glaze kept more gloss than the clay-rich formula; after wet wiping, the clay-rich glaze retained more color. A second batch, fired for longer, narrowed the gloss difference, but the team did not repeat the wet-wipe test on that batch. The tiles were stored indoors between trials.',
    stem: 'Why would a reviewer hesitate to call one glaze more durable overall?',
    answer: 'Different wear tests favored different recipes, and the longer-fired batch repeated only the gloss test, not the wet-wipe comparison.',
    wrongOptions: [
      { text: 'The mica-rich glaze is more durable because it kept more gloss after brushing, even though the study tested different wear methods.', trap: 'treating one outcome as a general ranking', explanation: 'the clay-rich formula retained more color after wet wiping, so the test results do not establish one overall winner.' },
      { text: 'The clay-rich glaze must be more durable because it kept more color in water, even without a repeated test of the second batch.', trap: 'generalizing one wet-wipe result across batches and measures', explanation: 'the result concerns color after wet wiping, while the longer-fired batch was compared only for gloss.' },
      { text: 'The longer firing made both formulas equally durable under brushing, wet wiping, and outdoor storage after their second batch tests.', trap: 'extending a limited gloss comparison to untested conditions', explanation: 'the longer-fired batch narrowed a gloss difference, but wet wiping was not repeated and outdoor exposure was not tested.' },
    ],
    solution: 'The dry-brush comparison favors the mica-rich glaze for gloss, while wet wiping favors the clay-rich glaze for color retention. The longer firing narrowed only the gloss gap, so it cannot resolve the color comparison or justify a single durability ranking.',
    strategy: 'Keep the measured property and wear method attached to each result before judging an overall claim.',
    difficultyEvidence: ['The reader must compare two different outcomes—gloss and color retention—rather than collapse them into one measure.', 'The second batch revisits only dry-brush gloss, leaving the wet-wipe result untested under that condition.', 'The passage provides no outdoor test, so a general durability ranking exceeds the evidence.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'scope-of-evidence', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional city historian compares port ledgers from before and after a new quay opened. The later book lists more cargo entries, but clerks began recording small craft on separate lines that earlier clerks had omitted. A population register also shows the city grew during the same period. The ledgers count entries, not cargo volume per vessel, and the historian has no matching log of ships turned away.',
    stem: 'Which conclusion is best supported by the passage?',
    answer: 'The later ledger records more entries, but changed categories and missing per-vessel volumes prevent a claim about total imports.',
    wrongOptions: [
      { text: 'The new quay increased total cargo volume because its later books contain more entries than the earlier ones, even after clerks changed the categories.', trap: 'treating recorded entries as equivalent to volume', explanation: 'the books do not record cargo volume per vessel, and the categories changed.' },
      { text: 'Population growth explains every added ledger entry, so the new quay had no effect on port activity or cargo movement.', trap: 'assigning the entire change to one concurrent trend', explanation: 'population grew during the period, but the ledgers cannot isolate its effect from the quay or changed recording rules.' },
      { text: 'The quay kept ships from turning away, though the historian cannot verify this claim with surviving port records.', trap: 'claiming an unrecorded outcome and exclusive cause', explanation: 'the historian has no log of ships turned away and cannot attribute the increase to the quay alone.' },
    ],
    solution: 'The later ledger contains more entries, but those entries are not directly comparable because small craft were newly listed. Population growth could also affect the totals, and entries do not measure cargo volume per vessel. The records therefore show more recorded lines, not that the quay raised total imports.',
    strategy: 'Check whether the records use the same categories and measure the outcome named in the claim.',
    difficultyEvidence: ['The reader must distinguish a count of ledger entries from cargo volume, the broader outcome in the claim.', 'A new line for small craft changes the counting method, while population growth supplies a concurrent alternative explanation.', 'The missing log of turned-away ships prevents a claim about access or the quay’s total effect.'],
  },
  {
    domain: 'information-and-ideas', subject: 'humanities', skill: 'inference-from-claims', difficulty: 'hard', key: 'D',
    passage: 'A fictional critic compares two editions of a town chronicle. Both list the same floods and harvests, but one names the families who recorded each event while the other presents the dates as an uninterrupted sequence. The critic argues that the editions differ less in what happened than in who seems responsible for remembering it.',
    stem: 'Which inference is best supported by the passage?',
    answer: 'The critic believes naming recorders changes how readers understand the chronicle’s account of the past and who preserved its memory.',
    wrongOptions: [
      { text: 'The edition without names omits different floods and harvests, changing which disasters readers can locate across the chronicle’s uninterrupted sequence of events.', trap: 'confusing a framing difference with changed events', explanation: 'both editions list the same floods and harvests; the difference is whether the recorders are named.' },
      { text: 'The critic believes the named families caused the floods and harvests because the chronicle explicitly credits each family with producing those events.', trap: 'turning responsibility for recording into responsibility for events', explanation: 'the names identify recorders, not causes of the events.' },
      { text: 'The critic considers the uninterrupted chronology more accurate because it removes personal framing from the historical record.', trap: 'inventing a ranking', explanation: 'the critic compares framing but does not judge either edition more accurate.' },
    ],
    solution: 'Both editions preserve the same events, but one identifies the families who recorded them. The critic says that difference changes who appears responsible for remembering the past, so the names affect how readers interpret the chronicle.',
    strategy: 'Separate the shared event list from the editorial choice about whose memory is visible.',
    difficultyEvidence: ['The reader must distinguish unchanged historical events from the editions’ different framing of who records them.', 'The inference concerns responsibility for remembering, not responsibility for causing events or the factual accuracy of a version.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'character-inference', difficulty: 'very-hard', key: 'C',
    passage: 'In a fictional scene, Evin receives a sealed invitation to a reunion at the school where he once taught. He puts it in his coat pocket, then spends the afternoon repairing a loose latch on his current classroom door. At closing time he asks the custodian to deliver the invitation to the office, but he does not say whether he will attend.',
    stem: 'Which inference about Evin is best supported by the scene?',
    answer: 'He postpones telling others whether he will attend, spending the afternoon repairing a latch at his current classroom door.',
    wrongOptions: [
      { text: 'He has privately decided to attend but waits for the office to confirm all travel arrangements before replying to the reunion invitation.', trap: 'treating an uncommunicated decision as established', explanation: 'the scene shows that he forwards the invitation, but it does not reveal a private decision or travel plans.' },
      { text: 'He plans to leave teaching before the school day ends because the classroom repair confirms he has accepted the reunion invitation.', trap: 'confusing a repaired door with a career decision', explanation: 'the latch repair is a practical task and says nothing about his employment plans.' },
      { text: 'He refuses to let the office see the invitation, despite asking the custodian to deliver it there.', trap: 'reversing the requested delivery', explanation: 'he asks the custodian to deliver it to the office.' },
    ],
    solution: 'Evin sets the invitation aside, repairs a current classroom latch, and later asks for the invitation to be delivered to the office. That sequence shows that he delays communicating a response; it does not establish whether he has privately decided to attend.',
    strategy: 'Describe what Evin delays communicating, without assuming what he may have decided privately.',
    difficultyEvidence: ['The reader must distinguish postponing a response from postponing the private decision itself.', 'His repair task occupies the afternoon, but it does not explain his unspoken view of the reunion.', 'Forwarding the invitation confirms a delay in communication while leaving acceptance and refusal unresolved.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'interpret-comparison', difficulty: 'very-hard', key: 'A',
    passage: 'In a fictional river survey, researchers counted young fish at four shaded and four exposed reaches on two clear afternoons. Shaded reaches had higher counts at noon on the first day; on the second day, only two of the four did. At dawn, counts were similar on both days, and the exposed reaches were warmer at noon. The team recorded reach totals but did not tag fish or record food availability.',
    stem: 'Which conclusion is best supported by the survey?',
    answer: 'Noon counts suggest an association with shade, but their variation and untracked fish leave movement and cause unresolved.',
    wrongOptions: [
      { text: 'Shade caused young fish to move permanently to the shaded reaches, despite different counts across the two afternoons and similar dawn totals.', trap: 'adding causation and duration', explanation: 'the survey was observational, and it did not track individual fish across reaches or days.' },
      { text: 'Food availability was identical at both banks on both afternoons, so it cannot account for the different noon counts.', trap: 'treating an unmeasured variable as controlled', explanation: 'the researchers did not measure food availability.' },
      { text: 'The fish returned to the unshaded bank every morning after gathering at shaded reaches during the warmer noon period.', trap: 'inferring individual movement from separate counts', explanation: 'the survey did not track individual fish across times.' },
    ],
    solution: 'The shaded reaches had higher noon counts on the first day but not consistently on the second, while dawn counts were similar. Those reach-level totals show a variable association, not individual movement. Because food availability was unrecorded and exposed reaches were warmer, the survey cannot isolate shade as a cause.',
    strategy: 'Compare the pattern across days and times, then separate reach counts from claims about individual movement or cause.',
    difficultyEvidence: ['The reader must integrate the first-day difference with the weaker second-day pattern and the similar dawn counts.', 'Reach-level totals do not identify whether the same fish moved between locations.', 'Temperature and unmeasured food conditions prevent isolating shade as the cause.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'interpret-records', difficulty: 'hard', key: 'B',
    passage: 'An annual log from a fictional clinic counts visits, rising from 112 to 149 after the clinic added evening hours. A local census also records more residents during that period, and the log does not distinguish first visits from return visits. The historian therefore avoids treating the larger total as proof that a greater share of residents used the clinic.',
    stem: 'Why does the historian avoid concluding that a greater share of residents used the clinic?',
    answer: 'Visits rose, but the log cannot distinguish population growth, repeat visits, or broader resident use of the clinic.',
    wrongOptions: [
      { text: 'The log shows fewer evening visits despite the higher total, perhaps because clerks changed how repeat visits were counted after hours changed.', trap: 'reversing the reported trend', explanation: 'the recorded total rose from 112 to 149, and the passage gives no indication that clerks changed their method.' },
      { text: 'The census proves existing residents stopped using the clinic once new residents moved into town and replaced their visits there.', trap: 'inventing individual behavior from a population total', explanation: 'the census counts residents and does not track who used the clinic.' },
      { text: 'The historian doubts the visit counts are consistent, so the log should not be used to compare either period.', trap: 'turning a missing denominator into a universal judgment', explanation: 'the historian accepts the visit total but limits what it can demonstrate.' },
    ],
    solution: 'The log establishes that visit totals rose, but the population also grew and the records do not separate first-time visits from returns. The total therefore cannot show what share of residents used the clinic.',
    strategy: 'Check whether a rising count has a stable denominator and whether repeated visits are separated.',
    difficultyEvidence: ['The reader must distinguish a raw visit count from a rate among residents.', 'Population growth and unmarked return visits are separate reasons the total cannot establish wider use.', 'The distractors confuse aggregate counts with individual behavior or deny a trend the log reports.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'central-idea', difficulty: 'very-hard', key: 'D',
    passage: 'In a fictional story, Ilya revises the opening paragraph of her history essay. Each draft states the claim more cautiously, and each margin note names a missing source. Before submitting it, she leaves one sentence crossed out but readable; when her teacher asks why, Ilya says she wants to remember what evidence she still needs.',
    stem: 'Which choice best states the central idea of the text?',
    answer: 'Ilya tracks the limits of what she can defend as she narrows her claim and keeps the missing evidence visible to herself.',
    wrongOptions: [
      { text: 'Ilya has forgotten which sources she used, so she repeats references without noticing overlap in the essay’s completed paragraphs.', trap: 'mistaking a record of missing evidence for forgetfulness', explanation: 'the margin notes identify sources she still needs rather than ones she used.' },
      { text: 'Ilya intends to submit the crossed-out claim as her conclusion because she keeps it readable beside the revised draft.', trap: 'treating a preserved draft as the selected argument', explanation: 'the sentence remains crossed out while she revises toward a narrower claim.' },
      { text: 'Ilya refuses to revise her argument after the teacher asks about it, preferring to leave her original claim unchanged.', trap: 'turning a planning note into a refusal', explanation: 'she explains that the note helps her remember what evidence remains necessary.' },
    ],
    solution: 'Ilya makes each draft more cautious and annotates which evidence is missing. She keeps a crossed-out sentence visible as a reminder, showing that revision is guided by the limits of what she can support.',
    strategy: 'Connect the repeated revisions and the retained note to identify what guides Ilya’s writing process.',
    difficultyEvidence: ['The reader must interpret both the narrowing claims and the visible crossed-out sentence.', 'Ilya’s explanation shows that the note tracks a remaining evidence need rather than a forgotten source or chosen conclusion.', 'The central idea describes her method without claiming she has finished or abandoned the essay.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'A',
    passage: 'A student is writing about a fictional court’s new filing schedule. Notes: cases were previously listed by the day they were received; the new schedule groups them by hearing type; clerks said grouping would help assign rooms; the first month’s report records fewer room changes but does not compare total waiting time. The student wants to describe the change and its measured result.',
    stem: 'Which choice best accomplishes the student’s goal?',
    answer: 'The court grouped cases by hearing type to assign rooms; its first-month report noted fewer room changes but no waiting-time comparison.',
    wrongOptions: [
      { text: 'The court shortened every case’s wait by grouping filings according to arrival date, and the first-month report confirms that delays disappeared.', trap: 'reversing the schedule and inventing an outcome', explanation: 'the new schedule groups by hearing type, and the report does not compare total waiting time.' },
      { text: 'Clerks proved the new schedule eliminated delays along with room changes during its first month of operation.', trap: 'overstating a partial report', explanation: 'the report records fewer room changes and does not compare waiting time.' },
      { text: 'The court changed its schedule because several cases had been assigned to the wrong judges during the previous quarter.', trap: 'inventing the reason for reform', explanation: 'the notes cite room assignment as a goal and say nothing about judges.' },
    ],
    solution: 'The notes support grouping by hearing type to help assign rooms and record fewer room changes in the first month. The report does not compare total waiting time; that omission does not establish whether clerks measured waiting times elsewhere.',
    strategy: 'Combine the procedure, its stated purpose, and the reported result, then distinguish an absent comparison from an unmade measurement.',
    difficultyEvidence: ['The answer integrates the procedure, intended room-assignment purpose, and first-month result.', 'The reader must distinguish the report’s missing waiting-time comparison from proof that waiting times were never measured.', 'The close distractors reverse the schedule, overstate room changes, or add an unsupported reason for the reform.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'logical-transition', difficulty: 'hard', key: 'C',
    passage: 'A fictional lab found that a coating slowed evaporation from shallow dishes during the first hour of a trial. The team then repeated the test with a thicker coating; the water lasted longer, but the film also obscured the level marks needed for routine readings. ____ the researchers recommended testing a thinner layer before using the coating in longer studies.',
    stem: 'Which choice completes the text with the most logical transition?',
    answer: 'Therefore,',
    wrongOptions: [
      { text: 'For example,', trap: 'introducing an example instead of a conclusion', explanation: 'the recommendation follows from the combined benefit and measurement drawback.' },
      { text: 'Similarly,', trap: 'claiming the second sentence repeats the first', explanation: 'the thicker layer adds a new tradeoff rather than a similar result.' },
      { text: 'Meanwhile,', trap: 'suggesting simultaneous events', explanation: 'the final sentence draws a recommendation from the prior test results.' },
    ],
    solution: 'The thicker coating improves duration but interferes with routine readings, so the team recommends a thinner layer as a response to both findings. “Therefore” signals that conclusion.',
    strategy: 'Weigh the result and drawback together, then choose the transition that introduces the resulting recommendation.',
    difficultyEvidence: ['The reader must combine a measured benefit with a practical limitation.', 'The recommendation responds to the tradeoff, not simply to the positive result.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'humanities', skill: 'precise-conclusion', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional essay follows a translator who places “as far as the surviving records show” before notes on local customs. A reviewer calls the repeated phrase timid. One chapter uses a guild register that lists office holders but omits day laborers; another draws on household rolls that leave out tenants; a third relies on market ledgers that record quantities but not bargaining. The translator retains the same qualification before all three claims.',
    stem: 'Which choice best completes the text by emphasizing the essay’s point?',
    answer: 'The qualifier marks each source’s coverage limit, preserving what its evidence supports while avoiding a claim about omitted details altogether.',
    wrongOptions: [
      { text: 'The translator distrusts every account in the chapters, despite each record offering details about customs and their source context from its time.', trap: 'mistaking a limit for a rejection', explanation: 'the differing omissions narrow what each record can establish but do not invalidate all of its contents.' },
      { text: 'The three claims rely on the same surviving document, with different chapters quoting separate sections as their supporting evidence.', trap: 'collapsing distinct sources', explanation: 'the passage says each claim is drawn from a different record.' },
      { text: 'The reviewer demonstrates that none of the translator’s claims has support after checking all three records in detail.', trap: 'treating a criticism of tone as a source audit', explanation: 'the reviewer calls the phrase timid but does not test the underlying records.' },
    ],
    solution: 'Each record has a different gap: the guild register omits day laborers, household rolls omit tenants, and market ledgers omit bargaining. Applying the same qualifier does not erase the information these sources do provide; it cautions that each claim is bounded by its source’s coverage.',
    strategy: 'Match each source to its specific omission, then infer what a repeated scope phrase contributes across the chapters.',
    difficultyEvidence: ['The reader must synthesize three different archival omissions rather than treat all sources as having the same gap.', 'The records provide information while leaving distinct groups or activities out, so caution is not equivalent to total distrust.', 'The repeated phrase is best understood across the essay’s varied evidence, not as a judgment about one document’s reliability.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'sentence-placement', difficulty: 'very-hard', key: 'A',
    passage: 'In a fictional story, Asha enters an amateur rowing race. She checks the strap on her seat twice before taking her position. Her teammate notes that other boats have moved toward the starting line; Asha waits until the strap lies flat. She then begins rowing at an even pace and passes one boat near the finish, though the narrator never states her final place.',
    stem: 'Where would the following sentence best be placed? “Her delay is presented as a choice about preparation, not a decision to withdraw.”',
    answer: 'After the sentence describing the strap and the starting line, before the sentence where she begins rowing at an even pace.',
    wrongOptions: [
      { text: 'Before the first sentence, where it would introduce the race, identify Asha’s goal, and explain the strap before either is mentioned.', trap: 'placing an inference before the action it interprets', explanation: 'the delay has not yet been described.' },
      { text: 'After Asha is introduced but before she checks the strap, because this sentence explains her later delay as a choice about preparation.', trap: 'placing the interpretation before the relevant evidence', explanation: 'the sentence interprets her repeated check and wait, neither of which has occurred yet.' },
      { text: 'After the final sentence, where it would explain the result and clarify why she did not reach the starting line promptly.', trap: 'attaching the delay to the race outcome', explanation: 'the sentence interprets Asha’s preparation before she starts, not her finishing place.' },
    ],
    solution: 'The inserted sentence interprets the repeated strap check and Asha’s decision to wait despite the other boats. It belongs after those actions and before the text describes her rowing and later position.',
    strategy: 'Place the interpretation after the actions that support it and before the next event in the sequence.',
    difficultyEvidence: ['The reader must separate the preparation delay from the later race performance.', 'The sentence interprets a choice before the outcome is known, so it belongs between the wait and the start rather than after the finish detail.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'logical-transition', difficulty: 'hard', key: 'D',
    passage: 'A fictional town’s first survey asked residents to rank three possible sites for a library. The second survey asked only whether the chosen site was reachable on foot. The committee compares the results, but the questions measure different things. ____ a rise in favorable walking responses cannot show that residents preferred the site over the other two.',
    stem: 'Which choice completes the text with the most logical transition?',
    answer: 'Consequently,',
    wrongOptions: [
      { text: 'For instance,', trap: 'introducing an example instead of a result', explanation: 'the sentence states a consequence of the surveys’ different questions.' },
      { text: 'Likewise,', trap: 'claiming the surveys measured the same thing', explanation: 'the passage explicitly contrasts ranking sites with judging walkability.' },
      { text: 'Instead,', trap: 'replacing one measure with another in the sentence', explanation: 'the final sentence explains why one result cannot answer a different question.' },
    ],
    solution: 'Because the surveys ask different questions, a favorable walkability response cannot be interpreted as a preference among sites. “Consequently” introduces that limitation.',
    strategy: 'Connect the difference in measures to the conclusion that follows from it.',
    difficultyEvidence: ['The reader must distinguish preference ranking from a separate accessibility judgment.', 'The transition must express a consequence rather than similarity, example, or replacement.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'C',
    passage: 'A student is writing about a fictional study of a reusable cooling pack. Notes: the pack was tested at two starting temperatures; at both, it stayed below room temperature for longer when wrapped in wool; the test measured temperature every five minutes; it did not test repeated reuse. The student wants to summarize the result without overstating its scope.',
    stem: 'Which choice best accomplishes the student’s goal?',
    answer: 'In the tested conditions, a wool wrap kept the pack below room temperature longer, but repeated reuse was not examined.',
    wrongOptions: [
      { text: 'Wool makes every cooling pack colder and reusable without limit, regardless of its starting temperature, construction, or recharge cycle through repeated use.', trap: 'generalizing and adding an untested outcome', explanation: 'the study tested one pack design at two temperatures and did not examine reuse.' },
      { text: 'The pack stayed below room temperature longer with wool only when it began colder, because the warmer-start trial erased the wrap’s benefit.', trap: 'dropping one of the reported conditions', explanation: 'the wool-wrapped pack lasted longer in both starting conditions.' },
      { text: 'Researchers tested the pack again after each reuse and recorded a single temperature reading to measure how much cooling remained after recharging.', trap: 'inventing a procedure absent from the notes', explanation: 'they measured every five minutes and did not test repeated reuse.' },
    ],
    solution: 'The notes support a longer period below room temperature in both tested starting conditions with the wool wrap. They do not support claims about all packs or repeated reuse.',
    strategy: 'Include the comparison and its tested conditions, then state the limit that prevents broader claims.',
    difficultyEvidence: ['The reader must combine the two starting conditions, the temperature outcome, and the role of the wrap.', 'The answer distinguishes repeated time measurements from repeated use of the pack.', 'The distractors overgeneralize the sample or substitute an untested procedure.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'nested-clause-boundaries', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional magazine’s style note says that contributor biographies should make authors easy to identify. Some earlier essays used a pen name that differs from the writer’s preferred name. The editor wants the sentence to acknowledge that difference while listing the remaining details in the biography.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “Although the editor lists the writer’s preferred name, which differs from the name printed on earlier essays____ the biography also includes the city and publication year.”',
    answer: ',',
    wrongOptions: [
      { text: ';', trap: 'separating a dependent clause from its main clause', explanation: 'the opening clause beginning with “Although” cannot stand as a sentence before the main clause.' },
      { text: ':', trap: 'placing a colon after an incomplete clause', explanation: 'the clause beginning with “Although” does not form a complete sentence before the blank.' },
      { text: '.', trap: 'ending the sentence with an unfinished subordinate clause', explanation: 'the opening “Although” clause depends on the main clause that follows.' },
    ],
    solution: 'The introductory clause begins with “Although” and contains a nonessential relative clause, so it must be followed by a comma before the main clause “the biography also includes…”. A semicolon or period would leave the subordinate clause incomplete, and a colon cannot follow it as though it were a complete sentence.',
    strategy: 'Find the end of the introductory dependent clause, including its nested relative clause, before punctuating the main clause.',
    difficultyEvidence: ['The reader must keep a nested relative clause inside an introductory subordinate clause and place the boundary after both.', 'The blank separates the dependent clause from its main clause; the sentence cannot end or use a colon at that point.', 'Close punctuation distractors look formal but fail because the opening clause is incomplete on its own.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'science', skill: 'subject-verb-agreement', difficulty: 'hard', key: 'C',
    passage: 'A fictional collection of mineral samples was tested for a new catalog. The curator and a laboratory assistant reviewed the entries, but each sample received an individual note. The final sentence concerns the receipt for one item, not the two people who performed the review.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “Neither the curator’s notes nor the signed receipt ____ the name of the technician who logged the sample.”',
    answer: 'identifies',
    wrongOptions: [
      { text: 'identify', trap: 'agreeing with the nearer plural noun', explanation: 'the subject nearest the verb is the singular noun “receipt.”' },
      { text: 'are identifying', trap: 'using a plural progressive form', explanation: 'the singular subject requires singular agreement, and the sentence describes what the receipt states.' },
      { text: 'have identified', trap: 'using a plural auxiliary with the singular subject', explanation: 'the verb phrase must agree with “receipt,” not “notes.”' },
    ],
    solution: 'With “neither…nor,” the verb agrees with the nearer subject. “Receipt” is singular, so “identifies” is the correct singular present-tense verb.',
    strategy: 'For a neither/nor subject, locate the noun nearest the verb and match its number.',
    difficultyEvidence: ['The compound subject contains a plural noun and a singular noun, so proximity controls agreement.', 'The sentence’s final purpose is to describe what one receipt identifies, not what the reviewers did.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'transition-punctuation', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional council revised its meeting register after discovering that a single column mixed proposed motions with approved ones. The clerk created a separate field for decisions and kept the old column for discussion topics. The sentence compares what the two columns now record.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The old column records topics raised in discussion____ by contrast, the new field records motions that the council approved.”',
    answer: ';',
    wrongOptions: [
      { text: ',', trap: 'joining independent clauses with only a comma', explanation: 'the clause before “by contrast” is complete, as is the clause after it.' },
      { text: '.', trap: 'ending a sentence before a lowercase transition', explanation: 'the phrase “by contrast” begins a continuation within the sentence, not a new sentence.' },
      { text: 'because', trap: 'turning the contrast into a causal clause', explanation: 'approval status does not explain why topics were raised in discussion.' },
    ],
    solution: 'Both sides of the blank are independent clauses, and “by contrast” signals their relationship. A semicolon separates the clauses while the following comma sets off the transitional phrase.',
    strategy: 'Identify the clauses on both sides, then punctuate the transition according to the contrast it signals.',
    difficultyEvidence: ['The reader must identify two independent clauses and preserve the contrast between discussion and approval.', 'The transition is internal to the second clause and requires its own comma after the clause boundary.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'pronoun-antecedent-agreement', difficulty: 'very-hard', key: 'D',
    passage: 'A fictional archive received two nearly identical drafts of a memoir. The catalog assigns each draft a separate shelf number and notes that no copy may be removed without staff approval. The sentence states the rule for each individual copy.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “Each of the two drafts has ____ own shelf number, and neither may leave without approval.”',
    answer: 'its',
    wrongOptions: [
      { text: 'their', trap: 'matching the nearby plural noun instead of the antecedent', explanation: 'the antecedent is the singular distributive pronoun “each.”' },
      { text: 'it’s', trap: 'using a contraction instead of a possessive', explanation: 'the sentence needs a possessive pronoun before “own.”' },
      { text: 'theirs', trap: 'using a standalone possessive pronoun before a noun', explanation: '“theirs” cannot modify the following noun “shelf number.”' },
    ],
    solution: '“Each” treats the drafts one at a time, so its pronoun is singular “its.” The possessive must modify “own shelf number”; “it’s” is a contraction, while “theirs” is standalone.',
    strategy: 'Find the grammatical antecedent and check whether the pronoun must be singular and possessive before a noun.',
    difficultyEvidence: ['The reader must look past the nearby plural “drafts” to the singular distributive antecedent “each.”', 'The blank requires a possessive modifier, distinguishing “its” from a contraction and a standalone possessive.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'modifier-placement', difficulty: 'hard', key: 'B',
    passage: 'In a fictional thriller, Iren hears a faint whistle from behind a vent. The caretaker says the ventilation system is empty, while a neighbor recalls a similar sound when the wind changed direction. Later, while alone in the building, Iren hears another whistle and writes down its time before calling the neighbor. The caretaker is working at another site during that second sound.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “After hearing the sound again, ____ wrote down the time and waited for the neighbor’s next visit.”',
    answer: 'Iren',
    wrongOptions: [
      { text: 'the vent', trap: 'making the location perform the action', explanation: 'the vent is the suspected source of the whistle, not the person who recorded its time.' },
      { text: 'the whistle', trap: 'making the sound perform the action', explanation: 'the whistle is heard; it cannot record when it occurred.' },
      { text: 'the caretaker', trap: 'attaching the action to a person absent from the event', explanation: 'the caretaker is at another site when the second whistle sounds; Iren is alone in the building.' },
    ],
    solution: 'The introductory phrase describes the person who hears the second whistle. The passage says Iren is alone in the building and the caretaker is elsewhere, so Iren is the only person present who can record the time; neither the vent nor the whistle can perform the verb.',
    strategy: 'Attach the opening phrase to the person who heard the sound, then check who can perform the main-clause action.',
    difficultyEvidence: ['The reader must attach the opening modifier to the person who heard the second whistle rather than to its possible source.', 'The caretaker appears as a plausible human subject, but the time and location details establish that the caretaker was absent.', 'The vent and whistle are grammatical noun phrases but cannot perform the act of recording.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'subjunctive-mood', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional arts council reviews labels for a traveling exhibition. Audience trials suggest visitors spend only a few seconds at each display, while curators must verify every heading against the inventory. The editor’s proof sheet has separate checks for readability from the central aisle and for matching each object’s title.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The council’s policy requires that every label ____ legible from the central aisle, while curators ____ each heading against the inventory.”',
    answer: 'remain … check',
    wrongOptions: [
      { text: 'remains … check', trap: 'matching the singular subject instead of using the mandative form', explanation: 'after “requires that,” the first verb takes the base form “remain,” while plural “curators” takes “check.”' },
      { text: 'remain … checks', trap: 'using a singular verb with a plural subject in the second clause', explanation: 'the policy clause correctly takes “remain,” but plural “curators” requires “check.”' },
      { text: 'remained … checking', trap: 'shifting the mandate to past tense and changing the second finite verb to a participle', explanation: 'the policy is current and the independent clause needs a finite plural verb after “curators.”' },
    ],
    solution: 'The clause after “requires that” uses the base subjunctive “remain,” despite the singular subject “every label.” In the independent clause after “while,” the plural subject “curators” takes “check.” The full answer must satisfy both constructions.',
    strategy: 'Resolve the mandative clause first, then check agreement in the separate clause after “while.”',
    difficultyEvidence: ['The reader must distinguish the base subjunctive after “requires that” from ordinary agreement with “every label.”', 'A second clause introduces a different subject, “curators,” and requires its own plural finite verb.', 'The distractors each satisfy one local pattern while failing the other clause or shifting the sentence’s time/form.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'verb-complementation', difficulty: 'very-hard', key: 'D',
    passage: 'A fictional essay compares two narrators of the same journey. One keeps a compact itinerary of the route, while the other lingers over what the traveler noticed at each stop. The editor’s notes say the first account is meant to guide a reader through the sequence, not to reproduce every observation along the way.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The first narrator avoids ____ every stop and later hopes ____ the route’s sequence for readers.”',
    answer: 'describing … to preserve',
    wrongOptions: [
      { text: 'to describe … preserving', trap: 'using incorrect complement forms after both governing verbs', explanation: '“avoids” takes “describing,” and in this sentence “hopes” requires the infinitive “to preserve.”' },
      { text: 'describing … preserving', trap: 'using a gerund instead of the infinitive after “hopes”', explanation: '“describing” is correct after “avoids,” but this sentence requires “to preserve” after “hopes.”' },
      { text: 'to describe … to preserve', trap: 'using an infinitive instead of the gerund after “avoids”', explanation: '“to preserve” is correct after “hopes,” but “avoids” is followed by “describing.”' },
    ],
    solution: 'The first blank follows “avoids,” so “describing” is the correct gerund. The second follows “hopes,” which takes the infinitive in this sentence: “to preserve.” Thus only “describing … to preserve” completes both clauses.',
    strategy: 'Identify the verb governing each blank separately, then choose its gerund or infinitive complement.',
    difficultyEvidence: ['The reader must resolve two verb-complement patterns in one sentence rather than carry one form across both blanks.', 'The first blank follows “avoids” and takes a gerund; the second follows “hopes” and requires an infinitive in this sentence.', 'The passage explains the narrators’ different aims but does not supply either grammatical form.'],
  },
];

export const EXAM_12_RW_MODULE_2: readonly ReadingWritingMultipleChoiceQuestion[] = Object.freeze(
  MODULE_2_DRAFTS.map((draft, index) => item(index + 1, draft)),
);
