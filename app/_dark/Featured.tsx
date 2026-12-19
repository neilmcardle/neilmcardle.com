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

const MAKEEBOOK =
  "M26.16 20.88C26.16 17.44 25.76 15.72 24.96 15.72C24.24 15.72 23.2 16.72 21.84 18.72C20.56 20.72 19.16 22.72 17.64 24.72C16.12 26.8 14.72 27.84 13.44 27.84C12.72 27.84 11.6 26.56 10.08 24C8.64 21.44 7.04 18.92 5.28 16.44C3.52 13.88 1.96 12.6 0.6 12.6C0.2 12.6 0 12.4 0 12C0 10.72 1.52 8.4 4.56 5.04C7.6 1.68 9.76 0 11.04 0C12.4 0 14.36 2.08 16.92 6.24C19.56 10.4 21.32 12.48 22.2 12.48C23.08 12.48 24.84 10.84 27.48 7.560C30.2 4.28 32.32 2.64 33.84 2.64C35.44 2.64 36.6 3.28 37.32 4.56C38.12 5.76 38.56 7.08 38.64 8.52C38.8 9.96 38.96 11.32 39.12 12.6C39.28 13.8 39.6 14.4 40.08 14.4C40.88 14.4 42.92 12.44 46.2 8.52C49.56 4.52 52 2.52 53.52 2.52C55.2 2.52 58 5.04 61.92 10.08C63.36 12 65.16 13.76 67.32 15.36C69.56 16.88 71.4 17.64 72.84 17.64C74.28 17.64 75.68 17.4 77.04 16.92C78.4 16.44 79.56 16.2 80.52 16.2C81.48 16.2 81.96 16.52 81.96 17.16C81.96 17.48 81.8 17.76 81.48 18C81.24 18.24 80.56 18.88 79.44 19.92C78.4 20.88 77.52 21.640 76.8 22.2C76.16 22.76 75.2 23.52 73.92 24.48C72.72 25.52 71.68 26.32 70.8 26.88C68.4 28.32 66.12 29.04 63.96 29.04C61.88 29.04 59.52 27.84 56.88 25.44C54.32 23.12 52.08 20.8 50.16 18.48C48.32 16.08 46.96 14.88 46.08 14.88C45.2 14.88 43.760 16.08 41.76 18.48C39.84 20.88 37.84 23.28 35.76 25.68C33.76 28.08 32 29.28 30.48 29.28C29.04 29.28 27.92 28.6 27.12 27.24C26.4 25.88 26.04 24.4 26.04 22.8L26.16 20.88Z";

type Work = {
  id: string;
  title: string;
  line: string;
  mark: ReactNode;
  href?: string;
};

const WORK: Work[] = [
  {
    id: "makeebook",
    title: "Book Mind",
    line: "An author's AI assistant inside makeEbook",
    mark: (
      <svg viewBox="0 0 100 100" className={styles.fill}>
        <path transform="translate(10 35.71) scale(0.97608)" d={MAKEEBOOK} />
      </svg>
    ),
  },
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
    id: "tactile-ui",
    title: "Tactile UI",
    line: "Controls made of mercury, frost, heat and static",
    href: "/tactile-ui",
    mark: (
      <svg viewBox="0 0 24 24" className={styles.stroke}>
        <g transform="rotate(20 12 12)">
          <rect x="2.5" y="8.5" width="19" height="7" rx="3.5" />
          <path d="M12 13h5.5" />
        </g>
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
