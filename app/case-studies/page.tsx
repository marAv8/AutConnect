import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import carousel from "./field-observation.png";
import styles from "./case-study.module.css";

const chapters = [
  {
    title: "A child’s experience is continuous, even when the people supporting them change",
    content: (
      <>
        <h2>Meet SuDo</h2>
        <p>
          SuDo is a fictional school-aged child with strong academic skills.
          Staying focused, managing impulses and switching activities can make
          it hard for him to show what he knows.
        </p>
        <p>
          Predictable routines and one-on-one support seemed to help SuDo.
          In a new classroom, routines changed and support became less consistent.
        </p>
        <h2>Different parts of SuDo’s day</h2>
        <p>
          His caregiver knows how the morning went. His teacher sees him in class.
          His therapists see how he handles daily tasks, communicates and works
          independently.
        </p>
        <p>
          In AutConnect, authorized team members can share observations in
          SuDo’s record and read the context relevant to their role.
        </p>
      </>
    ),
  },
  {
    title: "The space between providers",
    content: (
      <>
        <h2>What changed in the classroom?</h2>
        <p>
          In late September, SuDo’s routine varied and his behavioral support
          was often interrupted. He also struggled to use familiar skills in new settings.
        </p>
        <p>
          Was the team seeing a change in SuDo, a change in his support, or both?
        </p>
        <h2>Case Support</h2>
        <p>
          A provider can flag a concern in SuDo’s record without waiting for
          the next meeting. A supervisor can acknowledge the request, respond
          and track follow-up there. Acknowledging it leaves the issue open.
        </p>
        <h2>A proposed next step</h2>
        <p>
          The school and agency would agree on roles and schedules, then
          check whether SuDo gets the planned support.
        </p>
      </>
    ),
  },
  {
    title: "Making observations meaningful",
    content: (
      <>
        <h2>What counts as progress?</h2>
        <p>
          Joining an activity or communicating with less help could be progress
          for SuDo. A teacher can record how often that happens and what help
          he needs. These notes complement formal measurements in therapy.
        </p>
        <h2>What does a signal mean?</h2>
        <p>
          Fixed rules flag patterns for a supervisor. Red calls for priority
          review, amber signals concern and blue highlights progress. Neutral
          means no rule was triggered, sometimes because information is missing.
        </p>
        <p>
          Supervisors can review the observations behind a signal. Signals
          are separate from note status and Case Support requests. They can’t
          replace clinical judgment or urgent action.
        </p>
        <h2>What still needs to be learned</h2>
        <p>
          SuDo’s fictional case lets us compare the signals people expected
          with those the rules produce. We still need to test whether the
          alerts are reliable and the follow-up process works for real teams.
        </p>
      </>
    ),
  },
  {
    title: "Field Observation",
    preview: true,
    content: (
      <div className={styles.preview}>
        <a
          className={styles.capture}
          href={carousel.src}
          aria-label="View full Field Observation screenshot"
          aria-describedby="carousel-image"
        >
          <Image
            id="carousel-image"
            src={carousel}
            unoptimized
            loading="eager"
            alt="The supervisor’s carousel shows ReVa surrounded by six team members, with a plus beside Iris, the supervisor."
          />
          <span aria-hidden="true"><Expand size={19} /></span>
        </a>
        <Link className={styles.demo} href="/demo">Demo</Link>
      </div>
    ),
  },
];

type PageProps = { searchParams: Promise<{ chapter?: string | string[] }> };

async function currentChapter({ searchParams }: PageProps) {
  const { chapter } = await searchParams;
  const number = Number(chapter);
  return chapter === String(number) && chapters[number - 1] ? number : 1;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const number = await currentChapter(props);
  return {
    title: `${chapters[number - 1].title} | AutConnect`,
    description: "A fictional case study about sharing observations and coordinating care across SuDo’s day.",
  };
}

function ChapterNav({ number, label }: { number: number; label: string }) {
  function chevron(step: -1 | 1) {
    const target = number + step;
    const Icon = step === -1 ? ChevronLeft : ChevronRight;
    const icon = <Icon size={25} strokeWidth={2.15} aria-hidden="true" />;
    if (target < 1 || target > chapters.length) {
      return <span className={styles.unavailable} aria-hidden="true">{icon}</span>;
    }
    return (
      <a
        href={target === 1 ? "/case-studies" : `/case-studies?chapter=${target}`}
        aria-label={step === -1 ? "Previous chapter" : "Next chapter"}
        rel={step === -1 ? "prev" : "next"}
      >
        {icon}
      </a>
    );
  }

  return (
    <nav className={styles.pager} aria-label={label}>
      {chevron(-1)}
      <span aria-current="page">{number} / {chapters.length}</span>
      {chevron(1)}
    </nav>
  );
}

export default async function CaseStudiesPage(props: PageProps) {
  const number = await currentChapter(props);
  const chapter = chapters[number - 1];
  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="AutConnect public navigation">
        <Link className={styles.brand} href="/login">AutConnect</Link>
        <Link href="/demo">Demo</Link>
        <Link href="/login">Sign in</Link>
      </nav>
      <article className={styles.document} data-preview={chapter.preview} aria-labelledby="case-title">
        <header className={styles.header}>
          {chapter.preview ? (
            <h1 id="case-title">{chapter.title}</h1>
          ) : (
            <p>Case study · SuDo</p>
          )}
          <span className={styles.fictional}>Fictional case</span>
          <ChapterNav number={number} label="Case study chapters" />
        </header>
        {chapter.preview ? (
          chapter.content
        ) : (
          <div className={styles.prose}>
            <h1 id="case-title">{chapter.title}</h1>
            {chapter.content}
          </div>
        )}
        <footer className={styles.footer}>
          <ChapterNav number={number} label="End of chapter" />
        </footer>
      </article>
    </main>
  );
}
