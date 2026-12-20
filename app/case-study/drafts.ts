import type { EducatorMeasurementProfile } from "@/app/portal/notes/add/entryFormConfig";
import type { SensoryObservation } from "@/app/portal/notes/view/noteHistoryTypes";
import { goals, type Clinician } from "./case";

export type Target = {
  goalId: string;
  target: string;
  goal: string;
  measurementProfile: EducatorMeasurementProfile;
  value: string;
  observation: string;
  complete: boolean;
};
export type Context = {
  values: Record<string, string>;
  comment: string;
  submitted?: boolean;
  sharedComment?: string;
};
export type SupportPreview = {
  title: string;
  concern: string;
  outcome: string;
  access: string[];
  updates: {
    what: string;
    support: string;
    result: string;
    when: string;
    source: string;
    minutes: string;
  }[];
  resolution?: string;
};
export type Drafts = {
  targets?: Target[];
  savedTargets?: Target[];
  savedNote?: string;
  savedVisibility?: "Private" | "Shared";
  index?: number;
  note?: string;
  visibility?: "Private" | "Shared";
  extra?: SensoryObservation[];
  morning?: Context;
  context?: Context;
};

const profiles = {
  BehaviorTherapist: "PromptLevel",
  OccupationalTherapist: "AssistanceLevel",
  SpeechPathologist: "CueingLevel",
  Educator: "Independence",
} as const;

export function sampleTarget(role: Clinician, completed: boolean, previous = false): Target {
  const goal = goals[role];
  return {
    goalId: role,
    target: goal.target,
    goal: goal.goal,
    measurementProfile: profiles[role],
    complete: completed,
    value: completed ? String(goal.scores[previous ? 0 : 1]) : "",
    observation: completed && !previous ? goal.observation : "",
  };
}
