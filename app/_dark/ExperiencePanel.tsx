"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { STORIES, WRITING } from "../_home/data";
import { CV_PDF, EDUCATION, EXPERIENCE, PROJECTS } from "../_home/experience";
import styles from "./featured.module.css";

const WRITES = [...WRITING, ...STORIES];

export default function ExperiencePanel({
  onClose,
  opener,
}: {
  onClose: () => void;
  opener: HTMLElement | null;
}) {
  const [leaving, setLeaving] = useState(false);
  const close = useRef<HTMLButtonElement>(null);

  const hide = () => {
    if (leaving) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLeaving(true);
    window.setTimeout(
      () => {
        onClose();
        opener?.focus({ preventScroll: true });
      },
      calm ? 0 : 160,
    );
  };

  useEffect(() => {
    close.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return createPortal(
    <aside
      className={`${styles.panel} ${styles.left} ${leaving ? styles.leaving : ""}`}
      aria-label="Experience"
    >
      <div className={styles.head}>
        <span className={styles.headTitle}>Experience</span>
        <a href={CV_PDF} download className={styles.headPill}>
          Download PDF
        </a>
        <button
          ref={close}
          type="button"
          className={styles.headButton}
          onClick={hide}
          aria-label="Close"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
          </svg>
        </button>
      </div>
      <div className={styles.body}>
        <p className={styles.say}>
          I&rsquo;m Neil, a product designer and builder in London. I design at
          Avis.
        </p>

        <section className={styles.cvSection}>
          <h2 className={styles.cvLabel}>Roles</h2>
          <ul className={styles.cvList}>
            {EXPERIENCE.map((role) => (
              <li key={role.id} className={styles.cvRole}>
                <p className={styles.cvPair}>
                  <span className={styles.cvName}>{role.company}</span>
                  <span className={styles.cvWhen}>{role.when}</span>
                </p>
                <p className={styles.cvTitle}>{role.title}</p>
                <p className={styles.cvNote}>{role.note}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.cvSection}>
          <h2 className={styles.cvLabel}>Projects</h2>
          <ul className={styles.cvList}>
            {PROJECTS.map((p) => (
              <li key={p.title} className={styles.cvPair}>
                <span className={styles.cvName}>{p.title}</span>
                <a
                  href={p.href}
                  className={styles.cvLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {p.show}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.cvSection}>
          <h2 className={styles.cvLabel}>Writing</h2>
          <ul className={styles.cvList}>
            {WRITES.map((p) => (
              <li key={p.title} className={styles.cvPair}>
                <Link href={p.href} className={styles.cvName}>
                  {p.title}
                </Link>
                <span className={styles.cvWhen}>
                  {(p.line ?? "").replace(/\.$/, "")}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.cvSection}>
          <h2 className={styles.cvLabel}>Education</h2>
          <ul className={styles.cvList}>
            {EDUCATION.map((e) => (
              <li key={e.course} className={styles.cvRole}>
                <p className={styles.cvPair}>
                  <span className={styles.cvName}>{e.course}</span>
                  <span className={styles.cvWhen}>{e.when}</span>
                </p>
                <p className={styles.cvTitle}>{e.school}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </aside>,
    document.body,
  );
}
