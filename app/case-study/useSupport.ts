import { useState } from "react";
import { type Clinician, type Role } from "./case";
import type { SupportPreview } from "./drafts";

export type RequestDetails = {
  title: string;
  occurredAt: string;
  concern: string;
  requestedSupport: string;
  involved: string;
  recipient: "Supervisor";
  description: string;
};
export type SupportRequest = RequestDetails & {
  sender: Clinician;
  status: "REQUESTED" | "ACKNOWLEDGED" | "DECLINED" | "CASE_OPENED";
  response?: string;
  unread?: boolean;
  caseId?: number;
};
const example: SupportRequest = {
  sender: "BehaviorTherapist",
  status: "REQUESTED",
  title: "Cleanup across activities",
  occurredAt: "2026-05-14T10:15",
  recipient: "Supervisor",
  description: "",
  involved: "Lev P and the classroom team",
  concern:
    "At cleanup, I pointed to the picture strip while classroom staff gave a spoken cue. The client paused with the last block in hand.",
  requestedSupport:
    "Agree on the first cue to use when play ends and how long to wait before offering help.",
};

type Store = { requests: SupportRequest[]; cases: SupportPreview[] };

// Lives only on the chooser page so switching perspectives can demonstrate a handoff.
export function useSupport(role: Role | null) {
  const [store, set] = useState<Store>({ requests: [], cases: [] });
  const { requests, cases } = store;
  const pending = requests.filter((r) => r.status === "REQUESTED" || r.status === "ACKNOWLEDGED");
  // The untouched starter request is a placeholder for a supervisor-first visit.
  // Let the technician author their own until the supervisor takes action.
  const mine = requests.find((r) => r.sender === role && r !== example);
  const active = cases.findIndex((c) => !c.resolution);
  const count =
    role === "Supervisor"
      ? pending.filter((r) => r.status === "REQUESTED").length
      : Number(!!mine?.unread);

  function replace(request: SupportRequest, changes: Partial<SupportRequest>, nextCases = cases) {
    set({
      requests: requests.map((r) => (r === request ? { ...r, ...changes } : r)),
      cases: nextCases,
    });
  }
  function openCase(request: SupportRequest) {
    const caseId = active < 0 ? cases.length : active;
    const record = cases[caseId] ?? {
      title: request.title,
      concern: request.concern,
      outcome: request.requestedSupport,
      access: [],
      updates: [],
    };
    const next = [...cases];
    next[caseId] = { ...record, access: [...new Set([...record.access, request.sender])] };
    replace(request, { status: "CASE_OPENED", caseId, unread: true }, next);
  }
  return {
    count,
    mine,
    pending,
    cases,
    active,
    requests,
    seed() {
      if (!requests.length) set({ requests: [example], cases: [] });
    },
    send(sender: Clinician, details: RequestDetails) {
      set({
        cases,
        requests: [
          { ...details, sender, status: "REQUESTED" },
          ...requests.filter((r) => r !== example || sender !== example.sender),
        ],
      });
    },
    received: (r: SupportRequest) => replace(r, { status: "ACKNOWLEDGED", unread: true }),
    close: (r: SupportRequest, response: string) =>
      replace(r, { status: "DECLINED", response, unread: true }),
    read() {
      if (mine?.unread) replace(mine, { unread: false });
    },
    openCase,
    change(record: SupportPreview) {
      set({
        cases: cases.map((c, i) => (i === active ? record : c)),
        requests: requests.map((r) => (r.caseId === active ? { ...r, unread: true } : r)),
      });
    },
  };
}
export type Support = ReturnType<typeof useSupport>;
