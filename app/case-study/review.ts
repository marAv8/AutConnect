import type { HandoffResponse } from "@/app/case-study/_shared/app/dashboard/DashboardClientHandoffOverlay";
import type {
  InsightFinding,
  InsightSnapshot,
  InsightSource,
} from "@/app/api/insights/insightSnapshotContract";
import { INSIGHT_LENS_LABELS } from "@/app/libs/insights/lenses";
import { formatRole } from "@/app/libs/roles";
import { formatEducatorResponse } from "@/app/portal/notes/view/noteHistoryModel";
import {
  badgeCode,
  goalRoles,
  goals,
  history,
  inbox,
  measurement,
  now,
  team,
  type Role,
} from "./case";
import { entriesFor } from "./History";
import type { Tour } from "./useTour";

type Day = NonNullable<HandoffResponse["today"]>;
type Section = NonNullable<Day["sections"]>[number];
const titles = {
  "home-context": "Home context",
  "session-context": "Day and session context",
  "provider-observations": "Provider observations",
  "emerging-priorities": "Emerging priorities",
} as const;
const previous = now.replace("05-14", "05-13");

function dailyCard(lastUpdatedAt: string, status: Day["status"]): Day {
  return {
    client: { id: "study", name: badgeCode },
    date: lastUpdatedAt.slice(0, 10),
    status,
    lastUpdatedAt,
    overview: "",
    sections: [],
    keyEvents: [],
    currentConsiderations: [],
    positiveDevelopments: [],
    supportingReferences: [],
    highestAttentionLevel: null,
    hasMeaningfulEvents: true,
    completedEntryCount: 0,
    inProgressEntryCount: 0,
    contributingProviderRoles: [],
  };
}

function addSection(day: Day, key: Section["key"], summary: string, ids: string[]) {
  if (ids.length) day.sections?.push({ key, title: titles[key], summary, sourceReferenceIds: ids });
}
function reference(day: Day, role: Role, label: string, snippet: string) {
  const id = role + "-" + day.supportingReferences.length;
  day.supportingReferences.push({
    id,
    providerName: team[role].name,
    providerRole: role,
    label,
    snippet,
    sourceCategory: "session_observation",
  });
  return id;
}

// Rebuild on each opening. Only the session's completed, shared fictional
// entries can contribute. There is no connection to the A-B-C practice inputs.
export function handoffFor(tour: Tour): HandoffResponse {
  const previousDay = dailyCard(previous, "FINALIZED");
  previousDay.completedEntryCount = 1;
  previousDay.contributingProviderRoles = ["OccupationalTherapist"];
  addSection(
    previousDay,
    "emerging-priorities",
    "Occupational therapy identified fine motor for continued observation.",
    [
      reference(
        previousDay,
        "OccupationalTherapist",
        "Sensory Observation",
        team.OccupationalTherapist.previous,
      ),
    ],
  );
  const today = dailyCard(now, "LIVE");
  const ids: string[] = [];
  const sentences = new Map<Role, string>();
  // These are short versions of the prepared peer notes in case.ts. A visitor's
  // own publication is summarized from its actual contents, never the peer copy.
  const highlights: Record<Role, string> = {
    BehaviorTherapist:
      "After one gesture toward the picture strip, the client put all six blocks away.",
    OccupationalTherapist: "With one corner held steady, the client zipped the art pouch.",
    SpeechPathologist: "The client used the help symbol without a cue to open the paint jar.",
    Educator:
      "The client followed both pictures without a reminder when moving from art to reading.",
    Caregiver: "At home, the client placed the picture strip by the sink before choosing a story.",
    Supervisor: "The supervisor recommended waiting before offering a cue.",
  };
  for (const role of [...goalRoles, "Caregiver", "Supervisor"] as const) {
    if (!tour.published(role) || (role === tour.role && tour.drafts.savedVisibility === "Private"))
      continue;
    const before = ids.length;
    let own = "";
    for (const entry of entriesFor(tour, false, role)) {
      today.completedEntryCount++;
      const label =
        role === "Caregiver"
          ? entry.kind === "MorningContext"
            ? "Morning Context"
            : "Evening Context"
          : role === "Supervisor"
            ? "Clinical Note"
            : "Session Observation";
      if (entry.note.trim()) {
        ids.push(reference(today, role, label, entry.note));
        own ||= entry.note.trim();
      }
      for (const item of entry.items) {
        const result = formatEducatorResponse(
          item,
          role === "OccupationalTherapist",
          role === "SpeechPathologist",
          role === "BehaviorTherapist",
        );
        const text = [item.target, item.goal, result, item.observation].filter(Boolean).join(" · ");
        ids.push(reference(today, role, team[role].workflow, text));
        own ||= item.observation || [item.target, result].join(" — ");
      }
      for (const item of entry.sensoryObservations ?? entry.communicationObservations ?? []) {
        ids.push(reference(today, role, item.category, item.observation));
        own ||= item.observation;
      }
    }
    if (ids.length === before) continue;
    today.contributingProviderRoles.push(role);
    if (role !== tour.role) sentences.set(role, highlights[role]);
    else {
      const first = own.split(/[.!?\n]/, 1)[0].trim();
      sentences.set(
        role,
        role === "Caregiver"
          ? "The family shared an update on the home routine."
          : first && first.length <= 105
            ? first + "."
            : "The " + formatRole(role).toLowerCase() + " shared a session update.",
      );
    }
  }
  if (sentences.size > 5) {
    // Combine two unchanged peer observations, preserving the visitor's own words.
    if (tour.role !== "BehaviorTherapist" && tour.role !== "Educator") {
      sentences.delete("Educator");
      sentences.set(
        "BehaviorTherapist",
        "The client followed pictures to clean up after one gesture and moved from art to reading independently.",
      );
    } else {
      sentences.delete("SpeechPathologist");
      sentences.set(
        "OccupationalTherapist",
        "The client zipped the pouch with help and independently requested help with the paint jar.",
      );
    }
  }
  addSection(today, "provider-observations", [...sentences.values()].join(" "), ids);
  return { previousDay, today };
}

