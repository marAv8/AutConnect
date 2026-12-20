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
import { useRef, useState, type FormEvent } from "react";
import styles from "@/app/portal/case-support/request/[clientId]/CaseSupportRequestCarousel.module.css";

type RequestErrors = Partial<
  Record<"title" | "occurredAt" | "recipientSupervisorId" | "concern" | "requestedSupport", string>
>;

// Adapt the request cards to a fictional assignment. Never bind a server action.
export function RequestStudy({ tour }: { tour: Tour }) {
  const supervisors = [{ id: "Supervisor", name: team.Supervisor.name }];
  const formRef = useRef<HTMLFormElement>(null);
  const [activeCard, setActiveCard] = useState(0);
  const [errors, setErrors] = useState<RequestErrors>({});

  const [again, setAgain] = useState<SupportRequest>();
  const request = tour.support.mine;
  if (request && request !== again) {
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
          <h2 className="case-support-section-title">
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
            Sent to {team.Supervisor.name} · {new Date(now).toLocaleString()}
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

  function validateDetails() {
    const nextErrors: RequestErrors = {};
    const title = fieldValue("title").trim();
    const occurredAt = fieldValue("occurredAt");
    const recipientSupervisorId = fieldValue("recipientSupervisorId");

    if (title.length < 3 || title.length > 120) {
      nextErrors.title = "Enter a case title between 3 and 120 characters.";
    }
    if (!occurredAt || Number.isNaN(new Date(occurredAt).getTime())) {
      nextErrors.occurredAt = "Enter the date and time the situation occurred.";
    }
    if (!recipientSupervisorId) {
      nextErrors.recipientSupervisorId = "Choose the supervisor who should receive this request.";
    }

    setErrors((current) => ({
      ...current,
      title: nextErrors.title,
      occurredAt: nextErrors.occurredAt,
      recipientSupervisorId: nextErrors.recipientSupervisorId,
    }));
    return Object.keys(nextErrors).length === 0;
  }

  function validateSupport() {
    const nextErrors: RequestErrors = {};
    const concern = fieldValue("concern").trim();
    const requestedSupport = fieldValue("requestedSupport").trim();

    if (concern.length < 10 || concern.length > 2000) {
      nextErrors.concern = "Describe what needs support in 10 to 2,000 characters.";
    }
    if (requestedSupport.length < 5 || requestedSupport.length > 1500) {
      nextErrors.requestedSupport = "Describe the desired outcome in 5 to 1,500 characters.";
    }

    setErrors((current) => ({
      ...current,
      concern: nextErrors.concern,
      requestedSupport: nextErrors.requestedSupport,
    }));
    return Object.keys(nextErrors).length === 0;
  }

  function showSupportCard() {
    if (validateDetails()) {
      setActiveCard(1);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const detailsValid = validateDetails();
    if (!detailsValid) {
      event.preventDefault();
      setActiveCard(0);
      return;
    }
    if (!validateSupport()) {
      event.preventDefault();
      setActiveCard(1);
      return;
    }
    if (hasGoal(tour.role))
      tour.support.send(tour.role, {
        title: fieldValue("title").trim(),
        occurredAt: fieldValue("occurredAt"),
        involved: fieldValue("involved").trim(),
        concern: fieldValue("concern").trim(),
        requestedSupport: fieldValue("requestedSupport").trim(),
      });
  }

  return (
    <form ref={formRef} className={styles.form} noValidate onSubmit={handleSubmit}>
      <h1>Case Support</h1>

      <nav className={styles.navigation} aria-label="Case Support request">
        <ChevronControl
          direction="left"
          treatment="carousel"
          onClick={() => setActiveCard(0)}
          disabled={activeCard === 0}
          aria-label="Previous request card"
        />
        <span aria-live="polite">{activeCard + 1} of 2</span>
        <ChevronControl
          direction="right"
          treatment="carousel"
          onClick={showSupportCard}
          disabled={activeCard === 1}
          aria-label="Next request card"
        />
      </nav>

      <div className={styles.cards}>
        <section
          className={`paper-surface case-support-card ${styles.card}`}
          hidden={activeCard !== 0}
          aria-hidden={activeCard !== 0}
        >
          <h2 className="case-support-section-title">Request details</h2>

          <label className="case-support-field">
            <span>Case title</span>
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
          </label>

          <label className="case-support-field">
            <span>Date and time of event</span>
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
          </label>

          <label className="case-support-field">
            <span>People involved (optional)</span>
            <input name="involved" maxLength={200} placeholder="Use fictional roles or initials" />
          </label>
          {supervisors.length === 1 ? (
            <div className="case-support-field">
              <span>Supervisor recipient</span>
              <p className="case-support-request-copy">{supervisors[0].name}</p>
              <input type="hidden" name="recipientSupervisorId" value={supervisors[0].id} />
            </div>
          ) : (
            <div className="case-support-field">
              <label htmlFor="recipientSupervisorId" className={styles.fieldLabel}>
                Supervisor recipient
              </label>
              <MaterialSelect
                id="recipientSupervisorId"
                name="recipientSupervisorId"
                placeholder="Choose a supervisor"
                required
                options={supervisors.map((supervisor) => ({
                  value: supervisor.id,
                  label: supervisor.name,
                }))}
              />
              {errors.recipientSupervisorId ? (
                <small className={styles.error}>{errors.recipientSupervisorId}</small>
              ) : null}
            </div>
          )}
        </section>

        <section
          className={`paper-surface case-support-card ${styles.card}`}
          hidden={activeCard !== 1}
          aria-hidden={activeCard !== 1}
        >
          <h2 className="case-support-section-title">Support needed</h2>

          <label className="case-support-field">
            <span>What needs support?</span>
            <textarea
              name="concern"
              placeholder="Describe what happened and where support is needed."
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

          <div className="case-support-primary-action">
            <button type="submit" className="material-control action-positive">
              Send Request
            </button>
          </div>
        </section>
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
  involved,
  title,
  occurredAt,
  concern,
  requestedSupport,
}: {
  involved: string;
  title: string | null;
  occurredAt: Date | null;
  concern: string;
  requestedSupport: string;
}) {
  return (
    <div className="case-support-request-summary">
      {title ? (
        <div>
          <strong>Case title</strong>
          <p>{title}</p>
        </div>
      ) : null}
      {involved && (
        <div>
          <strong>People involved</strong>
          <p>{involved}</p>
        </div>
      )}
      {occurredAt ? (
        <div>
          <strong>Event date and time</strong>
          <p>{occurredAt.toLocaleString()}</p>
        </div>
      ) : null}
      <div>
        <strong>What needs support</strong>
        <p>{concern}</p>
      </div>
      <div>
        <strong>Desired outcome</strong>
        <p>{requestedSupport}</p>
      </div>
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
