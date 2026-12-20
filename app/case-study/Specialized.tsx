import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  CaretakerContextEntryForm,
  ClinicalReflectionEntryForm,
} from "@/app/case-study/_shared/app/portal/notes/add/EntrySpecializedForms";
import { ObservationEntryForm } from "@/app/portal/notes/add/ObservationEntryForm";
import { getCaretakerContextCards } from "@/app/libs/caretakerContext";
import { badgeCode, evening, team } from "./case";
import type { Tour } from "./useTour";
import s from "./study.module.css";

export function ContextStudy({ tour }: { tour: Tour }) {
  const { scene, drafts, setDrafts, open, cue } = tour;
  const morning = scene.screen === "morning";
  const screen = morning ? "morning" : "context";
  const cards = getCaretakerContextCards({
    kind: morning ? "MorningContext" : "EveningContext",
    receivesPrescribedMedication: false,
  });
  const data = drafts[screen] ?? {
    values: morning ? {} : Object.fromEntries(evening.slice(0, scene.answers)),
    comment: !morning && scene.reflected ? team.Caregiver.note : "",
    sharedComment: !morning && scene.saved && scene.reflected ? team.Caregiver.note : "",
    submitted: !morning && scene.saved && scene.answers > 0,
  };
  const go = (card: number) =>
    open(screen, "Caregiver", { card: Math.max(0, Math.min(card, cards.length - 1)) });
  return (
    <div className={s.context}>
      <CaretakerContextEntryForm
        clientName={badgeCode}
        providerName={team.Caregiver.name}
        providerRole="Caretaker"
        todayLabel="5/14/2026"
        activeIndex={scene.card}
        contextCards={cards}
        contextValues={data.values}
        contextComment={data.comment}
        saveStatus={data.values[cards[scene.card]?.key] ? "saved" : "idle"}
        isEditMode={!!data.submitted}
        highlightSubmit={!!cue("Add note to today's update")}
        onPrevious={() => go(scene.card - 1)}
        onNext={() => go(scene.card + 1)}
        onContextValueChange={(key, value) => {
          setDrafts({
            ...drafts,
            [screen]: {
              ...data,
              values: { ...data.values, [key]: data.values[key] === value ? "" : value },
            },
          });
          tour.markShared();
          open(screen, "Caregiver", { published: true });
        }}
        onContextCommentChange={(comment) =>
          setDrafts({ ...drafts, [screen]: { ...data, comment } })
        }
        onSubmit={(event) => {
          event.preventDefault();
          tour.markShared();
          setDrafts({
            ...drafts,
            [screen]: { ...data, submitted: true, sharedComment: data.comment },
          });
          open("orbit", "Caregiver", { card: 0, published: true, saved: true });
        }}
      />
    </div>
  );
}

export function ClinicalStudy({ tour }: { tour: Tour }) {
  const { scene, drafts, setDrafts, cue, open } = tour;
  const [error, setError] = useState(false);
  const visibility =
    drafts.visibility ?? (scene.reflected || !tour.exploring ? "Shared" : "Private");
  const note = drafts.note ?? (scene.reflected ? team.Supervisor.note : "");
  return (
    <div className={s.context}>
      <ClinicalReflectionEntryForm
        clientName={badgeCode}
        providerName={team.Supervisor.name}
        providerRole="Supervisor"
        todayLabel="5/14/2026"
        activeIndex={0}
        cardCount={1}
        contextValues={{ clinicalReflection: note }}
        onContextValueChange={(_, note) => {
          setError(false);
          setDrafts({ ...drafts, note, visibility });
        }}
        visibilityControl={
          <div className="grid grid-cols-2 gap-1.5 mx-auto w-full max-w-[260px]">
            {(["Private", "Shared"] as const).map((option) => (
              <Button
                key={option}
                type="button"
                variant="ghost"
                className="clinical-selection-control visibility-selection-control"
                aria-pressed={visibility === option}
                onClick={() => {
                  if (visibility === option) return;
                  if (
                    option === "Shared" &&
                    !window.confirm(
                      "Share with Team?\n\nThis note will become visible to all providers assigned to this client.",
                    )
                  )
                    return;
                  setDrafts({
                    ...drafts,
                    visibility: option,
                    ...(scene.saved && { savedVisibility: option }),
                  });
                }}
              >
                {option === "Shared" ? "Team" : "Private"}
              </Button>
            ))}
          </div>
        }
        saveStatus={error ? "error" : "idle"}
        isEditMode={scene.saved}
        highlightSubmit={!!cue("Save Session Note")}
        onPrevious={() => {}}
        onNext={() => {}}
        onDelete={() => {
          if (!window.confirm("Delete this note?\n\nThis cannot be undone.")) return;
          setDrafts({});
          open("orbit", "Supervisor", { saved: false, reflected: false, published: false });
        }}
        onSubmit={(event) => {
          event.preventDefault();
          if (!note.trim()) return setError(true);
          setDrafts({ ...drafts, note, visibility, savedNote: note, savedVisibility: visibility });
          open("orbit", "Supervisor", { saved: true, reflected: true });
        }}
      />
    </div>
  );
}

export function ExtraStudy({ tour }: { tour: Tour }) {
  const { role, drafts, setDrafts, open } = tour;
  const [card, go] = useState(0);
  const [category, setCategory] = useState("");
  const [text, setText] = useState("");
  const [choice, setChoice] = useState("");
  const [other, setOther] = useState("");
  const [error, setError] = useState(false);
  const cancel = () => open("targets");
  return (
    <ObservationEntryForm
      noteKind={role === "SpeechPathologist" ? "CommunicationObservation" : "SensoryObservation"}
      clientName={badgeCode}
      providerName={team[role].name}
      todayLabel="5/14/2026"
      isAddingObservation
      activeIndex={card}
      draftCategory={category}
      draftText={text}
      draftRecommendation={choice}
      draftRecommendationNote={other}
      editingObservationIndex={null}
      observationItems={drafts.extra ?? []}
      overallComment=""
      visibilityControl={null}
      saveStatus={error ? "error" : "idle"}
      isEditMode={!!drafts.extra}
      onPrevious={() => go(Math.max(0, card - 1))}
      onNext={() => go(Math.min(2, card + 1))}
      onCategoryChange={(value) => {
        setCategory(value);
        setError(false);
      }}
      onTextChange={(value) => {
        setText(value);
        setError(false);
      }}
      onRecommendationChange={(value) => {
        setChoice(value);
        setError(false);
        if (value !== "Other") setOther("");
      }}
      onRecommendationNoteChange={(value) => {
        setOther(value);
        setError(false);
      }}
      onCancelEditor={cancel}
      onEditorSubmit={(event) => {
        event.preventDefault();
        const recommendation = (choice === "Other" ? other : choice).trim();
        if (!category || !text.trim() || !recommendation) {
          go(!category ? 0 : !text.trim() ? 1 : 2);
          return setError(true);
        }
        setDrafts({
          ...drafts,
          extra: [...(drafts.extra ?? []), { category, observation: text.trim(), recommendation }],
        });
        open("orbit", role, { saved: true });
      }}
      onSessionSubmit={(event) => event.preventDefault()}
      onStartNew={() => go(0)}
      onEdit={() => {}}
      onRemove={() => {}}
      onOverallCommentChange={() => {}}
      onDelete={() => {}}
    />
  );
}
