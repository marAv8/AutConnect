import Link from "next/link";
import type { CSSProperties } from "react";
import styles from "./AuthHeader.module.css";

type Props = {
  wordmark?: boolean;
  caseStudy?: boolean;
};

export default function AuthHeader({ wordmark = false, caseStudy = false }: Props) {
  return (
    <header className="auth-brand-header" aria-label="AutConnect">
      {wordmark ? (
        <div className="auth-wordmark" aria-label="AutConnect">
          <span aria-hidden="true" className="brand-mark-light">Aut</span>
          <span aria-hidden="true" className="brand-mark-strong">Connect</span>
        </div>
      ) : (
        <div className="app-user-header-logo" aria-label="AutConnect">
          <span aria-hidden="true" className="brand-mark-light">A</span>
          <span aria-hidden="true" className="brand-mark-strong">C</span>
        </div>
      )}
      {caseStudy && (
        <nav className={styles.publicLinks} aria-label="Explore AutConnect">
        <Link className="auth-case-study" href="/demo" prefetch={false}>
          <span className={styles.orbit} aria-hidden="true">
            <span />
            {[0, 60, 120, 180, 240, 300].map((angle, index) => (
              <span
                key={angle}
                style={{
                  transform: `rotate(${angle}deg) translateY(-9.5px) rotate(-${angle}deg)`,
                  "--marble-stagger": `${index * 45}ms`,
                } as CSSProperties}
              />
            ))}
          </span>
          Demo
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path d="m5 2.5 4.5 4.5L5 11.5" fill="none" stroke="currentColor"
              strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <Link className="auth-case-study" href="/case-studies" prefetch={false}>Case study</Link>
        </nav>
      )}
    </header>
  );
}
