"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Hand,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Users,
  ClipboardCheck,
  Heart,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";
import { roles, team, type Role } from "./case";
import { useSupport, type Support } from "./useSupport";
import { useTour, type Tour } from "./useTour";
import type { Screen } from "./workflow";
import { UserHeader } from "@/app/case-study/_shared/app/components/UserHeader";
import { VisualGuide } from "./VisualGuide";
import { SessionCompletionConfirmation } from "@/app/case-study/_shared/app/dashboard/ClientOrbit";
import { controlHint, guideTarget } from "./guide";
import { GuideLamp, anchorFor, type Anchor } from "./GuideLamp";
import { Orbit } from "./Orbit";
import { Records } from "./Records";
import s from "./study.module.css";

const icons = [ClipboardCheck, Users, Hand, MessageCircle, BookOpen, Heart];
const entryScreens = new Set<Screen>([
  "createSupport",
  "inbox",
  "request",
  "morning",
  "abcEntry",
  "extra",
  "targets",
  "response",
  "observation",
  "reflection",
  "field",
  "finish",
  "clinical",
  "context",
  "addTarget",
]);
const editorScreens = new Set<Screen>([
  "targets",
  "response",
  "observation",
  "reflection",
  "clinical",
  "addTarget",
  "context",
  "morning",
  "extra",
]);
const headings = {
  abcEntry: "A-B-C Data",
  request: "Case Support",
  createSupport: "Case Support",
  invitations: "My Organization Invitations",
  addTarget: "Add Target",
  morning: "Morning Context",
  update: "Update Note",
  note: "Provider notes",
  summary: "Client Summary",
  focus: "Team Focus",
  insights: "Supervisor insights",
  abc: "A-B-C Data",
  inbox: "Inbox",
  clinical: "Clinical Note",
  finish: "Finish Field Observation",
  confirm: "Complete Session Note",
  extra: "Observation",
};
function Controls({
  tour,
  replay,
  change,
}: {
  tour: Tour;
  replay: () => void;
  change: () => void;
}) {
  const { role, mode, exploring } = tour;
  return (
    <aside className={s.rail} data-exploring={exploring || undefined}>
      <button
        className={s.change}
        onClick={change}
      >
        <ArrowLeft size={16} />
        Change perspective
      </button>
      <div className={s.identity}>
        <small>{team[role].title}</small>
        {role !== "Educator" && role !== "Caregiver" && (
          <h1>
            {role === "Supervisor" &&
            (tour.scene.screen === "clinical" || tour.scene.saved || tour.cue("Clinical Note"))
              ? "Clinical Note"
              : team[role].workflow}
          </h1>
        )}
        <p>Fictional case · May 14, 2026</p>
      </div>
      <div className={s.playback} inert={exploring}>
        <div className={s.controls}>
          <span role="status">{mode === "paused" ? "Paused" : "Demo playing"}</span>
          <button onClick={tour.pause} aria-label={mode === "paused" ? "Resume" : "Pause"}>
            {mode === "paused" ? (
              <>
                <Play />
                Resume
              </>
            ) : (
              <>
                <Pause />
                Pause
              </>
            )}
          </button>
          <button onClick={replay} aria-label="Restart workflow">
            <RotateCcw />
            Restart
          </button>
          <button onClick={tour.skip} aria-label="Skip to explore">
            <SkipForward />
            Skip to explore
          </button>
        </div>
        <div
          className={s.track}
          role="progressbar"
          aria-label="Workflow step"
          aria-valuemin={1}
          aria-valuenow={tour.stepNumber}
          aria-valuemax={tour.total}
        >
          <div style={{ width: tour.progress * 100 + "%" }} />
        </div>
      </div>
      {exploring && (
        <div className={`${s.controls} ${s.replay}`}>
          <button onClick={replay} className={tour.completed ? undefined : s.startWorkflow}>
            {tour.completed ? <RotateCcw /> : <Play fill="currentColor" />}
            {tour.completed ? "Replay" : "Start Workflow Demo"}
          </button>
        </div>
      )}
    </aside>
  );
}

