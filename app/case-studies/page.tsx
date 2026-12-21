import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, ClipboardCheck, Hand, House, MessageCircle, Users } from "lucide-react";
import styles from "./case-study.module.css";

export const metadata: Metadata = {
  title: "Beyond a Single Session | AutConnect",
  description: "An illustrated fictional case study of continuity, coordination and deterministic insights in behavioral care.",
};

const chapters = [
  { number: 1, label: "The client's day", title: "Beyond a single session", subtitle: "A child’s experience is continuous, even when the people supporting them change." },
  { number: 2, label: "Case support", title: "The space between providers", subtitle: "A concern should not have to wait for the next meeting to become visible." },
  { number: 3, label: "Signals & insights", title: "Making observations meaningful", subtitle: "A shared record makes it possible to recognize both difficulties and progress." },
] as const;
const chapterLink = (n: number) => n === 1 ? "/case-studies" : "/case-studies?chapter=" + n;

function DayOrbit() {
  const roles = [
    { label: "Caregiver", context: "Morning & evening", Icon: House },
    { label: "Educator", context: "Classroom", Icon: BookOpen },
    { label: "Behavior therapist", context: "Daily support", Icon: Users },
    { label: "Speech therapist", context: "Communication", Icon: MessageCircle },
    { label: "Occupational therapist", context: "Independence", Icon: Hand },
    { label: "Supervisor", context: "Team review", Icon: ClipboardCheck },
  ];
  return (
    <figure className={styles.figure}>
      <div className={styles.orbit} aria-label="Six perspectives connected around SuDo">
        <div className={styles.orbitTrack} aria-hidden="true" />
        <div className={styles.center}><span className={styles.clientPearl} aria-hidden="true" /><strong>SuDo</strong><small>Client</small></div>
        {roles.map(({ label, context, Icon }, i) => (
          <div key={label} className={styles.orbitNode} data-position={i}>
            <span className={styles.nodePearl}><Icon size={19} strokeWidth={1.6} aria-hidden="true" /></span>
            <strong>{label}</strong><small>{context}</small>
          </div>
        ))}
      </div>
      <figcaption>Six perspectives. One continuous client history. The orbit reflects continuity, not a fixed order of appointments.</figcaption>
    </figure>
  );
}

function Coordination() {
  const events = [
    { when: "Sep 30", heading: "Coverage concern", text: "Assigned behavioral support is repeatedly interrupted.", tone: "amber" },
    { when: "Oct 3", heading: "Case Support requested", text: "The persistent concern is escalated for supervisory review.", tone: "red" },
    { when: "Oct 6", heading: "Acknowledged", text: "The supervisor opens the coordination case; the concern remains unresolved.", tone: "red" },
    { when: "Oct 21–27", heading: "Plan & monitoring", text: "Roles, schedules and implementation are clarified and monitored.", tone: "amber" },
  ];
  return <figure className={styles.figure}>
    <div className={styles.flow}>
      {events.map(e => <div className={styles.event} key={e.when}>
        <span className={styles.signal} data-tone={e.tone} aria-hidden="true" />
        <div><time>{e.when}, 2025</time><h3>{e.heading}</h3><p>{e.text}</p></div>
      </div>)}
    </div>
    <figcaption>Illustrative milestones from the SuDo synthetic calibration timeline; colors denote its expected review states.</figcaption>
  </figure>;
}

function Signals() {
  const signals = [
    { tone: "red", title: "Priority review", reason: "A serious pattern across sessions", example: "Qualifying serious events on at least three days and from at least two providers." },
    { tone: "amber", title: "Attention warranted", reason: "A bounded or repeated concern", example: "Transitions of 20 minutes or longer on multiple recent days, or one reaching 35 minutes." },
    { tone: "blue", title: "Positive development", reason: "Meaningful progress in a skill", example: "An independently demonstrated communication response after at least two comparable supported observations." },
    { tone: "neutral", title: "No qualifying signal", reason: "Available evidence does not trigger a color", example: "Recent records without a qualifying pattern, or insufficient recent evidence." },
  ];
  return <figure className={styles.figure}>
    <div className={styles.signalList}>
      {signals.map(s => <div className={styles.signalRow} key={s.tone}>
        <span className={styles.signal} data-tone={s.tone} aria-hidden="true" />
        <div><div className={styles.signalHeading}><strong>{s.title}</strong><small>{s.tone}</small></div><h3>{s.reason}</h3><p>{s.example}</p></div>
      </div>)}
    </div>
    <figcaption>Examples from the current deterministic rule implementation, not an assessment of clinical severity.</figcaption>
  </figure>;
}

