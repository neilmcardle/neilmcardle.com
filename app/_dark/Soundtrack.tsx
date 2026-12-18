"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { media } from "@/lib/media";
import styles from "./dark.module.css";
import player from "./soundtrack.module.css";

const SRC = media("/home/night-city.mp3");
const COVER = "/home/night-city.webp";
const LENGTH = 120;

type Voice = { source: AudioBufferSourceNode; gain: GainNode };

type Engine = {
  context: AudioContext;
  buffer: AudioBuffer;
  voice?: Voice;
  startedAt: number;
  offset: number;
};

const clock = (seconds: number) => {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

const PLAY = "M5 3.2v9.6L12.6 8z";
const PAUSE = "M5.5 3.5v9M10.5 3.5v9";

export default function Soundtrack() {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [state, setState] = useState<"loading" | "ready" | "error">("ready");
  const engine = useRef<Engine | null>(null);
  const loading = useRef<Promise<Engine> | null>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const scrubbing = useRef(false);

  useEffect(() => () => void engine.current?.context.close(), []);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let shown = -1;
    const tick = () => {
      const e = engine.current;
      if (e && !scrubbing.current) {
        const at = (e.offset + e.context.currentTime - e.startedAt) % LENGTH;
        bar.current?.style.setProperty("--progress", String(at / LENGTH));
        const second = Math.floor(at);
        if (second !== shown) {
          shown = second;
          setElapsed(at);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const load = () => {
    loading.current ??= (async () => {
      const context = new AudioContext();
      const response = await fetch(SRC);
      const buffer = await context.decodeAudioData(
        await response.arrayBuffer(),
      );
      engine.current = { context, buffer, startedAt: 0, offset: 0 };
      return engine.current;
    })();
    return loading.current;
  };

  const fadeOut = (e: Engine, seconds: number) => {
    if (!e.voice) return;
    const now = e.context.currentTime;
    const { source, gain } = e.voice;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + seconds);
    source.stop(now + seconds + 0.05);
    e.voice = undefined;
  };

  const begin = (e: Engine, offset: number, fadeIn: number) => {
    const source = e.context.createBufferSource();
    source.buffer = e.buffer;
    source.loop = true;
    if (e.buffer.duration > LENGTH) source.loopEnd = LENGTH;
    const gain = e.context.createGain();
    source.connect(gain).connect(e.context.destination);
    const now = e.context.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + fadeIn);
    source.start(now, offset);
    e.offset = offset;
    e.startedAt = now;
    e.voice = { source, gain };
  };

  const play = async () => {
    setOpen(true);
    setPlaying(true);
    if (!engine.current) setState("loading");
    try {
      const e = await load();
      await e.context.resume();
      setState("ready");
      begin(e, e.offset, 1.2);
    } catch {
      loading.current = null;
      setPlaying(false);
      setState("error");
    }
  };

  const pause = () => {
    setPlaying(false);
    const e = engine.current;
    if (!e?.voice) return;
    e.offset = (e.offset + e.context.currentTime - e.startedAt) % LENGTH;
    fadeOut(e, 0.3);
    setElapsed(e.offset);
  };

  const show = (seconds: number) => {
    setElapsed(seconds);
    bar.current?.style.setProperty("--progress", String(seconds / LENGTH));
  };

  const seek = (seconds: number) => {
    const at = Math.min(Math.max(seconds, 0), LENGTH - 0.5);
    show(at);
    const e = engine.current;
    if (!e) return;
    if (e.voice) {
      fadeOut(e, 0.06);
      begin(e, at, 0.06);
    } else {
      e.offset = at;
    }
  };

  const close = () => {
    pause();
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className={styles.icon}
        aria-label="Night city, an ambient soundtrack"
        aria-pressed={playing}
        onClick={playing ? pause : play}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M6 11.5V3.8l7-1.6v7.8" />
          <circle cx="4.2" cy="11.5" r="1.8" />
          <circle cx="11.2" cy="10" r="1.8" />
        </svg>
      </button>
      {open
        ? createPortal(
            <section className={player.player} aria-label="Soundtrack player">
              <img
                className={player.cover}
                src={COVER}
                alt=""
                width={44}
                height={44}
              />
              <span className={player.text}>
                <span className={player.title}>Night city</span>
                <span className={player.status}>
                  {state === "loading" ? (
                    "Loading"
                  ) : state === "error" ? (
                    "Couldn't load, try again"
                  ) : (
                    <>
                      {playing ? "Playing" : "Paused"}
                      <span aria-hidden="true"> · </span>
                      <span className={player.time}>
                        {clock(elapsed)} / {clock(LENGTH)}
                      </span>
                    </>
                  )}
                </span>
              </span>
              <button
                type="button"
                className={player.control}
                aria-label={playing ? "Pause" : "Play"}
                onClick={playing ? pause : play}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d={playing ? PAUSE : PLAY} />
                </svg>
              </button>
              <button
                type="button"
                className={player.control}
                aria-label="Close player"
                onClick={close}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                </svg>
              </button>
              <span
                ref={bar}
                className={player.bar}
                style={
                  { "--progress": elapsed / LENGTH } as React.CSSProperties
                }
                aria-hidden="true"
              />
              <input
                type="range"
                className={player.seek}
                min={0}
                max={LENGTH}
                step={1}
                value={Math.floor(elapsed)}
                disabled={state !== "ready"}
                aria-label="Seek"
                aria-valuetext={`${clock(elapsed)} of ${clock(LENGTH)}`}
                onPointerDown={() => {
                  scrubbing.current = true;
                }}
                onChange={(event) => {
                  const value = Number(event.currentTarget.value);
                  if (scrubbing.current) show(value);
                  else seek(value);
                }}
                onPointerUp={(event) => {
                  scrubbing.current = false;
                  seek(Number(event.currentTarget.value));
                }}
                onPointerCancel={() => {
                  scrubbing.current = false;
                }}
              />
            </section>,
            document.body,
          )
        : null}
    </>
  );
}
