import Image from "next/image";
import styles from "../case.module.css";
import CaseStudy from "../CaseStudy";
import Story from "../Story";
import { ADAMS_CHART } from "./chapters";
import { CASES } from "../cases";

export default function AdamsChartCase({ home }: { home?: string }) {
  return (
    <CaseStudy
      home={home}
      title="Adams' Synchronological Chart"
      hero={
        <section
          className={styles.hero}
          aria-label="Adams' Synchronological Chart"
        >
          <a href="/explorations/adams-chart" className={styles.heroLink}>
            <Image
              className={styles.heroImage}
              src="/work/adams-chart/hero.jpg"
              alt="Adams' Synchronological Chart around 650 BC: the coloured streams of Assyria, Babylon, Egypt, Judah and Persia under an illustrated band, with the blue year line at 650 BC"
              fill
              priority
              sizes="100vw"
            />
            <span className={styles.heroOpen}>
              Open the chart
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </span>
          </a>
        </section>
      }
      action={{ href: "/explorations/adams-chart", label: "Open the chart" }}
      overview={CASES["adams-chart"].overview}
      facts={[
        { label: "When", value: CASES["adams-chart"].when },
        {
          label: "Role",
          value: "Direction and design, built with Claude Code",
        },
        {
          label: "Scan",
          value: (
            <a
              href="https://www.davidrumsey.com/luna/servlet/s/qe3j3h"
              rel="noopener"
            >
              David Rumsey Map Collection
            </a>
          ),
        },
      ]}
      brief={<Story chapters={ADAMS_CHART} />}
      frames={[]}
    />
  );
}
