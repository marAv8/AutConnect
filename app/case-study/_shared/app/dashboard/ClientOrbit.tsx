"use client";

/**
 * The central client-and-provider constellation shown inside the dashboard.
 * It translates persisted note state into the client badge, provider controls,
 * completion toruses, and callbacks that open each documentation overlay.
 */

import type { CaretakerContextKind } from "@/app/libs/caretakerContext";
import type { DashboardEntryKind, NoteEntryKind } from "@/app/libs/entryKinds";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { createPortal, flushSync } from "react-dom";
import { FilePenLine, Plus } from "lucide-react";
import { formatBadgeRole } from "@/app/libs/roles";
import { formatCompactProviderBadgeName } from "@/app/libs/providerDisplayName";
import {
  CLIENT_ORBIT_LAYOUT,
  preferredCurrentProviderSlot,
  providerOrbitPoint,
  resolveProviderActionPopoverPosition,
  responsiveClientOrbitScale,
  type ProviderActionPopoverPosition,
} from "@/app/case-study/_shared/app/dashboard/clientOrbitLayout";
import type { DashboardClient } from "@/app/dashboard/dashboardClientTypes";
import { providerSignalState } from "@/app/case-study/_shared/app/dashboard/providerSignalState";
import { transitionToSessionCompletionConfirmation } from "@/app/dashboard/clientOrbitCompletion";
import { prepareFieldObservationNavigation } from "@/app/dashboard/fieldObservationNavigation";
import { traceDashboardInteractionHandled, traceDashboardInteractionState } from "@/app/dashboard/dashboardInteractionTraceClient";
import {
  ARRIVAL_ACTION_DAMPING,
  ARRIVAL_ACTION_DURATION_MS,
  ARRIVAL_ACTION_FOLLOW_DELAY_MS,
  ARRIVAL_ACTION_START_SCALE,
  ARRIVAL_CLIENT_DAMPING,
  ARRIVAL_CLIENT_DURATION_MS,
  ARRIVAL_CLIENT_START_SCALE,
  ARRIVAL_FAST_SPRING_OMEGA,
  ARRIVAL_PROVIDER_DAMPING,
  ARRIVAL_PROVIDER_DURATION_MS,
  ARRIVAL_PROVIDER_FIRST_DELAY_MS,
  ARRIVAL_PROVIDER_STAGGER_MS,
  ARRIVAL_PROVIDER_START_SCALE,
  springScaleKeyframes,
  type DashboardArrivalCoordinator,
} from "@/app/dashboard/clientListEntrance";

// An embedded orbit has no server action or router. Its owner controls the
// menu and confirmation, and provides an in-frame portal for the popover.
type EmbeddedOrbit = {
  container: HTMLElement;
  menu: "primary" | "update" | null;
  setMenu: (menu: EmbeddedOrbit["menu"]) => void;
  onFieldObservation: () => void;
  onCaseSupport: () => void;
  onConfirm: () => void;
  highlight?: string;
  publicationPulses?: number;
};

type ClientOrbitProps = {
  actions: EmbeddedOrbit | {
    router: { push: (path: string) => void };
    completeSessionNote: (data: FormData) => Promise<{ ok: boolean; completedEntryIds?: string[] }>;
  };
  client: DashboardClient;
  currentProviderId: string;
  presentationKey: string;
  providerSignalDayKey: string;
  viewerRole?: string;
  suspendMenuDismiss?: boolean;
  onOpenNotes: (providerId: string) => void;
  onOpenEntryForm: (
    providerId: string,
    overlayType: "add" | "update",
    entryKind?: CaretakerContextKind | NoteEntryKind
  ) => void;
  onOpenAbcData: (providerId: string) => void;
  onOpenClientHandoff: () => void;
  onOpenEducatorTarget: (progressKind?: NoteEntryKind) => void;
  onSessionCompleted?: (
    providerId: string,
    completedEntryIds: string[]
  ) => void;
  arrivalCoordinator: DashboardArrivalCoordinator;
};

const abcDataRoles = new Set([
  "Supervisor",
  "BehaviorTherapist",
  "Caregiver",
]);

const MIN_CLIENT_BADGE_SIZE = 86.4;
const MIN_PROVIDER_BADGE_SIZE = 78;
const MIN_ACTION_BADGE_SIZE = 24;
const ORBIT_EDGE_CLEARANCE = 2;

const readableEntryKinds = new Set<DashboardEntryKind>([
  "SessionNote",
  "SupervisorObservation",
  "ClinicalNote",
  "SensoryObservation",
  "SpeechProgress",
  "CommunicationObservation",
  "MorningContext",
  "EveningContext",
]);

function isReadableEntryKind(kind?: string) {
  return readableEntryKinds.has((kind ?? "SessionNote") as DashboardEntryKind);
}

