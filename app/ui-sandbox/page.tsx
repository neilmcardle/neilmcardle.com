import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Film from "../_dark/Film";
import cards from "../_dark/work.module.css";
import { share } from "../shared-metadata";
import Shell from "./Shell";
import { CONTROLS } from "./controls";
import styles from "./controls.module.css";

const title = "UI Sandbox · Neil McArdle";
const description =
  "Physical interface controls you can play with, from a mercury spirit level to a charged dome.";

export const metadata: Metadata = {
  title,
  description,
  ...share({ title, description, path: "/ui-sandbox" }),
};

export const viewport: Viewport = { themeColor: "#0d0d0c" };

export default function Page() {
  return (
    <Shell title="UI Sandbox" back={{ href: "/", label: "Back" }}>
      <ul className={styles.grid}>
        {CONTROLS.map((control, index) => (
          <li
            key={control.slug}
            className={`${cards.item} ${styles[control.shape]}`}
            style={{ "--i": index } as React.CSSProperties}
          >
            <Link href={`/ui-sandbox/${control.slug}`} className={cards.card}>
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
