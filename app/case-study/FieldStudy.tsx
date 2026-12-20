"use client";

// Local rendering of FieldObservationForm. Only the fictional tour can advance.
import study from "./study.module.css";
import { goalRoles, observation, team } from "./case";
import type { Tour } from "./useTour";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { formatAssignmentRole } from "@/app/libs/roles";
import { formatProviderDisplayName } from "@/app/libs/providerDisplayName";
import { ContextualHelp } from "@/components/ContextualHelp";
import { ChevronControl } from "@/components/ui/ChevronControl";
import { useGuardedSwipe } from "@/components/useGuardedSwipe";
import {
  FIELD_OBSERVATION_CARD_COUNT,
  FIELD_OBSERVATION_RUBRIC as rubric,
  FIELD_OBSERVATION_RATINGS as ratings,
  FIELD_OBSERVATION_SETTINGS as settings,
  FIELD_OBSERVATION_RATING_DEFINITIONS as ratingDefinitions,
  getFieldObservationCoverage,
  getFieldObservationCardIndex,
  isFieldObservationFinishEnabled,
  type FieldObservationSetting,
} from "@/lib/fieldObservation";
import styles from "@/app/case-study/_shared/app/portal/supervisor/field-observation/[clientId]/FieldObservationForm.module.css";

const providers = goalRoles.map((role) => {
  const [firstName, lastName] = team[role].name.split(" ");
  return { id: role, role, firstName, lastName };
});
function settingLabel(setting: string) {
  return setting.charAt(0) + setting.slice(1).toLowerCase();
}

