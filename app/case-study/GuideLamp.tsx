import type { Role } from "./case";
import { guideMotion } from "./lumenMotion";
import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import s from "./study.module.css";

export function Lumen() {
  return (
    <span aria-hidden="true" className={s.lumen}>
      <span />
    </span>
  );
}

export type Anchor = "left" | "center" | "right";
export function anchorFor(control: Element): Anchor {
  if (control.matches(".dashboard-team-focus-control")) return "center";
  if (control.matches(".more-icon-control, .dashboard-info-control")) return "left";
  if (control.matches(".dashboard-case-support-control")) return "right";
  const rect = control.getBoundingClientRect();
  const frame = control.closest('[aria-label="Fictional case"]')?.getBoundingClientRect();
  if (!frame) return "center";
  const x = (rect.left + rect.width / 2 - frame.left) / frame.width;
  return x < 0.42 ? "left" : x > 0.58 ? "right" : "center";
}

export function GuideLamp({
  text,
  screen,
  reading,
  cue,
  automatic,
  side,
  lower,
  playing,
  preview,
  carousel,
  client,
  provider,
  action,
}: {
  text: string;
  screen: string;
  reading: boolean;
  cue: string;
  automatic: boolean;
  side: Anchor;
  lower: boolean;
  playing: boolean;
  preview: boolean;
  carousel: boolean;
  client: boolean;
  provider?: Role;
  action: boolean;
}) {
  const id = useId();
  const row = useRef<HTMLDivElement>(null);
  const unit = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const motion = useRef<ReturnType<typeof guideMotion> | null>(null);
  const recall = useRef(false);
  useLayoutEffect(() => {
    const manager = guideMotion(row.current!, unit.current!, caption.current!);
    motion.current = manager;
    return () => manager.stop();
  }, []);
  const badgeTip = !!(provider || client);
  const intro = carousel && automatic && !preview;
  const [state, setState] = useState({
    cue,
    lit: automatic,
    preview,
    screen,
    lastIntro: intro ? text : "",
  });
  if (state.cue !== cue) {
    const leavingHover = state.preview && !preview && screen === state.screen;
    // Back should not repeat the same end-of-tour instruction.
    const repeat = intro && text === state.lastIntro;
    setState({
      cue,
      lit: automatic && !leavingHover && !repeat,
      preview,
      screen,
      lastIntro: playing ? "" : intro ? text : state.lastIntro,
    });
  }
  const lit = !playing && state.lit;
  useEffect(() => {
    if (!lit) return;
    const timer = window.setTimeout(
      () => setState((old) => (old.cue === cue ? { ...old, lit: false } : old)),
      4200,
    );
    return () => window.clearTimeout(timer);
  }, [cue, lit, preview]);
  useLayoutEffect(() => {
    const host = row.current!;
    const target = { side, lower, carousel, client, provider, action, playing, reading };
    const update = () => motion.current!.update(target, lit, recall.current);
    update();
    recall.current = false;
    const initial = host.parentElement!.getBoundingClientRect();
    let first = true;
    const watcher = new ResizeObserver(() => {
      // A resize can land between layout and the first observer callback.
      const current = host.parentElement!.getBoundingClientRect();
      if (!first || initial.width !== current.width || initial.height !== current.height) update();
      first = false;
    });
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    media.addEventListener("change", update);
    // The responsive orbit can settle after the frame has finished resizing.
    if (carousel) {
      const badge = host.parentElement!.querySelector(".client-orbit-center-hit-target");
      if (badge) watcher.observe(badge);
    }
    watcher.observe(host);
    watcher.observe(host.parentElement!);
    host
      .parentElement!.querySelectorAll(
        "[data-screen],[role=dialog],.dashboard-inbox-menu,#provider-dashboard-more-menu",
      )
      .forEach((el) => watcher.observe(el));
    return () => {
      watcher.disconnect();
      media.removeEventListener("change", update);
    };
  }, [side, lower, lit, cue, carousel, client, provider, action, playing, reading]);
  return (
    <div
      ref={row}
      className={s.helper}
      data-lamp=""
      data-playing={playing || undefined}
      data-badge-tip={badgeTip || undefined}
      data-provider={provider}
      data-lit={lit || undefined}
      data-side={lit ? side : "center"}
    >
      <div ref={unit} className={s.firefly}>
        <button
          type="button"
          disabled={playing}
          aria-expanded={lit}
          aria-controls={id}
          aria-label={lit ? "Hide tip" : "Show tip"}
          onClick={() => {
            recall.current = true;
            setState({ ...state, lit: !lit });
          }}
        >
          <Lumen />
        </button>
      </div>
      <div
        ref={caption}
        className={s.bubble}
        id={id}
        aria-live={playing ? "off" : "polite"}
        aria-atomic="true"
      >
        {lit && (
          <span key={cue}>
            {preview || reading || badgeTip
              ? text.split(" ").map((word, i, words) => (
                  <Fragment key={i}>
                    <i
                      style={{
                        animationDelay:
                          badgeTip
                            ? `calc(var(--arrival, 0ms) + ${i * Math.min(70, 440 / words.length)}ms)`
                            : `calc(var(--arrival, 0ms) + ${Math.min(i * 47, 290)}ms)`,
                      }}
                    >
                      {word}
                    </i>{" "}
                  </Fragment>
                ))
              : text}
          </span>
        )}
      </div>
    </div>
  );
}
