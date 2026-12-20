"use client";

// Presentation shared by authenticated progress forms and prepared examples.
// Save, edit, and navigation are owned by the enclosing workflow.
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import targetStyles from "@/app/portal/notes/add/TargetWorkflow.module.css";

const fieldInputStyle = { border: "none", boxSizing: "border-box" as const };
type SaveStatus = "idle" | "saving" | "saved" | "error";

export function ProgressTargets<
  T extends { goalId: string; target: string; observation?: string },
>({
  educatorTargets,
  progressEmptyText,
  educatorTargetCompleted,
  openEducatorTarget,
  targetResponseSummary,
  onContinue,
  highlightTarget,
  highlightContinue,
}: {
  educatorTargets: T[];
  progressEmptyText: string;
  educatorTargetCompleted: (item: T) => boolean;
  openEducatorTarget: (index: number) => void;
  targetResponseSummary: (item: T) => string;
  onContinue: () => void;
  highlightTarget?: boolean;
  highlightContinue?: boolean;
}) {
  const hasAnyCompletedEducatorTarget = educatorTargets.some(educatorTargetCompleted);
  return (
    <>
      <div style={{ textAlign: "center", fontSize: 24, fontWeight: 650 }}>Targets</div>
      <div style={{ display: "grid", gap: 10, maxWidth: 520, width: "100%", margin: "0 auto" }}>
        {educatorTargets.length === 0 ? (
          <div style={{ textAlign: "center", opacity: 0.66 }}>{progressEmptyText}</div>
        ) : null}
        {educatorTargets.map((item, index) => (
          <button
            key={item.goalId}
            type="button"
            className="target-list-control"
            data-cue={highlightTarget || undefined}
            onClick={() => openEducatorTarget(index)}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              minHeight: 44,
              border: "1px solid rgb(35 45 55 / 14%)",
              borderRadius: 12,
              background: "var(--surface)",
              boxShadow: "none",
              padding: "10px 14px",
              textAlign: "center",
              cursor: "pointer",
              color: "var(--foreground)",
              position: "relative",
            }}
          >
            <span className="target-state-indicator">
              {educatorTargetCompleted(item) ? "✓" : ""}
            </span>
            <span style={{ display: "grid", gap: 3, minWidth: 0, padding: "0 30px" }}>
              <span style={{ fontWeight: 600 }}>{item.target}</span>
              {educatorTargetCompleted(item) ? (
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 450,
                    opacity: 0.64,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {[targetResponseSummary(item), item.observation?.trim()]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              ) : null}
            </span>
          </button>
        ))}
      </div>
      {hasAnyCompletedEducatorTarget ? (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          <Button
            type="button"
            className="material-control action-positive"
            onClick={onContinue}
            data-cue={highlightContinue || undefined}
          >
            Continue to Session Note
          </Button>
        </div>
      ) : null}
    </>
  );
}

export function ProgressResponse({
  currentTarget,
  currentResponse,
  prompt,
  currentValue,
  startEditEducatorTarget,
  updateEducatorTargetResponse,
  saveEducatorTargetResponse,
  saveStatus,
  highlight,
}: {
  currentTarget: { target: string; goal: string };
  currentResponse: { options?: { label: string; value: string }[]; placeholder?: string };
  prompt: ReactNode;
  currentValue: string;
  startEditEducatorTarget: () => void;
  updateEducatorTargetResponse: (value: string) => void;
  saveEducatorTargetResponse: () => void;
  saveStatus: SaveStatus;
  highlight?: boolean;
}) {
  return (
    <>
      <div style={{ display: "grid", gap: 8, textAlign: "center" }}>
        <div style={{ fontSize: 17, opacity: 0.72 }}>Target:</div>
        <div style={{ fontSize: 24, fontWeight: 650 }}>{currentTarget.target}</div>
        <div style={{ fontSize: 15, opacity: 0.62 }}>{currentTarget.goal}</div>
        <button
          type="button"
          onClick={startEditEducatorTarget}
          className="target-edit-details-link"
          style={{
            justifySelf: "center",
            border: "none",
            background: "transparent",
            padding: "2px 4px",
            font: "inherit",
            fontSize: 13,
            cursor: "pointer",
          }}
        >
          Edit target details
        </button>
        <div
          style={{
            display: "inline-flex",
            justifyContent: "center",
            alignItems: "center",
            fontSize: 17,
            color: "var(--performance-prompt-text, rgb(0 0 0 / 74%))",
          }}
        >
          {prompt}
        </div>
      </div>

      {currentResponse.options ? (
        <div style={{ display: "grid", gap: 10, maxWidth: 520, width: "100%", margin: "0 auto" }}>
          {currentResponse.options.map((option) => {
            const selected = currentValue === option.value;
            return (
              <Button
                key={option.value}
                type="button"
                variant="ghost"
                className={`target-option-control clinical-selection-control ${targetStyles.centeredChoice}`}
                aria-pressed={selected}
                onClick={() => updateEducatorTargetResponse(option.value)}
                style={{
                  justifyContent: "flex-start",
                  minHeight: 42,
                  padding: "9px 14px",
                  borderRadius: 12,
                  background: selected ? "rgb(0 0 0 / 9%)" : "var(--glass-strong)",
                  boxShadow: selected ? "var(--inset-paper)" : "var(--shadow-soft)",
                }}
              >
                <span style={{ display: "grid", gap: 2, width: "100%" }}>
                  <span>{option.label}</span>
                </span>
              </Button>
            );
          })}
        </div>
      ) : (
        <Input
          type="number"
          min={0}
          value={currentValue}
          onChange={(event) => updateEducatorTargetResponse(event.target.value)}
          placeholder={currentResponse.placeholder}
          style={{
            width: 180,
            justifySelf: "center",
            minHeight: 44,
            padding: "10px 12px",
            ...fieldInputStyle,
          }}
        />
      )}

      <div
        style={{
          display: "grid",
          justifyItems: "center",
          gap: 8,
        }}
      >
        <Button
          type="button"
          className="material-control action-positive"
          onClick={saveEducatorTargetResponse}
          data-cue={highlight || undefined}
          disabled={saveStatus === "saving"}
        >
          Continue
        </Button>
        <span style={{ fontSize: 13, opacity: 0.62 }}>Next: add an observation</span>
      </div>
    </>
  );
}

