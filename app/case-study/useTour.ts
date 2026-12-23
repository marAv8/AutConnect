import type { Support } from "./useSupport";
import type { Drafts } from "./drafts";
import { useLayoutEffect, useRef, useState } from "react";
import { type Role, summarySignal } from "./case";
import { hintFor } from "./guide";
import { type Scene, type Screen, workflow } from "./workflow";

type RecordLocation = {
  screen: Screen;
  subject: Role;
  scrollTop: number;
  link: string;
};

export function useTour(role: Role, support: Support, playOnMount = true) {
  const [drafts, setDrafts] = useState<Drafts>({});
  const [steps] = useState(() => workflow(role));
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<"playing" | "paused" | "exploring">(playOnMount ? "playing" : "exploring");
  const [completed, setCompleted] = useState(false);
  const [local, setLocal] = useState<Scene | null>(null);
  const [subject, setSubject] = useState<Role>(role);
  const [trail, setTrail] = useState<RecordLocation[]>([]);
  const [returnTo, setReturnTo] = useState<RecordLocation | null>(null);
  const [read, setRead] = useState<Set<Role | "summary" | "focus">>(new Set());
  const [notice, setNotice] = useState("");
  const step = steps[index];
  const scene = local ?? step.scene;
  const exploring = mode === "exploring";
  const hint = hintFor(
    scene,
    role,
    read.has(role),
    subject === role,
    exploring,
    drafts.savedVisibility === "Private",
  );
  const published = (id: Role) => (id === role ? scene.published : true);
  const signal = summarySignal(role, published("SpeechPathologist"));

  const elapsed = useRef(0);
  useLayoutEffect(() => {
    if (mode !== "playing") return;
    const started = performance.now();
    let advanced = false;
    const timer = window.setTimeout(
      () => {
        advanced = true;
        elapsed.current = 0;
        if (index === steps.length - 1) {
          setCompleted(true);
          setMode("exploring");
        } else setIndex(index + 1);
      },
      Math.max(0, step.duration - elapsed.current),
    );
    return () => {
      window.clearTimeout(timer);
      if (!advanced) elapsed.current += performance.now() - started;
    };
  }, [mode, index, step, steps]);

  function takeOver() {
    if (exploring) return;
    setMode("exploring");
    setLocal(scene);
  }

  function open(
    screen: Screen,
    id: Role = role,
    changes: Partial<Scene> = {},
    fromLink?: HTMLAnchorElement,
  ) {
    takeOver();
    setNotice("");
    setReturnTo(null);
    if (fromLink) {
      const link = fromLink.hash;
      const scrollTop = fromLink.closest('[role="region"]')?.scrollTop ?? 0;
      setTrail([...trail, { screen: scene.screen, subject, scrollTop, link }]);
    } else {
      setTrail([]);
    }
    setLocal({ ...scene, screen, ...changes });
    setSubject(id);
    if (screen === "request") support.read();
    if (screen === "note" && published(id)) setRead((old) => new Set(old).add(id));
    if (screen === "summary" || screen === "focus") {
      setRead((old) => new Set(old).add(screen));
    }
  }

  function back() {
    const last = trail.at(-1);
    if (!last) return;
    setReturnTo(last);
    setTrail(trail.slice(0, -1));
    setNotice("");
    setLocal({ ...scene, screen: last.screen });
    setSubject(last.subject);
  }

  function limited() {
    takeOver();
    setNotice(
      "Fictional preview only. Use the demo controls to watch the workflow. Nothing is sent or saved.",
    );
  }

  function markShared() {
    setRead((old) => {
      const updated = new Set(old);
      updated.delete(role);
      updated.delete("focus");
      return updated;
    });
  }

  function previewSave(action: "Complete" | "Save observation") {
    if (action === "Save observation") {
      open("orbit", role, { fieldSaved: true, card: 0, selected: false, answers: 0 });
      setNotice("Observation saved in the demo · Open Clinical Note next");
    } else if (scene.saved) {
      markShared();
      open("orbit", role, { published: true });
      setNotice("Demo note published · Nothing was sent");
    }
  }

  useLayoutEffect(() => {
    if (!notice || scene.screen !== "orbit") return;
    const timer = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timer);
  }, [notice, scene.screen]);

  return {
    role,
    support,
    drafts,
    setDrafts,
    scene,
    subject,
    read,
    signal,
    published,
    open,
    back,
    canGoBack: trail.length > 0,
    returnTo,
    mode,
    completed,
    exploring,
    takeOver,
    notice,
    limited,
    markShared,
    previewSave,
    pause: () => setMode(mode === "playing" ? "paused" : "playing"),
    skip: () => {
      setIndex(steps.length - 1);
      setMode("exploring");
    },
    progress: (index + 1) / steps.length,
    stepNumber: index + 1,
    total: steps.length,
    cue: (label: string) => (!exploring && step.action === label ? "true" : undefined),
    hint,
  };
}
export type Tour = ReturnType<typeof useTour>;