// Portal events bubble through the React frame, not the sheet DOM parent.
function moveMenuFocus(host: HTMLDivElement, key: string) {
  const items = [...host.querySelectorAll<HTMLButtonElement>('[role="menu"] button:enabled')];
  if (!items.length) return;
  const current = items.findIndex((item) => item === document.activeElement);
  const last = items.length - 1;
  switch (key) {
    case "Home": items[0].focus(); break;
    case "End": items[last].focus(); break;
    case "ArrowDown": items[(current + 1) % items.length].focus(); break;
    case "ArrowUp": items[current <= 0 ? last : current - 1].focus(); break;
  }
}

export function AppFrame({ tour, presentation = false }: { tour: Tour; presentation?: boolean }) {
  const { role, scene, open, exploring } = tour;
  const screen = scene.screen;
  const [tip, setTip] = useState<{
    text: string;
    side: Anchor;
    lower: boolean;
    client: boolean;
    provider?: Role;
    action: boolean;
  } | null>(null);
  const [origin, setOrigin] = useState<{ side: Anchor; lower: boolean }>({
    side: "center",
    lower: false,
  });
  const position = (el: Element) => ({
    side: anchorFor(el),
    client: el.matches(".client-orbit-center-hit-target"),
    action: el.matches(".provider-action-hit-target"),
    lower: !!el.closest(".dashboard-utility-controls"),
  });
  const preview = (target: Element) => {
    if (!exploring || screen !== "orbit" || target.closest("[data-lamp]")) return;
    const control = target.closest(guideTarget);
    if (!control) return;
    const text = controlHint(control, role);
    if (!text) return;
    const node = control.closest(".provider-orbit-node");
    const provider =
      node && roles.find((id) => node.textContent?.trim().startsWith(team[id].name.split(" ")[0]));
    const message =
      provider && provider !== role && node === control
        ? "Read " + team[provider].name.split(" ")[0] + "’s notes"
        : text;
    setTip({ text: message, provider: provider || undefined, ...position(control) });
  };
  const workflowPanel =
    entryScreens.has(screen) || ["note", "summary", "insights"].includes(screen);
  const ownBack = ["abcEntry", "field", "finish", "note", "summary", "insights"].includes(screen);
  const fieldCard = screen === "field" ? scene.card : null;
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  // More and Inbox own their open state inside the shared dashboard controls.
  // Read their accessibility state without modifying the application components.
  const [utilityOpen, setUtilityOpen] = useState(false);
  // A tap opens the menu immediately. It has no separate hover phase.
  const touchInput = useRef(false);
  const [touch, setTouch] = useState(false);
  const dismissingUtility = useRef(false);
  useLayoutEffect(() => {
    const dock = container?.querySelector(".dashboard-utility-controls");
    if (!dock) return;
    const sync = () => setUtilityOpen(!!dock.querySelector('button[aria-expanded="true"]'));
    const observer = new MutationObserver(sync);
    observer.observe(dock, { subtree: true, attributeFilter: ["aria-expanded"] });
    sync();
    return () => observer.disconnect();
  }, [container]);
  const home = screen === "orbit" || screen === "grid";
  const menu = screen === "menu" || screen === "update";
  const [phone, setPhone] = useState(false);
  const [menuHost, setMenuHost] = useState<HTMLDivElement | null>(null);
  const phoneMenu = menu && phone;
  useLayoutEffect(() => {
    const query = window.matchMedia("(max-width: 700px)");
    const sync = () => setPhone(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  const showBack = tour.canGoBack || screen === "focus";
  const dialog = screen === "confirm" || screen === "guide";
  const panel = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const heading =
    screen === "extra"
      ? role === "SpeechPathologist"
        ? "Communication Observation"
        : "Sensory Observation"
      : screen in headings
        ? headings[screen as keyof typeof headings]
        : team[role].workflow;

  function dismissPhoneMenu() {
    menuHost?.querySelector<HTMLButtonElement>(".provider-action-menu-backdrop")?.click();
  }

  const wasPhoneMenu = useRef(false);
  const { returnTo } = tour;
  useLayoutEffect(() => {
    const restorePlus = wasPhoneMenu.current && screen === "orbit";
    wasPhoneMenu.current = phoneMenu && exploring;
    if (restorePlus) {
      frame.current?.querySelector<HTMLButtonElement>("button.provider-action-hit-target[data-own-note-menu]")?.focus();
      return;
    }
    if (panel.current && returnTo) {
      const { link, scrollTop } = returnTo;
      panel.current.scrollTop = scrollTop;
      const source = panel.current.querySelector<HTMLAnchorElement>(`a[href="${link}"]`);
      (source ?? panel.current).focus({ preventScroll: true });
      return;
    }
    if (panel.current) panel.current.scrollTop = 0;
    if (!exploring) return;
    if (fieldCard !== null) {
      panel.current?.querySelector("h2")?.focus({ preventScroll: true });
    } else if (menu || dialog) {
      (phoneMenu ? menuHost : frame.current)
        ?.querySelector<HTMLElement>('[role="menu"] button, [role="dialog"] button')
        ?.focus({ preventScroll: true });
    } else if (!frame.current?.contains(document.activeElement) || !home) {
      (panel.current ?? frame.current)?.focus({ preventScroll: true });
    }
  }, [screen, exploring, menu, dialog, home, returnTo, fieldCard, phoneMenu, menuHost]);
  useLayoutEffect(() => {
    const sheet = panel.current;
    // Request cards contain hidden textareas. Start with the sender and event.
    if (
      exploring ||
      !sheet ||
      screen === "request" ||
      screen === "inbox" ||
      screen === "createSupport"
    )
      return;
    // Only scroll the case-study sheet, never the visitor's page.
    const target =
      sheet.querySelector<HTMLElement>('[role="status"]') ??
      sheet.querySelector<HTMLElement>("[data-cue]") ??
      sheet.querySelector<HTMLElement>('[aria-pressed="true"], textarea');
    if (!target) return;
    for (let container = target.parentElement; container; container = container.parentElement) {
      if (
        container.scrollHeight > container.clientHeight &&
        getComputedStyle(container).overflowY === "auto"
      ) {
        const overflow =
          target.getBoundingClientRect().bottom - container.getBoundingClientRect().bottom;
        if (overflow > -12) container.scrollTop += overflow + 12;
      }
      if (container === sheet) break;
    }
  }, [tour.stepNumber, tour.notice, screen, exploring]);
  const touchPanel = touch && (utilityOpen || !home);
  const hovering = exploring && screen === "orbit" && !touchPanel && tip;
  const prompt =
    hovering ||
    (home &&
      utilityOpen && {
        text:
          origin.side === "right"
            ? "Open the folder and choose an item to review."
            : "Choose Insights or How AutConnect Works.",
        ...origin,
      });
  const reading =
    exploring && !home && !menu && (touch || ["summary", "note", "focus"].includes(screen));
  const hint = prompt ? prompt.text : tour.hint;
  const anchor = prompt || origin;
  return (
    <div
      className={s.frame}
      data-touch={touch || undefined}
      onPointerDownCapture={(event) => {
        touchInput.current = event.pointerType === "touch" || event.pointerType === "pen";
        setTouch(touchInput.current);
      }}
      ref={frame}
      tabIndex={-1}
      aria-label="Fictional case"
      role="region"
      onPointerOver={(event) => {
        if (event.pointerType === "mouse" && !(event.target as Element).closest("[data-lamp]"))
          preview(event.target as Element);
      }}
      onPointerOut={(event) => {
        if (event.pointerType !== "mouse") return;
        const control = (event.target as Element).closest(guideTarget);
        if (!control || control.closest("[data-lamp]")) return;
        const next = event.relatedTarget;
        if (next instanceof Element && (control.contains(next) || next.closest("[data-lamp]")))
          return;
        setTip(null);
      }}
      onPointerLeave={() => setTip(null)}
      onBlurCapture={(event) => {
        if (!(event.relatedTarget as Element | null)?.closest?.("[data-lamp]")) setTip(null);
      }}
      onKeyDownCapture={(event) => {
        touchInput.current = false;
        // Keep activation on the nested control, not the surrounding provider badge.
        if (
          (event.key === "Enter" || event.key === " ") &&
          (event.target as Element).matches(".provider-action-hit-target")
        )
          event.stopPropagation();
      }}
      onClickCapture={(event) => {
        if (!(event.target as Element).closest("[data-lamp]")) {
          const control = (event.target as Element).closest("button,[role=button]");
          if (control && home) setOrigin(position(control));
          setTip(null);
          tour.takeOver();
        }
      }}
      onWheelCapture={tour.takeOver}
      onTouchMoveCapture={tour.takeOver}
      onFocusCapture={(event) => {
        if (!touchInput.current) preview(event.target as Element);
        if (!event.target.closest("[data-lamp]") && event.target.matches(":focus-visible"))
          tour.takeOver();
      }}
      onKeyDown={(event) => {
        if (event.defaultPrevented) return;
        if (phoneMenu && menuHost && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
          event.preventDefault();
          moveMenuFocus(menuHost, event.key);
          return;
        }
        if (event.key === "Escape" && !home) {
          if (phoneMenu) {
            event.preventDefault();
            dismissPhoneMenu();
            return;
          }
          const help = panel.current?.querySelector<HTMLElement>(
            '[data-contextual-help] [aria-expanded="true"]',
          );
          if (help) {
            help.click();
            help.focus();
            return;
          }
          if (tour.canGoBack) tour.back();
          else open("orbit");
        }
      }}
    >
      <div
        className={s.header}
        data-utility-open={utilityOpen || undefined}
        onPointerDownCapture={() => {
          // WebKit can retarget a tap after the menu dismisses on pointerdown.
          dismissingUtility.current = utilityOpen;
        }}
      >
        <UserHeader
          displayName={team[role].name}
          role={role}
          logo={
            <button
              type="button"
              className="back-link dashboard-client-list-control"
              disabled={screen !== "orbit" || utilityOpen}
              onClick={(event) => {
                if (event.detail === 0 || !dismissingUtility.current) open("grid");
              }}
            >
              Client List
            </button>
          }
        />
      </div>
      <GuideLamp
        screen={screen}
        reading={reading}
        carousel={exploring && screen === "orbit" && !touchPanel}
        client={!!hovering && hovering.client}
        provider={hovering ? hovering.provider : undefined}
        action={!!hovering && hovering.action}
        preview={Boolean(prompt)}
        text={hint}
        cue={
          exploring
            ? [screen, hint, hovering && hovering.provider, Boolean(prompt)].join("|")
            : "playback"
        }
        automatic={
          exploring &&
          (Boolean(prompt) ||
            screen !== "orbit" ||
            scene.published ||
            scene.saved ||
            scene.fieldSaved)
        }
        side={touchPanel ? "left" : screen === "orbit" && !prompt ? "center" : anchor.side}
        lower={!touchPanel && anchor.lower && (Boolean(prompt) || !home)}
        playing={!exploring}
      />
      <div className={s.canvas} ref={setContainer}>
        <div className={`dashboard-shared-shell ${s.dashboard}`} inert={!home}>
          {container && <Orbit tour={tour} showInfo={presentation} container={phoneMenu && menuHost ? menuHost : container} />}
        </div>
        {/* Escape the transformed canvas so the dashboard sheet uses the viewport. */}
        {phone && !presentation && createPortal(
          <div ref={setMenuHost} tabIndex={-1} className={s.phoneSheet} data-provider-sheet
            data-playback={!exploring || undefined} />,
          document.body,
        )}
        {screen === "guide" && <VisualGuide role={role} onClose={() => open("orbit")} />}
        {screen === "confirm" && (
          <SessionCompletionConfirmation
            busy={false}
            highlight={!!tour.cue("Complete")}
            notice={tour.notice}
            onCancel={() => open("menu")}
            onConfirm={() => tour.previewSave("Complete")}
          />
        )}
        {!home && !menu && !dialog && (
          <div
            className={s.shade}
            onClick={(event) => {
              if (event.target === event.currentTarget) open("orbit");
            }}
          >
            <div
              key={screen}
              id={`case-${screen}-${tour.subject}`}
              className={`paper-surface ${s.sheet}`}
              data-entry={workflowPanel || undefined}
              data-screen={screen}
              data-editor={editorScreens.has(screen) || undefined}
              role="region"
              aria-label={heading}
              tabIndex={-1}
              ref={panel}
            >
              {workflowPanel ? (
                !ownBack && (
                  <div className={s.formNav}>
                    <button className="back-link" onClick={() => open("orbit")}>
                      Back
                    </button>
                  </div>
                )
              ) : (
                <header className={showBack ? s.recordHeader : undefined}>
                  {showBack && (
                    <button
                      className="back-link"
                      onClick={tour.canGoBack ? tour.back : () => open("orbit")}
                    >
                      Back
                    </button>
                  )}
                  <h2>{heading}</h2>
                  {screen !== "focus" && (
                    <button className={s.close} aria-label="Close" onClick={() => open("orbit")}>
                      <X size={19} />
                    </button>
                  )}
                </header>
              )}
              <div className={s.body}>
                <Records tour={tour} />
                {tour.notice && (
                  <p role="status" className={s.notice}>
                    {tour.notice}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
        {screen === "orbit" && tour.notice && (
          <div className={s.toast} role="status">
            {tour.notice}
          </div>
        )}
        {screen === "orbit" &&
          !exploring &&
          (scene.published || (scene.fieldSaved && !scene.saved)) && (
            <div
              className={s.toast}
              role="status"
              data-published={scene.published || undefined}
              data-paused={tour.mode === "paused" || undefined}
            >
              {!scene.published
                ? "Field Observation saved"
                : role === "Caregiver"
                  ? "Note shared"
                  : "Note published"}
            </div>
          )}
      </div>
    </div>
  );
}

function Demo({
  playOnMount,
  role,
  replay,
  change,
  support,
}: {
  support: Support;
  playOnMount: boolean;
  role: Role;
  replay: () => void;
  change: () => void;
}) {
  const tour = useTour(role, support, playOnMount);
  return (
    <div className={s.demo}>
      <Controls tour={tour} replay={replay} change={change} />
      <AppFrame tour={tour} />
    </div>
  );
}

export default function DemoExperience() {
  const [role, setRole] = useState<Role | null>(null);
  const [run, setRun] = useState(0);
  const support = useSupport(role);
  const inDemo = role !== null;
  // The shared CSS follows the document theme. Restore it on leaving the
  // tour without changing the signed-in user's stored preference.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const previous = root.classList.contains("dark");
    const scheme = root.style.colorScheme;
    root.classList.remove("dark");
    root.style.colorScheme = "light";
    return () => {
      root.classList.toggle("dark", previous);
      root.style.colorScheme = scheme;
    };
  }, []);
  return (
    <main className={s.root} data-demo={inDemo || undefined} data-replay={run > 0 || undefined}>
      {role ? (
        <Demo
          support={support}
          key={run}
          playOnMount={run > 0}
          role={role}
          replay={() => setRun((n) => n + 1)}
          change={() => {
            setRun(0);
            setRole(null);
          }}
        />
      ) : (
        <section className={s.chooser} aria-label="Workflows">
          <header className={s.chooserIntro}>
            <h1>Explore AutConnect</h1>
            <p>Choose a perspective to explore.</p>
            <p>Select Start Workflow Demo when you’re ready to watch.</p>
          </header>
          <div className={s.grid}>
            {roles.map((id, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={id}
                  aria-label={`${team[id].title} ${team[id].workflow} — Explore perspective`}
                  onClick={() => {
                    if (id === "Supervisor") support.seed();
                    setRole(id);
                  }}
                >
                  <span className={s.icon}>
                    <Icon size={22} strokeWidth={1.6} />
                  </span>
                  <span className={s.roleLabel}>
                    <strong>{team[id].title}</strong>
                    <small>{team[id].workflow}</small>
                  </span>
                </button>
              );
            })}
          </div>
          <small>Demonstration using fictional data. Please do not enter real personal or clinical information.</small>
          <nav className={s.chooserLinks} aria-label="More about AutConnect">
            <Link href="/case-studies">Case study</Link>
            <Link href="/login">Sign in</Link>
          </nav>
        </section>
      )}
    </main>
  );
}
