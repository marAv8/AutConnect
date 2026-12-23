import { Lumen } from "./GuideLamp";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, FilePenLine, Plus, RotateCcw, X } from "lucide-react";
import { ChevronControl } from "@/components/ui/ChevronControl";
import { TeamFocusButton } from "@/app/case-study/_shared/app/dashboard/TeamFocusButton";
import { badgeCode, team, type Role } from "./case";
import s from "./study.module.css";

function Lens({ note = false }: { note?: boolean }) {
  return (
    <span className={s.exampleLens + " glass-badge-action"}>
      {note ? <FilePenLine size={14} /> : <Plus size={14} />}
    </span>
  );
}
function Signal({ dim = false }: { dim?: boolean }) {
  return (
    <span
      className={
        s.exampleSignal +
        " glass-badge-action glass-badge-action--signal " +
        (dim ? "glass-badge-action--signal-dimmed" : "glass-badge-action--signal-turn")
      }
    />
  );
}
function Client({ tint }: { tint?: "blue" | "amber" | "red" }) {
  return (
    <span className={s.exampleBadge + " glass-client-badge"} data-client-signal={tint}>
      {badgeCode}
    </span>
  );
}
function Lesson({
  icon,
  title,
  children,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={s.lesson}>
      <div aria-hidden="true" inert className={s.example}>
        {icon}
      </div>
      <div>
        <h4>{title}</h4>
        <p>{children}</p>
      </div>
    </div>
  );
}

