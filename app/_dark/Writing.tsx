import styles from "./featured.module.css";

type Article = {
  title: string;
  line: string;
  href: string;
  eyes?: boolean;
  label?: string;
};

const ARTICLES: Article[] = [
  {
    title: "Digital Builders at Cafe Bot",
    line: "Who I met at Grind and what they're building",
    href: "https://x.com/BetterNeil/article/2133017243759849733",
    eyes: true,
  },
  {
    title: "The next handoff is a SKILL.md",
    line: "A skill is now a design deliverable",
    href: "https://x.com/BetterNeil/status/2132620757058678890",
    label: ".md",
  },
];

export default function Writing() {
  return (
    <section className={`${styles.card} ${styles.solo}`} aria-label="Writing">
      {ARTICLES.map((article, index) => (
        <a
          key={article.href}
          href={article.href}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.row}
          style={{ "--i": index } as React.CSSProperties}
          aria-label={`${article.title}, an article on X, opens in a new tab`}
        >
          {article.eyes ? (
            <span className={styles.tile}>
              <svg viewBox="0 0 24 24" className={styles.fill}>
                <rect x="6.4" y="7" width="4.6" height="10" rx="2.3" />
                <rect x="13" y="7" width="4.6" height="10" rx="2.3" />
              </svg>
            </span>
          ) : (
            <span className={`${styles.tile} ${styles.mono}`}>
              {article.label}
            </span>
          )}
          <span className={styles.text}>
            <span className={styles.title}>{article.title}</span>
            <span className={styles.line}>{article.line}</span>
          </span>
          <span className={styles.kind} aria-hidden="true">
            X article
          </span>
          <svg className={styles.arrow} viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5 11l6-6M6 5h5v5" />
          </svg>
        </a>
      ))}
    </section>
  );
}
