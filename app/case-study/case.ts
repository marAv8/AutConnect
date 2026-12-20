import {
  behaviorTherapistResponseProfiles,
  educatorResponseProfiles,
  otResponseProfiles,
  speechResponseProfiles,
} from "@/app/portal/notes/add/entryFormConfig";
import { deriveClientSignal } from "@/app/libs/clientSignal/deriveClientSignal";
import { providerNoteSignalDayKey } from "@/app/libs/providerNoteSignalDay";

// All examples are written for this tour. No client identifiers or session clock.
export const now = "2026-05-14T18:30:00-07:00";
export const day = providerNoteSignalDayKey(now);
export const badgeCode = "ReVa";
export const team = {
  Supervisor: {
    name: "Iris B",
    title: "Supervisor",
    workflow: "Field Observation",
    note: "During cleanup, the client followed the picture strip after one gesture. Keep it within reach and allow time for an independent response before pointing.",
    previous:
      "The picture strip was on the wall during cleanup. Tomorrow, try placing it beside the materials.",
  },
  BehaviorTherapist: {
    name: "Lev P",
    title: "Behavior Therapist",
    workflow: "Session Progress",
    note: "The client carried the finished bin to the shelf, then chose the train corner. I left space for a response before speaking.",
    previous: "I modeled putting the first block away. The client placed the rest in the bin.",
  },
  OccupationalTherapist: {
    name: "Uma R",
    title: "Occupational Therapist",
    workflow: "Therapy Progress",
    note: "The client chose a wide pouch for the markers and lined up the edges before closing it. The fabric loop stayed within reach.",
    previous: "I held the pouch steady and helped the client start the zipper after drawing.",
  },
  SpeechPathologist: {
    name: "Kit L",
    title: "Speech Therapist",
    workflow: "Speech Progress",
    note: "The client asked for help before I offered a cue. After I loosened the lid, the client opened the jar and picked the green paint.",
    previous:
      "When the lid stuck, I pointed to the help symbol. The client tapped it and handed me the jar.",
  },
  Educator: {
    name: "Nia M",
    title: "Educator",
    workflow: "Classroom Progress",
    note: "The client checked the picture strip, put the brushes away and joined the reading group. The strip stayed beside the paint tray.",
    previous: "The client put the brushes away after two reminders and walked to the rug with me.",
  },
  Caregiver: {
    name: "Alex D",
    title: "Parent/Caregiver",
    workflow: "Evening Context",
    note: "My child put the picture strip by the sink and chose a story after brushing teeth. We will pack the strip for school.",
    previous: "We drew two pictures together for the bedtime routine. My child picked the colors.",
  },
};
export type Role = keyof typeof team;
export const roles = Object.keys(team) as Role[];
export const goals = {
  Educator: {
    target: "Move from art to reading",
    goal: "Follow the picture strip without a reminder.",
    measure: "Independence",
    scale: educatorResponseProfiles.Independence,
    scores: [2, 4],
    observation: "The client followed both pictures without an adult reminder.",
  },
  BehaviorTherapist: {
    target: "Put materials away after play",
    goal: "Return all six blocks to the bin.",
    measure: "Prompt Level",
    scale: behaviorTherapistResponseProfiles.PromptLevel,
    scores: [2, 3],
    observation: "After one point toward the picture strip, the client put all six blocks away.",
  },
  OccupationalTherapist: {
    target: "Close the art pouch",
    goal: "Pull the zipper all the way across.",
    measure: "Assistance Level",
    scale: otResponseProfiles.AssistanceLevel,
    scores: [2, 3],
    observation: "I steadied one corner. The client pulled the loop the full length of the zipper.",
  },
  SpeechPathologist: {
    target: "Request help with a symbol",
    goal: "Use the help symbol before an adult gives a cue.",
    measure: "Cueing Level",
    scale: speechResponseProfiles.CueingLevel,
    scores: [3, 4],
    observation: "The client tapped the help symbol and held out the paint jar without a cue.",
  },
};
export type Clinician = keyof typeof goals;
export function hasGoal(role: Role): role is Clinician {
  return role in goals;
}
export const goalRoles = roles.filter(hasGoal);
export function measurement(role: Clinician, current: boolean) {
  const { scale, scores } = goals[role];
  return scale.options!.find((o) => Number(o.value) === scores[Number(current)])!.label;
}

export const focus =
  "Put the picture strip next to the activity. Give the client time to choose a step before offering help. Record the first cue, even if it was just a gesture.";
export const abc = [
  ["Antecedent", "The cleanup song ended while six blocks were still on the mat."],
  ["Behavior", "The client held the last block and looked from the shelf to Lev."],
  [
    "Consequence",
    "Lev pointed once to the picture strip. The client put the blocks away and carried the bin to the shelf.",
  ],
];
export const inbox =
  "Lev added a case update about the cleanup routine. The picture strip is now beside the blocks.";
export const history = [
  { date: "May 12", score: 2, text: "Kit modeled the help symbol before the client used it." },
  { date: "May 13", score: 3, text: team.SpeechPathologist.previous },
  { date: "May 14", score: 4, text: goals.SpeechPathologist.observation },
];
export function summarySignal(role: Role, speechPublished: boolean) {
  // Earlier fictional sessions illustrate separate review scenarios.
  if (role === "Supervisor" || role === "BehaviorTherapist" || role === "OccupationalTherapist") {
    const alert = role === "Supervisor";
    return deriveClientSignal({
      now: new Date(now),
      entries: (alert ? ["10", "11", "12"] : ["11", "12"]).map((date, i) => ({
        id: `review-${date}`,
        providerId: i === 1 ? "Lev" : "Nia",
        providerRole: i === 1 ? "BehaviorTherapist" : "Educator",
        date: `2026-05-${date}T10:15:00-07:00`,
        items: [alert
          ? { target: "Elopement", goal: "Safety", metricType: "Frequency", rawValue: 3 }
          : { target: "Transition", goal: "Cleanup", metricType: "Duration", rawValue: 22 }],
        abcObservations: [],
      })),
    });
  }
  const goal = goals.SpeechPathologist;
  return deriveClientSignal({
    now: new Date(now),
    entries: history.slice(0, speechPublished ? 3 : 2).map(({ score }, i) => ({
      id: `example-${i}`,
      providerId: "Kit",
      providerRole: "SpeechPathologist",
      date: `2026-05-${12 + i}T10:15:00-07:00`,
      items: [{ target: goal.target, goal: goal.target, score }],
      abcObservations: [],
    })),
  });
}

export const observation = {
  ratings: ["IMPLEMENTED", "IMPLEMENTED", "IMPLEMENTED", "PARTIALLY_IMPLEMENTED"],
  summary: "Lev had the strip ready. During the second cleanup, allow more time before pointing.",
} as const;
export const evening = [
  ["overallEvening", "Calm"],
  ["dinnerAppetite", "Ate well"],
  ["homeRoutine", "Smooth"],
] as const;