export function FieldStudy({ tour }: { tour: Tour }) {
  const { scene, open, cue } = tour;
  const [currentIndex, setCurrentIndex] = useState(scene.card);
  const [observedProviderId, setObservedProviderId] = useState(
    scene.selected ? "BehaviorTherapist" : "",
  );
  const [observedAt, setObservedAt] = useState("2026-05-14T11:10");
  const [setting, setSetting] = useState<FieldObservationSetting | "">(
    scene.selected ? "SCHOOL" : "",
  );
  const [durationMinutes, setDurationMinutes] = useState(scene.selected ? "20" : "");
  const [criterionRatings, setCriterionRatings] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      observation.ratings.slice(0, scene.answers).map((value, i) => [rubric[i].key, value]),
    ),
  );
  const [coachingFocus, setCoachingFocus] = useState<string>(
    scene.screen === "finish" ? observation.summary : "",
  );
  const [confirmationOpen, setConfirmationOpen] = useState(scene.screen === "finish");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "error">("idle");
  const [feedback, setFeedback] = useState("");
  const finishButtonRef = useRef<HTMLButtonElement>(null);
  const cardHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousCardIndexRef = useRef(currentIndex);
  const dialogRef = useRef<HTMLDivElement>(null);
  const coverage = useMemo(() => getFieldObservationCoverage(criterionRatings), [criterionRatings]);
  const finishEnabled = isFieldObservationFinishEnabled({
    observedProviderId,
    observedAt,
    setting,
    criterionRatings,
  });
  useEffect(() => {
    if (!confirmationOpen) return;
    dialogRef.current?.focus();
  }, [confirmationOpen]);

  const goToCard = (offset: number) => {
    setCurrentIndex((index) => getFieldObservationCardIndex(index, offset));
  };

  useLayoutEffect(() => {
    if (previousCardIndexRef.current === currentIndex) return;
    previousCardIndexRef.current = currentIndex;
    const section = cardHeadingRef.current?.closest("section");
    if (section) section.scrollTop = 0;
    cardHeadingRef.current?.focus({ preventScroll: true });
  }, [currentIndex]);

  const observationSwipe = useGuardedSwipe({
    onSwipeLeft: () => goToCard(1),
    onSwipeRight: () => goToCard(-1),
    canSwipeLeft: currentIndex < FIELD_OBSERVATION_CARD_COUNT - 1,
    canSwipeRight: currentIndex > 0,
    edgeGuard: 24,
  });

  const closeConfirmation = () => {
    setConfirmationOpen(false);
    setSaveState("idle");
    setFeedback("");
    requestAnimationFrame(() => finishButtonRef.current?.focus());
  };

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeConfirmation();
    }
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmationOpen) return;
    if (!finishEnabled) return;

    const duration = durationMinutes ? Number(durationMinutes) : null;
    if (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 1440)) {
      setSaveState("error");
      setFeedback("Duration must be a whole number between 1 and 1440 minutes.");
      return;
    }

    tour.previewSave("Save observation");
  }

  const activeCriterion =
    currentIndex >= 1 && currentIndex <= rubric.length ? rubric[currentIndex - 1] : null;

  return (
    <form id="field-observation-form" className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={study.fieldPages} hidden={confirmationOpen}>
        <header className={styles.pageHeader}>
          <div className={styles.backRow}>
            <button type="button" className="back-link" onClick={() => open("orbit")}>
              Back
            </button>
          </div>
          <h1 className={styles.srOnly}>Field Observation</h1>
        </header>

        <div className={styles.pager} role="group" aria-label="Field Observation steps">
          <ChevronControl
            direction="left"
            treatment="carousel"
            onClick={() => goToCard(-1)}
            disabled={currentIndex === 0}
            aria-label="Previous Field Observation card"
          />
          <div className={styles.pagerCount} aria-live="polite">
            {currentIndex + 1} of {FIELD_OBSERVATION_CARD_COUNT}
          </div>
          <ChevronControl
            direction="right"
            treatment="carousel"
            onClick={() => goToCard(1)}
            disabled={currentIndex === FIELD_OBSERVATION_CARD_COUNT - 1}
            aria-label="Next Field Observation card"
          />
        </div>

        <div
          className={`${styles.card} paper-surface`}
          style={{
            touchAction: "pan-y",
            transform: `translateX(${observationSwipe.dragOffset}px)`,
            transition: observationSwipe.dragOffset === 0 ? "transform 160ms ease-out" : "none",
          }}
          {...observationSwipe.swipeHandlers}
        >
          {currentIndex === 0 ? (
            <section className={styles.cardContent} aria-labelledby="observation-details">
              <h2 ref={cardHeadingRef} tabIndex={-1} id="observation-details">
                Observation details
              </h2>
              {providers.length > 0 ? (
                <div className={styles.detailsGrid}>
                  <label className={styles.field}>
                    <span>Observed provider</span>
                    <select
                      value={observedProviderId}
                      onChange={(event) => setObservedProviderId(event.target.value)}
                    >
                      <option value="">Select a provider</option>
                      {providers.map((provider) => (
                        <option key={provider.id} value={provider.id}>
                          {formatProviderDisplayName(provider.firstName, provider.lastName)} —{" "}
                          {formatAssignmentRole(provider.role)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={styles.field}>
                    <span>Date and time</span>
                    <input
                      type="datetime-local"
                      value={observedAt}
                      onChange={(event) => setObservedAt(event.target.value)}
                    />
                  </label>

                  <label className={styles.field}>
                    <span>Setting</span>
                    <select
                      value={setting}
                      onChange={(event) =>
                        setSetting(event.target.value as FieldObservationSetting | "")
                      }
                    >
                      <option value="">Select a setting</option>
                      {settings.map((option) => (
                        <option key={option} value={option}>
                          {settingLabel(option)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={styles.field}>
                    <span>Optional duration</span>
                    <input
                      type="number"
                      min="1"
                      max="1440"
                      step="1"
                      inputMode="numeric"
                      value={durationMinutes}
                      onChange={(event) => setDurationMinutes(event.target.value)}
                      placeholder="Minutes"
                    />
                  </label>
                </div>
              ) : (
                <div className={styles.emptyNotice} role="status">
                  No eligible providers are currently assigned to the client. Add an eligible
                  provider to the client&apos;s care team before creating a Field Observation.
                </div>
              )}
            </section>
          ) : null}

          {activeCriterion ? (
            <section className={`${styles.cardContent} ${styles.criterionCard}`}>
              <div className={styles.criterionTitle}>
                <h2 ref={cardHeadingRef} tabIndex={-1} id={`criterion-${activeCriterion.key}`}>
                  {activeCriterion.label}
                </h2>
                <ContextualHelp
                  title={activeCriterion.label}
                  explanation={activeCriterion.description}
                />
              </div>
              <fieldset
                key={activeCriterion.key}
                className={styles.ratingChoices}
                onKeyDown={(event) => {
                  // Native radio arrows commit immediately, which would skip the
                  // rest of the choices when the card advances.
                  if (!(event.target instanceof HTMLInputElement)) return;
                  if (event.key === "Enter") {
                    event.preventDefault();
                    event.target.click();
                    return;
                  }
                  const arrows = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"];
                  const direction = arrows.indexOf(event.key);
                  if (direction < 0) return;
                  event.preventDefault();
                  const inputs = Array.from(event.currentTarget.querySelectorAll("input"));
                  const index = inputs.indexOf(event.target);
                  const step = direction < 2 ? -1 : 1;
                  inputs[(index + step + inputs.length) % inputs.length]?.focus();
                }}
                aria-labelledby={`criterion-${activeCriterion.key}`}
                aria-describedby="rating-advance-hint"
              >
                <legend className={styles.srOnly}>Rating</legend>
                {ratings.map((rating) => (
                  <label
                    key={rating}
                    className={
                      criterionRatings[activeCriterion.key] === rating
                        ? styles.ratingSelected
                        : undefined
                    }
                  >
                    <input
                      type="radio"
                      name={`rating-${activeCriterion.key}`}
                      value={rating}
                      checked={criterionRatings[activeCriterion.key] === rating}
                      onClick={() => {
                        // React skips onChange for an already selected radio.
                        if (criterionRatings[activeCriterion.key] === rating) goToCard(1);
                      }}
                      onChange={() => {
                        setCriterionRatings((current) => ({
                          ...current,
                          [activeCriterion.key]: rating,
                        }));
                        goToCard(1);
                      }}
                    />
                    <span>{ratingDefinitions[rating].label}</span>
                  </label>
                ))}
              </fieldset>
              <p id="rating-advance-hint" className={styles.advanceHint}>
                Selecting a rating moves to the next card.
                <span className={styles.srOnly}> Use arrows to review and Space to select.</span>
              </p>
            </section>
          ) : null}

          {currentIndex === FIELD_OBSERVATION_CARD_COUNT - 1 ? (
            <section
              className={`${styles.cardContent} ${styles.summaryCard}`}
              aria-labelledby="observation-summary"
            >
              <div>
                <h2 ref={cardHeadingRef} tabIndex={-1} id="observation-summary">
                  Field Observation summary
                </h2>
                <p>Summarize the observation, strengths, coaching considerations, or follow-up.</p>
              </div>
              <label className={styles.noteField}>
                <span>
                  Summary <small>Optional</small>
                </span>
                <textarea
                  rows={6}
                  maxLength={5000}
                  value={coachingFocus}
                  onChange={(event) => setCoachingFocus(event.target.value)}
                />
              </label>
            </section>
          ) : null}

          <div className={styles.cardActionRow}>
            <div className={styles.finishGroup}>
              <span aria-live="polite">{coverage.assessedItemCount} assessed</span>
              {currentIndex === 0 ? (
                <button
                  type="button"
                  className={`${styles.finishButton} material-control`}
                  data-cue={cue("Next")}
                  onClick={() => goToCard(1)}
                >
                  Next
                </button>
              ) : (
                <button
                  ref={finishButtonRef}
                  data-cue={cue("Finish")}
                  type="button"
                  className={`${styles.finishButton} material-control`}
                  disabled={!finishEnabled}
                  onClick={() => {
                    setSaveState("idle");
                    setFeedback("");
                    setConfirmationOpen(true);
                  }}
                >
                  Finish
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      {confirmationOpen ? (
        <div
          className={styles.dialogBackdrop}
          style={{ position: "static", padding: 0, background: "none" }}
        >
          <div
            ref={dialogRef}
            className={`${styles.dialog} paper-surface`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="finish-observation-title"
            tabIndex={-1}
            onKeyDown={handleDialogKeyDown}
          >
            <div className={styles.dialogHeading}>
              <h2 id="finish-observation-title">Finish Field Observation</h2>
              <p>
                {coverage.assessedItemCount} of {rubric.length} criteria assessed
              </p>
            </div>
            <div className={styles.coverageSummary}>
              <p>
                {coverage.excludedItemCount}{" "}
                {coverage.excludedItemCount === 1 ? "criterion" : "criteria"} will be recorded as
                Not assessed and excluded from fidelity.
              </p>
              <div>
                <span>Current fidelity</span>
                <strong>{coverage.fidelityPercent}%</strong>
              </div>
            </div>
            <label className={styles.noteField}>
              <span>
                Field Observation summary <small>Optional</small>
              </span>
              <small className={styles.helperText}>
                Summarize the observation, strengths, coaching considerations, or follow-up.
              </small>
              <textarea
                rows={5}
                maxLength={5000}
                value={coachingFocus}
                onChange={(event) => setCoachingFocus(event.target.value)}
              />
            </label>
            {saveState === "error" ? (
              <div className={styles.errorFeedback} role="alert" aria-live="assertive">
                {feedback}
              </div>
            ) : null}
            <div className={styles.dialogActions}>
              <button
                type="button"
                className={`${styles.continueButton} material-control`}
                onClick={closeConfirmation}
                disabled={saveState === "saving"}
              >
                Continue observing
              </button>
              <button
                type="submit"
                form="field-observation-form"
                data-cue={cue("Save observation")}
                className={`${styles.saveButton} material-control action-positive`}
                disabled={saveState === "saving"}
              >
                {saveState === "saving" ? "Saving…" : "Save observation"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </form>
  );
}
