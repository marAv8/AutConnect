import NoteHistoryViewer from "./StudyReader";
import type { NoteHistoryEntry } from "@/app/portal/notes/view/noteHistoryTypes";
import { getCaretakerContextCards } from "@/app/libs/caretakerContext";
import { formatRole } from "@/app/libs/roles";
import {
  buildContextData,
  noteFromContextData,
} from "@/app/portal/notes/add/entryFormClinicalModel";
import {
  educatorResponseProfiles,
  behaviorTherapistResponseProfiles,
  otResponseProfiles,
  speechResponseProfiles,
} from "@/app/portal/notes/add/entryFormConfig";
import { abc, badgeCode, evening, hasGoal, now, team } from "./case";
import { sampleTarget } from "./drafts";
import type { Tour } from "./useTour";

const scales = {
  Educator: educatorResponseProfiles,
  BehaviorTherapist: behaviorTherapistResponseProfiles,
  SpeechPathologist: speechResponseProfiles,
  OccupationalTherapist: otResponseProfiles,
};

// Feed the actual reader directly. DashboardNoteOverlay also acknowledges reads
// on the server, so it must never be mounted in the case study.
export function entriesFor(tour: Tour, prior: boolean, subject = tour.subject): NoteHistoryEntry[] {
  const { scene, role } = tour;
  const own = role === subject && !prior;
  const drafts = own ? tour.drafts : {};
  const person = team[subject];
  const date = prior ? now.replace("05-14", "05-13") : now;
  const complete = prior || tour.published(subject);
  const note = prior
    ? person.previous
    : (drafts.savedNote ?? (own && !scene.reflected ? "" : person.note));
  const entry: NoteHistoryEntry = {
    id: subject + date,
    date: date.slice(0, 10) + "T12:00:00Z",
    completedAt: complete ? date : undefined,
    status: complete ? "COMPLETED" : "IN_PROGRESS",
    providerName: person.name,
    providerRole: formatRole(subject),
    kind: "SessionNote",
    note,
    finalScore: null,
    clinicalReflection: null,
    items: [],
    abcObservations: [],
  };
  if (subject === "Supervisor") {
    if (prior) {
      // A historical measured session uses the reader's native Targets/percentage branch.
      entry.items = [
        {
          target: "Picture sequence",
          goal: "Complete four of five steps independently.",
          metricType: "Percentage",
          rawValue: 80,
          score: null,
          domain: "Adaptive",
          supportLevel: null,
          goalDefinition: null,
        },
      ];
      return [entry];
    }
    return [{ ...entry, kind: "ClinicalNote", clinicalReflection: note }];
  }
  if (subject === "Caregiver") {
    const results: NoteHistoryEntry[] = [];
    for (const key of ["morning", "context"] as const) {
      const kind = key === "morning" ? "MorningContext" : "EveningContext";
      const data =
        drafts[key] ??
        (key === "context" && (!own || scene.answers)
          ? {
              values: prior
                ? {}
                : Object.fromEntries(evening.slice(0, own ? scene.answers : evening.length)),
              comment: note,
            }
          : null);
      if (!data) continue;
      const cards = getCaretakerContextCards({ kind, receivesPrescribedMedication: false });
      const contextData = buildContextData(
        kind,
        cards,
        data.values,
        drafts[key] ? (drafts[key].sharedComment ?? "") : data.comment,
      );
      results.push({
        ...entry,
        id: entry.id + kind,
        kind,
        contextData,
        note: noteFromContextData(contextData),
      });
    }
    return results;
  }
  if (hasGoal(subject)) {
    const targets = drafts.savedTargets ?? [
      sampleTarget(subject, !own || !drafts.extra || scene.selected, prior),
    ];
    entry.items = targets
      .filter((t) => t.complete)
      .map((t) => {
        const response = scales[subject][t.measurementProfile];
        return {
          target: t.target,
          goal: t.goal,
          observation: t.observation,
          metricType: response.metricType,
          score: response.field === "score" ? Number(t.value) : null,
          rawValue: response.field === "rawValue" ? Number(t.value) : null,
          domain: null,
          supportLevel: null,
          goalDefinition: {
            targetValue: null,
            comparison: null,
            measurementProfile: t.measurementProfile,
          },
        };
      });
    if (subject === "BehaviorTherapist") {
      // Read-only example, independent of the unbound A-B-C practice fields.
      if (!prior && complete) {
        entry.abcObservations = [
          { id: "blocks", antecedent: abc[0][1], behavior: abc[1][1], consequence: abc[2][1] },
        ];
      }
      if (!own) {
        const examples = [
          ["Transitions", "Move from the block mat to the reading rug.", "Latency", 2],
          ["Manding", "Ask for the next activity with a picture.", "PromptLevel", 3],
          ["Tacting", "Name the color of a selected block.", "PromptLevel", 2],
          ["Imitation", "Copy a two-block pattern.", "PromptLevel", 1],
          ["Listener Responding", "Choose the named play item.", "PromptLevel", 4],
        ] as const;
        entry.items.push(
          ...examples.map(([target, goal, measurementProfile, score]) => ({
            ...entry.items[0],
            target,
            goal,
            observation: "",
            score: prior ? Math.max(1, score - 1) : score,
            goalDefinition: { measurementProfile, targetValue: null, comparison: null },
          })),
        );
      }
    }
    if (subject === "SpeechPathologist") {
      entry.kind = entry.items.length ? "SpeechProgress" : "CommunicationObservation";
      entry.communicationObservations = drafts.extra;
    }
    if (subject === "OccupationalTherapist") {
      if (!entry.items.length) entry.kind = "SensoryObservation";
      entry.sensoryObservations = drafts.extra;
    }
  }
  return [entry];
}

export function History({ tour }: { tour: Tour }) {
  const current = tour.published(tour.subject) || (tour.role === tour.subject && tour.scene.saved);
  return (
    <NoteHistoryViewer
      clientInitials={badgeCode}
      entries={[...(current ? entriesFor(tour, false) : []), ...entriesFor(tour, true)]}
      variant="page"
      onClose={() => tour.open("orbit")}
    />
  );
}