function ProviderActionControl({
  ariaLabel,
  isOwnControl,
  isSignal,
  isDimmed,
  hasTodayEntry,
  signalEventKey,
  pulseCount = 1,
  arrivalProviderIndex,
  style,
  onActivate,
}: {
  ariaLabel: string;
  isOwnControl: boolean;
  isSignal: boolean;
  isDimmed: boolean;
  hasTodayEntry: boolean;
  signalEventKey: string | null;
  pulseCount?: number;
  arrivalProviderIndex: number;
  style: CSSProperties;
  onActivate: (anchor: HTMLButtonElement) => void;
}) {
  const [isPulsing, setIsPulsing] = useState(false);
  const playedSignalEventKey = useRef<string | null>(null);

  useEffect(() => {
    if (!isSignal || !signalEventKey) return;
    if (playedSignalEventKey.current === signalEventKey) return;

    let frame = 0;
    let pulseTimeout = 0;
    const startTimeout = window.setTimeout(() => {
      frame = window.requestAnimationFrame(() => {
        playedSignalEventKey.current = signalEventKey;
        setIsPulsing(true);
        pulseTimeout = window.setTimeout(
          () => setIsPulsing(false),
          pulseCount * 1000 + 40
        );
      });
    }, 320);

    return () => {
      window.clearTimeout(startTimeout);
      window.cancelAnimationFrame(frame);
      window.clearTimeout(pulseTimeout);
    };
  }, [isSignal, signalEventKey, pulseCount]);

  return (
    <button
      className="provider-action-hit-target"
      data-own-note-menu={isOwnControl ? "true" : undefined}
      data-dashboard-trace-control={isOwnControl ? "provider-action" : undefined}
      data-swipe-ignore="true"
      data-spatial-hit-target="true"
      onClick={(event) => {
        event.stopPropagation();
        if (isOwnControl) traceDashboardInteractionHandled("provider-action");
        onActivate(event.currentTarget);
      }}
      aria-label={ariaLabel}
      title={ariaLabel}
      style={
        pulseCount === 1
          ? style
          : ({ ...style, "--provider-signal-pulses": pulseCount } as CSSProperties)
      }
    >
      <span
        className={`glass-badge-action dashboard-arrival-provider-action${
          isSignal ? " glass-badge-action--signal" : ""
        }${isDimmed ? " glass-badge-action--signal-dimmed" : ""}${
          isPulsing && signalEventKey ? " glass-badge-action--signal-pulse" : ""
        }`}
        data-arrival-provider-index={arrivalProviderIndex}
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", borderRadius: "inherit" }}
      >
        {isSignal ? null : hasTodayEntry ? (
          <FilePenLine size={14} strokeWidth={1.9} />
        ) : (
          <Plus size={14} strokeWidth={2} />
        )}
      </span>
    </button>
  );
}

