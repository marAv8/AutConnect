"use client";

import type { SupportPreview } from "./drafts";
import type { SupportRequest } from "./useSupport";
import { hasGoal, now } from "./case";
import { CaseSupportWorkspaceCarousel } from "@/app/portal/case-support/[clientId]/CaseSupportWorkspaceCarousel";
import { ResolutionConfidenceControl } from "@/app/portal/case-support/[clientId]/ResolutionConfidenceControl";
import type { Tour } from "./useTour";
import { ContextualHelp } from "@/components/ContextualHelp";
import { formatBadgeRole } from "@/app/libs/roles";
import { badgeCode, team } from "./case";
import { ChevronControl } from "@/components/ui/ChevronControl";
import { MaterialSelect } from "@/components/ui/MaterialSelect";
import study from "./study.module.css";
import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "@/app/portal/case-support/request/[clientId]/CaseSupportRequestCarousel.module.css";

type RequestErrors = Partial<
  Record<"title" | "occurredAt" | "concern" | "requestedSupport", string>
>;

function focusReceipt(heading: HTMLHeadingElement | null) {
  heading?.focus({ preventScroll: true });
}

// Adapt the request cards to a fictional assignment. Never bind a server action.
export function RequestStudy({ tour }: { tour: Tour }) {
  const recipient = "Supervisor" as const;
  const formRef = useRef<HTMLFormElement>(null);
  const [activeCard, setActiveCard] = useState(0);
  const [errors, setErrors] = useState<RequestErrors>({});

  const [again, setAgain] = useState<SupportRequest>();
  const request = tour.support.mine;
  const reviewing = Boolean(request && request !== again);
  const detailsRef = useRef<HTMLElement>(null);
  const lastFieldRef = useRef<HTMLLabelElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  useEffect(() => {
    const root = detailsRef.current;
    const last = lastFieldRef.current;
    if (activeCard !== 0 || reviewing || !root || !last) return;
    const observer = new IntersectionObserver(([entry]) => {
      setMoreBelow(entry.boundingClientRect.bottom > root.getBoundingClientRect().bottom + 1);
    }, { root, threshold: [0, 1] });
    observer.observe(last);
    return () => observer.disconnect();
  }, [activeCard, reviewing]);

  if (request && reviewing) {
    const record = request.caseId === undefined ? undefined : tour.support.cases[request.caseId];
    const received = request.status === "ACKNOWLEDGED";
    const done = !!request.response || !!record?.resolution;
    return (
      <>
        <h1>Case Support</h1>
        <section className="paper-surface case-support-card">
          <div className="case-support-eyebrow">
            {record
              ? record.resolution
                ? "CASE RESOLVED"
                : "CASE OPENED"
              : request.response
                ? "SUPERVISOR RESPONSE"
                : received
                  ? "REQUEST ACKNOWLEDGED"
                  : "AWAITING REVIEW"}
          </div>
          <h2 className="case-support-section-title" tabIndex={-1} ref={focusReceipt}>
            {record
              ? record.title
              : request.response
                ? team.Supervisor.name + " responded to your request."
                : received
                  ? team.Supervisor.name + " received your request."
                  : "Awaiting review"}
          </h2>
          {received && <p>The request remains open while the supervisor reviews the next step.</p>}
          {request.response && <p>{request.response}</p>}
          <CaseRequestSummary {...request} occurredAt={new Date(request.occurredAt)} />
          {record?.updates.map((entry, i) => (
            <div key={i}>
              <CaseReadSection label="What occurred?" value={entry.what} />
              <CaseReadSection label="Support provided" value={entry.support} />
              <CaseReadSection label="Outcome observed" value={entry.result} />
            </div>
          ))}
          {record?.resolution && (
            <CaseReadSection label="Resolution summary" value={record.resolution} />
          )}
          <p className="case-support-request-meta">
            Submitted {new Date(now).toLocaleString()}
          </p>
          <small>Fictional preview · Nothing was sent.</small>
          {done && (
            <button
              className="soft-link"
              onClick={() => {
                setActiveCard(0);
                setAgain(request);
              }}
            >
              Request Case Support
            </button>
          )}
        </section>
      </>
    );
  }
  function fieldValue(name: string) {
    const field = formRef.current?.elements.namedItem(name);
    return field instanceof HTMLInputElement ||
      field instanceof HTMLTextAreaElement ||
      field instanceof HTMLSelectElement
      ? field.value
      : "";
  }

  function showCard(index: number) {
    setActiveCard(index);
    requestAnimationFrame(() => {
      const section = formRef.current?.querySelector<HTMLElement>("section:not([hidden])");
      section?.scrollTo(0, 0);
      section?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeCard === 0) return showCard(1);

    const issues: RequestErrors = {};
    const title = fieldValue("title").trim();
    const occurredAt = fieldValue("occurredAt");
    const concern = fieldValue("concern").trim();
    const requestedSupport = fieldValue("requestedSupport").trim();
    if (title.length < 3 || title.length > 120)
      issues.title = "Enter a case title between 3 and 120 characters.";
    if (!Number.isFinite(new Date(occurredAt).getTime()))
      issues.occurredAt = "Enter the date and time the situation occurred.";
    if (concern.length < 10 || concern.length > 2000)
      issues.concern = "Describe the support needed in 10 to 2,000 characters.";
    if (requestedSupport.length < 5 || requestedSupport.length > 1500)
      issues.requestedSupport = "Describe the desired outcome in 5 to 1,500 characters.";
    setErrors(issues);

    const first = Object.keys(issues)[0];
    if (first) {
      setActiveCard(issues.title || issues.occurredAt ? 0 : 1);
      requestAnimationFrame(() => {
        const control = formRef.current?.elements.namedItem(first);
        if (control instanceof HTMLElement) control.focus();
      });
      return;
    }
    if (!hasGoal(tour.role)) return;
    tour.support.send(tour.role, {
      title,
      occurredAt,
      involved: fieldValue("involved").trim(),
      recipient,
      description: fieldValue("description").trim(),
      concern,
      requestedSupport,
    });
  }

  return (
    <form ref={formRef} className={styles.form} noValidate onSubmit={handleSubmit}>
      <nav className={styles.navigation} aria-label="Case Support request">
        <ChevronControl
          direction="left"
          treatment="raised"
          onClick={() => showCard(0)}
          disabled={activeCard === 0}
          aria-label="Previous step: Request details"
        />
        <h1 className={study.requestPager}>Request Case Support</h1>
        <ChevronControl
          direction="right"
          treatment="raised"
          onClick={() => showCard(1)}
          disabled={activeCard === 1}
          aria-label="Next step: Support needed"
        />
      </nav>

      <div className={styles.cards}>
        <section
          className={`paper-surface case-support-card ${styles.card} ${study.requestDetails}`}
          ref={detailsRef}
          hidden={activeCard !== 0}
          aria-hidden={activeCard !== 0}
        >
          <div className={study.requestIdentity}>
            <h2 tabIndex={-1} className="case-support-section-title">Request details</h2>
            <span>Supervisor recipient · <strong>{team[recipient].name}</strong></span>
          </div>

          <label className="case-support-field">
            <span>Case title</span>
            <span className={study.requestFieldControl}>
              <input
                name="title"
                type="text"
                minLength={3}
                maxLength={120}
                required
                aria-invalid={errors.title ? "true" : undefined}
                aria-describedby={errors.title ? "case-title-error" : undefined}
              />
              {errors.title ? (
                <small id="case-title-error" className={styles.error}>
                  {errors.title}
                </small>
              ) : null}
            </span>
          </label>

          <label className="case-support-field">
            <span>Date and time of event</span>
            <span className={study.requestFieldControl}>
              <input
                name="occurredAt"
                type="datetime-local"
                required
                aria-invalid={errors.occurredAt ? "true" : undefined}
                aria-describedby={errors.occurredAt ? "occurred-at-error" : undefined}
              />
              {errors.occurredAt ? (
                <small id="occurred-at-error" className={styles.error}>
                  {errors.occurredAt}
                </small>
              ) : null}
            </span>
          </label>

          <label className="case-support-field">
            <span>People involved (optional)</span>
            <input name="involved" maxLength={200} placeholder="Use fictional roles or initials" />
          </label>
          <label ref={lastFieldRef} className="case-support-field">
            <span>What happened? (optional)</span>
            <textarea name="description" className="case-support-textarea" rows={3}
              maxLength={2000} placeholder="Briefly describe the event." />
          </label>
        </section>

        <section
          className={`paper-surface case-support-card ${styles.card}`}
          hidden={activeCard !== 1}
          aria-hidden={activeCard !== 1}
        >
          <h2 tabIndex={-1} className="case-support-section-title">Support needed</h2>

          <label className="case-support-field">
            <span>What needs support?</span>
            <textarea
              name="concern"
              placeholder="Describe the support you are requesting."
              className="case-support-textarea"
              rows={5}
              minLength={10}
              maxLength={2000}
              required
              aria-invalid={errors.concern ? "true" : undefined}
              aria-describedby={errors.concern ? "concern-error" : undefined}
            />
            {errors.concern ? (
              <small id="concern-error" className={styles.error}>
                {errors.concern}
              </small>
            ) : null}
          </label>

          <label className="case-support-field">
            <span>Desired outcome</span>
            <textarea
              name="requestedSupport"
              className="case-support-textarea"
              rows={4}
              minLength={5}
              maxLength={1500}
              required
              aria-invalid={errors.requestedSupport ? "true" : undefined}
              aria-describedby={errors.requestedSupport ? "requested-support-error" : undefined}
            />
            {errors.requestedSupport ? (
              <small id="requested-support-error" className={styles.error}>
                {errors.requestedSupport}
              </small>
            ) : null}
          </label>

        </section>
      </div>
      <div className="case-support-primary-action">
        {activeCard === 0 && moreBelow && (
          <button type="button" className={study.moreFields}
            onClick={() => detailsRef.current?.scrollBy({ top: detailsRef.current.clientHeight * .8 })}>
            More fields ↓
          </button>
        )}
        <button type="submit" className="material-control action-positive">
          {activeCard === 0 ? "Continue" : "Send Request"}
        </button>
      </div>
    </form>
  );
}

export function SupervisorSupport({ tour }: { tour: Tour }) {
  const support = tour.support;
  const { pending, cases, active } = support;
  const inbox = tour.scene.screen === "inbox";
  return (
    <>
      <div className="case-support-title-with-help">
        <h1>{inbox ? "Case Support Requests" : "Case Support"}</h1>
        <ContextualHelp
          title="About Case Support requests"
          explanation="Providers assigned to your clients can request review. A request remains separate from the restricted Case Support record until you open or merge it."
        />
      </div>
      <div className="case-support-stack">
        {!inbox && active >= 0 && (
          <SupportWorkspace
            key={active}
            record={cases[active]}
            change={support.change}
            requests={support.requests.filter((r) => r.caseId === active)}
            resolved={<ResolvedCases cases={cases} />}
          />
        )}
        {pending.map((request) => (
          <details key={request.sender} className="paper-surface case-support-request-item" open>
            <summary>
              <div>
                <div className="case-support-eyebrow">
                  {request.status === "REQUESTED" ? "NEW REQUEST" : "RECEIVED"}
                </div>
                <strong>{request.title}</strong>
                <span>
                  {badgeCode} · {team[request.sender].name} · {formatBadgeRole(request.sender)}
                </span>
              </div>
              <time dateTime={now}>{new Date(now).toLocaleString()}</time>
            </summary>
            <div className="case-support-request-item-body">
              <CaseRequestSummary
                {...request}
                title={null}
                occurredAt={new Date(request.occurredAt)}
              />
              <div className="case-support-request-actions">
                {request.status === "REQUESTED" && (
                  <button
                    className="material-control action-secondary"
                    onClick={() => support.received(request)}
                  >
                    Mark received
                  </button>
                )}
                <button
                  className="material-control action-positive"
                  onClick={(event) => {
                    event.currentTarget.closest('[role="region"]')?.scrollTo(0, 0);
                    support.openCase(request);
                    tour.open("createSupport");
                  }}
                >
                  Open as a case
                </button>
              </div>
              <details className="case-support-request-decline">
                <summary>Reply and close request</summary>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const response = String(
                      new FormData(event.currentTarget).get("responseNote"),
                    ).trim();
                    if (response.length >= 5) support.close(request, response);
                  }}
                >
                  <label className="case-support-field">
                    <span>Response to provider</span>
                    <textarea
                      name="responseNote"
                      className="case-support-textarea"
                      rows={3}
                      minLength={5}
                      maxLength={1000}
                      required
                    />
                  </label>
                  <button className="material-control action-secondary">
                    Send response and close
                  </button>
                </form>
              </details>
            </div>
          </details>
        ))}
        {!pending.length && (inbox || !cases.length) && (
          <p role="status">There are no requests awaiting review.</p>
        )}
        {inbox && cases.length > 0 && (
          <button className="soft-link" onClick={() => tour.open("createSupport")}>
            Open case
          </button>
        )}
        {!inbox && active < 0 && cases.length > 0 && <ResolvedCases cases={cases} />}
      </div>
    </>
  );
}