function source(
  role: Role,
  label: string,
  excerpt: string,
  recordType: InsightSource["recordType"] = "entry",
  occurredAt = now,
): InsightSource {
  const id = [role, label, occurredAt].join("-");
  return {
    id,
    recordId: id,
    recordType,
    label,
    excerpt,
    occurredAt,
    provider: { id: role, displayName: team[role].name, role: formatRole(role) },
  };
}
function finding(
  title: string,
  statement: string,
  sources: InsightSource[],
  limitations: string[] = [],
  role?: Role,
): InsightFinding {
  return {
    id: (role ?? "team") + title,
    title,
    statement,
    sources,
    limitations,
    supportingRecordCount: sources.length,
    classification: role ? "inference" : "observation",
    evidenceStrength: limitations.length ? "low" : role ? "medium" : "high",
    contributor: role
      ? {
          providerId: role,
          role,
          displayName: team[role].name,
          kind: role === "Caregiver" ? "caregiverContext" : "provider",
        }
      : undefined,
  };
}
const docs = goalRoles.map((role) => source(role, team[role].workflow, goals[role].observation));
const field = source(
  "Supervisor",
  "Field Observation",
  "In the classroom, the picture strip was placed beside the materials.",
  "fieldObservation",
  previous,
);
const support = source("BehaviorTherapist", "Cleanup across activities", inbox, "caseSupportEntry");
// The five groups mirror the supervisor workspace. The examples are authored
// for this case and do not use the live client's measurements or records.
const patterns: InsightFinding[] = [];
function pattern(role: Role, title: string, earlier: string, later: string) {
  const type = role === "Caregiver" ? "entry" : "assessmentItem";
  patterns.push(
    finding(
      title,
      `${earlier} ${later}`,
      [source(role, title, later, type), source(role, title, earlier, type, previous)],
      [],
      role,
    ),
  );
}
for (const role of goalRoles) {
  const { target } = goals[role];
  pattern(
    role,
    target,
    `The earlier session recorded ${measurement(role, false).toLowerCase()}.`,
    goals[role].observation,
  );
}
pattern(
  "BehaviorTherapist",
  "Manding",
  "Lev modeled the picture request.",
  "The client selected the next activity after one gesture.",
);
pattern(
  "BehaviorTherapist",
  "Transitions",
  "The client paused until the rug was pointed out.",
  "A shorter pause followed the cleanup song.",
);
pattern(
  "BehaviorTherapist",
  "Tacting",
  "The client named colors after a model.",
  "A spoken cue preceded the color name again.",
);
pattern(
  "BehaviorTherapist",
  "Listener Responding",
  "The client selected a named toy after a gesture.",
  "The client chose the named item without a gesture.",
);
pattern(
  "SpeechPathologist",
  "Turn taking",
  "Kit modeled the words for a turn.",
  "The client requested a turn after a short pause.",
);
pattern(
  "SpeechPathologist",
  "Picture choice",
  "The client chose between two cards.",
  "The client chose from three cards during art.",
);
pattern(
  "SpeechPathologist",
  "Naming materials",
  "A model preceded the name of each tool.",
  "The client named a brush after one sound cue.",
);
pattern(
  "SpeechPathologist",
  "Following directions",
  "Kit repeated the instruction to open the jar.",
  "The client opened it after one instruction.",
);
pattern(
  "OccupationalTherapist",
  "Bilateral coordination",
  "Uma held the pouch steady.",
  "The client steadied the pouch with one hand.",
);
pattern(
  "OccupationalTherapist",
  "Grip",
  "A large brush was used during painting.",
  "The client used the same brush for another activity.",
);
pattern(
  "OccupationalTherapist",
  "Tool selection",
  "Uma offered a choice of two pouches.",
  "The client selected the wider pouch again.",
);
pattern(
  "OccupationalTherapist",
  "Reach",
  "The client reached for a loop beside the pouch.",
  "The client located the loop in the same position.",
);
pattern(
  "OccupationalTherapist",
  "Hand positioning",
  "Uma aligned the pouch edges.",
  "The client lined up the edges before closing it.",
);
pattern(
  "Educator",
  "Following a visual schedule",
  "Nia pointed to the next picture.",
  "The client checked the next picture without a cue.",
);
pattern(
  "Educator",
  "Materials",
  "The client put away brushes after a reminder.",
  "The client put away the brushes independently.",
);
pattern(
  "Educator",
  "Group participation",
  "Nia walked to the rug with the client.",
  "The client joined the reading group independently.",
);
pattern("Caregiver", "Evening routine", team.Caregiver.previous, team.Caregiver.note);
pattern("Caregiver", "Dinner", "The family reported a full meal.", "The client ate well again.");
pattern(
  "Caregiver",
  "Evening mood",
  "The family described a calm evening.",
  "The next evening was also calm.",
);
pattern(
  "Caregiver",
  "Transition to bedtime",
  "The family used a bedtime picture.",
  "The family reported a smooth transition with the picture strip.",
);
const samples = history.map((item) =>
  source(
    "SpeechPathologist",
    "Request help with a symbol",
    item.text,
    "assessmentItem",
    now.replace("05-14", "05-" + item.date.slice(-2)),
  ),
);
export const studyInsights: InsightSnapshot = {
  clientId: "study",
  generatedAt: now,
  lenses: {
    observations: {
      label: INSIGHT_LENS_LABELS.observations,
      findings: [
        finding(
          "Completed Documentation",
          "Four providers documented activity transitions, communication and independent use of materials.",
          docs,
        ),
        finding(
          "Field Observation",
          "A supervisor observed the cleanup routine in the classroom.",
          [field],
        ),
        finding(
          "Case Support Documentation",
          "The team recorded where the visual cue was placed during cleanup.",
          [support],
        ),
      ],
    },
    patterns: { label: INSIGHT_LENS_LABELS.patterns, findings: patterns },
    context: {
      label: INSIGHT_LENS_LABELS.context,
      findings: [
        finding("Documented service setting", "The field observation took place at school.", [
          field,
        ]),
        finding(
          "Case Support Context",
          "Providers compared the first cue used after play and art.",
          [support, ...docs.slice(0, 1)],
        ),
      ],
    },
    confidence: {
      label: INSIGHT_LENS_LABELS.confidence,
      findings: [
        finding(
          "Evidence coverage",
          "Three observations describe requests for help during paint activities.",
          samples,
        ),
        finding(
          "Structured measurement limitations",
          "The providers used different measures.",
          docs,
          ["Prompting, assistance and cueing levels cannot be compared as one scale."],
        ),
        finding(
          "Documentation clarity limitation",
          "The case update describes the cue location.",
          [support],
          ["The time between the cue and the response was not recorded."],
        ),
      ],
    },
    significance: { label: INSIGHT_LENS_LABELS.significance, findings: [] },
  },
};
