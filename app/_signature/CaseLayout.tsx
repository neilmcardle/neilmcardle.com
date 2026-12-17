import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Action, Fact, Frame } from "@/app/work/CaseStudy";
import Shell from "./Shell";
import Header from "./Header";
import SignOff from "./SignOff";
import ScrollHint from "./ScrollHint";
import Zoom from "./Zoom";
import shell from "./signature.module.css";
import styles from "./case.module.css";

function Lead({ text }: { text: string }) {
  const match = text.match(/^(.+?[.!?])\s+(\S[\s\S]*)$/);
  if (!match) return <span className={styles.lead}>{text}</span>;
  return (
    <>
      <span className={styles.lead}>{match[1]}</span> {match[2]}
    </>
  );
}

export default function CaseLayout({
  hero,
  title,
  overview,
  facts,
  frames,
  home = "/",
  brief,
  action,
  children,
}: {
  brief?: ReactNode;
  action?: Action;
  hero: ReactNode;
  title?: string;
  overview: string;
  facts?: Fact[];
  frames: Frame[];
  home?: string;
  children?: ReactNode;
}) {
  return (
    <Shell>
      <div className={styles.bar}>
        <Header
          home={home}
          back={home === "/" ? "/work" : `${home}#work`}
          nav={false}
        />
      </div>
      <main id="main">
        {hero}
        <ScrollHint target="overview" />
        <section id="overview" className={`${shell.wrap} ${styles.intro}`}>
          <div>
            {title ? <h1 className={styles.title}>{title}</h1> : null}
            {action ? (
              <a href={action.href} className={styles.action}>
                {action.label}
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </a>
            ) : null}
          </div>
          <div>
            <p className={styles.overview}>
              <Lead text={overview} />
            </p>
            {facts ? (
              <dl className={styles.facts}>
                {facts.map((fact) => (
                  <div key={fact.label} className={styles.fact}>
                    <dt>{fact.label}</dt>
                    <dd>{fact.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        </section>
        {brief}
        <div className={`${shell.wrap} ${styles.frames}`}>
          {frames.map((frame) => {
            if (frame.kind === "pair")
              return (
                <div key={frame.items[0].src} className={styles.pair}>
                  {frame.items.map((item) => (
                    <div key={item.src} className={styles.card}>
                      <Image
                        data-zoom=""
                        className={styles.frame}
                        src={item.src}
                        alt={item.alt}
                        width={1360}
                        height={1700}
                        sizes="(max-width: 720px) 100vw, 530px"
                      />
                    </div>
                  ))}
                </div>
              );
            if (frame.kind === "custom")
              return (
                <div
                  key={frame.id}
                  className={`${styles.card} ${styles.plate}`}
                >
                  {frame.node}
                </div>
              );
            if (frame.kind === "film")
              return (
                <div key={frame.src} className={styles.card}>
                  <video
                    className={styles.frame}
                    src={frame.src}
                    poster={frame.poster}
                    aria-label={frame.label}
                    controls
                    playsInline
                    preload="none"
                  />
                </div>
              );
            return (
              <div key={frame.src} className={styles.card}>
                <Image
                  data-zoom=""
                  className={styles.frame}
                  src={frame.src}
                  alt={frame.alt}
                  width={2400}
                  height={1350}
                  sizes="(max-width: 1120px) 100vw, 1072px"
                />
              </div>
            );
          })}
          {children}
          <div className={styles.ending}>
            <Link
              className={styles.back}
              href={`${home.replace(/\/$/, "")}/work`}
            >
              All work
            </Link>
          </div>
        </div>
      </main>
      <SignOff />
      <Zoom />
    </Shell>
  );
}