function ResolvedCases({ cases }: { cases: SupportPreview[] }) {
  const resolved = cases.filter((c) => c.resolution);
  return (
    <section className="paper-surface case-support-card">
      <h2 className="case-support-section-title">Resolved Cases</h2>
      {resolved.length ? (
        resolved.map((record, index) => (
          <details key={index}>
            <summary>{record.title}</summary>
            <CaseReadSection label="Resolution summary" value={record.resolution!} />
          </details>
        ))
      ) : (
        <div className="case-support-empty">No resolved cases yet.</div>
      )}
    </section>
  );
}
function FieldLabelWithHelp({ label, explanation }: { label: string; explanation: string }) {
  return (
    <span className="case-support-field-label">
      <span>{label}</span>
      <ContextualHelp title={label} explanation={explanation} />
    </span>
  );
}

function CaseTextArea({
  label,
  name,
  hint,
  compact = false,
}: {
  label: string;
  name: string;
  hint: string;
  compact?: boolean;
}) {
  return (
    <label className="case-support-field">
      <FieldLabelWithHelp label={label} explanation={hint} />
      <textarea
        name={name}
        required
        minLength={compact ? 5 : 10}
        maxLength={compact ? 2000 : 4000}
        rows={compact ? 4 : 6}
      />
    </label>
  );
}

