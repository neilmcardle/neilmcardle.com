import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Film from "../_dark/Film";
import cards from "../_dark/work.module.css";
import { share } from "../shared-metadata";
import Shell from "./Shell";
import { CONTROLS } from "./controls";
import styles from "./controls.module.css";

const title = "Tactile UI · Neil McArdle";
const description =
  "Working interface controls made of mercury, frost, heat and static.";

export const metadata: Metadata = {
  title,
  description,
  ...share({ title, description, path: "/tactile-ui" }),
};

export const viewport: Viewport = { themeColor: "#0d0d0c" };

export default function Page() {
  return (
    <Shell title="Tactile UI" back={{ href: "/", label: "Back" }}>
      <ul className={styles.grid}>
        {CONTROLS.map((control, index) => (
          <li
            key={control.slug}
            className={`${cards.item} ${styles[control.shape]}`}
            style={{ "--i": index } as React.CSSProperties}
          >
            <Link href={`/tactile-ui/${control.slug}`} className={cards.card}>
              <span className={`${cards.frame} ${styles.frame}`}>
                <Film film={control.film} poster={control.poster} />
              </span>
              <span className={cards.title}>{control.title}</span>
              <span className={cards.line}>{control.line}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
