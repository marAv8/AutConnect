import { team, type Role } from "./case";
import type { Scene } from "./workflow";

const tips = {
  welcome: "Open a provider’s notes or select the center badge for Client Summary.",
  grid: "Choose the client badge to return to their team.",
  note: "Expand a section to read it. Use the arrows to compare dates.",
  ownNote: "Open a section to review your note, then go back to find the plus on your badge.",
  published: "Your turn. Tap the blue signal on your badge to read your note.",
  plus: "Tap the plus on your badge to view or update your note or open Case Support.",
  caregiverPlus: "Tap the plus on your badge to revisit morning or evening context.",
  menu: "Choose Update Note to make changes or View Note to read the published version.",
  draft: "The pen means your draft is saved. Complete Session Note publishes it.",
  focus: "Team Focus shows what the supervisor wants the team to try next.",
  summary: "Compare sessions, then expand View Sources to see each contribution.",
  abcEntry: "Practice only. These fields are discarded and Save Observation is disabled.",
  createSupport: "Review the request, reply and close it, or open a case for follow-up.",
  request: "Describe what happened. Switch to Supervisor to review the demo request.",
  insights: "Open the supporting observations to see what prompted a review.",
  inbox: "Mark a request received to clear the alert without closing the request.",
  invitations: "Check here for invitations to join an organization.",
  field: "Rate what you observed. You can skip criteria you didn’t assess.",
  fieldStart: "Choose who you observed, when it happened and the setting.",
  finish: "Save the field observation first. The clinical note is a separate step.",
  fieldSaved: "Open the plus again and choose Clinical Note to document your recommendation.",
  context: "Evening choices are shared as you go. The final comment is optional.",
  morning: "Share sleep, breakfast and morning routines to help the team plan.",
  clinical: "Choose Team to share the clinical note or Private to keep it to yourself.",
  extra: "Choose a category and describe what you observed before adding a strategy.",
  confirm: "Complete publishes the note. Its signal rotates for three seconds.",
  update: "Choose the part of your note you want to update.",
  addTarget: "Choose a target, write its goal and select how to measure it.",
  guide: "Use the arrows to explore the symbols. Replay shows the motion again.",
  observation: "Add a brief example of what happened, then save the target.",
  reflection: "Add an optional session note. Save keeps it as a draft.",
  continue: "The target is saved. Continue to the session note.",
  private: "This clinical note is private. Open the plus to review or update it.",
  privateConfirm: "Complete finishes this private note without sharing it with the team.",
  savedUpdate: "The plus opens your published note and its update options.",
  abc: "Compare what happened before, during and after the behavior.",
} as const;

const measures: Partial<Record<Role, string>> = {
  BehaviorTherapist: "Record how much prompting the client needed to put the blocks away.",
  OccupationalTherapist: "Record how much assistance the client needed to zip the pouch.",
  SpeechPathologist: "Record the cue needed to ask for help with the picture symbol.",
  Educator: "Record how independently the client moved from art to reading.",
};

export function hintFor(
  scene: Scene,
  role: Role,
  read: boolean,
  own: boolean,
  exploring: boolean,
  privateNote: boolean,
) {
  const { screen, published, saved, fieldSaved } = scene;
  const family = role === "Caregiver";
  const name = team[role].name.split(" ")[0];
  switch (screen) {
    case "orbit":
      if (published) {
        if (privateNote) return tips.private;
        if (read) return family ? tips.caregiverPlus : tips.plus;
        if (!exploring)
          return family
            ? "The blue signal opens the family’s shared update."
            : "The blue signal means your note is ready to read.";
        return tips.published.replace("your badge", name + "’s badge");
      }
      if (saved) return tips.draft;
      if (fieldSaved) return tips.fieldSaved;
      return exploring
        ? tips.welcome
        : "The plus on " + name + "’s badge opens " + (family ? "home updates." : "documentation.");
    case "menu":
      if (family) return "Choose Morning Context or Evening Context to share a home update.";
      if (published) return tips.menu;
      if (saved) return privateNote ? tips.privateConfirm : tips.draft;
      if (fieldSaved) return "Clinical Note records the supervisor’s recommendation.";
      return "Choose " + team[role].workflow + " to begin.";
    case "note":
      return own && published ? tips.ownNote : tips.note;
    case "field":
      return scene.card === 0 ? tips.fieldStart : tips.field;
    case "targets":
      return saved ? tips.continue : "Select the goal you worked on during this session.";
    case "response":
      return exploring
        ? "Choose the response that best describes performance on this target."
        : (measures[role] ?? tips.observation);
    case "confirm":
      return privateNote ? tips.privateConfirm : tips.confirm;
    case "reflection":
      return published ? tips.savedUpdate : tips.reflection;
    default:
      return tips[screen];
  }
}

// Hover and keyboard focus share the same descriptions. Taps still perform
// their normal action and the next screen supplies the explanation.
// The author's badge has no button role before publication. Its nested
// documentation button must still win when the pointer is over the icon.
export const guideTarget = "button, [role=button], .provider-orbit-node";

export function controlHint(el: Element, role: Role) {
  if (el.closest("[data-lamp]")) return "";
  if (el.matches(".client-orbit-center-hit-target"))
    return "Client Summary";
  if (el.matches(".dashboard-client-list-control")) return "Return to the client list.";
  if (el.matches(".dashboard-team-focus-control")) return "A five-second turn signals a Team Focus update.";
  if (el.matches(".dashboard-case-support-control"))
    return "View requests and invitations.";
  if (el.matches(".more-icon-control")) return "Open the guide or Insights.";
  if (el.matches(".dashboard-info-control"))
    return "Explore how AutConnect works.";
  if (el.matches(".provider-orbit-node")) {
    if (!el.matches('[role="button"]')) return "Tap +, then View Notes.";
    return "Open your notes.";
  }
  if (el.matches(".provider-action-hit-target")) {
    if (el.hasAttribute("data-own-note-menu")) {
      if (el.querySelector(".glass-badge-action--signal-dimmed"))
        return role === "Caregiver" ? tips.caregiverPlus : tips.plus;
      if (el.querySelector(".glass-badge-action--signal")) return "Read your new note.";
      return el.querySelector(".lucide-file-pen-line")
        ? tips.draft
        : "Open your documentation menu.";
    }
    return el.querySelector(".glass-badge-action--signal-dimmed")
      ? "Reopen this note."
      : "Read the new note.";
  }
  return "";
}
