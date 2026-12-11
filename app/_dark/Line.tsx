"use client";

import { useEffect, useRef, useState } from "react";
import Dots from "./Dots";
import styles from "./dark.module.css";

const INSTALL = "npx skills@latest add neilmcardle/skills";

export default function Line() {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main id="main" className={styles.root}>
      <Dots />
      <div className={styles.line}>
        <svg className={styles.mark} viewBox="18 18 27 27" aria-hidden="true">
          <path d="M45 45L32 31.2985V18H45V45Z" />
          <path d="M18 18L32 31.6343L32 45L18 45L18 18Z" />
        </svg>
        <div className={styles.intro}>
          <div className={styles.nameRow}>
            <h1 className={styles.name}>Neil McArdle</h1>
            <a
              className={styles.cv}
              href="/cv"
              target="_blank"
              rel="noopener"
              aria-label="CV (opens in a new tab)"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
              </svg>
            </a>
          </div>
          <p className={styles.words}>I design the tools designers use.</p>
        </div>
        <button
          type="button"
          className={styles.install}
          onClick={copy}
          aria-label={
            copied
              ? "Install command copied"
              : `Copy install command: ${INSTALL}`
          }
        >
          <code>{INSTALL}</code>
          <span className={styles.copied} aria-live="polite">
            {copied ? "Copied" : ""}
          </span>
        </button>
      </div>
    </main>
  );
}
