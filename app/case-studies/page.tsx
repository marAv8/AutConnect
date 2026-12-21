import type { Metadata } from "next";
import Link from "next/link";
import styles from "./case-study.module.css";

export const metadata: Metadata = {
  title: "Case study | AutConnect",
  description: "AutConnect's case study is in development.",
};

export default function CaseStudiesPage() {
  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="AutConnect public navigation">
        <Link className={styles.brand} href="/login">AutConnect</Link>
        <div><Link href="/demo">Demo</Link><Link href="/login">Sign in</Link></div>
      </nav>
      <section className={styles.content}>
        <h1>Case study</h1>
        <p>In development.</p>
        <Link href="/demo">Explore the demo</Link>
      </section>
    </main>
  );
}