function CaseRequestSummary({
  involved, title, occurredAt, recipient, description, concern, requestedSupport,
}: Pick<SupportRequest, "involved" | "recipient" | "description" | "concern" | "requestedSupport"> & {
  title: string | null;
  occurredAt: Date | null;
}) {
  return (
    <div className={study.requestSummary}>
      <dl>
        {title && <div><dt>Case title</dt><dd>{title}</dd></div>}
        {occurredAt && <div><dt>Event date and time</dt><dd>{occurredAt.toLocaleString()}</dd></div>}
        {involved && <div><dt>People involved</dt><dd>{involved}</dd></div>}
        <div><dt>Supervisor recipient</dt><dd>{team[recipient].name}</dd></div>
      </dl>
      {description && <CaseReadSection label="What happened" value={description} />}
      <CaseReadSection label="What needs support" value={concern} />
      <CaseReadSection label="Desired outcome" value={requestedSupport} />
    </div>
  );
}

function CaseInput({
  label,
  hint,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
}) {
  return (
    <label className="case-support-field">
      {hint ? <FieldLabelWithHelp label={label} explanation={hint} /> : <span>{label}</span>}
      <input {...props} name={props.name} />
    </label>
  );
}

function CaseSelect({
  label,
  name,
  options,
  defaultValue = "",
}: {
  label: string;
  name: string;
  options: Array<[string, string]>;
  defaultValue?: string;
}) {
  return (
    <label className="case-support-field">
      <span>{label}</span>
      <MaterialSelect
        name={name}
        required
        defaultValue={defaultValue}
        style={{ width: "100%", minHeight: 48 }}
        options={options.map(([value, text]) => ({ value, label: text }))}
      />
    </label>
  );
}

