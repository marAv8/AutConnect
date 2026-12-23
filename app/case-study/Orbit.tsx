import { useLayoutEffect, useRef, useState } from "react";
import ClientOrbit from "@/app/case-study/_shared/app/dashboard/ClientOrbit";
import { ClientCarouselNavigation } from "@/app/dashboard/ClientCarouselNavigation";
import { ClientCarouselSlide } from "@/app/dashboard/ClientCarouselSlide";
import DashboardWorkspaceLayout from "@/app/dashboard/DashboardWorkspaceLayout";
import DashboardArrivalUtilities from "@/app/dashboard/DashboardArrivalUtilities";
import DashboardInboxControl from "@/app/case-study/_shared/app/dashboard/DashboardInboxControl";
import ProviderDashboardMoreMenu from "@/app/case-study/_shared/app/dashboard/ProviderDashboardMoreMenu";
import { GuideButton } from "@/app/case-study/_shared/app/dashboard/GuideButton";
import { TeamFocusButton } from "@/app/case-study/_shared/app/dashboard/TeamFocusButton";
import GridClientView from "@/app/dashboard/GridClientView";
import {
  dashboardClientInitials,
  dashboardClientPalette,
} from "@/app/dashboard/clientGridAppearance";
import type { DashboardClient } from "@/app/dashboard/dashboardClientTypes";
import type {
  DashboardArrivalCoordinator,
  DashboardArrivalPhase,
} from "@/app/dashboard/clientListEntrance";
import { badgeCode, day, roles, team, now, type Role } from "./case";
import type { Tour } from "./useTour";
import s from "./study.module.css";

function snapshot({ role, scene, drafts, read, signal, published }: Tour): DashboardClient {
  return {
    id: "study",
    // Fictional assignment with a supervisor at the same agency.
    canRequestCaseSupport: role !== "Supervisor" && role !== "Caregiver",
    firstName: badgeCode.slice(0, 2),
    lastName: badgeCode.slice(2),
    signal: { ...signal, isUnread: signal.isUnread && !read.has("summary") },
    providerClients: roles.map((id) => {
      const [firstName, lastName] = team[id].name.split(" ");
      return { role: id, provider: { id, firstName, lastName } };
    }),
    entries: roles
      .filter((id) => published(id) || (id === role && scene.saved))
      .map((id) => {
        // Caregiver choices share incrementally. Reveal the author's signal
        // when the form closes so its rotation isn't spent behind the card.
        const inContext =
          id === role && (scene.screen === "context" || scene.screen === "morning") && !scene.saved;
        const completed = published(id) && !inContext;
        return {
          id,
          providerId: id,
          kind:
            id === "Supervisor"
              ? "ClinicalNote"
              : id === "Caregiver"
                ? id === role && drafts.morning && !drafts.context && !scene.answers
                  ? "MorningContext"
                  : "EveningContext"
                : id === "SpeechPathologist"
                  ? "SpeechProgress"
                  : "SessionNote",
          visibility: id === role ? (drafts.savedVisibility ?? "Shared") : "Shared",
          status: completed ? "COMPLETED" : "IN_PROGRESS",
          completedAt: completed ? now : null,
          reads: [{ readAt: read.has(id) ? now : null }],
        };
      }),
  };
}

// Move the marbles independently of dashboard arrival.
function useMoreHop() {
  const dock = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const button = dock.current?.querySelector<HTMLButtonElement>(".more-icon-control");
    const face = button?.querySelector(".dashboard-utility-arrival-visual");
    if (!button || !face || !face.animate) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
    let hop: Animation | undefined;
    function play(delay: number) {
      if (still.matches || !face) return;
      hop?.cancel();
      const centers = [-11, 0, 11];
      const position = (x: number, y: number) => `calc(50% + ${x}px) calc(50% + ${y}px)`;
      const frames = [-1, 0, 1, 2, -1].map((raised) => {
        const beads = centers.map((x, i) => position(x, raised === i ? -5 : 0));
        return { backgroundPosition: beads.join(", "), easing: "ease-in-out" };
      });
      hop = face.animate(frames, { id: "more-hop", duration: 560, delay });
    }
    const hover = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && !event.buttons) play(0);
    };
    if (!face.closest("[data-replay]")) play(380);
    const activate = () => play(0);
    button.addEventListener("click", activate);
    button.addEventListener("pointerenter", hover);
    return () => {
      hop?.cancel();
      button.removeEventListener("click", activate);
      button.removeEventListener("pointerenter", hover);
    };
  }, []);
  return dock;
}

