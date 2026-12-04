import type { Metadata } from "next";
import Link from "next/link";

import { Demo } from "./Demo";
import { Transcript } from "./Transcript";
import { SAMPLE_TRANSCRIPT } from "./_lib/sample";
import "./granary.css";

export const metadata: Metadata = {
  title:
    "Quickly check meeting to-dos against the meeting transcript · Neil McArdle",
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
        <h1>Quickly check meeting to-dos against the meeting transcript</h1>
        <p className="lede">
          After a meeting, keep, drop or fix each to-do against the meeting
          transcript.
        </p>

        <div className="frame">
          <Demo />
        </div>

        <section className="study" aria-labelledby="real">
          <h2 id="real">Demo transcript</h2>
          <p>
            The example meeting is made up, written to include the cases that
            trip extraction up: a task that&rsquo;s reassigned, one that&rsquo;s
            cancelled, an agreement nobody owns, and several hedges.
          </p>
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
