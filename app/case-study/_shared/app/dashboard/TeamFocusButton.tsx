"use client";

import { useState, useEffect } from "react";

const RETURN_AFTER_MS = 15_000;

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
  const [turnEnabled, setTurnEnabled] = useState(false);
  useEffect(() => {
    if (!isAvailable || !seenStorageKey || !ready || !isUnread) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let hiddenAt = document.hidden ? Date.now() : null;
    let emitted = false;

    function emit() {
      if (document.hidden || motion.matches) return;
      emitted = true;
      setTurnEnabled(true);
    }

    function visibilityChanged() {
      if (document.hidden) {
        hiddenAt = Date.now();
        window.clearTimeout(start);
        setTurnEnabled(false);
      } else if (hiddenAt !== null) {
        if (!emitted || Date.now() - hiddenAt >= RETURN_AFTER_MS) emit();
        hiddenAt = null;
      }
    }

    // Let the utility arrive first. Remaining on the carousel never queues repeats.
    const start = document.hidden ? undefined : window.setTimeout(emit, 320);
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      document.removeEventListener("visibilitychange", visibilityChanged);
      window.clearTimeout(start);
    };
  }, [isAvailable, ready, isUnread, seenStorageKey]);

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
        setTurnEnabled(false);
        onOpen();
      }}
    >
      <span className="dashboard-utility-arrival-visual">
        <span
          aria-hidden="true"
          className={`dashboard-team-focus-signal${
            isUnread ? " dashboard-team-focus-signal--unread" : ""
          }${turnEnabled && isUnread ? " dashboard-team-focus-signal--turn" : ""}`}
        />
      </span>
    </button>
  );
}
