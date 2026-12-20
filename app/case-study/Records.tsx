import { Progress } from "./Progress";
import { AbcEntry } from "./AbcEntry";
import { SupervisorSupport, RequestStudy } from "./RequestStudy";
import { FieldStudy } from "./FieldStudy";
import { History } from "./History";
import { ClinicalStudy, ContextStudy, ExtraStudy } from "./Specialized";
import { ClientSummary } from "@/app/case-study/_shared/app/dashboard/DashboardClientHandoffOverlay";
import { InsightsPanel } from "@/app/case-study/_shared/app/dashboard/InsightsOverlay";
import { handoffFor, studyInsights } from "./review";
import { abc, team, focus, hasGoal } from "./case";
import type { Tour } from "./useTour";
import s from "./study.module.css";

export function Records({ tour }: { tour: Tour }) {
  const { role, scene, open } = tour;
  switch (scene.screen) {
    case "field":
    case "finish":
      return <FieldStudy key={tour.stepNumber} tour={tour} />;
    case "abcEntry":
      return <AbcEntry onClose={() => open("orbit")} />;
    case "createSupport":
    case "inbox":
      return <SupervisorSupport tour={tour} />;
    case "request":
      return <RequestStudy tour={tour} />;
    case "morning":
    case "context":
      return <ContextStudy tour={tour} />;
    case "invitations":
      return <p>There are no organization invitations in this fictional case.</p>;
    case "note":
      return <History tour={tour} />;
    case "summary":
      return <ClientSummary data={handoffFor(tour)} onClose={() => open("orbit")} />;
    case "focus":
      return (
        <>
          <small>{team.Supervisor.name} · Supervisor · May 14</small>
          <h3>Let the client start the next step</h3>
          <p>{focus}</p>
        </>
      );
    case "abc":
      return (
        <article className={s.note}>
          <small>{team.BehaviorTherapist.name} · May 14 · Block area</small>
          {abc.map(([label, text]) => (
            <section key={label}>
              <h3>{label}</h3>
              <p>{text}</p>
            </section>
          ))}
        </article>
      );
    case "insights":
      return <InsightsPanel snapshot={studyInsights} onClose={() => open("orbit")} />;
    case "clinical":
      return <ClinicalStudy tour={tour} />;
    case "extra":
      return <ExtraStudy tour={tour} />;
    default:
      return hasGoal(role) ? <Progress tour={tour} role={role} /> : null;
  }
}
