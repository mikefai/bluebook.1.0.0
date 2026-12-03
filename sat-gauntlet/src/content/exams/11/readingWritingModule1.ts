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
  label: 'Original synthetic passage; the scenario and details are invented.',
});

function item(module: 1 | 2, index: number, draft: ItemDraft): ReadingWritingMultipleChoiceQuestion {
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
    id: `sat11-rw-m${module}-${String(index).padStart(2, '0')}`,
    examId: 11,
    section: 'reading-writing',
    module,
    source: source ?? SYNTHETIC_SOURCE,
    choices,
    correctAnswer: key,
    distractorRationales,
  });
  if (question.section !== 'reading-writing') throw new Error('Exam 11 RW builder returned a non-RW question.');
  return question;
}

const MODULE_1_DRAFTS: readonly ItemDraft[] = [
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'word-in-context', difficulty: 'hard', key: 'B',
    passage: 'At a fictional greenhouse, Imani placed identical moisture sensors in two trays. The revised casing did not increase their precision; it dampened brief spikes caused by splashing, leaving the slower changes in soil moisture easier to compare.',
    stem: 'As used in the text, “dampened” most nearly means',
    answer: 'reduced the intensity of',
    wrongOptions: [
      { text: 'made more frequent', trap: 'reversing the effect', explanation: 'the casing softened the spikes instead of producing more of them.' },
      { text: 'concealed permanently', trap: 'overstating duration', explanation: 'the sensors still recorded the slower moisture changes.' },
      { text: 'measured independently', trap: 'substituting the method', explanation: 'the passage describes a change in signal size, not a new measurement.' },
    ],
    solution: '“Dampened” means reduced the intensity of. The passage contrasts brief splashing spikes with slower soil changes and says the casing left those slower changes easier to compare, so it softened the spikes rather than removing all readings.',
    strategy: 'Use the contrast between the brief spikes and the easier-to-compare slower changes to infer the verb.',
    difficultyEvidence: ['The reader must distinguish signal amplitude from sensor precision.', 'The contrast limits the meaning to a reduction in short-lived spikes, not a permanent loss of data.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'synthesize-two-texts', difficulty: 'very-hard', key: 'D',
    passage: 'The fictional Bellhaven council called its eighteen-year drainage project a “recovery plan.” Leto’s ledger shows that homes were cleared before the pumps worked. Mina’s recorded interviews add that renters returned only after the river channel was moved away from their block.',
    stem: 'How do Leto’s ledger and Mina’s interviews together qualify the council’s description?',
    answer: 'Clearance came before pumping; renter return followed the channel shift.',
    wrongOptions: [
      { text: 'They establish that the pumps caused every household to leave.', trap: 'assigning unsupported causation', explanation: 'the ledger gives the sequence of clearance and pump operation, not a cause for every departure.' },
      { text: 'They show that renters returned before the channel was moved.', trap: 'reversing chronology', explanation: 'Mina’s interviews place the return after the channel shift.' },
      { text: 'They prove that the council opposed restoring the neighborhood.', trap: 'confusing a label with a motive', explanation: 'the sources describe consequences and timing, not the council’s private intent.' },
    ],
    solution: 'Leto’s ledger places clearance before pump operation, and Mina’s interviews place renters’ return after the channel moved. The sources establish that sequence; they do not show that the channel move caused or enabled the return.',
    strategy: 'Combine the records’ timelines, but do not turn sequence into causation.',
    difficultyEvidence: ['The answer requires combining a sequence from one source with a condition from another.', 'Close alternatives reverse chronology or infer a motive neither source states.', 'The council’s favorable label must be weighed against both cost and later outcome.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'function-of-sentence', difficulty: 'hard', key: 'A',
    passage: 'At the invented Orla Museum, curator Sena orders ceramic fragments by the marks left by tools rather than by estimated age. The display guide says this arrangement lets visitors compare workshop habits before asking which object came first.',
    stem: 'What is the function of the second sentence in the text?',
    answer: 'It explains what visitors can learn from Sena’s organizing choice.',
    wrongOptions: [
      { text: 'It disputes Sena’s estimate of when the fragments were made.', trap: 'treating a method as a date claim', explanation: 'the guide explains the arrangement and gives no competing age estimate.' },
      { text: 'It argues that tool marks are less reliable than age estimates.', trap: 'reversing the comparison', explanation: 'the guide describes the benefit of grouping by tool marks rather than criticizing it.' },
      { text: 'It introduces a second collection unrelated to the fragments.', trap: 'inventing a new topic', explanation: 'both sentences concern the same ceramic fragments and their display.' },
    ],
    solution: 'The first sentence gives Sena’s organizing choice; the second states its intended benefit: visitors compare workshop habits. It explains the purpose of the choice rather than challenging dates or introducing another collection.',
    strategy: 'Identify the choice in the first sentence and ask what the next sentence adds about it.',
    difficultyEvidence: ['The reader must separate the display’s organizing principle from the historical question it postpones.', 'The distractors recast an explanatory sentence as disagreement or a topic shift.'],
  },
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'word-in-context', difficulty: 'hard', key: 'B',
    passage: 'In a fictional marsh laboratory, Rael used the number of open seed pods as a proxy for flowering. He checked several marked stems directly, because pod counts can lag behind blooms after a cool week.',
    stem: 'As used in the text, “proxy” most nearly means',
    answer: 'an indirect indicator',
    wrongOptions: [
      { text: 'a substitute with no relationship', trap: 'discarding the link', explanation: 'the pod count is useful precisely because it is related to flowering.' },
      { text: 'a permanent record', trap: 'confusing a measure with an archive', explanation: 'the count estimates flowering at a time; it is not described as a historical record.' },
      { text: 'a direct observation', trap: 'ignoring the verification step', explanation: 'Rael checks stems directly because the pod count is not itself a bloom count.' },
    ],
    solution: 'A proxy is an indirect indicator. Rael uses pod counts to estimate flowering, then checks stems directly because the counts can lag; that distinction rules out a direct observation.',
    strategy: 'Use the contrast between the indirect count and the direct stem check.',
    difficultyEvidence: ['The reader must infer the measurement relationship from the follow-up check.', 'The passage distinguishes a useful estimate from a direct observation.'],
  },
  {
    domain: 'craft-and-structure', subject: 'literature', skill: 'layered-inference', difficulty: 'very-hard', key: 'C',
    passage: 'In Eda Venn’s fictional story, the caretaker says the station clock is “only a decoration,” yet winds it each evening before locking the empty platform. When a traveler asks why, he replies that tomorrow’s visitors deserve an accurate silence.',
    stem: 'The caretaker’s final reply most strongly suggests that he',
    answer: 'maintains it for future visitors.',
    wrongOptions: [
      { text: 'believes the clock has stopped keeping time.', trap: 'taking the dismissal literally', explanation: 'he winds it each evening, an action consistent with maintaining it.' },
      { text: 'expects a traveler to arrive before morning.', trap: 'overreading the schedule', explanation: 'he refers generally to tomorrow’s visitors and gives no arrival time.' },
      { text: 'wants the questioner to repair the station clock.', trap: 'assigning a request', explanation: 'he answers with a reason for his own maintenance ritual, not an instruction.' },
    ],
    solution: 'Although he calls the clock decorative, he winds it before leaving. His phrase “tomorrow’s visitors” extends his care to people who may come later, making the routine an act of respect for future users rather than a prediction about one traveler.',
    strategy: 'Reconcile the caretaker’s dismissive phrase with his repeated action and his reference to future visitors.',
    difficultyEvidence: ['The inference depends on tension between what the caretaker says and what he does.', 'The metaphorical phrase “accurate silence” must be interpreted with the empty station setting.', 'The answer preserves uncertainty about whether anyone will actually arrive.'],
  },
  {
    domain: 'craft-and-structure', subject: 'history-social-studies', skill: 'text-structure', difficulty: 'hard', key: 'C',
    passage: 'A fictional harbor committee first proposed replacing the night bell with a painted sign, arguing that quiet would aid nearby homes. A later minute records a compromise: the bell would sound once, but only after the last ferry cleared the narrow inlet.',
    stem: 'How is the text organized?',
    answer: 'The text moves from proposal to modified compromise.',
    wrongOptions: [
      { text: 'It lists two unrelated rules adopted by separate committees.', trap: 'splitting one decision', explanation: 'the later minute responds to the same bell proposal and retains a modified signal.' },
      { text: 'It describes a failed experiment and then reports its numerical results.', trap: 'inventing a test', explanation: 'the passage reports committee reasoning and a compromise, not an experiment.' },
      { text: 'It contrasts two ferry routes without explaining a decision.', trap: 'mistaking the setting for the subject', explanation: 'the inlet provides context, while the subject is the bell policy.' },
    ],
    solution: 'The first sentence states the proposal to remove the bell; the second records a compromise that keeps one signal under a timing condition. The sequence is proposal followed by modification.',
    strategy: 'Mark the role of each sentence: proposal first, response second.',
    difficultyEvidence: ['The reader must distinguish the original rule from the later conditional version.', 'Several choices borrow details from the passage but misstate their relationship.'],
  },
  {
    domain: 'craft-and-structure', subject: 'humanities', skill: 'synthesize-two-views', difficulty: 'very-hard', key: 'A',
    passage: 'Two fictional designers assess a plaza mosaic. Neri favors restoring missing blue tiles because the original color balance guides the eye. Sol prefers leaving a pale outline where tiles are gone, arguing that visitors should see the repair as a later layer rather than mistake it for old work.',
    stem: 'Which statement best captures a point of agreement between Neri and Sol?',
    answer: 'Both consider how visitors interpret the mosaic’s visible features.',
    wrongOptions: [
      { text: 'Every missing tile should be replaced with a new blue tile.', trap: 'mistaking a shared goal for a shared method', explanation: 'Sol opposes filling the gaps with replacement tiles.' },
      { text: 'The repair should be invisible to visitors.', trap: 'reversing Sol’s position', explanation: 'Sol explicitly wants the later repair layer to remain visible.' },
      { text: 'Color matters less than documenting the date of each repair.', trap: 'adding a concern neither states', explanation: 'neither designer proposes repair dates as the central criterion.' },
    ],
    solution: 'Neri says the original color balance guides visitors’ eyes, and Sol says visitors should recognize the outline as later repair. Both explicitly consider how visitors interpret what they see, though they recommend different treatments.',
    strategy: 'Compare the visitor-facing reasons each designer actually gives, not just the treatments they prefer.',
    difficultyEvidence: ['The answer requires extracting a common goal from opposing recommendations.', 'One text values color continuity while the other values visible repair, so a shared method cannot be assumed.', 'The distractors turn one designer’s preference into a joint position.'],
  },
  {
    domain: 'craft-and-structure', subject: 'science', skill: 'cross-text-inference', difficulty: 'very-hard', key: 'D',
    passage: 'In a fictional field note, researcher Ivo calls a hillside “stable” because its marker stakes did not move over one month. A second note reports that after a single long rain, the upper stakes stayed fixed while two lower stakes shifted; the author cautions that the brief survey cannot describe every slope.',
    stem: 'Which conclusion best reconciles the two notes?',
    answer: 'First-month stakes stayed still; two lower stakes shifted after rain, limiting the claim.',
    wrongOptions: [
      { text: 'The hillside remained stable throughout the rainy period.', trap: 'ignoring later evidence', explanation: 'two lower stakes shifted after the rain, so unchanged markers cannot describe every location.' },
      { text: 'The rain moved every stake on the hillside.', trap: 'overgeneralizing the change', explanation: 'the upper stakes stayed fixed and only two lower stakes are reported as shifting.' },
      { text: 'The first note must have been fabricated because the notes disagree.', trap: 'treating different conditions as a contradiction', explanation: 'the observations cover different time windows and weather conditions.' },
    ],
    solution: 'The first note records no movement among the monitored stakes during one month. A later note reports that, after a single long rain, two lower stakes had shifted while the upper stakes stayed fixed. The notes establish sequence, not that rain caused the movement, and the brief survey cannot support a claim about every slope.',
    strategy: 'Separate the first note’s unchanged markers from the later, location-specific movement.',
    difficultyEvidence: ['The reader must preserve the first month’s stillness while integrating a later observation at only two lower markers.', 'The notes establish that the shifts were observed after rain, not that the rain caused them.', 'The brief survey limits the conclusion to the monitored times and locations.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'interpret-study-design', difficulty: 'very-hard', key: 'C',
    passage: 'A fictional materials team compared two coatings on identical test panels. Panels with coating M warmed faster under the same lamp, but the team rotated panel positions halfway through each trial. A second run reversed the result only when the lamp angle changed, so the team plans a fixed-angle replication.',
    stem: 'Which interpretation of the results is best supported?',
    answer: 'The angle change leaves the reversal’s cause unresolved.',
    wrongOptions: [
      { text: 'Coating M always warms panels faster, regardless of lamp angle.', trap: 'turning a conditional result into a universal one', explanation: 'the reversed second-run result occurred when the angle changed.' },
      { text: 'Rotating the panels caused the result to reverse.', trap: 'assigning cause from a coincident design feature', explanation: 'the reversal coincided with a lamp-angle change, but the passage does not establish that panel rotation caused it.' },
      { text: 'The team has already shown that the coatings behave identically.', trap: 'mistaking uncertainty for no effect', explanation: 'the first run favored M; the team has not resolved the angle-sensitive finding.' },
    ],
    solution: 'The rotation helps address panel position in the first comparison. The second run’s reversal coincided with a lamp-angle change, but that timing does not prove angle caused it; coating and angle effects remain unresolved pending a fixed-angle replication.',
    strategy: 'Separate what the design controlled from the factor that changed alongside the reversal.',
    difficultyEvidence: ['The reader must evaluate one control and one remaining confound.', 'The second run qualifies rather than erases the first result.', 'A method choice follows from the precise uncertainty in the comparison.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'evaluate-historical-evidence', difficulty: 'hard', key: 'C',
    passage: 'In the invented district of Weller, a clerk’s monthly register lists fewer market permits after a new fee began. Two surviving petitions also ask the council to waive the fee, but neither identifies how many traders stopped selling or whether other markets gained them.',
    stem: 'Which claim is best supported by the evidence?',
    answer: 'The fee coincided with fewer permits and two waiver petitions.',
    wrongOptions: [
      { text: 'The fee caused most traders in Weller to leave the market.', trap: 'claiming an unmeasured cause and scale', explanation: 'the register gives permits, not the number of traders or why each permit changed.' },
      { text: 'The petitions came from every market in the district.', trap: 'expanding two sources to the whole district', explanation: 'only two petitions survive, and their market coverage is not stated.' },
      { text: 'The fee had no effect because some traders could have moved elsewhere.', trap: 'using a possibility to dismiss observed records', explanation: 'the register does show fewer permits even though later destinations are unknown.' },
    ],
    solution: 'The register directly records fewer permits after the fee, and two petitions request waivers. The sources support those observations but do not establish how many traders left, why, or where they went.',
    strategy: 'Keep the claim at the scale the surviving records measure.',
    difficultyEvidence: ['The answer combines two kinds of evidence without treating either as a full census.', 'The passage explicitly withholds a causal explanation and destination data.'],
  },
  {
    domain: 'information-and-ideas', subject: 'humanities', skill: 'central-idea', difficulty: 'hard', key: 'D',
    passage: 'Designer Tavi’s fictional map of a neighborhood library leaves out room sizes but gives each doorway a different line weight. In a note, Tavi explains that readers usually ask where a path leads before asking how much space lies beyond it.',
    stem: 'Which choice best states the central idea of the text?',
    answer: 'The map prioritizes paths over room dimensions.',
    wrongOptions: [
      { text: 'Tavi argues that doorway widths determine how many readers visit.', trap: 'adding a capacity claim', explanation: 'the text discusses visual emphasis and readers’ questions, not attendance or capacity.' },
      { text: 'The map records the library’s renovation history.', trap: 'mistaking a diagram for a timeline', explanation: 'no dates or renovation events appear in the passage.' },
      { text: 'Readers prefer smaller rooms to longer paths.', trap: 'reversing the note’s emphasis', explanation: 'Tavi contrasts paths with room sizes but reports no preference for smaller rooms.' },
    ],
    solution: 'Tavi omits room sizes and highlights doorways because readers ask where paths lead. Those details show that the map foregrounds movement through the building, not the dimensions of its rooms.',
    strategy: 'Combine the map’s design choice with the reason Tavi gives for it.',
    difficultyEvidence: ['The reader must connect an omission in the map to the note explaining its purpose.', 'The options introduce plausible but unmentioned uses such as capacity and renovation history.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'infer-from-comparison', difficulty: 'hard', key: 'A',
    passage: 'A fictional greenhouse trial placed seedlings in three shelves. The middle shelf received less light than the upper shelf but showed similar leaf counts after a week. The lower shelf had the same light as the middle one, yet its leaves were smaller; the team had not measured airflow.',
    stem: 'Which inference is best supported by the passage?',
    answer: 'Light alone may not explain leaf size.',
    wrongOptions: [
      { text: 'The lower shelf’s airflow caused the smaller leaves.', trap: 'turning an unmeasured factor into a cause', explanation: 'airflow is named as unmeasured, so its role remains unknown.' },
      { text: 'The upper shelf produced fewer leaves than the middle shelf.', trap: 'reversing the reported comparison', explanation: 'the passage says the middle and upper shelves had similar leaf counts.' },
      { text: 'All seedlings had identical leaf sizes after one week.', trap: 'confusing count with size', explanation: 'leaf counts were compared, while lower-shelf leaves were described as smaller.' },
    ],
    solution: 'The middle and lower shelves had the same light level but different leaf sizes. That comparison means light alone is insufficient to explain the difference; the unmeasured airflow is a possibility, not an established cause.',
    strategy: 'Compare the two shelves that share a condition, then separate inference from speculation.',
    difficultyEvidence: ['The reader must distinguish leaf count from leaf size.', 'The same-light comparison limits a causal claim while the unmeasured factor remains open.'],
  },
  {
    domain: 'information-and-ideas', subject: 'history-social-studies', skill: 'scope-of-evidence', difficulty: 'very-hard', key: 'A',
    passage: 'A fictional archive preserves meeting summaries from North Ward and South Ward, but not from the rest of Lydon. In both surviving sets, residents began proposing street names before officials introduced a naming list. The archivist warns that these two wards may not represent the whole city.',
    stem: 'Which conclusion is best supported by the summaries?',
    answer: 'Both wards place resident proposals before the officials’ list; adoption is unreported.',
    wrongOptions: [
      { text: 'Residents across Lydon chose every street name before officials acted.', trap: 'extending local evidence citywide', explanation: 'the summaries cover only two wards and the archivist cautions against generalization.' },
      { text: 'Officials adopted all resident proposals without changes.', trap: 'claiming an outcome the summaries omit', explanation: 'the passage gives the order of proposals, not the final choices.' },
      { text: 'The naming list was created in response to the residents’ proposals.', trap: 'inferring causation from sequence', explanation: 'the summaries show which came first but do not state why officials prepared the list.' },
    ],
    solution: 'Both ward summaries place residents’ proposals before the officials’ list, but neither says which proposals were adopted. The repeated chronology is supported locally; the outcome is not reported, and the two wards cannot establish a citywide pattern.',
    strategy: 'Combine the repeated chronology with the records’ silence about which names were adopted.',
    difficultyEvidence: ['The answer must combine a sequence repeated in two ward records with an outcome neither summary reports.', 'The missing wards constrain any citywide claim.', 'A tempting cause-and-effect interpretation is not established by chronology alone.'],
  },
  {
    domain: 'information-and-ideas', subject: 'literature', skill: 'character-inference', difficulty: 'hard', key: 'D',
    passage: 'In a fictional scene, Oren tells his sister he has forgotten the route to their old workshop. At the station he chooses the platform with the worn green sign, then waits beside the bench where she used to leave a paper cup for him.',
    stem: 'Which inference about Oren is best supported by the scene?',
    answer: 'He remembers some station details despite claiming to forget the route.',
    wrongOptions: [
      { text: 'He is certain that his sister will meet him at the station.', trap: 'turning a remembered habit into a prediction', explanation: 'the cup recalls the past; the scene does not say his sister is coming.' },
      { text: 'He has never visited the workshop before.', trap: 'taking his statement literally', explanation: 'his choice of a familiar sign and bench suggests prior knowledge.' },
      { text: 'He wants to avoid the platform with the green sign.', trap: 'reversing his action', explanation: 'he deliberately chooses that platform.' },
    ],
    solution: 'Oren says he has forgotten the route, but he selects the worn sign and the bench associated with his sister’s old habit. Those specific choices support that he remembers linked details, even if he claims not to remember the route.',
    strategy: 'Compare Oren’s statement with the concrete actions he takes.',
    difficultyEvidence: ['The inference weighs a spoken claim against two specific actions.', 'The remembered bench detail does not establish what his sister will do now.'],
  },
  {
    domain: 'information-and-ideas', subject: 'science', skill: 'interpret-results', difficulty: 'very-hard', key: 'C',
    passage: 'In a fictional sound test, listeners identified a tone more accurately when it followed a pause than when it followed a click. When the click was quieter, accuracy rose but remained below the pause condition. The team used the same listeners in both trials and did not test other tones.',
    stem: 'Which claim is best supported by the results?',
    answer: 'Quieter clicks helped, but the pause still yielded higher accuracy.',
    wrongOptions: [
      { text: 'A quiet click helped listeners identify the tone better than a pause did.', trap: 'reversing the ranking', explanation: 'accuracy after a quieter click rose but remained below the pause condition.' },
      { text: 'Pauses improve identification of every possible tone.', trap: 'generalizing beyond the tested item', explanation: 'the team tested no other tones.' },
      { text: 'Using the same listeners proves that the click itself caused every error.', trap: 'overstating what a control establishes', explanation: 'the design holds listeners constant but does not isolate every source of error.' },
    ],
    solution: 'The quieter click improved accuracy relative to the louder click, yet the passage explicitly says it stayed below the pause condition. Because only one tone was tested, the result supports a claim about this test, not every tone.',
    strategy: 'Preserve both the within-click improvement and the remaining gap against the pause condition.',
    difficultyEvidence: ['The reader must track a partial improvement and a still-lower comparison.', 'The repeated-listener design controls one feature without proving a complete causal account.', 'The final sentence limits generalization to other tones.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'science', skill: 'notes-synthesis', difficulty: 'very-hard', key: 'A',
    passage: 'Research notes for a fictional instrument: (1) its first scale used evenly spaced marks; (2) technicians found that equal visual gaps were hard to distinguish near the scale’s upper end; (3) a revised scale widened only those upper gaps; (4) the designers wanted to preserve the familiar lower half.',
    stem: 'A student wants to explain how the revision addressed a reading problem while preserving part of the original design. Which choice best uses the notes?',
    answer: 'The designers widened the crowded upper gaps, while keeping the familiar lower half unchanged.',
    wrongOptions: [
      { text: 'Technicians replaced the entire scale because evenly spaced marks were impossible to read.', trap: 'inflating a localized problem', explanation: 'the notes identify difficulty near the upper end and say the lower half was preserved.' },
      { text: 'The first scale used wider gaps near its upper end than near its bottom.', trap: 'reversing the before-and-after detail', explanation: 'the original marks were evenly spaced; the upper gaps were widened only in the revision.' },
      { text: 'Designers changed the scale mainly to make it look less familiar.', trap: 'contradicting the stated goal', explanation: 'the notes say they wanted to preserve the familiar lower half.' },
    ],
    solution: 'The selected sentence combines note 3’s targeted widening with note 4’s preservation goal. It explains the problem-solving change without claiming that the whole scale was replaced or that the original already had unequal spacing.',
    strategy: 'Select the notes that answer both parts of the goal and keep the sequence of changes intact.',
    difficultyEvidence: ['The goal has two requirements: describe the fix and identify what remained.', 'The notes distinguish the evenly spaced original from the localized revision.', 'The strongest distractors use real details but reverse or broaden them.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'history-social-studies', skill: 'logical-transition', difficulty: 'hard', key: 'D',
    passage: 'In a fictional town, the council funded a second ferry after evening queues lengthened. The new boat reduced waits on the main route. ____ the west landing still closed early because its narrow ramp could not be staffed after dusk.',
    stem: 'Which choice completes the text with the most logical transition?',
    answer: 'Nevertheless,',
    wrongOptions: [
      { text: 'For example,', trap: 'using an illustration marker', explanation: 'the ramp closure is a limitation on the improvement, not an example of a shorter wait.' },
      { text: 'Similarly,', trap: 'claiming parallel conditions', explanation: 'the second sentence reports improvement, while the last introduces a remaining problem.' },
      { text: 'Consequently,', trap: 'imposing a causal result', explanation: 'the ramp closure is not presented as a consequence of the shorter queue.' },
    ],
    solution: '“Nevertheless” signals that the improvement to the main route coexists with a limitation at the west landing. The final sentence qualifies the benefit rather than illustrating or causing it.',
    strategy: 'Describe the relationship between the improved wait and the remaining closure before choosing a transition.',
    difficultyEvidence: ['The reader must distinguish concession from example, similarity, and causation.', 'The contrast applies across different parts of the ferry system.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'humanities', skill: 'notes-synthesis', difficulty: 'hard', key: 'C',
    passage: 'A student’s fictional exhibit notes: the listening room has no seats; visitors choose a short recording from a wall dial; the dial is placed at standing height; the curator hopes visitors will move between recordings rather than settle in one place.',
    stem: 'The student wants to explain how the room’s design encourages movement. Which choice best uses the notes?',
    answer: 'By placing a dial of short recordings at standing height and providing no seats, the curator encourages visitors to move among selections.',
    wrongOptions: [
      { text: 'Visitors must listen to every recording before leaving the room.', trap: 'turning an invitation into a requirement', explanation: 'the notes describe a hope for movement, not a required sequence.' },
      { text: 'The dial lets seated visitors compare long recordings in one place.', trap: 'reversing two design details', explanation: 'the room has no seats, and the recordings are short.' },
      { text: 'The curator designed a room where movement is discouraged.', trap: 'contradicting the stated intention', explanation: 'the notes say the curator hopes visitors will move between recordings.' },
    ],
    solution: 'The answer connects the standing-height dial and lack of seats to the curator’s explicit goal of movement between short recordings. The other choices reverse the setup or turn a goal into a rule.',
    strategy: 'Combine the design details that explain the stated goal; do not add requirements absent from the notes.',
    difficultyEvidence: ['The student must connect two physical design choices to one intended visitor behavior.', 'The notes describe an intention, not a mandatory route.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'sentence-placement', difficulty: 'very-hard', key: 'B',
    passage: 'In a fictional story, a child counts the cracks in a kitchen window whenever the adults discuss moving. The count never changes, but the child begins marking each one with a different color. ____ By the final page, the marks resemble a map no one has agreed to follow.',
    stem: 'Which sentence best completes the text?',
    answer: 'The colors give the unchanged cracks a new order without making the decision for the family.',
    wrongOptions: [
      { text: 'The adults announce that they have already moved to another city.', trap: 'adding an unsupported event', explanation: 'the passage says no one has agreed to follow the map and never reports a move.' },
      { text: 'The window is replaced because the cracks have become dangerous.', trap: 'changing the plot to a repair account', explanation: 'the cracks remain unchanged through the story.' },
      { text: 'The child forgets the colors as soon as the adults begin speaking.', trap: 'reversing the repeated action', explanation: 'the child continues marking the cracks, and the marks matter at the end.' },
    ],
    solution: 'The missing sentence bridges the unchanged cracks and the final map image. It explains how the child’s coloring changes the pattern’s meaning while preserving the unresolved family decision.',
    strategy: 'Use the sentence before and after the blank to identify the needed bridge in both image and plot.',
    difficultyEvidence: ['The bridge must connect a repeated action to the map metaphor.', 'It must preserve the unchanged physical cracks and the unresolved decision.', 'Several distractors offer plausible story developments that conflict with the passage.'],
  },
  {
    domain: 'expression-of-ideas', subject: 'literature', skill: 'precise-conclusion', difficulty: 'hard', key: 'C',
    passage: 'In a fictional rehearsal, Mara repeats the same opening line each night, changing only where she pauses. The director first thinks she is testing the audience. Later he notices that each pause falls where her absent brother used to answer from the wings.',
    stem: 'Which choice best completes the text by emphasizing the director’s revised interpretation?',
    answer: 'The pauses were not cues for the audience; they preserved the shape of a conversation that could no longer continue.',
    wrongOptions: [
      { text: 'Mara was trying to make every performance exactly the same.', trap: 'overlooking the changing pauses', explanation: 'the pauses vary, and the director connects them to a past exchange.' },
      { text: 'The director decided that the audience had misunderstood the opening line.', trap: 'retaining the earlier interpretation', explanation: 'his new observation concerns Mara’s brother and the pauses, not audience comprehension.' },
      { text: 'Mara was preparing to leave the theater with her brother.', trap: 'turning memory into a present plan', explanation: 'the passage describes the brother as absent and gives no planned departure.' },
    ],
    solution: 'The director initially treats the pauses as audience tests, then recognizes their placement where her brother once responded. The answer captures that revised meaning without claiming Mara is addressing the audience or planning a reunion.',
    strategy: 'Let the director’s later observation revise the interpretation introduced earlier.',
    difficultyEvidence: ['The conclusion must explicitly correct the director’s initial theory.', 'It must preserve the emotional implication without claiming a literal reply or reunion.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'multi-boundary-punctuation', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional council archive includes a note about a night-market rule. The first draft required every stall to close at nine, while the final copy exempted vendors carrying a late permit. The clerk’s margin dates the exception after two district meetings; a separate register records the closing hour.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “After the second district meeting ended ____ the clerk added the late-permit exception to the final copy ____ an archive assistant logged the closing hour in a separate register.”',
    answer: ', ;',
    wrongOptions: [
      { text: ', ,', trap: 'comma splice between independent clauses', explanation: 'the first comma correctly closes the introductory time clause, but a comma alone cannot join the clerk’s action to the assistant’s independent clause.' },
      { text: '; ,', trap: 'misplacing both boundaries', explanation: 'the opening “After” clause is dependent and cannot stand before a semicolon; the later comma also creates a splice between two independent clauses.' },
      { text: ': ;', trap: 'colon after an incomplete clause', explanation: 'the opening time clause is dependent and does not form a complete clause before the colon.' },
    ],
    solution: 'The first blank follows the introductory dependent clause “After the second district meeting ended,” so it takes a comma. The second blank separates two independent clauses: “the clerk added the late-permit exception” and “an archive assistant logged the closing hour.” A semicolon joins those clauses without creating a comma splice; the comma-only choice does not.',
    strategy: 'Resolve each blank separately: close the dependent opening with a comma, then check whether the clauses on both sides of the second blank can stand alone.',
    difficultyEvidence: ['The reader must identify two different boundaries in one sentence rather than reuse a rule for both blanks.', 'The opening time clause requires a comma, while the later boundary separates two independent clauses and cannot use a comma alone.', 'The paired choices test whether the reader can avoid both an introductory fragment and a comma splice.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'agreement-with-interrupting-phrase', difficulty: 'hard', key: 'B',
    passage: 'For a fictional sound exhibit, the curator tested three room layouts with volunteers. She kept the same recordings in each version and changed only the path between speakers. Her report says the routes differed, not the recordings presented to each group.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The route through the three layouts, along with the recording order, ____ the volunteers’ sequence of stops during the completed trial.”',
    answer: 'determined',
    wrongOptions: [
      { text: 'determine', trap: 'subject-verb disagreement', explanation: 'the head noun “route” is singular; the interrupting “recording order” does not make it plural.' },
      { text: 'were determining', trap: 'agreeing with a nearby plural idea', explanation: 'the subject is the singular route, and the completed trial calls for a simple past verb.' },
      { text: 'has determined', trap: 'using present perfect with a completed past-time marker', explanation: '“during the completed trial” locates the action in a finished past period.' },
    ],
    solution: 'The main subject is the singular “route.” The phrase “along with the recording order” is interrupting, and “during the completed trial” fixes the verb in the past, so “determined” is the only choice that matches both agreement and time.',
    strategy: 'Set aside the interrupting phrase, identify the head noun, and use the completed-time cue.',
    difficultyEvidence: ['The singular subject is separated from the verb by an interrupting phrase.', 'The completed-trial time marker distinguishes simple past from present perfect.', 'The options target agreement and tense errors independently.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'pronoun-antecedent-agreement', difficulty: 'hard', key: 'D',
    passage: 'In a fictional poem workshop, the editor saved each draft beside the note that prompted it. One note asked for a quieter ending, and the poet answered by removing the final exclamation mark while keeping the image of the closed gate.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The drafts kept ____ original endings nearby for comparison.”',
    answer: 'their',
    wrongOptions: [
      { text: 'its', trap: 'singular pronoun for a plural antecedent', explanation: '“the drafts” is plural and takes the plural possessive “their.”' },
      { text: 'it’s', trap: 'confusing a contraction with a possessive', explanation: '“it’s” means “it is” and cannot modify “original ending.”' },
      { text: 'his', trap: 'assigning an unsupported gender', explanation: 'the sentence refers to multiple drafts, not to a person with a stated gender.' },
    ],
    solution: 'The subject “the drafts” is explicitly plural, so “their” agrees with it and marks possession. “Its” is singular, “it’s” is a contraction, and “his” has no stated person as its antecedent.',
    strategy: 'Find the noun that owns the endings and match the possessive determiner to its number.',
    difficultyEvidence: ['The reader must distinguish the plural subject from nearby references to an individual draft.', 'The choices test number, possession, and contraction use.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'history-social-studies', skill: 'subject-verb-agreement', difficulty: 'very-hard', key: 'B',
    passage: 'A fictional municipal register lists six bridge inspectors and names the east span as the next structure to be examined after repairs. A clerk’s note asks that the schedule be updated before the span reopens.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The schedule of inspections, along with the names of six bridge inspectors, ____ revised after the east span closed.”',
    answer: 'was',
    wrongOptions: [
      { text: 'were', trap: 'agreeing with the nearest plural noun', explanation: 'the subject is the singular “schedule”; the names are inside an interrupting phrase.' },
      { text: 'have been', trap: 'switching both number and tense', explanation: 'the singular subject takes a singular verb, and the passage describes a completed revision.' },
      { text: 'are', trap: 'using present tense for a completed event', explanation: 'the sentence places the revision after a past closure and calls it completed.' },
    ],
    solution: 'The subject is singular “schedule.” The phrase “along with the names of six bridge inspectors” does not change its number, and the completed revision takes past-tense “was.”',
    strategy: 'Bracket the interrupting phrase, identify the head noun, then choose its verb in the passage’s time frame.',
    difficultyEvidence: ['The subject is separated from the verb by an interrupting phrase containing a plural noun.', 'The reader must resolve subject number and past-tense context together.', 'The options target proximity agreement and tense drift separately.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'humanities', skill: 'parallel-structure', difficulty: 'hard', key: 'D',
    passage: 'An invented design studio compared two labels for the same woven object. The shorter label named the maker, described the reed pattern, and gave the object’s later use. Reviewers chose it because each detail answered a different visitor question.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English? “The label asks visitors to notice the maker, to compare the pattern, and ____ the object’s later use.”',
    answer: 'to consider',
    wrongOptions: [
      { text: 'considering', trap: 'mixing infinitive and gerund forms', explanation: 'the first two elements use infinitives, so the third should match them.' },
      { text: 'they consider', trap: 'adding an independent clause to a list', explanation: 'the series requires a third verb phrase parallel to “to notice” and “to compare.”' },
      { text: 'considered', trap: 'switching to a past-tense verb', explanation: 'the sentence presents three actions requested of visitors, not three past events.' },
    ],
    solution: 'The series begins “to notice” and “to compare,” so its final element should also use an infinitive: “to consider.” The other choices change the grammatical form or add a clause.',
    strategy: 'Compare the grammatical shape of each item in the coordinated series.',
    difficultyEvidence: ['The reader must preserve the structure of a three-part series.', 'The passage’s past-tense description can distract from the sentence’s requested actions.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'modifier-placement', difficulty: 'hard', key: 'B',
    passage: 'In a fictional short story, a courier carries a sealed envelope through steady rain. The owner is away, but the story says that fact has no bearing on delivery; only the courier’s effort keeps water off the letter.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English and is consistent with the story? “____, the courier kept the envelope dry beneath a folded map while crossing the porch.”',
    answer: 'Trying to protect the sealed letter from the falling rain',
    wrongOptions: [
      { text: 'Because the letter had already been opened', trap: 'contradicting the stated condition', explanation: 'the story identifies the envelope as sealed, so this reason is false.' },
      { text: 'After the rain had stopped', trap: 'contradicting the time of the action', explanation: 'the passage says steady rain is falling while the courier crosses the porch.' },
      { text: 'The envelope was dry already', trap: 'creating a comma splice and reversing the stated sequence', explanation: 'this independent clause cannot be joined to “the courier kept” with only a comma, and the story says the courier’s effort keeps the letter dry.' },
    ],
    solution: 'The participial phrase “Trying to protect the sealed letter from the falling rain” modifies the courier, the subject that follows, and matches the stated conditions. The other subordinate clauses contradict the sealed-envelope or ongoing-rain facts, while “The envelope was dry already” creates a comma splice.',
    strategy: 'Check the modifier’s subject, sentence grammar, and consistency with the story.',
    difficultyEvidence: ['The introductory participial phrase must modify the courier, not another noun.', 'Two grammatical subordinate-clause alternatives conflict with explicit passage facts.', 'A tempting independent-clause option creates a comma splice.'],
  },
  {
    domain: 'standard-english-conventions', subject: 'literature', skill: 'verb-form-and-tense', difficulty: 'very-hard', key: 'C',
    passage: 'In a fictional memoir, the narrator recalls a locked music room. Years later, she learned that on one particular night before the room was sealed, her aunt ____ the key beneath a loose stair; it remained there untouched for decades.',
    stem: 'Which choice completes the sentence so that it conforms to the conventions of Standard English?',
    answer: 'had hidden',
    wrongOptions: [
      { text: 'hides', trap: 'shifting to present tense', explanation: 'the discovery and hiding both occurred before the narrator’s later learning.' },
      { text: 'has hidden', trap: 'using present perfect for a completed past sequence', explanation: 'the passage anchors both events in a past narrative and marks their order.' },
      { text: 'would hide', trap: 'using a future-from-past or habitual form for one completed event', explanation: 'the passage describes one particular night and a completed placement learned about years later, not a habit or a future action.' },
    ],
    solution: 'The narrator learned years later about one completed placement on a particular night before the room was sealed. Past perfect “had hidden” marks that earlier event. The one-time cue rules out “would hide” as a habitual action, and the later discovery rules out a future-from-past reading.',
    strategy: 'Order the single hiding event before the sealing and the narrator’s later discovery.',
    difficultyEvidence: ['The reader must order the key placement, room sealing, and later discovery.', 'The explicit one-night cue excludes a habitual reading of “would hide.”', 'The later discovery makes the completed hiding prior to the narrator’s reporting point.'],
  },
];

export const EXAM_11_RW_MODULE_1: readonly ReadingWritingMultipleChoiceQuestion[] = Object.freeze(
  MODULE_1_DRAFTS.map((draft, index) => item(1, index + 1, draft)),
);
