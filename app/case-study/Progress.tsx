// Same card components and target editor markup as EntryForm, with local-only actions.
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChevronControl } from "@/components/ui/ChevronControl";
import { ContextualHelp } from "@/components/ContextualHelp";
import { useGuardedSwipe } from "@/components/useGuardedSwipe";
import { getClinicalHelpContent } from "@/app/libs/clinicalHelp";
import {
  getProfessionTemplate,
  CUSTOM_OBSERVABLE_SKILL_TARGET,
} from "@/app/libs/professionTemplates";
import { TargetSelect } from "@/app/portal/notes/add/TargetSelect";
import { defaultTargetDraftForRole } from "@/app/portal/notes/add/entryFormDraftModel";
import {
  educatorDefaultProfileForTarget,
  isEducatorMeasurementProfile,
} from "@/app/portal/notes/add/entryFormClinicalModel";
import {
  ProgressTargets,
  ProgressResponse,
  ProgressObservation,
  ProgressReflection,
} from "@/app/case-study/_shared/app/portal/notes/add/ProgressCards";
import targetStyles from "@/app/portal/notes/add/TargetWorkflow.module.css";
import {
  behaviorTherapistMeasurementProfiles,
  behaviorTherapistResponseProfiles,
  educatorMeasurementProfiles,
  educatorResponseProfiles,
  otMeasurementProfiles,
  otResponseProfiles,
  speechMeasurementProfiles,
  speechResponseProfiles,
  type EducatorMeasurementProfile,
} from "@/app/portal/notes/add/entryFormConfig";
import { team, type Clinician, badgeCode } from "./case";
import { sampleTarget, type Target } from "./drafts";
import type { Tour } from "./useTour";

