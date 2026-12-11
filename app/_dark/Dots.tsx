"use client";

import { useEffect, useRef } from "react";
import styles from "./dark.module.css";

const GAP = 24;
const DOT = 1;
const BASE = 0.09;
const PEAK = 0.55;
const REACH = 140;
const FOLLOW = 0.18;

const RIPPLE_SPEED = 1500;
const RIPPLE_LIFE = 0.7;
const RIPPLE_WIDTH = 12;
const RIPPLE_RINGS = 5;
const RIPPLE_SPACING = 20;
const SHAKE = 2.5;

type Ripple = { x: number; y: number; start: number };

export default function Dots() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hover =
      window.matchMedia("(hover: hover) and (pointer: fine)").matches && !still;

    let cols = 0;
    let rows = 0;
    let glow = new Float32Array(0);
    let pointer: { x: number; y: number } | null = null;
    let ripples: Ripple[] = [];
    let frame = 0;

    const rippleAt = (x: number, y: number, now: number) => {
      let sum = 0;
      for (const r of ripples) {
        const age = (now - r.start) / 1000;
        const fade = 1 - age / RIPPLE_LIFE;
        if (fade <= 0) continue;
        const d = Math.hypot(x - r.x, y - r.y);
        const front = age * RIPPLE_SPEED;
        for (let k = 0; k < RIPPLE_RINGS; k++) {
          const off = Math.abs(d - (front - k * RIPPLE_SPACING));
          if (off < RIPPLE_WIDTH) {
            const band = 1 - off / RIPPLE_WIDTH;
            sum += band * band * fade * fade * (1 - k / RIPPLE_RINGS);
          }
        }
      }
      return sum;
    };

    const draw = (now: number) => {
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const rippling = ripples.length > 0;
      for (let r = 0; r < rows; r++) {
        const y = r * GAP + GAP / 2;
        for (let c = 0; c < cols; c++) {
          const x = c * GAP + GAP / 2;
          let v = glow[r * cols + c];
          let dx = 0;
          let dy = 0;
          if (rippling) {
            const q = Math.min(1, rippleAt(x, y, now));
            v += q;
            if (q > 0.01) {
              dx = q * SHAKE * Math.sin(now * 0.09 + c * 1.7 + r * 0.6);
              dy = q * SHAKE * Math.cos(now * 0.11 + r * 2.3 + c * 0.4);
            }
          }
          const a = BASE + (PEAK - BASE) * Math.min(1, v);
          ctx.fillStyle = `rgb(236 235 231 / ${a.toFixed(3)})`;
          ctx.fillRect(x + dx - DOT, y + dy - DOT, DOT * 2, DOT * 2);
        }
      }
    };

    const size = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      cols = Math.ceil(w / GAP);
      rows = Math.ceil(h / GAP);
      glow = new Float32Array(cols * rows);
      draw(performance.now());
    };

    const tick = (now: number) => {
      let moving = false;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          let target = 0;
          if (pointer) {
            const d = Math.hypot(
              c * GAP + GAP / 2 - pointer.x,
              r * GAP + GAP / 2 - pointer.y,
            );
            if (d < REACH) {
              const t = 1 - d / REACH;
              target = t * t * (0.75 + 0.25 * Math.sin(d * 0.08 - now * 0.006));
            }
          }
          glow[i] += (target - glow[i]) * FOLLOW;
          if (Math.abs(target - glow[i]) > 0.003 || target > 0) moving = true;
        }
      }
      ripples = ripples.filter((r) => (now - r.start) / 1000 < RIPPLE_LIFE);
      if (ripples.length) moving = true;
      draw(now);
      frame = moving ? requestAnimationFrame(tick) : 0;
    };

    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const move = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
      wake();
    };

    const leave = () => {
      pointer = null;
      wake();
    };

    const press = (e: PointerEvent) => {
      if (e.button !== 0) return;
      if (e.target instanceof Element && e.target.closest("a, button")) return;
      const snap = (v: number) => Math.floor(v / GAP) * GAP + GAP / 2;
      ripples.push({
        x: snap(e.clientX),
        y: snap(e.clientY),
        start: performance.now(),
      });
      if (ripples.length > 6) ripples.shift();
      wake();
    };

    size();
    window.addEventListener("resize", size);
    if (hover) {
      window.addEventListener("pointermove", move, { passive: true });
      document.documentElement.addEventListener("pointerleave", leave);
    }
    if (!still)
      window.addEventListener("pointerdown", press, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return <canvas ref={ref} className={styles.dots} aria-hidden="true" />;
}
