"use client";
import { useEffect, useRef, useState } from "react";

export const fmtDay = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

type Props = {
  at: { left: number; top: number };
  selected: string | null;
  onPick: (value: string | null) => void;
  onClose: () => void;
};

export function Calendar({ at, selected, onPick, onClose }: Props) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [month, setMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current
      ?.querySelector<HTMLButtonElement>(
        ".cal-day.today, .cal-day:not(:disabled)",
      )
      ?.focus();
    const away = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [onClose]);

  const y = month.getFullYear(),
    m = month.getMonth();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();

  return (
    <div
      ref={ref}
      className="cal"
      role="dialog"
      aria-label="Pick a due date"
      style={{ left: at.left, top: at.top }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") return onClose();
        const step = (
          { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<
            string,
            number
          >
        )[e.key];
        const cur = document.activeElement as HTMLElement | null;
        if (!step || !cur?.dataset.d) return;
        e.preventDefault();
        ref.current
          ?.querySelector<HTMLButtonElement>(
            `[data-d="${+cur.dataset.d + step}"]`,
          )
          ?.focus();
      }}
    >
      <div className="cal-head">
        <span>
          {month.toLocaleDateString("en-GB", {
            month: "long",
            year: "numeric",
          })}
        </span>
        <div className="cal-nav">
          <button
            aria-label="Previous month"
            onClick={() => setMonth(new Date(y, m - 1, 1))}
          >
            ‹
          </button>
          <button
            aria-label="Next month"
            onClick={() => setMonth(new Date(y, m + 1, 1))}
          >
            ›
          </button>
        </div>
      </div>
      <div className="cal-grid">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="dow">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={"b" + i} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const d = new Date(y, m, i + 1);
          const cls = [
            "cal-day",
            +d === +today ? "today" : "",
            selected === fmtDay(d) ? "sel" : "",
          ].join(" ");
          return (
            <button
              key={i}
              className={cls}
              data-d={i + 1}
              disabled={d < today}
              aria-label={d.toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
              onClick={() => onPick(fmtDay(d))}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="cal-foot">
        <button onClick={() => onPick(null)}>No date</button>
        <button onClick={() => onPick(fmtDay(today))}>Today</button>
      </div>
    </div>
  );
}
