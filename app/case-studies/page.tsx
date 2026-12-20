import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight, BookOpen, ClipboardList, Heart, MessageCircle, Users } from "lucide-react";
import { deriveClientSignal } from "@/app/libs/clientSignal/deriveClientSignal";
import type { SignalEntry } from "@/app/libs/clientSignal/types";
import styles from "./case-study.module.css";

export const metadata: Metadata = {
  title: "Case study | AutConnect",
  description: "An illustrative case examining continuity of care, coordination, and behavioral signals.",
};

// An independently authored fictional composite. No source-client data or external calls.
const entry = (id: string, day: string, providerId: string, providerRole: string, items: SignalEntry["items"]): SignalEntry => ({
  id, date: day + "T16:00:00Z", providerId, providerRole, items, abcObservations: [],
});
const transition = (minutes: number) => [{ target: "Transition between activities", goal: "Return to task", metricType: "Duration", rawValue: minutes }];
const safety = (count: number) => [{ target: "Elopement", goal: "Safety", metricType: "Frequency", rawValue: count }];
const communication = (score: number) => [{ target: "Functional communication", goal: "Request a break independently", score }];
const observations = [
  entry("e1", "2026-01-05", "educator", "Educator", transition(5)),
  entry("e2", "2026-01-06", "bt", "BehaviorTherapist", communication(2)),
  entry("e3", "2026-01-07", "slp", "SpeechPathologist", communication(3)),
  entry("e4", "2026-01-12", "educator", "Educator", transition(22)),
  entry("e5", "2026-01-13", "bt", "BehaviorTherapist", transition(24)),
  entry("e6", "2026-01-14", "educator", "Educator", safety(3)),
  entry("e7", "2026-01-15", "bt", "BehaviorTherapist", safety(3)),
  entry("e8", "2026-01-16", "educator", "Educator", safety(4)),
  entry("e9", "2026-01-28", "slp", "SpeechPathologist", communication(4)),
];
const checkpoints = [
  { date: "2026-01-08", title: "Establish the baseline", text: "The team records ordinary transitions and supported requests for breaks. The child demonstrates strong academic understanding." },
  { date: "2026-01-14", title: "Recognize a pattern", text: "Two providers record prolonged transitions on separate days: 22 and 24 minutes. The existing rules surface a review signal." },
  { date: "2026-01-17", title: "Coordinate a response", text: "Repeated safety-related incidents across three days and two providers meet the current serious-pattern rule. A supervisor can investigate, coordinate responsibilities and follow up." },
  { date: "2026-01-29", title: "Recognize a strength", text: "After earlier supported opportunities, the child makes an independent functional request for a break. This meets the current communication milestone rule." },
];
const labels = { neutral: "Neutral — baseline", amber: "Amber — review", red: "Red — priority review", blue: "Blue — positive change" } as const;
const day = [
  { time: "Morning", role: "Caregiver", icon: Heart, text: "Shares relevant routine and context before school." },
  { time: "School", role: "Educator", icon: BookOpen, text: "Documents participation, learning and classroom transitions." },
  { time: "Throughout the day", role: "Behavior therapist", icon: ClipboardList, text: "Records observable behavior, skills and level of support." },
  { time: "Across services", role: "SLP / OT", icon: MessageCircle, text: "Adds communication, regulation and functional observations." },
  { time: "Review & coordination", role: "Supervisor", icon: Users, text: "Reviews evidence, acknowledges concerns and aligns the team." },
  { time: "Evening / next morning", role: "Caregiver", icon: Heart, text: "Adds home context; the next day begins with continuity." },
];