export default async function CaseStudiesPage({ searchParams }: { searchParams: Promise<{ chapter?: string | string[] }> }) {
  const { chapter } = await searchParams;
  const index = chapter === "2" ? 1 : chapter === "3" ? 2 : 0;
  const selected = chapters[index];
  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="AutConnect public navigation">
        <Link className={styles.brand} href="/login">AutConnect</Link>
        <div><Link href="/demo">Demo</Link><Link href="/login">Sign in</Link></div>
      </nav>
      <article className={styles.document} aria-labelledby="case-title">
        <header className={styles.documentHeader}>
          <div><p className={styles.kicker}>Case study · SuDo</p><p className={styles.documentTitle}>Designing for continuity in behavioral care</p></div>
          <span className={styles.fictional}>Fictional case</span>
        </header>
        <nav className={styles.chapterNav} aria-label="Case study chapters">
          {chapters.map(c => <Link key={c.number} href={chapterLink(c.number)} aria-current={c.number === selected.number ? "page" : undefined}>
            <span className={styles.step}>{c.number}</span><span>{c.label}</span>
          </Link>)}
        </nav>
        <section key={index} className={styles.chapter}>
          <p className={styles.chapterCount}>Chapter {selected.number} of 3</p>
          <h1 id="case-title">{selected.title}</h1>
          <p className={styles.subtitle}>{selected.subtitle}</p>
          {index === 0 ? <>
            <div className={styles.editorialGrid}>
              <div className={styles.prose}>
                <h2>Meet SuDo</h2>
                <p>SuDo is a fictional school-aged child with strong academic abilities. Difficulties with impulse regulation, sustained attention and transitions sometimes prevent his school performance from reflecting what he is capable of.</p>
                <p>His caregiver sees how the day begins. His educator sees his academic engagement. His behavior therapist sees how he responds to daily demands. Speech and occupational therapists observe different aspects of communication and independence.</p>
                <p>Each sees a fragment of his experience. Rarely does one individual observe the entire day.</p>
                <h2>One client, many perspectives</h2>
                <p>AutConnect places the client at the center of a shared, role-specific workspace. Authorized team members can contribute observations throughout the day and review the context relevant to their role. The circular interface reflects a continuous process of observing, documenting, reviewing and coordinating.</p>
              </div>
              <DayOrbit />
            </div>
            <blockquote className={styles.pullQuote}>The session ends.<br />The client’s experience continues.</blockquote>
            <div className={styles.closing}><h2>Why this matters</h2><p>In SuDo’s fictional history, predictable routines and individual support were associated with greater stability. A new classroom later introduced inconsistent transitions, changing demands and weaker continuity of support. No single session tells the whole story.</p></div>
          </> : index === 1 ? <>
            <div className={styles.editorialGrid}>
              <div className={styles.prose}>
                <h2>When the concern is not just a behavior</h2>
                <p>In late September, SuDo’s synthetic timeline records interrupted behavior-therapist coverage, inconsistent routines and difficulty carrying skills into new environments. These are not simply observations about the child. They also describe the conditions under which support is delivered.</p>
                <p>A provider may see an emerging issue before it becomes a recurring pattern. Yet reporting it can mean leaving the daily workflow to compose a text or email, or waiting until the next supervisory meeting.</p>
                <h2>Case Support</h2>
                <p>AutConnect gives providers a place to record coordination concerns and requests within the client workspace. A supervisor can review and acknowledge a request, respond where needed and coordinate follow-up. The record can remain attached to the case instead of becoming a conversation scattered across other channels.</p>
                <p>Acknowledgment communicates that a concern has been seen. It is not the same as resolving it. SuDo’s case illustrates why responsibility, follow-up and continuity matter.</p>
              </div>
              <Coordination />
            </div>
            <blockquote className={styles.pullQuote}>Less friction between noticing a problem<br />and communicating it.</blockquote>
            <div className={styles.closing}><h2>Closing the loop</h2><p>In the fictional scenario, the school and agency clarify roles and schedules, agree on a plan and monitor its implementation. This is a proposed workflow—not evidence that the software itself improved the outcome.</p></div>
          </> : <>
            <div className={styles.editorialGrid}>
              <div className={styles.prose}>
                <h2>Data that fits the environment</h2>
                <p>Structured therapy sessions may allow for precise trial-by-trial measurement. In a dynamic classroom, continuous collection can be impractical. AutConnect complements—not replaces—formal measurement with frequency, duration, percentage, structured ratings and contextual observations.</p>
                <p>For SuDo, progress is not represented only by fewer challenging behaviors. Increased independence, communication, participation and reduced need for support can also be relevant evidence.</p>
                <h2>From observation to insight</h2>
                <p>Deterministic rules evaluate recorded evidence and propose a color signal for supervisory review. The same inputs and evaluation window produce the same rule result. A proposed signal links to evidence rather than making an independent diagnosis or treatment decision.</p>
                <p>The signal on the client is distinct from a provider’s note-completion indicator and from a Case Support request. Each serves a different purpose.</p>
              </div>
              <Signals />
            </div>
            <blockquote className={styles.pullQuote}>Recognize progress as deliberately<br />as we recognize difficulty.</blockquote>
            <div className={styles.closing}><h2>What still needs to be learned</h2><p>SuDo’s synthetic timeline contains human-defined expected signal states used for calibration. They are separate from the current rule engine’s computed outputs. Real-world evaluation is needed to understand whether the measurements, thresholds, alerts and coordination workflows are useful, reliable and sufficiently low-friction. A neutral signal is not an assurance of safety, and no signal replaces clinical judgment or urgent escalation procedures.</p></div>
          </>}
        </section>
        <footer className={styles.pager}>
          {index > 0 ? <Link className={styles.back} href={chapterLink(selected.number - 1)}><ArrowLeft size={17} aria-hidden="true" /> Previous chapter</Link> : <span />}
          <span className={styles.progressText} aria-label={"Chapter " + selected.number + " of 3"}>{selected.number} / 3</span>
          {index < 2 ? <Link className={styles.next} href={chapterLink(selected.number + 1)}>Next chapter <ArrowRight size={17} aria-hidden="true" /></Link> : <Link className={styles.next} href="/demo">Explore the demo <ArrowRight size={17} aria-hidden="true" /></Link>}
        </footer>
        <p className={styles.disclosure}>SuDo is a fabricated design and calibration scenario; the narrative includes illustrative details. No real client records are presented. The separate interactive demo uses another fictional client. This is not a clinical validation study.</p>
      </article>
    </main>
  );
}