export function Progress({ tour, role }: { tour: Tour; role: Clinician }) {
  const { scene, drafts, setDrafts, cue, open } = tour;
  const isEducatorAddTargetMode = scene.screen === "addTarget";
  const clientName = badgeCode;
  const providerName = team[role].name;
  const todayLabel = "5/14/2026";
  const fieldInputStyle = { border: "none", boxSizing: "border-box" as const };
  const noteCardMaxWidth = "100%";
  const noteCardHeight = "auto";
  const availableEducatorTargets = getProfessionTemplate(role)?.targets ?? [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [saveStatus, setSaveStatus] = useState<"idle" | "error" | "saving">("idle");
  const [targetSaveError, setTargetSaveError] = useState("");
  const [isEditingEducatorTarget, setIsEditingEducatorTarget] = useState(false);
  const isOccupationalTherapist = role === "OccupationalTherapist";
  const isSpeechPathologist = role === "SpeechPathologist";
  const isBehaviorTherapist = role === "BehaviorTherapist";
  const progressTitle = isSpeechPathologist
    ? "Speech Progress"
    : isOccupationalTherapist
      ? "Therapy Progress"
      : isBehaviorTherapist
        ? "Session Progress"
        : "Classroom Progress";
  const progressEmptyText = "Add a target before recording progress.";
  const targetSelectTitle = "Target";
  const targetGoalPlaceholder = isOccupationalTherapist
    ? "Button jacket independently."
    : isSpeechPathologist
      ? "Uses 3-word requests independently."
      : isBehaviorTherapist
        ? "Requests preferred items independently."
        : "Remain seated during independent work for 10 minutes.";
  const activeResponseProfiles = isBehaviorTherapist
    ? behaviorTherapistResponseProfiles
    : isSpeechPathologist
      ? speechResponseProfiles
      : isOccupationalTherapist
        ? otResponseProfiles
        : educatorResponseProfiles;
  const activeMeasurementProfiles = isBehaviorTherapist
    ? behaviorTherapistMeasurementProfiles
    : isSpeechPathologist
      ? speechMeasurementProfiles
      : isOccupationalTherapist
        ? otMeasurementProfiles
        : educatorMeasurementProfiles;
  const defaultMeasurementProfile = activeMeasurementProfiles[0]?.value ?? "Participation";
  const measurementProfileLabel = (profile: { label: string }) => profile.label;
  const renderMeasurementHelpLabel = (profile: {
    value: EducatorMeasurementProfile;
    label: string;
  }) => {
    const label = measurementProfileLabel(profile);
    const helpContent = getClinicalHelpContent(profile.value);

    if (!helpContent) {
      return label;
    }

    return <ContextualHelp {...helpContent} label={label} />;
  };
  const renderCurrentResponsePrompt = (profile: EducatorMeasurementProfile, label: string) => {
    const helpContent = getClinicalHelpContent(profile);

    if (!helpContent) {
      return label;
    }

    return <ContextualHelp {...helpContent} label={label} />;
  };
  const normalizeMeasurementProfileForRole = (
    profile: string | null | undefined,
    target = "",
  ): EducatorMeasurementProfile => {
    const knownProfile = isEducatorMeasurementProfile(profile)
      ? profile
      : educatorDefaultProfileForTarget(target);

    if (knownProfile === "SupportLevel") {
      if (isBehaviorTherapist) return "PromptLevel";
      if (isSpeechPathologist) return "CueingLevel";
      if (isOccupationalTherapist) return "AssistanceLevel";
      return activeMeasurementProfileValues.has("Independence")
        ? "Independence"
        : defaultMeasurementProfile;
    }

    return activeMeasurementProfileValues.has(knownProfile)
      ? knownProfile
      : defaultMeasurementProfile;
  };
  const targetSwipe = useGuardedSwipe({
    onSwipeLeft: () => setActiveIndex((current) => Math.min(2, current + 1)),
    onSwipeRight: () => setActiveIndex((current) => Math.max(0, current - 1)),
    canSwipeLeft: activeIndex < 2,
    canSwipeRight: activeIndex > 0,
    disabled: !isEducatorAddTargetMode,
  });

  const activeMeasurementProfileValues = new Set(activeMeasurementProfiles.map((p) => p.value));
  const [targetDraft, setTargetDraft] = useState(() =>
    defaultTargetDraftForRole(role, defaultMeasurementProfile),
  );
  const [targetEditDraft, setTargetEditDraft] = useState(targetDraft);
  const reference = sampleTarget(role, true);
  const sample = sampleTarget(role, scene.saved && !drafts.extra);
  if (scene.selected) {
    sample.value = reference.value;
    sample.complete = true;
  }
  if (scene.observed) sample.observation = reference.observation;
  const educatorTargets = drafts.targets ?? [sample];
  const index = drafts.index ?? 0;
  const currentTarget = educatorTargets[index];
  const note = drafts.note ?? (scene.reflected ? team[role].note : "");
  const setNote = (note: string) => setDrafts((old) => ({ ...old, note }));
  const returnToEducatorTargetList = () => open("targets");
  const patch = (change: Partial<Target>) =>
    setDrafts((old) => ({
      ...old,
      targets: educatorTargets.map((item, i) => (i === index ? { ...item, ...change } : item)),
    }));
  function submitEducatorTarget(event: FormEvent) {
    event.preventDefault();
    if (activeIndex !== 2) return;
    const target = (
      targetDraft.target === CUSTOM_OBSERVABLE_SKILL_TARGET
        ? targetDraft.customTarget
        : targetDraft.target
    ).trim();
    if (!target || !targetDraft.goal.trim()) {
      setActiveIndex(!target ? 0 : 1);
      return setSaveStatus("error");
    }
    if (educatorTargets.some((t) => t.target.toLowerCase() === target.toLowerCase())) {
      setTargetSaveError("This target already exists.");
      return setSaveStatus("error");
    }
    const added = {
      ...targetDraft,
      target,
      goalId: target,
      value: "",
      observation: "",
      complete: false,
    };
    setDrafts({ ...drafts, targets: [...educatorTargets, added] });
    returnToEducatorTargetList();
  }
  function startEditEducatorTarget() {
    const matched = availableEducatorTargets.find(
      (t) => t.value.toLowerCase() === currentTarget.target.toLowerCase(),
    );
    setTargetEditDraft({
      target: matched?.value ?? CUSTOM_OBSERVABLE_SKILL_TARGET,
      customTarget: matched ? "" : currentTarget.target,
      goal: currentTarget.goal,
      measurementProfile: currentTarget.measurementProfile,
    });
    setSaveStatus("idle");
    setIsEditingEducatorTarget(true);
  }
  function saveEducatorTargetDetails() {
    const { customTarget, target, measurementProfile, goal } = targetEditDraft;
    const label = (target === CUSTOM_OBSERVABLE_SKILL_TARGET ? customTarget : target).trim();
    if (!label || !goal.trim()) return setSaveStatus("error");
    patch({
      target: label,
      goal: goal.trim(),
      measurementProfile,
      ...(measurementProfile !== currentTarget.measurementProfile && {
        complete: false,
        value: "",
      }),
    });
    setSaveStatus("idle");
    setIsEditingEducatorTarget(false);
  }
  function deleteSelectedEducatorTarget() {
    if (
      !window.confirm(
        "Remove this target from the active list?\n\nHistorical data already recorded for this target will be preserved.",
      )
    )
      return;
    setDrafts({ ...drafts, index: 0, targets: educatorTargets.filter((_, i) => i !== index) });
    returnToEducatorTargetList();
  }
  const targetResponseSummary = (item: Target) =>
    activeResponseProfiles[item.measurementProfile].options?.find((o) => o.value === item.value)
      ?.label ?? item.value;
  const currentProfile = currentTarget?.measurementProfile ?? defaultMeasurementProfile;
  const currentResponse = activeResponseProfiles[currentProfile];
  const currentResponsePrompt =
    isSpeechPathologist || isBehaviorTherapist ? "Today's Performance" : currentResponse.prompt;
  const currentValue = currentTarget?.value ?? "";
  const updateEducatorTargetResponse = (value: string) => {
    setSaveStatus("idle");
    patch({ value, complete: Boolean(value.trim()) });
  };
  function saveEducatorTargetResponse() {
    if (!currentValue.trim()) return setSaveStatus("error");
    patch({ value: currentValue, complete: true });
    open("observation");
  }
  const updateEducatorTargetObservation = (observation: string) => patch({ observation });
  function saveEducatorTargetObservation() {
    setDrafts({ ...drafts, targets: educatorTargets, savedTargets: educatorTargets });
    open("targets", role, { saved: true });
  }
  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (scene.screen !== "reflection") return;
    setDrafts({ ...drafts, savedNote: note, note, savedTargets: educatorTargets });
    open("orbit", role, { saved: true, reflected: true });
  };
  if (isEducatorAddTargetMode) {
    const targetCardCount = 3;
    const target =
      targetDraft.target === CUSTOM_OBSERVABLE_SKILL_TARGET
        ? targetDraft.customTarget.trim()
        : targetDraft.target;
    const targetReminder = target || "Selected target";

    return (
      <form
        className={`add-note-form add-target-form ${targetStyles.addTarget}`}
        onSubmit={submitEducatorTarget}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div
          className="add-note-header-text"
          style={{
            marginBottom: 14,
            opacity: 0.7,
          }}
        >
          <div>{clientName}</div>
          <div>{providerName} — Add Target</div>
          <div>{todayLabel}</div>
        </div>

        <div
          className="paper-surface add-target-card"
          style={{
            padding: "18px 22px 20px",
            maxWidth: noteCardMaxWidth,
            margin: "0 auto",
            height: noteCardHeight,
            boxSizing: "border-box",
            touchAction: "pan-y",
            transform: `translateX(${targetSwipe.dragOffset}px)`,
            transition: targetSwipe.dragOffset === 0 ? "transform 160ms ease-out" : "none",
          }}
          {...targetSwipe.swipeHandlers}
        >
          <div
            className="add-target-navigation"
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 28,
              marginBottom: 12,
            }}
          >
            <ChevronControl
              direction="left"
              onClick={() => setActiveIndex((current) => Math.max(0, current - 1))}
              disabled={activeIndex === 0}
              aria-label="Previous target"
            />
            <div style={{ display: "grid", justifyItems: "center", gap: 6, minWidth: 76 }}>
              <div style={{ fontWeight: 600 }}>
                {activeIndex + 1} of {targetCardCount}
              </div>
            </div>
            <ChevronControl
              direction="right"
              onClick={() =>
                setActiveIndex((current) => Math.min(targetCardCount - 1, current + 1))
              }
              disabled={activeIndex === targetCardCount - 1}
              aria-label="Next target"
            />
          </div>

          <div
            className="add-target-card-content"
            style={{
              display: "grid",
              alignContent: "center",
              gap: 18,
              height: "calc(100% - 58px)",
              padding: "8px 18px 0",
              boxSizing: "border-box",
            }}
          >
            {activeIndex === 0 ? (
              <>
                <div
                  className="add-target-card-title"
                  style={{ textAlign: "center", fontSize: 24, fontWeight: 650 }}
                >
                  {targetSelectTitle}
                </div>
                <TargetSelect
                  ariaLabel={targetSelectTitle}
                  value={targetDraft.target}
                  onValueChange={(value) =>
                    setTargetDraft((current) => {
                      const selected = availableEducatorTargets.find(
                        (option) => option.value === value,
                      );
                      return {
                        ...current,
                        target: value,
                        measurementProfile: normalizeMeasurementProfileForRole(
                          selected?.recommendedMeasurementProfile ??
                            educatorDefaultProfileForTarget(value),
                          value,
                        ),
                      };
                    })
                  }
                  options={availableEducatorTargets.map((option) => ({
                    value: option.value,
                    label: option.label,
                    group: option.group,
                  }))}
                  style={{
                    width: "100%",
                    minHeight: 44,
                  }}
                />
                {targetDraft.target === CUSTOM_OBSERVABLE_SKILL_TARGET ? (
                  <Input
                    value={targetDraft.customTarget}
                    onChange={(event) =>
                      setTargetDraft((current) => ({
                        ...current,
                        customTarget: event.target.value,
                      }))
                    }
                    placeholder="Target name"
                    style={{ minHeight: 44, padding: "10px 12px", ...fieldInputStyle }}
                  />
                ) : null}
              </>
            ) : null}

            {activeIndex === 1 ? (
              <>
                <div style={{ textAlign: "center", fontSize: 24, fontWeight: 650 }}>Goal</div>
                <div
                  style={{
                    textAlign: "center",
                    fontSize: 16,
                    fontWeight: 600,
                    opacity: 0.72,
                  }}
                >
                  {targetReminder}
                </div>
                <Textarea
                  value={targetDraft.goal}
                  onChange={(event) =>
                    setTargetDraft((current) => ({
                      ...current,
                      goal: event.target.value,
                    }))
                  }
                  placeholder={targetGoalPlaceholder}
                  style={{
                    minHeight: 122,
                    padding: "12px 14px",
                    resize: "none",
                    ...fieldInputStyle,
                  }}
                />
              </>
            ) : null}

            {activeIndex === 2 ? (
              <>
                <div
                  className="add-target-card-title"
                  style={{ textAlign: "center", fontSize: 24, fontWeight: 650 }}
                >
                  How will this be measured?
                </div>
                <div
                  className="add-target-measurement-options"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "center",
                    gap: 10,
                  }}
                >
                  {activeMeasurementProfiles.map((profile) => {
                    const selected = targetDraft.measurementProfile === profile.value;

                    return (
                      <Button
                        key={profile.value}
                        type="button"
                        variant="ghost"
                        className={`target-option-control clinical-selection-control ${targetStyles.centeredChoice}`}
                        aria-pressed={selected}
                        onClick={() =>
                          setTargetDraft((current) => ({
                            ...current,
                            measurementProfile: profile.value,
                          }))
                        }
                        style={{
                          minHeight: 40,
                          padding: "9px 14px",
                          borderRadius: 12,
                          background: selected ? "rgb(0 0 0 / 9%)" : "var(--glass-strong)",
                          boxShadow: selected ? "var(--inset-paper)" : "var(--shadow-soft)",
                        }}
                      >
                        {renderMeasurementHelpLabel(profile)}
                      </Button>
                    );
                  })}
                </div>
              </>
            ) : null}
          </div>
        </div>

        <div
          className="add-target-actions"
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 14,
            minHeight: 44,
          }}
        >
          {activeIndex < targetCardCount - 1 ? (
            <Button
              key="continue-target"
              type="button"
              className="material-control action-positive"
              onClick={() =>
                setActiveIndex((current) => Math.min(targetCardCount - 1, current + 1))
              }
            >
              Continue
            </Button>
          ) : (
            <Button
              key="save-target"
              type="submit"
              className="material-control action-positive"
              disabled={saveStatus === "saving" || !target.trim() || !targetDraft.goal.trim()}
            >
              {saveStatus === "saving" ? "Saving..." : "Save Target"}
            </Button>
          )}
          {saveStatus === "error" ? (
            <span style={{ opacity: 0.72 }}>
              {targetSaveError || "Complete each card before saving."}
            </span>
          ) : null}
        </div>
      </form>
    );
  }
  return (
    <form
      className="add-note-form"
      onSubmit={handleFormSubmit}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      <div
        className="add-note-header-text"
        style={{
          marginBottom: 14,
          opacity: 0.7,
        }}
      >
        <div>{clientName}</div>
        <div>
          {providerName} — {progressTitle}
        </div>
        <div>{todayLabel}</div>
      </div>

      <div
        className={`paper-surface ${isEditingEducatorTarget ? targetStyles.editorStage : ""}`}
        style={{
          padding: "24px 28px",
          maxWidth: noteCardMaxWidth,
          margin: "0 auto",
          minHeight: 360,
          boxSizing: "border-box",
          display: "grid",
          alignContent: "center",
          gap: 18,
        }}
      >
        {scene.screen === "targets" ? (
          <ProgressTargets
            educatorTargets={educatorTargets}
            progressEmptyText={progressEmptyText}
            educatorTargetCompleted={(item) => item.complete}
            highlightTarget={!!cue("target")}
            highlightContinue={!!cue("Continue to Session Note")}
            openEducatorTarget={(index) => {
              setDrafts({ ...drafts, index });
              open("response");
            }}
            targetResponseSummary={targetResponseSummary}
            onContinue={() => open("reflection")}
          />
        ) : null}

        {scene.screen === "response" && currentTarget ? (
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
            {isEditingEducatorTarget ? (
              <>
                <div style={{ display: "grid", gap: 8, textAlign: "center" }}>
                  <div style={{ fontSize: 24, fontWeight: 650 }}>Edit Target</div>
                </div>

                <div
                  className={targetStyles.editorFields}
                  style={{
                    display: "grid",
                    gap: 12,
                    maxWidth: 560,
                    width: "100%",
                    margin: "0 auto",
                  }}
                >
                  <TargetSelect
                    ariaLabel="Edit target"
                    value={targetEditDraft.target}
                    onValueChange={(value) =>
                      setTargetEditDraft((current) => {
                        const selected = availableEducatorTargets.find(
                          (option) => option.value === value,
                        );
                        return {
                          ...current,
                          target: value,
                          measurementProfile: normalizeMeasurementProfileForRole(
                            selected?.recommendedMeasurementProfile ??
                              educatorDefaultProfileForTarget(value),
                            value,
                          ),
                        };
                      })
                    }
                    options={availableEducatorTargets.map((option) => ({
                      value: option.value,
                      label: option.label,
                      group: option.group,
                    }))}
                    style={{
                      width: "100%",
                      minHeight: 44,
                    }}
                  />

                  {targetEditDraft.target === CUSTOM_OBSERVABLE_SKILL_TARGET ? (
                    <Input
                      value={targetEditDraft.customTarget}
                      onChange={(event) =>
                        setTargetEditDraft((current) => ({
                          ...current,
                          customTarget: event.target.value,
                        }))
                      }
                      placeholder="Target name"
                      style={{
                        minHeight: 44,
                        padding: "10px 12px",
                        ...fieldInputStyle,
                      }}
                    />
                  ) : null}

                  <Textarea
                    value={targetEditDraft.goal}
                    onChange={(event) =>
                      setTargetEditDraft((current) => ({
                        ...current,
                        goal: event.target.value,
                      }))
                    }
                    placeholder="Describe the goal."
                    style={{
                      minHeight: 92,
                      padding: "12px 14px",
                      resize: "none",
                      ...fieldInputStyle,
                    }}
                  />

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      justifyContent: "center",
                      gap: 10,
                    }}
                  >
                    {activeMeasurementProfiles.map((profile) => {
                      const selected = targetEditDraft.measurementProfile === profile.value;

                      return (
                        <Button
                          key={profile.value}
                          type="button"
                          variant="ghost"
                          className={`target-option-control clinical-selection-control ${targetStyles.centeredChoice}`}
                          aria-pressed={selected}
                          onClick={() =>
                            setTargetEditDraft((current) => ({
                              ...current,
                              measurementProfile: profile.value,
                            }))
                          }
                          style={{
                            minHeight: 38,
                            padding: "8px 12px",
                            borderRadius: 12,
                            background: selected ? "rgb(0 0 0 / 9%)" : "var(--glass-strong)",
                            boxShadow: selected ? "var(--inset-paper)" : "var(--shadow-soft)",
                          }}
                        >
                          {renderMeasurementHelpLabel(profile)}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div
                  className={targetStyles.editorActions}
                  style={{ display: "flex", justifyContent: "center", gap: 14 }}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    className="action-secondary"
                    onClick={() => {
                      setIsEditingEducatorTarget(false);
                      setSaveStatus("idle");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    className="material-control action-positive"
                    onClick={saveEducatorTargetDetails}
                    disabled={saveStatus === "saving"}
                  >
                    {saveStatus === "saving" ? "Saving..." : "Save Details"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="action-negative"
                    onClick={deleteSelectedEducatorTarget}
                    disabled={saveStatus === "saving"}
                  >
                    Remove Target
                  </Button>
                </div>
              </>
            ) : (
              <ProgressResponse
                highlight={!!cue("Continue")}
                currentTarget={currentTarget}
                currentResponse={currentResponse}
                prompt={renderCurrentResponsePrompt(currentProfile, currentResponsePrompt)}
                currentValue={currentValue}
                startEditEducatorTarget={startEditEducatorTarget}
                updateEducatorTargetResponse={updateEducatorTargetResponse}
                saveEducatorTargetResponse={saveEducatorTargetResponse}
                saveStatus={saveStatus}
              />
            )}
            {saveStatus === "error" ? (
              <div style={{ textAlign: "center", opacity: 0.72 }}>
                {isEditingEducatorTarget
                  ? "Complete the target details before saving."
                  : "Select a response before saving."}
              </div>
            ) : null}
          </>
        ) : null}

        {scene.screen === "observation" && currentTarget ? (
          <ProgressObservation
            highlight={!!cue("Save Target")}
            currentTarget={currentTarget}
            summary={targetResponseSummary(currentTarget)}
            returnToEducatorTargetList={returnToEducatorTargetList}
            updateEducatorTargetObservation={
              tour.exploring ? updateEducatorTargetObservation : undefined
            }
            saveEducatorTargetObservation={saveEducatorTargetObservation}
            onChangeMeasurement={() => {
              setSaveStatus("idle");
              open("response");
            }}
            deleteSelectedEducatorTarget={deleteSelectedEducatorTarget}
            saveStatus={saveStatus}
          />
        ) : null}

        {scene.screen === "reflection" ? (
          <ProgressReflection
            highlight={!!cue("Save Session Note")}
            note={note}
            setNote={setNote}
            onBack={() => open("targets")}
            saveStatus={saveStatus}
          />
        ) : null}
      </div>
    </form>
  );
}
