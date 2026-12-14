import styles from "./featured.module.css";

const X_MARK =
  "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z";

const ARTICLES = [
  {
    title: "The next handoff is a SKILL.md",
    line: "A skill is now a design deliverable",
    href: "https://x.com/BetterNeil/status/2132620757058678890",
  },
];

export default function Writing() {
  return (
    <section className={`${styles.card} ${styles.solo}`} aria-label="Writing">
      {ARTICLES.map((article) => (
        <a
          key={article.href}
          href={article.href}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.row}
          style={{ "--i": 0 } as React.CSSProperties}
          aria-label={`${article.title}, an article on X, opens in a new tab`}
        >
          <span className={styles.tile}>
            <svg viewBox="0 0 24 24" className={styles.fill}>
              <path d={X_MARK} transform="translate(3.6 3.6) scale(0.7)" />
            </svg>
          </span>
          <span className={styles.text}>
            <span className={styles.title}>{article.title}</span>
            <span className={styles.line}>{article.line}</span>
          </span>
          <span className={styles.kind} aria-hidden="true">
            Article
          </span>
          <svg className={styles.arrow} viewBox="0 0 16 16" aria-hidden="true">
            <path d="M5 11l6-6M6 5h5v5" />
          </svg>
        </a>
      ))}
    </section>
  );
}
