import Link from "next/link";
import Dots from "./Dots";
import WorkCards from "./WorkCards";
import styles from "./dark.module.css";

export default function WorkList() {
  return (
    <main id="main" className={styles.root}>
      <Dots />
      <div className={`${styles.line} ${styles.workWide}`}>
        <Link href="/" className={styles.home} aria-label="Neil McArdle, home">
          <svg className={styles.mark} viewBox="18 18 27 27" aria-hidden="true">
            <path d="M45 45L32 31.2985V18H45V45Z" />
            <path d="M18 18L32 31.6343L32 45L18 45L18 18Z" />
          </svg>
        </Link>
        <h1 className={styles.name}>Work</h1>
        <nav className={`${styles.links} ${styles.backRow}`} aria-label="Back">
          <Link href="/" className={styles.cv}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M13 8H3.5M7.5 4 3.5 8l4 4" />
            </svg>
            Back
          </Link>
        </nav>
        <WorkCards />
      </div>
    </main>
  );
}
