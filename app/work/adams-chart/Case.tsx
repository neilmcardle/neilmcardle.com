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
          <Image
            className={styles.heroImage}
            src="/work/adams-chart/hero.jpg"
            alt="Adams' Synchronological Chart around 650 BC: the coloured streams of Assyria, Babylon, Egypt, Judah and Persia under an illustrated band, with the blue year line at 650 BC"
            fill
            priority
            sizes="100vw"
          />
        </section>
      }
      overview={CASES["adams-chart"].overview}
      facts={[
        { label: "When", value: CASES["adams-chart"].when },
        {
          label: "Role",
          value: "Direction and design, built with Claude Code",
        },
        {
          label: "Live",
          value: <a href="/explorations/adams-chart">Open the chart</a>,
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