function CaseDocumentationArea({
  label,
  name,
  hint,
  required = false,
  maxLength = 4000,
}: {
  label: string;
  name: string;
  hint: string;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <label className="case-support-field">
      <FieldLabelWithHelp label={label} explanation={hint} />
      <textarea
        name={name}
        required={required}
        minLength={required ? 3 : undefined}
        maxLength={maxLength}
        rows={4}
      />
    </label>
  );
}

function CaseReadSection({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ marginBottom: 6, fontWeight: 650 }}>{label}</div>
      <div style={{ lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{value}</div>
    </div>
  );
}

function SupportWorkspace({
  requests,
  resolved,
  record,
  change,
}: {
  requests: SupportRequest[];
  resolved: React.ReactNode;
  record: SupportPreview;
  change: (next: SupportPreview) => void;
}) {
  const [revision, refresh] = useState(0);
  function commit(changes: Partial<SupportPreview>) {
    change({ ...record, ...changes });
    refresh(revision + 1);
  }
  return (
    <CaseSupportWorkspaceCarousel key={revision} initialCard={0}>
      <section className="paper-surface case-support-card">
        <h2 className="case-support-section-title">Case Overview</h2>
        <h3 className="case-support-case-title">{record.title}</h3>
        <CaseReadSection label="Support concern" value={record.concern} />
        <CaseReadSection label="Desired outcome" value={record.outcome} />
        {!record.updates.length ? (
          <p>No updates yet.</p>
        ) : (
          <details open>
            <summary>Case Activity</summary>
            {record.updates.map((update, i) => (
              <section key={i}>
                <p>
                  {team.Supervisor.name} · {new Date(update.when).toLocaleString()} ·{" "}
                  {update.source} {update.minutes && " · " + update.minutes + " min"}
                </p>
                <CaseReadSection label="What occurred?" value={update.what} />
                <CaseReadSection label="Support provided" value={update.support} />
                <CaseReadSection label="Outcome observed" value={update.result} />
              </section>
            ))}
          </details>
        )}
      </section>
      <form
        className="paper-surface case-support-card"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const get = (name: string) => String(data.get(name) ?? "");
          commit({
            updates: [
              ...record.updates,
              {
                what: get("whatOccurred"),
                support: get("supportProvided"),
                result: get("observableOutcome"),
                source: get("requestSource"),
                when: get("occurredAt"),
                minutes: get("durationMinutes"),
              },
            ],
          });
        }}
      >
        <h2 className="case-support-section-title">Add Update</h2>

        <div className="case-support-form-grid">
          <CaseInput
            label="Date and time"
            name="occurredAt"
            type="datetime-local"
            defaultValue={"2026-05-14T18:30"}
            required
          />
          <CaseSelect
            label={"Source"}
            name="requestSource"
            options={[
              ["", "Select one"],
              ["Provider", "Provider"],
              ["Classroom staff", "Classroom staff"],
              ["School administration", "School administration"],
              ["Agency supervisor", "Agency supervisor"],
            ]}
          />
          <CaseInput
            label="Approximate duration (minutes)"
            name="durationMinutes"
            type="number"
            min={1}
            max={720}
            placeholder="Optional"
          />
        </div>

        <CaseDocumentationArea
          label="What occurred?"
          name="whatOccurred"
          hint="Describe the sequence you directly observed."
          required
        />
        <CaseDocumentationArea
          label="Support provided"
          name="supportProvided"
          hint="Describe what you did without interpreting intent."
          required
        />
        <CaseDocumentationArea
          label="Outcome observed"
          name="observableOutcome"
          hint="Record what changed, remained the same, or was not observed."
          required
        />

        <div className="case-support-form-actions">
          <button type="button" className="material-control" onClick={() => refresh(revision + 1)}>
            Cancel
          </button>
          <button type="submit" className="material-control action-positive">
            Save Update
          </button>
        </div>
      </form>
      <section className="paper-surface case-support-card">
        <h2 className="case-support-section-title">Provider requests</h2>
        {requests.map((r) => (
          <div key={r.sender}>
            <strong>{team[r.sender].name}</strong>
            <CaseRequestSummary {...r} occurredAt={new Date(r.occurredAt)} />
          </div>
        ))}
      </section>
      <section className="paper-surface case-support-card">
        <div className="case-support-title-with-help">
          <h2 className="case-support-section-title">Resolve Case</h2>
          <ContextualHelp
            title="About resolution confidence"
            explanation="This records the supervisor’s certainty at closure. It does not score the client or evaluate the provider."
          />
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            commit({
              resolution: String(new FormData(event.currentTarget).get("resolutionSummary")),
            });
          }}
          className="case-support-resolution-form"
        >
          <ResolutionConfidenceControl />
          <CaseTextArea
            label="Resolution summary"
            name="resolutionSummary"
            hint="Summarize the outcome and any remaining follow-up."
            compact
          />
          <div className="case-support-primary-action">
            <button type="submit" className="material-control action-secondary">
              Mark Case Resolved
            </button>
          </div>
        </form>
      </section>
      {resolved}
    </CaseSupportWorkspaceCarousel>
  );
}
