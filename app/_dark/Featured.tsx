"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import Link from "next/link";
import styles from "./featured.module.css";

const views = () => import("../work/ProjectViews");

const ProjectPanel = dynamic(() => views().then((m) => m.ProjectPanel), {
  ssr: false,
  loading: () => <div className={styles.waiting} />,
});

const ProjectFull = dynamic(() => views().then((m) => m.ProjectFull), {
  ssr: false,
});

type Work = {
  id: string;
  title: string;
  line: string;
  mark: ReactNode;
  href?: string;
};

const WORK: Work[] = [
  {
    id: "performance-ui",
    title: "Performance UI",
    line: "A design system written for agents",
    mark: (
      <svg viewBox="0 0 24 24" className={styles.stroke}>
        <path d="M4.5 16a8 8 0 1 1 15 0" />
        <path d="M12 14l4-5" />
      </svg>
    ),
  },
  {
    id: "avis",
    title: "Avis",
    line: "Streamlining car rental checkout",
    mark: (
      <img src="/logos/avis-mark-white.png" alt="" className={styles.logo} />
    ),
  },
  {
    id: "adams-chart",
    title: "Adams' Synchronological Chart",
    line: "A UI experiment in searching a physical document",
    mark: (
      <svg viewBox="0 0 24 24" className={styles.stroke}>
        <path d="M4 8h5M15 8h5M4 12h5M15 12h5M4 16h5M15 16h5" />
        <path d="M12 4v16" />
      </svg>
    ),
  },
];

const ROW = 68;
const WIDE = "(min-width: 1280px)";

export default function Featured() {
  const [hover, setHover] = useState<number | null>(null);
  const [last, setLast] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [full, setFull] = useState(false);
  const close = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const show = (id: string, from: HTMLElement) => {
    opener.current = from;
    setLeaving(false);
    setOpen(id);
    requestAnimationFrame(() => close.current?.focus({ preventScroll: true }));
  };

  const hide = () => {
    if (!open || leaving) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLeaving(true);
    window.setTimeout(
      () => {
        setOpen(null);
        setLeaving(false);
        opener.current?.focus({ preventScroll: true });
      },
      calm ? 0 : 160,
    );
  };

  useEffect(() => {
    if (!open || full) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      if (!event.state?.project) setFull(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const expand = () => {
    if (!open) return;
    setFull(true);
    window.history.pushState(
      { ...window.history.state, project: open },
      "",
      `/work/${open}`,
    );
  };

  const shrink = () => {
    if (window.history.state?.project) window.history.back();
    setFull(false);
  };

  const shown = hover ?? last;
  const current = WORK.find((w) => w.id === open);

  return (
    <>
      <nav className={styles.card} aria-label="Selected work">
        <span
          aria-hidden="true"
          className={`${styles.glide} ${hover !== null ? styles.on : ""}`}
          style={{ transform: `translateY(${shown * ROW}px)` }}
        />
        {WORK.map((work, index) => (
          <Link
            key={work.id}
            href={work.href ?? `/work/${work.id}`}
            className={`${styles.row} ${open === work.id ? styles.current : ""}`}
            style={{ "--i": index } as React.CSSProperties}
            aria-current={open === work.id ? "true" : undefined}
            onPointerEnter={() => {
              setHover(index);
              setLast(index);
              if (!work.href) void views();
            }}
            onPointerLeave={() => setHover(null)}
            onFocus={() => {
              setHover(index);
              setLast(index);
            }}
            onBlur={() => setHover(null)}
            onClick={(event) => {
              if (
                work.href ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.button !== 0 ||
                !window.matchMedia(WIDE).matches
              )
                return;
              event.preventDefault();
              if (open === work.id) hide();
              else show(work.id, event.currentTarget);
            }}
          >
            <span className={styles.tile}>{work.mark}</span>
            <span className={styles.text}>
              <span className={styles.title}>{work.title}</span>
              <span className={styles.line}>{work.line}</span>
            </span>
            <svg
              className={styles.arrow}
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </Link>
        ))}
      </nav>

      {open && current
        ? createPortal(
            <aside
              className={`${styles.panel} ${leaving ? styles.leaving : ""}`}
              aria-label={current.title}
            >
              <div className={styles.head}>
                <span className={styles.headTile}>{current.mark}</span>
                <span className={styles.headTitle}>{current.title}</span>
                <button
                  type="button"
                  className={styles.headButton}
                  onClick={expand}
                  aria-label="Expand to full screen"
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M9.5 2.5h4v4M13.5 2.5L9 7M6.5 13.5h-4v-4M2.5 13.5L7 9" />
                  </svg>
                </button>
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
                <ProjectPanel key={open} id={open} />
                <Link href={`/work/${open}`} className={styles.page}>
                  Read the full case study
                </Link>
              </div>
            </aside>,
            document.body,
          )
        : null}

      {open && full ? (
        <ProjectFull
          id={open}
          onShrink={shrink}
          onClose={() => {
            shrink();
            hide();
          }}
        />
      ) : null}
    </>
  );
}
