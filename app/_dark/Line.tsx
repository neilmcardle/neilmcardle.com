"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Dots from "./Dots";
import ExperiencePanel from "./ExperiencePanel";
import { useSoundtrack } from "./Soundtrack";
import Featured from "./Featured";
import Writing from "./Writing";
import styles from "./dark.module.css";

const INSTALL = "npx skills@latest add neilmcardle/skills";
const EMAIL = "neil@neilmcardle.com";

const SOCIALS = [
  {
    label: "X",
    href: "https://x.com/BetterNeil",
    path: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/neilmcardle/",
    path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.064 2.064 0 1 1 0-4.128 2.064 2.064 0 0 1 0 4.128zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  },
  {
    label: "GitHub",
    href: "https://github.com/neilmcardle",
    path: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  },
];

export default function Line() {
  const [copiedWhat, setCopiedWhat] = useState<"install" | "email" | null>(
    null,
  );
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (what: "install" | "email") => {
    try {
      await navigator.clipboard.writeText(what === "install" ? INSTALL : EMAIL);
      setCopiedWhat(what);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopiedWhat(null), 1800);
    } catch {
      setCopiedWhat(null);
    }
  };
  const [cv, setCv] = useState<HTMLElement | null>(null);
  const copied = copiedWhat === "install";
  const emailCopied = copiedWhat === "email";

  const soundtrack = useSoundtrack();

  return (
    <main id="main" className={styles.root}>
      <Dots />
      <div className={styles.line}>
        <svg className={styles.mark} viewBox="18 18 27 27" aria-hidden="true">
          <path d="M45 45L32 31.2985V18H45V45Z" />
          <path d="M18 18L32 31.6343L32 45L18 45L18 18Z" />
        </svg>
        <span
          className={styles.avatar}
          data-night={soundtrack.open || undefined}
        >
          <Image
            src="/neil-avatar.webp"
            alt=""
            width={64}
            height={64}
            priority
          />
          <Image
            className={styles.night}
            src="/neil-avatar-night.webp"
            alt=""
            width={64}
            height={64}
            loading="eager"
          />
          <Image
            className={styles.headphones}
            src="/neil-avatar-headphones.webp"
            alt=""
            width={64}
            height={64}
            loading="eager"
          />
        </span>
        <div
          className={styles.intro}
          data-playing={soundtrack.open || undefined}
        >
          <div className={styles.nameRow}>
            <h1 className={styles.name}>Neil McArdle</h1>
          </div>
          <p className={styles.words}>I design the tools designers use.</p>
          {soundtrack.open ? soundtrack.panel : null}
        </div>
        <button
          type="button"
          className={styles.install}
          data-copied={copied ? "" : undefined}
          onClick={() => copy("install")}
          aria-label={
            copied
              ? "Install command copied"
              : `Copy install command: ${INSTALL}`
          }
        >
          <code>{INSTALL}</code>
          <span className={styles.toast} aria-hidden="true">
            Copied
          </span>
        </button>
        <nav className={styles.links} aria-label="Elsewhere">
          <Link
            className={`${styles.cv} ${styles.workLink}`}
            href="/cv"
            aria-expanded={cv ? true : undefined}
            onClick={(event) => {
              if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.button !== 0 ||
                !window.matchMedia("(min-width: 1280px)").matches
              )
                return;
              event.preventDefault();
              setCv(cv ? null : event.currentTarget);
            }}
          >
            Experience
          </Link>
          <span className={styles.divider} aria-hidden="true" />
          {SOCIALS.map(({ label, href, path }) => (
            <a
              key={label}
              className={styles.icon}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${label}, opens in a new tab`}
            >
              <svg
                className={styles.brand}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d={path} />
              </svg>
            </a>
          ))}
          <span
            className={styles.pill}
            data-copied={emailCopied ? "" : undefined}
          >
            <span className={styles.toast} aria-hidden="true">
              Copied
            </span>
            <a
              className={styles.icon}
              href={`mailto:${EMAIL}`}
              aria-label={`Email ${EMAIL}`}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
                <path d="M2.5 4.5 8 9l5.5-4.5" />
              </svg>
            </a>
            <button
              type="button"
              className={`${styles.icon} ${styles.copyIcon}`}
              onClick={() => copy("email")}
              aria-label={
                emailCopied
                  ? "Email address copied"
                  : `Copy email address ${EMAIL}`
              }
            >
              <svg
                className={styles.copyGlyph}
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
                <path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
              </svg>
              <svg
                className={styles.tick}
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <path pathLength={1} d="M3.5 8.5 6.5 11.5 12.5 4.5" />
              </svg>
            </button>
          </span>
          <span className={styles.divider} aria-hidden="true" />
          {soundtrack.button}
          <span className={styles.srOnly} aria-live="polite">
            {emailCopied
              ? "Email address copied"
              : copied
                ? "Install command copied"
                : ""}
          </span>
        </nav>
        <Featured />
        <Link className={styles.more} href="/work">
          More work
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </Link>
        <Writing />
        <Link className={styles.more} href="/writing">
          More writing
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8h10M9 4l4 4-4 4" />
          </svg>
        </Link>
        {cv ? (
          <ExperiencePanel opener={cv} onClose={() => setCv(null)} />
        ) : null}
      </div>
    </main>
  );
}
