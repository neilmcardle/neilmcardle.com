import type { Metadata } from "next";
import Link from "next/link";

import { Demo } from "./Demo";
import { Transcript } from "./Transcript";
import { SAMPLE_TRANSCRIPT } from "./_lib/sample";
import "./granary.css";

export const metadata: Metadata = {
  title: "Make meeting to-dos editable and actionable · Neil McArdle",
  description:
    "A design study: checking AI action items against the line they came from.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <div className="gx">
      <main>
        <p className="by">
          A design study by <Link href="/">Neil McArdle</Link>.
        </p>
        <h1>Make meeting to-dos editable and actionable</h1>
        <p className="lede">
          Keep, drop or update each to-do along with a transcript snippet.
        </p>

        <Demo />

        <section className="study" aria-labelledby="real">
          <h2 id="real">Demo transcript</h2>
          <Transcript text={SAMPLE_TRANSCRIPT} />
          <p>
            Built with my own interface rules,{" "}
            <Link href="/work/performance-ui">performance-ui</Link>.
          </p>
        </section>
      </main>
    </div>
  );
}