const topics = ["Documentation", "Client Summary", "Team communication", "Navigation"];
export function VisualGuide({ role, onClose }: { role: Role; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [run, replay] = useState(0);
  const panel = useRef<HTMLElement>(null);
  const family = role === "Caregiver";
  const supervisor = role === "Supervisor";
  const name = team[role].name.split(" ")[0];

  useLayoutEffect(() => {
    panel.current?.querySelector("button")?.focus({ preventScroll: true });
  }, []);
  function move(delta: number) {
    setIndex((current) => Math.max(0, Math.min(current + delta, topics.length - 1)));
  }

  return (
    <div
      role="presentation"
      className={s.guideShade}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={panel}
        className={s.guidePanel + " paper-surface"}
        role="dialog"
        aria-modal="true"
        aria-labelledby="study-guide-title"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") move(1);
          if (event.key === "ArrowLeft") move(-1);
          if (event.key === "Tab") {
            const buttons = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>('button:enabled, [tabindex="0"]'),
            ).filter((b) => !b.closest("[inert]") && b.offsetWidth);
            const edge = event.shiftKey ? buttons[0] : buttons.at(-1);
            if (event.target === edge) {
              event.preventDefault();
              (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
            }
          }
        }}
      >
        <header>
          <h2 id="study-guide-title">Using AutConnect</h2>
          <button type="button" aria-label="Close" onClick={onClose}>
            <X size={19} />
          </button>
        </header>
        <nav aria-label="Guide pages">
          <ChevronControl
            direction="left"
            aria-label="Previous guide page"
            disabled={!index}
            onClick={() => move(-1)}
          />
          <span aria-live="polite">
            {index + 1} of {topics.length}
          </span>
          <ChevronControl
            direction="right"
            aria-label="Next guide page"
            disabled={index === topics.length - 1}
            onClick={() => move(1)}
          />
        </nav>
        <div
          className={s.guideContent}
          key={index}
          tabIndex={0}
          role="region"
          aria-label={topics[index]}
        >
          <div className={s.topic}>
            <h3 aria-live="polite">{topics[index]}</h3>
            {(index === 0 || index === 2) && (
              <button
                type="button"
                className={s.replayExample}
                aria-label="Replay example"
                onClick={() => replay((n) => n + 1)}
              >
                <RotateCcw size={16} />
              </button>
            )}
          </div>
          <div key={run} data-example={index}>
            {index === 0 && (
              <>
                <Lesson icon={<Lens />} title={family ? "Start an update" : "Start a note"}>
                  Tap the plus on {name}’s badge and choose{" "}
                  {family ? "Morning Context or Evening Context" : team[role].workflow}.
                </Lesson>
                {family ? (
                  <Lesson icon={<Client />} title="Share home context">
                    Choices are shared as you go. Add a comment separately if you want to.
                  </Lesson>
                ) : (
                  <Lesson icon={<Lens note />} title="Save a draft">
                    {supervisor ? "Save the field observation, then add a Clinical Note. " : ""}The
                    pen reopens your saved note. Saving alone doesn’t publish it.
                  </Lesson>
                )}
                <Lesson icon={<Signal />} title="Read the new signal">
                  {family
                    ? "Your update activates the blue signal."
                    : "Choose Complete Session Note, then Complete to publish."}{" "}
                  Tap the blue signal to read what you shared.
                </Lesson>
                <Lesson icon={<Lens />} title="Return to the plus">
                  {family
                    ? "Reopen your home updates or view notes."
                    : "After reading, tap the plus for Update Note, View Note or " +
                      (supervisor ? "Case Support." : "Request Case Support.")}
                </Lesson>
              </>
            )}
            {index === 1 && (
              <>
                <Lesson icon={<Client />} title="Open the center badge">
                  Current Session updates all day. View Sources lists contributors.
                  Neutral is the calm baseline when nothing needs attention. Reading the summary also resets
                  your badge to neutral. Concerns remain.
                </Lesson>
                <Lesson icon={<Client tint="blue" />} title="Blue">
                  Meaningful progress was recorded.
                </Lesson>
                <Lesson icon={<Client tint="amber" />} title="Amber">
                  A concern needs attention.
                </Lesson>
                <Lesson icon={<Client tint="red" />} title="Red">
                  Ongoing concern for team review. Opening the summary clears the tint.
                </Lesson>
              </>
            )}
            {index === 2 && (
              <>
                <Lesson
                  icon={
                    <TeamFocusButton
                      isAvailable
                      isInteractive={false}
                      isUnread
                      ready
                      hasFocus
                      canEdit={false}
                      seenStorageKey="guide-example"
                      onOpen={() => {}}
                    />
                  }
                  title="Team Focus"
                >
                  A five-second rotation signals a newly published Team Focus update. The signal
                  dims when you read it.
                </Lesson>
                <Lesson icon={<Signal dim />} title="Provider signals">
                  A published note is signaled by a three-second rotation. The signal dims once
                  the note has been read. Tap a faded signal to reopen the note.
                </Lesson>
                <Lesson icon={<span className={s.exampleInbox}><span className={s.exampleReviewSignal} /></span>} title="Review">
                  The red signal means a review is waiting. Open the folder to find invitations, responses and
                  other items awaiting review.
                </Lesson>
                {!family && (
                  <Lesson icon={<Lens />} title="Case Support">
                    {supervisor
                      ? "Review a request, mark it received, open a case or reply and close it."
                      : "Use the plus to request help. Look for the supervisor’s reply in the review folder."}
                  </Lesson>
                )}
              </>
            )}
            {index === 3 && (
              <>
                <Lesson
                  icon={<span className={s.exampleBadge + " glass-provider-badge"}>{name}</span>}
                  title="Provider badges"
                >
                  Choose a provider to read their notes. Use the chevrons to compare dates.
                </Lesson>
                <Lesson icon={<ArrowLeft size={21} />} title="Client List">
                  Close any open panel, then use Client List to return to the dashboard.
                </Lesson>
                <Lesson
                  icon={<span className={supervisor ? s.exampleMore : s.exampleInfo} />}
                  title={supervisor ? "More" : "Information"}
                >
                  {supervisor
                    ? "Open Insights to review patterns and sources, or choose How AutConnect Works for this guide."
                    : "Tap the information icon to revisit this guide."}
                </Lesson>
                <Lesson icon={<Lumen />} title="Lumen">
                  Tap the floating light to recall a tip. This fictional demo never sends or saves
                  records.
                </Lesson>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