export default function ClientOrbit({
  client,
  currentProviderId,
  presentationKey,
  actions,
  providerSignalDayKey,
  viewerRole,
  suspendMenuDismiss = false,
  onOpenNotes,
  onOpenEntryForm,
  onOpenAbcData,
  onOpenClientHandoff,
  onOpenEducatorTarget,
  onSessionCompleted,
  arrivalCoordinator,
}: ClientOrbitProps) {
  const embedded = "container" in actions ? actions : null;
  const container = embedded?.container;
  const [localMenuId, setMenuProviderId] = useState<string | null>(null);
  const menuProviderId = embedded ? (embedded.menu ? currentProviderId : null) : localMenuId;
  const [isOwnMenuClosing, setIsOwnMenuClosing] = useState(false);
  const menuAnchorRef = useRef<HTMLButtonElement | null>(null);
  const pendingOwnMenuActionRef = useRef<null | (() => void)>(null);
  const [providerMenuPosition, setProviderMenuPosition] =
    useState<ProviderActionPopoverPosition | null>(null);
  const [localMode, setLocalMode] = useState<"primary" | "update">(
    "primary"
  );
  const ownMenuMode = embedded?.menu ?? localMode;
  const setOwnMenuMode = embedded?.setMenu ?? setLocalMode;
  useEffect(() => {
    traceDashboardInteractionState(!menuProviderId ? "documentation-closed"
      : isOwnMenuClosing ? "documentation-closing"
      : ownMenuMode === "update" ? "documentation-update" : "documentation-open");
  }, [menuProviderId, isOwnMenuClosing, ownMenuMode]);
  const [completionStatus, setCompletionStatus] = useState<
    Record<string, "idle" | "saving" | "error">
  >({});
  const [pendingCompletionProviderId, setPendingCompletionProviderId] =
    useState<string | null>(null);
  const [publication, setPublication] = useState<{
    providerId: string; clientId: string; day: string; version: number;
  } | null>(null);
  const [orbitScale, setOrbitScale] = useState(1);
  const orbitRef = useRef<HTMLDivElement | null>(null);
  const setOrbitNode = useCallback((node: HTMLDivElement | null) => {
    orbitRef.current = node;
  }, []);

  const {
    providerDistance: baseProviderDistance,
    orbitSize: baseOrbitSize,
    clientBadgeSize: baseCenterSize,
    providerBadgeSize: baseSpokeSize,
    actionBadgeSize: baseBadgeSize,
  } = CLIENT_ORBIT_LAYOUT;
  const orbitSize = baseOrbitSize * orbitScale;
  const centerSize = Math.max(
    MIN_CLIENT_BADGE_SIZE,
    baseCenterSize * orbitScale
  );
  const spokeSize = Math.max(
    MIN_PROVIDER_BADGE_SIZE,
    baseSpokeSize * orbitScale
  );
  const badgeSize = Math.max(
    MIN_ACTION_BADGE_SIZE,
    baseBadgeSize * orbitScale
  );
  const providerDistance = Math.min(
    baseProviderDistance * orbitScale,
    Math.max(
      0,
      orbitSize / 2 - spokeSize / 2 - ORBIT_EDGE_CLEARANCE * orbitScale
    )
  );

  const providers = (() => {
    const arrangedProviders = [...client.providerClients];
    const currentIndex = arrangedProviders.findIndex(
      (providerClient) => providerClient.provider.id === currentProviderId
    );

    if (currentIndex < 0) {
      return arrangedProviders;
    }

    const preferredIndex = preferredCurrentProviderSlot(arrangedProviders.length);
    [arrangedProviders[currentIndex], arrangedProviders[preferredIndex]] = [
      arrangedProviders[preferredIndex],
      arrangedProviders[currentIndex],
    ];

    return arrangedProviders;
  })();
  // The menu and orbit share a center line within the dashboard or demo frame.
  const rightmostBadge = menuProviderId
    ? providers.reduce((edge, _, index) => {
        const { x } = providerOrbitPoint(index, providers.length, providerDistance);
        return Math.max(edge, x + spokeSize / 2);
      }, centerSize / 2)
    : 0;

  const getProviderSignalState = (providerId: string, isMe: boolean) => {
    const readableEntriesForProvider = (client.entries ?? []).filter(
      (entry) => entry.providerId === providerId && isReadableEntryKind(entry.kind)
    );
    const localPublication = isMe && publication?.providerId === providerId &&
      publication.clientId === client.id && publication.day === providerSignalDayKey
        ? publication : null;
    const signalState = providerSignalState({
      entries: readableEntriesForProvider,
      isCurrentProvider: isMe,
      locallyCompleted: !!localPublication,
      signalDayKey: providerSignalDayKey,
    });

    return {
      readableEntriesForProvider,
      hasCompletedSessionNote: signalState.hasCompletedNote,
      showSignal: signalState.showSignal,
      hasUnreadNote: signalState.hasUnreadNote,
      isSignalDimmed: signalState.isSignalDimmed,
      showAction: signalState.showAction,
      // Local mutations can regenerate completedAt on unrelated renders.
      // Pulse once per successful publication, never on a subsequent read.
      signalEventKey: localPublication
        ? `published:${client.id}:${providerId}:${localPublication.version}`
        : signalState.showSignal && signalState.hasUnreadNote
          ? [
              currentProviderId,
              client.id,
              providerId,
              signalState.completedEntryVersions.length > 0
                ? signalState.completedEntryVersions.join("|")
                : "newly-completed",
            ].join(":")
          : null,
    };
  };
  const dismissOwnNotesPrompt = useCallback(() => {
    setMenuProviderId(null);
    setIsOwnMenuClosing(false);
    menuAnchorRef.current = null;
    setProviderMenuPosition(null);
    setLocalMode("primary");
  }, []);
  const completeOwnNotesPromptDismiss = useCallback(() => {
    const nextAction = pendingOwnMenuActionRef.current;
    pendingOwnMenuActionRef.current = null;
    flushSync(dismissOwnNotesPrompt);
    if (nextAction) nextAction();
    else embedded?.setMenu(null);
  }, [dismissOwnNotesPrompt, embedded]);
  // Resizing across the breakpoint can remove the sheet before animationend.
  useEffect(() => {
    if (!embedded || !isOwnMenuClosing) return;
    const fallback = window.setTimeout(completeOwnNotesPromptDismiss, 350);
    return () => window.clearTimeout(fallback);
  }, [embedded, isOwnMenuClosing, completeOwnNotesPromptDismiss]);
  const beginOwnNotesPromptDismiss = useCallback(
    (nextAction?: () => void) => {
      if (embedded && !embedded.container.hasAttribute("data-provider-sheet")) {
        if (nextAction) nextAction();
        else embedded.setMenu(null);
        return;
      }
      if (!menuProviderId || isOwnMenuClosing) return;

      pendingOwnMenuActionRef.current = nextAction ?? null;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        completeOwnNotesPromptDismiss();
        return;
      }
      // The destination mounts after the exit. Move focus outside the sheet
      // before making its rows inert, without scrolling the underlying demo.
      if (embedded?.container.contains(document.activeElement)) {
        embedded.container.focus({ preventScroll: true });
      }
      setIsOwnMenuClosing(true);
    },
    [completeOwnNotesPromptDismiss, isOwnMenuClosing, menuProviderId, embedded]
  );
  const positionProviderMenu = useCallback((anchor: HTMLButtonElement) => {
    const rect = anchor.getBoundingClientRect();
    if (container) {
      const bounds = container.getBoundingClientRect();
      setProviderMenuPosition(resolveProviderActionPopoverPosition({
        left: rect.left - bounds.left, top: rect.top - bounds.top,
        right: rect.right - bounds.left, bottom: rect.bottom - bounds.top,
      }, bounds));
      return;
    }
    const viewport = window.visualViewport;
    setProviderMenuPosition(
      resolveProviderActionPopoverPosition(rect, {
        width: viewport?.width ?? window.innerWidth,
        height: viewport?.height ?? window.innerHeight,
      })
    );
  }, [container]);
  useLayoutEffect(() => {
    if (!container || !menuProviderId) return;
    const anchor = orbitRef.current?.querySelector<HTMLButtonElement>("button[data-own-note-menu]");
    if (!anchor) return;
    const update = () => positionProviderMenu(anchor);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [container, menuProviderId, positionProviderMenu, orbitScale]);
  const requestOwnNotesPromptDismiss = useCallback(() => {
    beginOwnNotesPromptDismiss();
  }, [beginOwnNotesPromptDismiss]);
  const leaveOwnNotesMenu = useCallback(
    (nextAction: () => void) => {
      // Let the existing material exit reach its invisible keyframe before a
      // same-page workflow records the underlying screen in browser history.
      beginOwnNotesPromptDismiss(nextAction);
    },
    [beginOwnNotesPromptDismiss]
  );
  const openSessionCompletionConfirmation = useCallback(
    (providerId: string) => {
      if (embedded) return embedded.onConfirm();
      transitionToSessionCompletionConfirmation(
        providerId,
        () => flushSync(dismissOwnNotesPrompt),
        setPendingCompletionProviderId
      );
    },
    [dismissOwnNotesPrompt, embedded]
  );
  const openCaseSupport = useCallback(
    (mode: "open" | "request") => {
      if ("container" in actions) return actions.onCaseSupport();
      actions.router.push(
        mode === "open"
          ? `/portal/case-support/${client.id}`
          : `/portal/case-support/request/${client.id}`
      );
    },
    [client.id, actions]
  );
  const openFieldObservation = useCallback(() => {
    if ("container" in actions) return actions.onFieldObservation();
    actions.router.push(
      prepareFieldObservationNavigation(client.id, presentationKey)
    );
  }, [client.id, presentationKey, actions]);
  const toggleOwnNotesMenu = useCallback(
    (providerId: string, anchor: HTMLButtonElement) => {
      if (embedded) return embedded.setMenu(embedded.menu ? null : "primary");
      if (menuProviderId === providerId) {
        dismissOwnNotesPrompt();
        return;
      }

      menuAnchorRef.current = anchor;
      positionProviderMenu(anchor);
      setMenuProviderId(providerId);
      setLocalMode("primary");
    },
    [dismissOwnNotesPrompt, menuProviderId, positionProviderMenu, embedded]
  );
  useLayoutEffect(() => {
    const orbit = orbitRef.current;
    if (!orbit) return;

    const clientVisual = orbit.querySelector<HTMLElement>(
      ".dashboard-arrival-client-visual"
    );
    const providerVisuals = Array.from(
      orbit.querySelectorAll<HTMLElement>(".dashboard-arrival-provider-visual")
    );
    const actionVisuals = Array.from(
      orbit.querySelectorAll<HTMLElement>(".dashboard-arrival-provider-action")
    );
    let startFrame = 0;
    let timer = 0;
    let settled = false;
    const animations: Animation[] = [];
    const settle = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      animations.forEach((animation) => animation.cancel());
    };
    const animateSpring = (
      element: HTMLElement,
      startScale: number,
      duration: number,
      delay: number,
      damping: number,
      omega?: number
    ) => {
      animations.push(
        element.animate(springScaleKeyframes(startScale, duration, damping, omega), {
          duration,
          delay,
          easing: "linear",
          fill: "backwards",
        })
      );
    };

    const settleFromInput = () => settle();
    const start = () => {
      if (
        settled ||
        !clientVisual ||
        !arrivalCoordinator.shouldStart("orbit") ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        typeof clientVisual.animate !== "function"
      ) {
        return;
      }

      try {
        animateSpring(
          clientVisual,
          ARRIVAL_CLIENT_START_SCALE,
          ARRIVAL_CLIENT_DURATION_MS,
          0,
          ARRIVAL_CLIENT_DAMPING
        );
        providerVisuals.forEach((provider, index) => {
          const providerDelay =
            ARRIVAL_PROVIDER_FIRST_DELAY_MS +
            index * ARRIVAL_PROVIDER_STAGGER_MS;
          animateSpring(
            provider,
            ARRIVAL_PROVIDER_START_SCALE,
            ARRIVAL_PROVIDER_DURATION_MS,
            providerDelay,
            ARRIVAL_PROVIDER_DAMPING,
            ARRIVAL_FAST_SPRING_OMEGA
          );
          const action = actionVisuals.find(
            (candidate) =>
              candidate.dataset.arrivalProviderIndex === String(index)
          );
          if (action) {
            animateSpring(
              action,
              ARRIVAL_ACTION_START_SCALE,
              ARRIVAL_ACTION_DURATION_MS,
              providerDelay + ARRIVAL_ACTION_FOLLOW_DELAY_MS,
              ARRIVAL_ACTION_DAMPING,
              ARRIVAL_FAST_SPRING_OMEGA
            );
          }
        });
      } catch {
        settle();
        return;
      }

      document.addEventListener("pointerdown", settleFromInput, true);
      document.addEventListener("touchstart", settleFromInput, true);
      document.addEventListener("wheel", settleFromInput, { capture: true, passive: true });
      document.addEventListener("keydown", settleFromInput, true);
      document.addEventListener("focusin", settleFromInput, true);
      window.addEventListener("resize", settleFromInput, { passive: true });
      timer = window.setTimeout(
        settle,
        ARRIVAL_PROVIDER_FIRST_DELAY_MS +
          Math.max(0, providerVisuals.length - 1) * ARRIVAL_PROVIDER_STAGGER_MS +
          ARRIVAL_PROVIDER_DURATION_MS +
          40
      );
    };
    startFrame = window.requestAnimationFrame(start);

    return () => {
      window.cancelAnimationFrame(startFrame);
      settle();
      document.removeEventListener("pointerdown", settleFromInput, true);
      document.removeEventListener("touchstart", settleFromInput, true);
      document.removeEventListener("wheel", settleFromInput, true);
      document.removeEventListener("keydown", settleFromInput, true);
      document.removeEventListener("focusin", settleFromInput, true);
      window.removeEventListener("resize", settleFromInput);
    };
  }, [arrivalCoordinator]);
  useLayoutEffect(() => {
    const orbitStage = orbitRef.current?.closest<HTMLElement>(
      ".client-carousel-stage"
    );
    if (!orbitStage) return;

    const updateScale = (availableWidth: number, availableHeight: number) => {
      const nextScale = responsiveClientOrbitScale(
        availableWidth,
        availableHeight,
        // The embedded stage has only the 44px carousel controls above it.
        container ? 44 : undefined
      );
      setOrbitScale((currentScale) =>
        Math.abs(currentScale - nextScale) < 0.001
          ? currentScale
          : nextScale
      );
    };
    const updateScaleFromLiveStage = () => {
      const styles = window.getComputedStyle(orbitStage);
      const horizontalPadding =
        Number.parseFloat(styles.paddingLeft) +
        Number.parseFloat(styles.paddingRight);
      const verticalPadding =
        Number.parseFloat(styles.paddingTop) +
        Number.parseFloat(styles.paddingBottom);
      updateScale(
        orbitStage.clientWidth - horizontalPadding,
        orbitStage.clientHeight - verticalPadding
      );
    };
    const observer = new ResizeObserver(updateScaleFromLiveStage);

    // The orbit lives in the stage's content box. Reading that same box for
    // both initial and observed sizing keeps it centered without a later snap.
    updateScaleFromLiveStage();
    observer.observe(orbitStage);
    return () => {
      observer.disconnect();
    };
  }, [container]);
  const completeProviderSessionNote = async (providerId: string) => {
    if ("container" in actions) return;
    setPendingCompletionProviderId(null);
    setCompletionStatus((current) => ({ ...current, [providerId]: "saving" }));

    try {
      const formData = new FormData();
      formData.append("clientId", client.id);
      const result = await actions.completeSessionNote(formData);

      if (result.ok) {
        onSessionCompleted?.(providerId, result.completedEntryIds ?? []);
        if (result.completedEntryIds?.length) {
          setPublication((last) => ({
            providerId, clientId: client.id, day: providerSignalDayKey,
            version: (last?.version ?? 0) + 1,
          }));
        }
        setCompletionStatus((current) => ({ ...current, [providerId]: "idle" }));
        dismissOwnNotesPrompt();
        return;
      }
    } catch {
      // The shared status below keeps a server/network failure inside the UI.
    }

    setCompletionStatus((current) => ({ ...current, [providerId]: "error" }));
  };
  useEffect(() => {
    if (!menuProviderId || suspendMenuDismiss) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (
        !orbitRef.current?.contains(target) &&
        !target.closest('[data-own-note-menu="true"]')
      ) {
        requestOwnNotesPromptDismiss();
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        requestOwnNotesPromptDismiss();
      }
    };

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuProviderId, requestOwnNotesPromptDismiss, suspendMenuDismiss]);

  useEffect(() => {
    if (container || typeof document === "undefined" || !menuProviderId) return;

    document.body.classList.add("provider-action-menu-open");
    return () => {
      document.body.classList.remove("provider-action-menu-open");
    };
  }, [menuProviderId, container]);

  useEffect(() => {
    if (!menuProviderId || !menuAnchorRef.current) return;

    const updatePosition = () => {
      if (menuAnchorRef.current) {
        positionProviderMenu(menuAnchorRef.current);
      }
    };
    const viewport = window.visualViewport;
    window.addEventListener("resize", updatePosition);
    viewport?.addEventListener("resize", updatePosition);
    viewport?.addEventListener("scroll", updatePosition);
    return () => {
      window.removeEventListener("resize", updatePosition);
      viewport?.removeEventListener("resize", updatePosition);
      viewport?.removeEventListener("scroll", updatePosition);
    };
  }, [menuProviderId, positionProviderMenu]);

  return (
    // This relative root is the containing block for every absolute orbit item.
    <div
      ref={setOrbitNode}
      className="client-orbit-canvas"
      data-testid="client-orbit"
      onPointerDown={(event) => {
        if (!menuProviderId) {
          return;
        }

        const target = event.target as HTMLElement;
        if (!target.closest('[data-own-note-menu="true"]')) {
          requestOwnNotesPromptDismiss();
        }
      }}
      style={{
        position: "relative",
        width: orbitSize,
        height: orbitSize,
      }}
    >
      <style>{`
        @keyframes provider-action-pop {
          from {
            opacity: 0;
            transform: translate(-50%, 8px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0) scale(1);
          }
        }

        .provider-orbit-node {
          opacity: 1;
        }

        [data-spatial-hit-target="true"]:focus-visible {
          outline: 2px solid rgb(41 50 60 / 72%);
          outline-offset: 5px;
        }

      `}</style>
      {/* CENTER CLIENT */}
      <button
        type="button"
        className="client-orbit-center-hit-target"
        aria-label="Open Client Summary"
        data-spatial-hit-target="true"
        data-swipe-allow="true"
        onClick={onOpenClientHandoff}
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: centerSize,
          height: centerSize,
          borderRadius: "50%",
          border: "none",
          background: "transparent",
          transform: "translate(-50%, -50%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--foreground)",
          fontSize: Math.max(18, centerSize * 0.18),
          fontWeight: 500,
          cursor: "pointer",
          zIndex: 3,
        }}
      >
        <span
          className="glass-client-badge dashboard-arrival-client-visual"
          data-client-signal={
            client.signal?.color !== "neutral" && client.signal?.isUnread
              ? client.signal.color
              : undefined
          }
          data-client-signal-status={client.signal?.isUnread ? client.signal.status : undefined}
          style={{
            width: "100%",
            height: "100%",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {client.firstName.slice(0, 2)}
          {client.lastName.slice(0, 2)}
        </span>
      </button>

      {/* PROVIDERS */}
      {/* Refs reached by these closures are read only after an interaction. */}
      {providers.map((pc, index) => {
        const { x, y } = providerOrbitPoint(
          index,
          providers.length,
          providerDistance
        );

        const isMe = pc.provider.id === currentProviderId;
        const providerDisplayName = formatCompactProviderBadgeName(
          pc.provider.firstName
        );
        const entryForProvider = client.entries?.find(
          (entry) =>
            entry.providerId === pc.provider.id &&
            (entry.kind ?? "SessionNote") === "SessionNote"
        );
        const speechProgressEntry = client.entries?.find(
          (entry) =>
            entry.providerId === pc.provider.id &&
            entry.kind === "SpeechProgress"
        );
        const {
          readableEntriesForProvider,
          hasCompletedSessionNote,
          showSignal,
          hasUnreadNote,
          isSignalDimmed,
          showAction,
          signalEventKey,
        } = getProviderSignalState(pc.provider.id, isMe);
        const observationEntry = client.entries?.find(
          (entry) =>
            entry.providerId === pc.provider.id &&
            entry.kind === "SupervisorObservation"
        );
        const sensoryObservationEntry = client.entries?.find(
          (entry) =>
            entry.providerId === pc.provider.id &&
            entry.kind === "SensoryObservation"
        );
        const communicationObservationEntry = client.entries?.find(
          (entry) =>
            entry.providerId === pc.provider.id &&
            entry.kind === "CommunicationObservation"
        );
        const clinicalNoteEntry = client.entries?.find(
          (entry) =>
            entry.providerId === pc.provider.id &&
            entry.kind === "ClinicalNote"
        );
        const morningContextEntry = client.entries?.find(
          (entry) =>
            entry.providerId === pc.provider.id &&
            entry.kind === "MorningContext"
        );
        const eveningContextEntry = client.entries?.find(
          (entry) =>
            entry.providerId === pc.provider.id &&
            entry.kind === "EveningContext"
        );
        const hasEntry = !!entryForProvider;
        const hasOwnAnyEntry =
          isMe &&
          (hasEntry ||
            !!morningContextEntry ||
            !!eveningContextEntry ||
            !!observationEntry ||
            !!sensoryObservationEntry ||
            !!communicationObservationEntry ||
            !!speechProgressEntry ||
            !!clinicalNoteEntry);
        const hasOwnInProgressDocumentation =
          isMe &&
          readableEntriesForProvider.some(
            (entry) => entry.status !== "COMPLETED"
          );
        const canReadBadge = !isMe || (!!embedded && hasCompletedSessionNote);
        const isSupervisorProvider = pc.role === "Supervisor";
        const canUseAbcData = abcDataRoles.has(pc.role);
        const isCaregiverProvider = pc.role === "Caregiver";
        const isEducatorProvider = pc.role === "Educator";
        const isBehaviorTechnicianProvider = pc.role === "BehaviorTherapist";
        const isOccupationalTherapistProvider = pc.role === "OccupationalTherapist";
        const isSpeechPathologistProvider = pc.role === "SpeechPathologist";
        const canOpenCaseSupport =
          viewerRole === "Supervisor" || client.hasCaseSupportAccess === true;
        const canRequestCaseSupport =
          isMe &&
          client.canRequestCaseSupport === true;
        const showOwnMenu =
          isMe &&
          menuProviderId === pc.provider.id;
        const showCompletedAuthorPrimary =
          isMe &&
          !isCaregiverProvider &&
          hasCompletedSessionNote &&
          !hasUnreadNote &&
          ownMenuMode === "primary";
        const showCompletedAuthorUpdate =
          isMe &&
          !isCaregiverProvider &&
          hasCompletedSessionNote &&
          !hasUnreadNote &&
          ownMenuMode === "update";
        const readOwnExample = !!embedded && isMe && showSignal && !hasUnreadNote;
        const actionControlSize = showSignal
          ? Math.max(9, Math.round(badgeSize * 0.385))
          : badgeSize;
        const actionControlTop = showSignal ? -4 : -8;
        const actionMenuTop =
          orbitSize / 2 +
          y -
          spokeSize / 2 +
          actionControlTop +
          actionControlSize +
          10;
        const updateMenuActions: Array<{
          label: string;
          onSelect: () => void;
        }> = [];
        const addEntryUpdateAction = (
          label: string,
          existingEntry: unknown,
          entryKind?: CaretakerContextKind | NoteEntryKind
        ) => {
          updateMenuActions.push({
            label,
            onSelect: () => {
              onOpenEntryForm(
                currentProviderId,
                existingEntry ? "update" : "add",
                entryKind
              );
            },
          });
        };

        if (isSupervisorProvider) {
          updateMenuActions.push({
            label: "Field Observation",
            onSelect: openFieldObservation,
          });
          addEntryUpdateAction(
            "Clinical Note",
            clinicalNoteEntry,
            "ClinicalNote"
          );
        } else if (isCaregiverProvider) {
          addEntryUpdateAction(
            "Morning Context",
            morningContextEntry,
            "MorningContext"
          );
          addEntryUpdateAction(
            "Evening Context",
            eveningContextEntry,
            "EveningContext"
          );
        } else if (isBehaviorTechnicianProvider) {
          updateMenuActions.push({
            label: "A-B-C Data",
            onSelect: () => {
              onOpenAbcData(currentProviderId);
            },
          });
          addEntryUpdateAction("Session Progress", entryForProvider, "SessionNote");
          updateMenuActions.push({
            label: "Add Target",
            onSelect: () => {
              onOpenEducatorTarget("SessionNote");
            },
          });
        } else if (isEducatorProvider) {
          addEntryUpdateAction("Classroom Progress", entryForProvider, "SessionNote");
          updateMenuActions.push({
            label: "Add Target",
            onSelect: () => {
              onOpenEducatorTarget("SessionNote");
            },
          });
        } else if (isOccupationalTherapistProvider) {
          addEntryUpdateAction("Therapy Progress", entryForProvider, "SessionNote");
          addEntryUpdateAction(
            "Sensory Observation",
            sensoryObservationEntry,
            "SensoryObservation"
          );
          updateMenuActions.push({
            label: "Add Target",
            onSelect: () => {
              onOpenEducatorTarget("SessionNote");
            },
          });
        } else if (isSpeechPathologistProvider) {
          addEntryUpdateAction(
            "Speech Progress",
            speechProgressEntry,
            "SpeechProgress"
          );
          addEntryUpdateAction(
            "Communication Observation",
            communicationObservationEntry,
            "CommunicationObservation"
          );
          updateMenuActions.push({
            label: "Add Target",
            onSelect: () => {
              onOpenEducatorTarget("SpeechProgress");
            },
          });
        } else if (canUseAbcData) {
          updateMenuActions.push({
            label: "A-B-C Data",
            onSelect: () => {
              onOpenAbcData(currentProviderId);
            },
          });
        } else {
          addEntryUpdateAction("Session Note", entryForProvider);
        }

        if (canOpenCaseSupport) {
          updateMenuActions.push({
            label:
              viewerRole === "Supervisor"
                ? "Case Support"
                : "Open Active Case",
            onSelect: () => {
              openCaseSupport("open");
            },
          });
        }
        if (canRequestCaseSupport) {
          updateMenuActions.push({
            label: "Request Case Support",
            onSelect: () => {
              openCaseSupport("request");
            },
          });
        }

        return (
          <div
            key={pc.provider.id}
            className={`provider-orbit-node${
              !isMe ? " provider-orbit-node--notes" : ""
            }`}
            role={canReadBadge ? "button" : undefined}
            tabIndex={canReadBadge ? 0 : undefined}
            aria-label={
              canReadBadge
                ? `View ${formatBadgeRole(pc.role)} notes for ${providerDisplayName}`
                : undefined
            }
            data-spatial-hit-target={canReadBadge ? "true" : undefined}
            data-swipe-ignore="true"
            onClick={canReadBadge ? () => onOpenNotes(pc.provider.id) : undefined}
            onKeyDown={
              canReadBadge
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onOpenNotes(pc.provider.id);
                    }
                  }
                : undefined
            }
            style={{
              position: "absolute",
              zIndex: showOwnMenu ? 20 : 2,
              top: "50%",
              left: "50%",
              cursor: canReadBadge ? "pointer" : "default",
              touchAction: "manipulation",
              width: spokeSize,
              height: spokeSize,
              transform: `translate(${x - spokeSize / 2}px, ${
                y - spokeSize / 2
              }px)`,
            }}
          >
      {/* Circle */}
      <div
        className="glass-provider-badge dashboard-arrival-provider-visual"
        style={{
          position: "relative",
          width: spokeSize,
          height: spokeSize,
          borderRadius: "50%",
          background: "transparent",
          border: "none",
          boxShadow: "none",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: Math.max(6, spokeSize * 0.085),
          cursor: "inherit",
          zIndex: showOwnMenu ? 21 : 1,
        }}
      >
        <div
          style={{
            position: "relative",
            zIndex: 2,
            maxWidth: "100%",
            overflowWrap: "anywhere",
            fontWeight: 525,
            fontSize: Math.max(13, Math.min(15, spokeSize * 0.17)),
            lineHeight: 1.05,
          }}
        >
          {providerDisplayName}
        </div>
        <div
          style={{
            position: "relative",
            zIndex: 2,
            marginTop: 3,
            color: "rgb(37 40 44 / 56%)",
            maxWidth: "100%",
            overflowWrap: "anywhere",
            fontSize: Math.max(10.5, Math.min(12, spokeSize * 0.135)),
            lineHeight: 1.05,
          }}
        >
          {formatBadgeRole(pc.role)}
        </div>
      </div>

        {showAction && (
          <ProviderActionControl
            isOwnControl={isMe}
            isSignal={showSignal}
            isDimmed={isSignalDimmed || readOwnExample}
            pulseCount={isMe ? embedded?.publicationPulses : undefined}
            hasTodayEntry={isMe && hasOwnAnyEntry}
            signalEventKey={signalEventKey}
            arrivalProviderIndex={index}
            onActivate={(anchor) => {
              if (isMe) {
                if (hasUnreadNote) {
                  dismissOwnNotesPrompt();
                  onOpenNotes(currentProviderId);
                  return;
                }

                toggleOwnNotesMenu(pc.provider.id, anchor);
                return;
              }

              onOpenNotes(pc.provider.id);
            }}
            ariaLabel={
              embedded && showSignal && !readOwnExample
                ? `${providerDisplayName} · ${isSignalDimmed ? "Read" : "Unread"} note`
                : isMe
                ? hasCompletedSessionNote && !isCaregiverProvider
                  ? "Published — view or update today's note"
                  : hasOwnAnyEntry
                    ? "Continue today's note"
                  : "Add your note"
                : "View provider note"
            }
            style={{
              position: "absolute",
              top: actionControlTop,
              right: showSignal ? -4 : -8,
              width: actionControlSize,
              height: actionControlSize,
              borderRadius: "50%",
              border: "none",
              background: "transparent",
              color: "var(--foreground)",
              cursor: "pointer",
              fontSize: hasCompletedSessionNote && !isSupervisorProvider ? 15 : 18,
              lineHeight: "26px",
              zIndex: 23,
            }}
          />
        )}

        {showOwnMenu && typeof document !== "undefined"
          ? createPortal(
              <>
                <button
                  type="button"
                  aria-label="Close documentation menu"
                  className={`dashboard-action-backdrop provider-action-menu-backdrop${
                    isOwnMenuClosing
                      ? " provider-action-menu-backdrop--closing"
                      : ""
                  }`}
                  data-dashboard-trace-layer="provider-backdrop"
                  data-own-note-menu="true"
                  data-swipe-ignore="true"
                  onPointerDown={(event) => event.stopPropagation()}
                  onPointerUp={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.stopPropagation();
                    requestOwnNotesPromptDismiss();
                  }}
                />
                <div
                  data-own-note-menu="true"
                  data-swipe-ignore="true"
                  role="menu"
                  aria-label="Documentation"
                  inert={isOwnMenuClosing}
                  className={`dashboard-action-surface-material provider-action-menu${
                    isOwnMenuClosing ? " provider-action-menu--closing" : ""
                  }`}
                  onPointerDown={(event) => event.stopPropagation()}
                  onPointerUp={(event) => event.stopPropagation()}
                  onClick={(event) => event.stopPropagation()}
                  onAnimationEnd={(event) => {
                    if (
                      event.currentTarget === event.target &&
                      (event.animationName === "provider-action-popover-out" ||
                        event.animationName === "provider-action-sheet-out")
                    ) {
                      completeOwnNotesPromptDismiss();
                    }
                  }}
                  style={{
                    ...(providerMenuPosition ?? { top: actionMenuTop }),
                    "--orbit-right": `${rightmostBadge}px`,
                  } as CSSProperties & { "--orbit-right": string }}
                >
                  <div className="dashboard-action-surface-scroll">
            {showCompletedAuthorPrimary ? (
              <>
                <button
                  type="button"
                  className="dashboard-action-row"
                  onClick={() => setOwnMenuMode("update")}
                >
                  Update Note
                </button>
                <button
                  type="button"
                  className="dashboard-action-row"
                  onClick={() => {
                    leaveOwnNotesMenu(() => onOpenNotes(currentProviderId));
                  }}
                >
                  View Note
                </button>
                {canOpenCaseSupport ? (
                  <button
                    type="button"
                    className="dashboard-action-row"
                    onClick={() => {
                      leaveOwnNotesMenu(() => {
                        openCaseSupport("open");
                      });
                    }}
                  >
                    {viewerRole === "Supervisor"
                      ? "Case Support"
                      : "Open Active Case"}
                  </button>
                ) : null}
                {canRequestCaseSupport ? (
                  <button
                    type="button"
                    className="dashboard-action-row"
                    onClick={() => {
                      leaveOwnNotesMenu(() => {
                        openCaseSupport("request");
                      });
                    }}
                  >
                    Request Case Support
                  </button>
                ) : null}
              </>
            ) : (
              <>
                {showCompletedAuthorUpdate ? (
                  <button
                    type="button"
                    onClick={() => setOwnMenuMode("primary")}
                    className="back-link dashboard-action-row dashboard-action-row--back"
                  >
                    Back
                  </button>
                ) : null}
                {updateMenuActions.map((action) => (
                  <button
                    key={action.label}
                    data-cue={embedded?.highlight === action.label || undefined}
                    type="button"
                    className="dashboard-action-row"
                    onClick={() => {
                      leaveOwnNotesMenu(action.onSelect);
                    }}
                  >
                    {action.label}
                  </button>
                ))}
              </>
            )}
            {!isCaregiverProvider &&
            !showCompletedAuthorPrimary &&
            hasOwnInProgressDocumentation ? (
              <>
                <button
                  type="button"
                  className="dashboard-action-row"
                  onClick={() => {
                    openSessionCompletionConfirmation(pc.provider.id);
                  }}
                  data-cue={embedded?.highlight === "Complete Session Note" || undefined}
                  disabled={completionStatus[pc.provider.id] === "saving"}
                >
                  {completionStatus[pc.provider.id] === "saving"
                    ? "Completing..."
                    : "Complete Session Note"}
                </button>
                {completionStatus[pc.provider.id] === "error" ? (
                  <div className="provider-action-menu-message">
                    Save at least one section first.
                  </div>
                ) : null}
              </>
            ) : null}
            {!showCompletedAuthorPrimary && !showCompletedAuthorUpdate ? (
              <button
                type="button"
                className="dashboard-action-row"
                onClick={() => {
                  leaveOwnNotesMenu(() => onOpenNotes(currentProviderId));
                }}
              >
                View Notes
              </button>
            ) : null}
                  </div>
                </div>
              </>,
              container ?? document.body
            )
          : null}

    </div>
  );
      })}

      {pendingCompletionProviderId && typeof document !== "undefined"
        ? createPortal(
            <SessionCompletionConfirmation
              busy={
                completionStatus[pendingCompletionProviderId] === "saving"
              }
              onCancel={() => setPendingCompletionProviderId(null)}
              onConfirm={() =>
                void completeProviderSessionNote(pendingCompletionProviderId)
              }
            />,
            document.body
          )
        : null}

    </div>
  );
}

export function SessionCompletionConfirmation({
  notice,
  highlight,
  busy,
  onCancel,
  onConfirm,
}: {
  notice?: string;
  highlight?: boolean;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="presentation"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 160,
        display: "grid",
        placeItems: "center",
        padding: 20,
        background: "rgb(0 0 0 / 22%)",
        backdropFilter: "blur(3px)",
        WebkitBackdropFilter: "blur(3px)",
      }}
      onClick={busy ? undefined : onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-completion-title"
        className="paper-surface"
        style={{
          width: "min(100%, 420px)",
          padding: "24px clamp(20px, 6vw, 30px)",
          display: "grid",
          justifyItems: "center",
          gap: 18,
          textAlign: "center",
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <div
          id="session-completion-title"
          style={{ fontSize: 20, fontWeight: 650 }}
        >
          Complete Session Note
        </div>
        <div style={{ lineHeight: 1.5, opacity: 0.72 }}>
          Submit the saved sections and mark this provider communication as
          complete?
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
          <button
            type="button"
            className="action-secondary"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="action-positive"
            data-cue={highlight || undefined}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "Completing..." : "Complete"}
          </button>
        </div>
        {notice && <p role="status">{notice}</p>}
      </div>
    </div>
  );
}
