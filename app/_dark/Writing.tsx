import Link from "next/link";
import styles from "./featured.module.css";

type Article = {
  title: string;
  line: string;
  href: string;
  eyes?: boolean;
  label?: string;
  mark?: React.ReactNode;
};

const ARTICLES: Article[] = [
  {
    title: "The next handoff is a SKILL.md",
    line: "A skill is now a design deliverable",
    href: "https://x.com/BetterNeil/status/2132620757058678890",
    label: ".md",
  },
  {
    title: "Digital Builders at Cafe Bot",
    line: "Who I met at Grind and what they're building",
    href: "https://x.com/BetterNeil/article/2133017243759849733",
    eyes: true,
  },
];

const ESSAYS: Article[] = [
  {
    title: "A History of Design Tools",
    line: "Sixty years, from Sketchpad to the prompt",
    href: "/writing/history-of-design-tools",
    mark: (
      <svg viewBox="0 0 24 24" className={styles.stroke}>
        <path d="M12 4l6 9-6 7-6-7 6-9z" />
        <path d="M12 4v8" />
        <circle cx="12" cy="13" r="1.4" />
      </svg>
    ),
  },
  {
    title: "A Brief History of UI",
    line: "Sixty years of interfaces",
    href: "/explorations/history-of-ui",
    mark: (
      <svg viewBox="0 0 24 24" className={styles.stroke}>
        <rect x="4" y="5" width="16" height="14" rx="2" />
        <path d="M4 9h16" />
        <path d="M7 7h.01M9.5 7h.01" />
      </svg>
    ),
  },
];

function Tile({ article }: { article: Article }) {
  if (article.mark) {
    return <span className={styles.tile}>{article.mark}</span>;
  }
  if (article.eyes) {
    return (
      <span className={styles.tile}>
        <svg viewBox="0 0 24 24" className={styles.fill}>
          <g className={styles.glance}>
            <g className={styles.blink}>
              <rect x="6.4" y="7" width="4.6" height="10" rx="2.3" />
              <rect x="13" y="7" width="4.6" height="10" rx="2.3" />
            </g>
          </g>
        </svg>
      </span>
    );
  }
  return (
    <span className={`${styles.tile} ${styles.mono}`}>{article.label}</span>
  );
}

function Text({ article }: { article: Article }) {
  return (
    <span className={styles.text}>
      <span className={styles.title}>{article.title}</span>
      <span className={styles.line}>{article.line}</span>
    </span>
  );
}

export default function Writing({ essays = false }: { essays?: boolean }) {
  const items = essays ? [...ARTICLES, ...ESSAYS] : ARTICLES;
  return (
    <section className={`${styles.card} ${styles.solo}`} aria-label="Writing">
      {items.map((article, index) => {
        const style = { "--i": index } as React.CSSProperties;
        if (article.href.startsWith("/")) {
          return (
            <Link
              key={article.href}
              href={article.href}
              className={styles.row}
              style={style}
            >
              <Tile article={article} />
              <Text article={article} />
              <span className={styles.kind} aria-hidden="true">
                Essay
              </span>
              <svg
                className={styles.arrow}
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </Link>
          );
        }
        return (
          <a
            key={article.href}
            href={article.href}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.row}
            style={style}
            aria-label={`${article.title}, an article on X, opens in a new tab`}
          >
            <Tile article={article} />
            <Text article={article} />
            <span className={styles.kind} aria-hidden="true">
              X article
            </span>
            <svg
              className={styles.arrow}
              viewBox="0 0 16 16"
              aria-hidden="true"
            >
              <path d="M5 11l6-6M6 5h5v5" />
            </svg>
          </a>
        );
      })}
    </section>
  );
}