export function Orbit({ tour, container, showInfo = false }: { tour: Tour; container: HTMLElement; showInfo?: boolean }) {
  const { role, scene, open, read, cue } = tour;
  const [arrival] = useState<DashboardArrivalCoordinator>(() => {
    const played = new Set<DashboardArrivalPhase>();
    return {
      shouldStart(phase) {
        if (played.has(phase)) return false;
        played.add(phase);
        return true;
      },
    };
  });
  const dock = useMoreHop();
  const client = snapshot(tour);
  const grid = scene.screen === "grid";
  const supervisor = role === "Supervisor";
  const hasInbox = supervisor || !!tour.support.mine;
  const menu = scene.screen === "menu" ? "primary" : scene.screen === "update" ? "update" : null;
  const guide = () => open("guide");
  const active = scene.saved ? "Continue today's note" : "Add your note";
  const focusEvent = scene.published && scene.saved ? "example-published" : "example";
  const utilities = (
    <DashboardArrivalUtilities arrivalCoordinator={arrival}>
      <div ref={dock} className="dashboard-utility-controls">
        {supervisor && !showInfo ? (
          <ProviderDashboardMoreMenu
            canAttachExistingClient={false}
            onOpenGuide={guide}
            onOpenInsights={grid ? undefined : () => open("insights")}
          />
        ) : (
          <GuideButton aria-label="How AutConnect works" onClick={guide} />
        )}
        {!grid && (
          <TeamFocusButton
            key={focusEvent}
            isAvailable
            isInteractive
            hasFocus
            ready
            canEdit={false}
            seenStorageKey={focusEvent}
            isUnread={!read.has("focus")}
            onOpen={() => open("focus")}
          />
        )}
        <DashboardInboxControl
          canAccessCaseSupport={hasInbox}
          canReviewOrganizationInvitations={false}
          caseSupportCount={tour.support.count}
          organizationInvitationCount={0}
          renderDestinations={(close) => (
            <>
              {hasInbox && (
                <button
                  className="soft-link dashboard-inbox-menu-action"
                  onClick={() => {
                    close();
                    open(supervisor ? "inbox" : "request");
                  }}
                >
                  <span>Case Support Requests</span>
                  <span>{tour.support.count}</span>
                </button>
              )}
              <button
                className="soft-link dashboard-inbox-menu-action"
                onClick={() => {
                  close();
                  open("invitations");
                }}
              >
                My Organization Invitations <span>0</span>
              </button>
            </>
          )}
        />
      </div>
    </DashboardArrivalUtilities>
  );
  return (
    <DashboardWorkspaceLayout
      topNav={null}
      floatingMenu={utilities}
      content={
        grid ? (
          <GridClientView
            clients={[client]}
            palette={dashboardClientPalette}
            initialsOf={dashboardClientInitials}
            onClientClick={() => open("orbit")}
            arrivalCoordinator={arrival}
          />
        ) : (
          <div className={`client-carousel-stage ${s.stage}`} data-action-cue={cue(active)}>
            <ClientCarouselNavigation
              currentIndex={0}
              clientCount={1}
              showPosition={role !== "Caregiver"}
              canPrevious={false}
              canNext={false}
              onPrevious={() => open("grid")}
              onNext={() => open("grid")}
            />
            <ClientCarouselSlide dragOffset={0}>
              <ClientOrbit
                client={client}
                currentProviderId={role}
                viewerRole={role}
                presentationKey="example"
                providerSignalDayKey={day}
                arrivalCoordinator={arrival}
                suspendMenuDismiss
                actions={{
                  container,
                  menu,
                  setMenu: (value) =>
                    open(value === "primary" ? "menu" : value === "update" ? "update" : "orbit"),
                  onFieldObservation: () =>
                    open("field", role, { selected: false, card: 0, answers: 0 }),
                  onCaseSupport: () => open(role === "Supervisor" ? "createSupport" : "request"),
                  onConfirm: () => open("confirm"),
                  highlight: cue(role)
                    ? team[role].workflow
                    : cue("Clinical Note")
                      ? "Clinical Note"
                      : cue("Complete Session Note")
                        ? "Complete Session Note"
                        : undefined,
                }}
                onOpenNotes={(id) => open("note", id as Role)}
                onOpenClientHandoff={() => open("summary")}
                onOpenAbcData={() => open("abcEntry")}
                onOpenEducatorTarget={() => open("addTarget")}
                onOpenEntryForm={(_id, _mode, kind) => {
                  if (kind === "ClinicalNote") open("clinical");
                  else if (kind === "EveningContext") open("context", role, { card: 0 });
                  else if (kind === "MorningContext") open("morning", role, { card: 0 });
                  else if (kind === "CommunicationObservation" || kind === "SensoryObservation")
                    open("extra");
                  else open("targets");
                }}
              />
            </ClientCarouselSlide>
          </div>
        )
      }
    />
  );
}