export default function CaseStudiesPage() {
  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="AutConnect public navigation">
        <Link className={styles.brand} href="/login">AutConnect</Link>
        <div><Link href="/demo">Demo</Link><Link href="/login">Sign in</Link></div>
      </nav>
      <article className={styles.article}>
        <header className={styles.hero}>
          <p className={styles.eyebrow}>Illustrative case study</p>
          <h1>One child.<br />A day of connected perspectives.</h1>
          <p className={styles.lead}>A bright student understands the material, yet impulsive responses and difficult transitions interrupt participation. What happens when the people supporting that student can see the same evolving picture?</p>
          <p className={styles.disclosure}>Fictional composite inspired by the SuDo calibration concept. Not a real clinical record or evidence of clinical effectiveness.</p>
        </header>

        <section className={styles.section}>
          <h2>Why track behavior?</h2>
          <p>Observations are often distributed across people, settings and time. A caregiver sees the morning; a teacher sees academic participation; a behavior therapist sees transitions and responses to support; other specialists see different functional skills. A supervisor needs to understand how these observations relate.</p>
          <p>AutConnect was designed around that continuity. Each provider contributes a perspective to the same client-centered record, creating the circular pattern represented by the application’s hub and spokes.</p>
          <div className={styles.cycle} aria-label="Daily cycle of observations">
            <div className={styles.hub}><span>One client</span><small>Shared context</small></div>
            <ol className={styles.day}>
              {day.map(({ time, role, icon: Icon, text }) => (
                <li key={time}><span className={styles.node}><Icon size={19} strokeWidth={1.6} aria-hidden="true" /></span><div><small>{time}</small><strong>{role}</strong><p>{text}</p></div></li>
              ))}
            </ol>
            <div className={styles.loop}><ArrowDown size={16} aria-hidden="true" /> The cycle continues the next day.</div>
          </div>
        </section>

        <section className={styles.section}>
          <h2>Capability is not the same as access</h2>
          <p>In this invented scenario, the student is quick to understand academic concepts and enjoys problem-solving. Impulsivity, inconsistent transitions and interruptions in support make it difficult to participate consistently. The problem is not a lack of ability; the team needs to understand when and how participation becomes difficult.</p>
          <p>A useful record captures both challenges and strengths. It might include a duration, a frequency count, a percentage when a denominator is available, or a clearly defined independence or support rating. A short observation explains the setting and what actually happened.</p>
          <div className={styles.compare}>
            <div><h3>Discrete-trial measurement</h3><p>When a structured activity allows it, trial-by-trial recording can be appropriate and informative.</p></div>
            <div><h3>Naturalistic observation</h3><p>During school routines and active support, concise, structured observations can be easier to document. They complement rather than replace precise trial data when that is needed.</p></div>
          </div>
          <p className={styles.note}>Comparable measures, stable definitions and documented context matter. Missing observations are not evidence that a behavior did not occur.</p>
        </section>

        <section className={styles.section}>
          <h2>What the supervisor sees</h2>
          <p>The examples below use independent fictional records evaluated by AutConnect’s existing deterministic client-signal function. A signal is a prompt to review evidence — not a diagnosis, clinical judgment or automatic decision.</p>
          <ol className={styles.timeline}>
            {checkpoints.map(({ date, title, text }) => {
              const result = deriveClientSignal({ entries: observations, now: new Date(date + "T12:00:00Z") });
              return <li key={date} data-color={result.color}>
                <span className={styles.signal} aria-hidden="true" />
                <div><small className={styles.signalLabel}>{labels[result.color]}</small><h3>{title}</h3><p>{text}</p><p className={styles.reason}>{result.explanation}</p></div>
              </li>;
            })}
          </ol>
          <p className={styles.note}>These are separate dated checkpoints in a fictional timeline. Signals depend on the rules and evidence windows; a newer positive observation does not automatically erase an unresolved concern. Rules and thresholds require evaluation before clinical reliance.</p>
        </section>

        <section className={styles.section}>
          <h2>Address the problem while it is happening</h2>
          <p>Suppose the behavior therapist notices that planned support is repeatedly interrupted. The provider should not have to reconstruct scattered messages later. Case Support offers a place to record the concern, its impact and the assistance requested, making the information available to the responsible supervisor.</p>
          <ol className={styles.support}>
            {["Provider documents the concern", "Supervisor reviews and acknowledges", "Team coordinates a response", "Follow-up remains visible"].map((label, index) => <li key={label}><span>{label}</span>{index < 3 && <ArrowRight size={16} aria-hidden="true" />}</li>)}
          </ol>
          <p>Acknowledgment is not resolution. The supervisor can clarify responsibilities, respond or escalate appropriately, and document follow-up. Urgent safety matters still require the applicable immediate reporting and response procedures.</p>
        </section>

        <section className={styles.conclusion}>
          <h2>From isolated records to shared understanding</h2>
          <p>The goal is less communication friction, more visible accountability and a clearer view of both progress and unmet support needs. Actual use and professional feedback are necessary to evaluate whether AutConnect achieves that goal.</p>
          <Link className={styles.cta} href="/demo">Watch the workflows <ArrowRight size={18} aria-hidden="true" /></Link>
        </section>
      </article>
    </main>
  );
}
