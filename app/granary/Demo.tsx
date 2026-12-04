"use client";
import { useCallback, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Calendar } from "./Calendar";
import SAMPLE_RESULT from "./_lib/sample-result.json";
import type { Item, Result } from "./_lib/schema";

type State = "open" | "kept" | "dropped";
type Row = Item & { id: number; state: State };
type Cal = { id: number; left: number; top: number } | null;

const DUES = ["Today", "Tomorrow", "Fri", "Next week", "Before launch"];

const Caret = () => (
  <svg
    className="caret"
    viewBox="0 0 10 10"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    aria-hidden
  >
    <path d="M2.5 4l2.5 2.5L7.5 4" />
  </svg>
);

const toRows = (r: Result): Row[] =>
  r.items.map((i, id) => ({ ...i, id, state: "open" }));
const SAMPLE = SAMPLE_RESULT as Result;

export function Demo() {
  const [meta] = useState<{ title: string; attendees: string[] }>({
    title: SAMPLE.title,
    attendees: SAMPLE.attendees,
  });
  const [rows, setRows] = useState<Row[]>(() => toRows(SAMPLE));
  const [cal, setCal] = useState<Cal>(null);
  const [sent, setSent] = useState(false);
  const [moving, setMoving] = useState(false);
  const stepsRef = useRef<HTMLElement>(null);

  function go(next: boolean) {
    const swap = () => {
      flushSync(() => setSent(next));
      const top = stepsRef.current?.getBoundingClientRect().top ?? 0;
      if (top < 0)
        window.scrollTo({ top: scrollY + top - 96, behavior: "instant" });
    };
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) return swap();
    const root = document.documentElement;
    flushSync(() => setMoving(true));
    root.classList.add("gx-vt");
    const t = document.startViewTransition(swap);
    t.finished.finally(() => {
      root.classList.remove("gx-vt");
      setMoving(false);
    });
  }
  const vt = (id: number) =>
    moving ? { viewTransitionName: `gx-t-${id}` } : undefined;

  const shown = rows;
  const good = rows.filter((r) => r.state === "kept");
  const left = rows.filter((r) => r.state === "open").length;
  const byOwner = Array.from(new Set(good.map((r) => r.owner ?? ""))).map(
    (o) => [o, good.filter((r) => (r.owner ?? "") === o)] as const,
  );

  const update = (id: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const setState = useCallback((id: number, state: State) => {
    setRows((rs) => {
      return rs.map((x) => (x.id === id ? { ...x, state } : x));
    });
  }, []);

  const closeCal = useCallback(() => setCal(null), []);

  function item(r: Row) {
    const people = Array.from(
      new Set([...meta.attendees, ...(r.owner ? [r.owner] : [])]),
    );
    const dues = r.due && !DUES.includes(r.due) ? [...DUES, r.due] : DUES;
    return (
      <div
        key={r.id}
        className={`item${r.state === "kept" ? " kept" : ""}${r.state === "dropped" ? " wrong" : ""}`}
      >
        <span className="title" style={vt(r.id)}>
          {r.title}
        </span>
        <div
          className="votes"
          role="group"
          aria-label={`Is this right: ${r.title}`}
        >
          <button
            className="vote"
            aria-pressed={r.state === "kept"}
            aria-label="Good"
            onClick={() => setState(r.id, r.state === "kept" ? "open" : "kept")}
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M6.5 9l3-6.25c1.1 0 2 .9 2 2V7.5h4.1a1.5 1.5 0 0 1 1.48 1.75l-1 6A1.5 1.5 0 0 1 14.6 16.5H6.5z" />
              <path d="M6.5 9H3.5v7.5h3" />
            </svg>
          </button>
          <button
            className="vote down"
            aria-pressed={r.state === "dropped"}
            aria-label="Incorrect"
            onClick={() =>
              setState(r.id, r.state === "dropped" ? "open" : "dropped")
            }
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M13.5 11l-3 6.25c-1.1 0-2-.9-2-2V12.5H4.4a1.5 1.5 0 0 1-1.48-1.75l1-6A1.5 1.5 0 0 1 5.4 3.5h8.1z" />
              <path d="M13.5 11h3V3.5h-3" />
            </svg>
          </button>
        </div>
        <div className="row">
          <span className={`chip${r.owner ? "" : " none"}`}>
            {r.owner ?? "No owner"}
            <Caret />
            <select
              aria-label="Owner"
              value={r.owner ?? ""}
              onChange={(e) => update(r.id, { owner: e.target.value || null })}
            >
              <option value="">No owner</option>
              {people.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </span>
          <span className={`chip${r.due ? "" : " nodate"}`}>
            {r.due ?? "No date"}
            <Caret />
            <select
              aria-label="Due"
              value={r.due ?? ""}
              onChange={(e) => {
                if (e.target.value !== "__pick")
                  return update(r.id, { due: e.target.value || null });
                const b = e.target.parentElement!.getBoundingClientRect();
                setCal({
                  id: r.id,
                  left: b.left + scrollX,
                  top: b.bottom + scrollY + 8,
                });
              }}
            >
              <option value="">No date</option>
              {dues.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
              <option value="__pick">Pick a date…</option>
            </select>
          </span>
          {r.kind === "implied" && (
            <span className="tag">
              Implied, nobody said &ldquo;I&rsquo;ll&rdquo;
            </span>
          )}
          {r.kind === "unsure" && (
            <span className="tag">
              Maybe not a commitment, just a passing thought
            </span>
          )}
          {!r.verified && (
            <span className="tag warn">Quote not found in the transcript</span>
          )}
        </div>
        <p className={`quote${r.verified ? "" : " unverified"}`}>
          <b>
            {r.speaker}
            {r.timestamp
              ? `, ${r.timestamp.replace(/^0?(\d+):0?(\d+)$/, "$1m $2s")}`
              : ""}
          </b>
          {r.quote}
        </p>
      </div>
    );
  }

  const calRow = cal && rows.find((r) => r.id === cal.id);

  return (
    <section aria-label="Demo">
      <p className="eyebrow">Example meeting, 18 minutes</p>
      <p className="mtitle">{meta.title}</p>
      <div className="meta">
        {meta.attendees.length > 0 && (
          <span>Attendees: {meta.attendees.join(", ")}</span>
        )}
      </div>

      <section className="steps" aria-label="Next steps" ref={stepsRef}>
        {!sent && <h2 id="steps-h">Next steps</h2>}
        {shown.length === 0 && (
          <p className="status">No commitments in this meeting.</p>
        )}
        {!sent && shown.map((r) => item(r))}
      </section>

      {!sent && shown.length > 0 && (
        <div className="finish">
          <button
            className="primary"
            disabled={left > 0 || good.length === 0}
            onClick={() => go(true)}
          >
            Send to-dos to the team
          </button>
          <span className="status" aria-live="polite">
            {left > 0
              ? `${left} still to check`
              : good.length === 0
                ? "Nothing marked good"
                : `Everyone gets their own to-dos`}
          </span>
        </div>
      )}

      {sent && (
        <div className="sent" role="status">
          <p className="sent-h">
            <svg
              viewBox="0 0 18 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden
            >
              <circle cx="9" cy="9" r="7.25" />
              <path d="M5.75 9.25l2.25 2.25 4.25-4.5" />
            </svg>
            Next steps sent to{" "}
            {meta.attendees.filter((a) => a !== "Me").join(", ")}
          </p>
          {byOwner.map(([owner, items]) => (
            <div key={owner} className={`sent-group${owner ? "" : " none"}`}>
              <p className="sent-who">{owner || "No owner yet"}</p>
              <ul>
                {items.map((r) => (
                  <li key={r.id}>
                    <span className="sent-title" style={vt(r.id)}>
                      {r.title}
                    </span>
                    {r.due && <span>{r.due}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <button className="plain" onClick={() => go(false)}>
            Back to the list
          </button>
        </div>
      )}

      {cal && calRow && (
        <Calendar
          at={cal}
          selected={calRow.due}
          onClose={closeCal}
          onPick={(v) => {
            update(cal.id, { due: v });
            setCal(null);
          }}
        />
      )}
    </section>
  );
}
