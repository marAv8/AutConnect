"use client";

import { useState, useEffect, useRef } from "react";

const TEAM_FOCUS_PULSE_DELAYS = [320, 1820, 3320] as const;

export function TeamFocusButton({
  isAvailable,
  isInteractive,
  isUnread,
  ready,
  hasFocus,
  canEdit,
  seenStorageKey,
  onOpen,
}: {
  isAvailable: boolean;
  isInteractive: boolean;
  isUnread: boolean;
  ready: boolean;
  hasFocus: boolean;
  canEdit: boolean;
  seenStorageKey: string | null;
  onOpen: () => void;
}) {
  const [isPulsing, setIsPulsing] = useState(false);
  const [pulseCycle, setPulseCycle] = useState(0);
  const playedSignalEventKey = useRef<string | null>(null);
  useEffect(() => {
    if (!isAvailable || !seenStorageKey) return;
    if (!ready || !isUnread) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (playedSignalEventKey.current === seenStorageKey) return;

    const frames: number[] = [];
    const pulseTimeouts: number[] = [];
    const startTimeouts = TEAM_FOCUS_PULSE_DELAYS.map((delay) =>
      window.setTimeout(() => {
        playedSignalEventKey.current = seenStorageKey;
        setIsPulsing(false);
        const frame = window.requestAnimationFrame(() => {
          setPulseCycle((current) => current + 1);
          setIsPulsing(true);
          pulseTimeouts.push(window.setTimeout(() => setIsPulsing(false), 1040));
        });
        frames.push(frame);
      }, delay),
    );

    return () => {
      startTimeouts.forEach((timeout) => window.clearTimeout(timeout));
      frames.forEach((frame) => window.cancelAnimationFrame(frame));
      pulseTimeouts.forEach((timeout) => window.clearTimeout(timeout));
    };
  }, [isAvailable, ready, isUnread, seenStorageKey]);

  const pulse = isPulsing && isUnread;
  const label =
    canEdit && !hasFocus
      ? "Create Team Focus"
      : !isAvailable
        ? "Team Focus is inactive"
        : isUnread
          ? canEdit
            ? "Open updated Team Focus"
            : "Read updated Team Focus"
          : canEdit
            ? "Edit Team Focus"
            : "Open Team Focus";

  return (
    <button
      type="button"
      className="material-control dashboard-round-icon-control dashboard-round-icon-control--arrival dashboard-team-focus-control"
      data-dashboard-trace-control="team-focus"
      aria-label={label}
      title={label}
      aria-disabled={!isInteractive}
      onClick={() => {
        setIsPulsing(false);
        onOpen();
      }}
    >
      <span className="dashboard-utility-arrival-visual">
        <span
          aria-hidden="true"
          className={`dashboard-team-focus-signal${
            isUnread ? " dashboard-team-focus-signal--unread" : ""
          }${pulse ? " dashboard-team-focus-signal--pulse" : ""}`}
        >
          {pulse ? (
            <span
              key={`${seenStorageKey ?? "inactive"}:${pulseCycle}`}
              className="dashboard-team-focus-pulse-ring"
            />
          ) : null}
        </span>
      </span>
    </button>
  );
}
