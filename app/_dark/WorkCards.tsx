import Link from "next/link";
import { media } from "@/lib/media";
import Film from "./Film";
import styles from "./work.module.css";

const CARDS = [
  {
    title: "Book Mind",
    line: "An author's AI assistant inside makeEbook",
    href: "/work/makeebook",
    film: media("/work/book-mind/loop.mp4"),
    poster: "/work/makeebook/book-mind-poster.webp",
  },
  {
    title: "Performance UI",
    line: "A design system written for agents",
    href: "/work/performance-ui",
    film: media("/work/performance-ui/loop.mp4"),
    poster: "/work/performance-ui/poster.webp",
  },
  {
    title: "Avis",
    line: "Streamlining car rental checkout",
    href: "/work/avis",
    film: media("/home/avis.mp4"),
    poster: "/work/avis/poster.webp",
  },
];

export default function WorkCards() {
  return (
    <ul className={styles.grid}>
      {CARDS.map((card, index) => (
        <li
          key={card.href}
          className={styles.item}
          style={{ "--i": index } as React.CSSProperties}
        >
          <Link href={card.href} className={styles.card}>
            <span className={styles.frame}>
              <Film film={card.film} poster={card.poster} />
            </span>
            <span className={styles.title}>{card.title}</span>
            <span className={styles.line}>{card.line}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