export function ProgressObservation({
  currentTarget,
  summary,
  returnToEducatorTargetList,
  updateEducatorTargetObservation,
  saveEducatorTargetObservation,
  onChangeMeasurement,
  deleteSelectedEducatorTarget,
  saveStatus,
  highlight,
}: {
  currentTarget: { target: string; observation?: string };
  summary: string;
  returnToEducatorTargetList: () => void;
  updateEducatorTargetObservation?: (value: string) => void;
  saveEducatorTargetObservation: () => void;
  onChangeMeasurement: () => void;
  deleteSelectedEducatorTarget: () => void;
  saveStatus: SaveStatus;
  highlight?: boolean;
}) {
  return (
    <>
      <button
        type="button"
        onClick={returnToEducatorTargetList}
        style={{
          justifySelf: "start",
          border: "none",
          background: "transparent",
          color: "inherit",
          padding: "4px 2px",
          font: "inherit",
          fontSize: 14,
          fontWeight: 560,
          opacity: 0.7,
          cursor: "pointer",
        }}
      >
        ← Targets
      </button>
      <div style={{ display: "grid", gap: 7, textAlign: "center" }}>
        <div style={{ fontSize: 17, opacity: 0.66 }}>{currentTarget.target}</div>
        <div style={{ fontSize: 21, fontWeight: 650 }}>{summary}</div>
        <div style={{ fontSize: 24, fontWeight: 650, marginTop: 8 }}>Observation</div>
        <div style={{ fontSize: 15, opacity: 0.68 }}>
          What happened around or after this target?
        </div>
      </div>

      <Textarea
        autoFocus={!!updateEducatorTargetObservation}
        readOnly={!updateEducatorTargetObservation}
        aria-label="Observation"
        value={currentTarget.observation ?? ""}
        onChange={(event) => updateEducatorTargetObservation?.(event.target.value)}
        placeholder="Example: After the transition support, the client became engaged and used expressive language."
        style={{
          minHeight: 126,
          padding: "12px 14px",
          resize: "none",
          ...fieldInputStyle,
        }}
      />

      <div
        style={{
          display: "grid",
          justifyItems: "center",
          gap: 8,
        }}
      >
        <Button
          type="button"
          className="material-control action-positive"
          onClick={saveEducatorTargetObservation}
          data-cue={highlight || undefined}
          disabled={saveStatus === "saving"}
        >
          {saveStatus === "saving" ? "Saving..." : "Save Target"}
        </Button>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            onClick={onChangeMeasurement}
            style={{
              border: "none",
              background: "transparent",
              color: "inherit",
              padding: 4,
              font: "inherit",
              fontSize: 13,
              opacity: 0.68,
              cursor: "pointer",
            }}
          >
            Change measurement
          </button>
          <button
            type="button"
            onClick={deleteSelectedEducatorTarget}
            disabled={saveStatus === "saving"}
            style={{
              border: "none",
              background: "transparent",
              color: "var(--remove-target-text, rgb(110 35 35 / 78%))",
              padding: 4,
              font: "inherit",
              fontSize: 13,
              cursor: saveStatus === "saving" ? "default" : "pointer",
              opacity: saveStatus === "saving" ? 0.45 : 1,
            }}
          >
            Remove target
          </button>
        </div>
      </div>
      {saveStatus === "error" ? (
        <div style={{ textAlign: "center", opacity: 0.72 }}>
          The target could not be saved. Please try again.
        </div>
      ) : null}
    </>
  );
}

export function ProgressReflection({
  note,
  setNote,
  onBack,
  saveStatus,
  highlight,
}: {
  note: string;
  setNote?: (value: string) => void;
  onBack: () => void;
  saveStatus: SaveStatus;
  highlight?: boolean;
}) {
  return (
    <>
      <div style={{ display: "grid", gap: 8, textAlign: "center" }}>
        <div style={{ fontSize: 24, fontWeight: 650 }}>Session Note (Optional)</div>
        <div style={{ fontSize: 17, opacity: 0.74 }}>
          Anything from today&apos;s session that would help another provider understand the client?
        </div>
      </div>
      <Textarea
        value={note}
        aria-label="Session Note"
        readOnly={!setNote}
        onChange={(event) => setNote?.(event.target.value)}
        placeholder="Include reinforcers, motivation, engagement, mood, behavior changes, strategies that helped, or anything the care team should know."
        style={{
          minHeight: 122,
          padding: "12px 14px",
          resize: "none",
          ...fieldInputStyle,
        }}
      />
      <div style={{ display: "flex", justifyContent: "center", gap: 14 }}>
        <Button type="button" variant="ghost" className="action-secondary" onClick={onBack}>
          ← Back
        </Button>
        <Button
          type="submit"
          data-cue={highlight || undefined}
          className="material-control action-positive"
          disabled={saveStatus === "saving"}
        >
          {saveStatus === "saving" ? "Saving..." : "Save Session Note"}
        </Button>
      </div>
      {saveStatus === "error" ? (
        <div style={{ textAlign: "center", opacity: 0.72 }}>
          Complete at least one target before submitting.
        </div>
      ) : null}
    </>
  );
}
