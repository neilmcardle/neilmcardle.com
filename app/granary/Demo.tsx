"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Calendar } from "./Calendar";
import SAMPLE_RESULT from "./_lib/sample-result.json";
import { SAMPLE_NOTES } from "./_lib/sample";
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
  const [voted, setVoted] = useState(false);

  const shown = rows;
  const good = rows.filter((r) => r.state === "kept");
  const left = rows.filter((r) => r.state === "open").length;

  const update = (id: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const setState = useCallback((id: number, state: State) => {
    setVoted(true);
    setRows((rs) => {
      return rs.map((x) => (x.id === id ? { ...x, state } : x));
    });
  }, []);

  const closeCal = useCallback(() => setCal(null), []);

  const win = useRef<HTMLDivElement>(null);
  const steps = useRef<HTMLElement>(null);
  const [below, setBelow] = useState(true);
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const w = win.current;
    const s = steps.current;
    if (!w || !s) return;
    const io = new IntersectionObserver(
      ([e]) => {
        setBelow(!e.isIntersecting && e.boundingClientRect.top > 0);
        if (e.isIntersecting) setArrived(true);
      },
      { root: w, rootMargin: "0px 0px -120px 0px" },
    );
    io.observe(s);
    return () => io.disconnect();
  }, []);
  const toSteps = () => {
    const w = win.current;
    const s = steps.current;
    if (!w || !s) return;
    w.scrollTo({
      top: s.offsetTop - 32,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };

  function item(r: Row, i: number) {
    const people = Array.from(
      new Set([...meta.attendees, ...(r.owner ? [r.owner] : [])]),
    );
    const dues = r.due && !DUES.includes(r.due) ? [...DUES, r.due] : DUES;
    return (
      <div
        key={r.id}
        className={`item${r.state === "kept" ? " kept" : ""}${r.state === "dropped" ? " wrong" : ""}`}
        style={{ "--i": i } as React.CSSProperties}
      >
        <span className="title">{r.title}</span>
        <div className="state">
          <div
            className="votes"
            role="group"
            aria-label={`Is this right: ${r.title}`}
            inert={sent}
          >
            <button
              className="vote"
              aria-pressed={r.state === "kept"}
              aria-label="Good"
              onClick={() =>
                setState(r.id, r.state === "kept" ? "open" : "kept")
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
          <span
            className={`sent-to${r.state === "kept" && !r.owner ? " none" : ""}`}
            aria-hidden={!sent}
          >
            {r.state !== "kept"
              ? "Not sent"
              : !r.owner
                ? "Not sent, no owner"
                : r.owner === "Me"
                  ? "Added to your list"
                  : `Sent to ${r.owner}`}
          </span>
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
      <div className="frame">
        <div className="bar" aria-hidden>
          <span className="dots">
            <i />
            <i />
            <i />
          </span>
          <span>
            <b>Granary</b> · Example meeting
          </span>
        </div>
        <div
          className="window"
          ref={win}
          tabIndex={0}
          aria-label="Meeting notes"
          onScroll={() => cal && setCal(null)}
        >
          <h2 className="mtitle">{meta.title}</h2>
          <p className="mmeta">{meta.attendees.join(", ")} · 18 minutes</p>

          {SAMPLE_NOTES.map((n) => (
            <div className="note" key={n.heading}>
              <h3>{n.heading}</h3>
              <ul>
                {n.points.map((p) => (
                  <li key={p.text}>
                    {p.text}
                    {p.sub && (
                      <ul>
                        {p.sub.map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <section
            ref={steps}
            className={`steps${sent ? " is-sent" : ""}${arrived && !voted ? " arrived" : ""}`}
            aria-label="Next steps"
          >
            <h2 id="steps-h">
              Next steps
              {!sent && (
                <span className="hint">
                  Thumbs up or down each one, then send
                </span>
              )}
            </h2>
            {shown.length === 0 && (
              <p className="status">No commitments in this meeting.</p>
            )}
            {shown.map((r, i) => item(r, i))}
          </section>

          {shown.length > 0 && (
            <div className={`finish${sent ? " is-sent" : ""}`}>
              <div className="finish-ask" inert={sent}>
                <button
                  className="primary"
                  disabled={left > 0 || good.length === 0}
                  onClick={() => setSent(true)}
                >
                  Send to-dos to the team
                </button>
                <span className="status">
                  {left > 0
                    ? `${left} still to check`
                    : good.length === 0
                      ? "Nothing marked good"
                      : ""}
                </span>
              </div>
              <div className="finish-done" role="status" inert={!sent}>
                {sent && (
                  <>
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
                    <span>
                      Sent to{" "}
                      {meta.attendees.filter((a) => a !== "Me").join(", ")}
                    </span>
                    <button className="plain" onClick={() => setSent(false)}>
                      Edit
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
        <button
          className={`to-steps${below ? " on" : ""}`}
          inert={!below}
          onClick={toSteps}
        >
          Next steps
          <svg
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden
          >
            <path d="M6 2v7.5M2.5 6L6 9.5 9.5 6" />
          </svg>
        </button>
      </div>

      <div className="after">
        <button
          className={`plain to-top${sent ? " on" : ""}`}
          inert={!sent}
          onClick={() => {
            const w = win.current;
            if (!w) return;
            const behavior = matchMedia("(prefers-reduced-motion: reduce)")
              .matches
              ? "auto"
              : "smooth";
            const top = 0;
            const inner = () => w.scrollTo({ top: 0, behavior });
            if (Math.abs(top - scrollY) < 2) return inner();
            if ("onscrollend" in window)
              addEventListener("scrollend", inner, { once: true });
            else setTimeout(inner, behavior === "smooth" ? 500 : 0);
            window.scrollTo({ top, behavior });
          }}
        >
          Back to top
          <svg
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden
          >
            <path d="M6 10V2.5M2.5 6L6 2.5 9.5 6" />
          </svg>
        </button>
      </div>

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
