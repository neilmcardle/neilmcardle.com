import Link from "next/link";
import Dots from "./Dots";
import styles from "./dark.module.css";

const WORK = [
  {
    title: "Avis",
    line: "Streamlining car rental checkout",
    href: "/work/avis",
  },
  {
    title: "Performance UI",
    line: "A design system written for agents",
    href: "/work/performance-ui",
  },
  {
    title: "Adams' Synchronological Chart",
    line: "A UI experiment in searching a physical document",
    href: "/work/adams-chart",
  },
  {
    title: "Book Mind",
    line: "An author's AI assistant inside makeEbook",
    href: "/work/makeebook",
  },
];

const WRITING = [
  {
    title: "A History of Design Tools",
    line: "Sixty years, from Sketchpad to the prompt",
    href: "/writing/history-of-design-tools",
  },
  {
    title: "What designers are saying",
    line: "A year of design talk, counted and read",
    href: "/writing/what-designers-are-saying",
  },
  {
    title: "A Brief History of UI",
    line: "Sixty years of interfaces",
    href: "/explorations/history-of-ui",
  },
];

type Entry = { title: string; line: string; href: string };

function List({ items }: { items: Entry[] }) {
  return (
    <ul className={styles.work}>
      {items.map(({ title, line, href }) => (
        <li key={href}>
          <Link href={href} className={styles.workItem}>
            <span className={styles.workTitle}>{title}</span>
            <span className={styles.workText}>{line}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function WorkList() {
  return (
    <main id="main" className={styles.root}>
      <Dots />
      <div className={`${styles.line} ${styles.workLine}`}>
        <Link href="/" className={styles.home} aria-label="Neil McArdle, home">
          <svg className={styles.mark} viewBox="18 18 27 27" aria-hidden="true">
            <path d="M45 45L32 31.2985V18H45V45Z" />
            <path d="M18 18L32 31.6343L32 45L18 45L18 18Z" />
          </svg>
        </Link>
        <h1 className={styles.name}>Work</h1>
        <List items={WORK} />
        <h2 className={`${styles.name} ${styles.section}`}>Writing</h2>
        <List items={WRITING} />
        <nav className={styles.links} aria-label="Back">
          <Link href="/" className={styles.cv}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M13 8H3.5M7.5 4 3.5 8l4 4" />
            </svg>
            Back
          </Link>
        </nav>
      </div>
    </main>
  );
}
