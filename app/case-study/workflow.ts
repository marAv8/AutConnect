import { observation, evening, type Role } from "./case";

export type Screen =
  | "grid"
  | "guide"
  | "invitations"
  | "morning"
  | "addTarget"
  | "orbit"
  | "menu"
  | "update"
  | "targets"
  | "response"
  | "observation"
  | "reflection"
  | "confirm"
  | "note"
  | "summary"
  | "focus"
  | "insights"
  | "abcEntry"
  | "createSupport"
  | "request"
  | "abc"
  | "inbox"
  | "clinical"
  | "field"
  | "finish"
  | "context"
  | "extra";
export type Scene = {
  screen: Screen;
  selected: boolean;
  observed: boolean;
  saved: boolean;
  reflected: boolean;
  published: boolean;
  card: number;
  fieldSaved: boolean;
  answers: number;
};
export const start: Scene = {
  screen: "orbit",
  selected: false,
  observed: false,
  saved: false,
  reflected: false,
  published: false,
  card: 0,
  fieldSaved: false,
  answers: 0,
};

type Step = { duration: number; scene: Scene; action?: string };
// Cumulative snapshots let Replay, Skip and take-over use exactly the same state.
export function workflow(role: Role) {
  const steps: Step[] = [];
  let scene = start;
  function show(screen: Screen, duration: number, changes: Partial<Scene> = {}, action?: string) {
    scene = { ...scene, screen, ...changes };
    steps.push({ scene, duration, action });
  }
  show("orbit", 1900, {}, "Add your note");
  show("menu", 1700, {}, role);
  if (role === "Caregiver") {
    // Choice cards share incrementally. The optional comment is separate.
    evening.forEach((_, i) => {
      show("context", 1700, { card: i });
      show("context", 1450, { answers: i + 1, published: true });
    });
    show("context", 1200, { card: evening.length });
    show("context", 4100, { reflected: true }, "Add note to today's update");
    show("orbit", 3700, { card: 0, saved: true });
    return steps;
  }

  if (role === "Supervisor") {
    show("field", 800);
    show("field", 1700, { selected: true }, "Next");
    observation.ratings.forEach((_, i) => {
      show("field", 1050, { card: i + 1 });
      show("field", 750, { answers: i + 1 });
    });
    show("field", 1100, { card: observation.ratings.length + 1 }, "Finish");
    show("finish", 2400, {}, "Save observation");
    show("orbit", 1600, { fieldSaved: true, card: 0 }, "Add your note");
    show("menu", 1600, {}, "Clinical Note");
    show("clinical", 850);
    show("clinical", 3800, { reflected: true }, "Save Session Note");
  } else {
    show("targets", 2100, {}, "target");
    show("response", 1800);
    show("response", 2200, { selected: true }, "Continue");
    show("observation", 1100);
    show("observation", 3400, { observed: true }, "Save Target");
    show("targets", 2200, { saved: true }, "Continue to Session Note");
    show("reflection", 1000);
    show("reflection", 4900, { reflected: true }, "Save Session Note");
  }

  // Saving produces a draft. Only the final confirmation publishes it.
  show("orbit", 1700, { saved: true }, "Continue today's note");
  show("menu", 2000, {}, "Complete Session Note");
  show("confirm", 2400, {}, "Complete");
  show("orbit", 3700, { published: true });
  return steps;
}
