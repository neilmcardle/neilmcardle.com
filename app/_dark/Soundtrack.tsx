"use client";

import { useEffect, useRef, useState } from "react";
import { media } from "@/lib/media";
import styles from "./dark.module.css";

const SRC = media("/home/night-city.mp3");
const LENGTH = 120;

type Player = {
  context: AudioContext;
  gain: GainNode;
  buffer: AudioBuffer;
  source?: AudioBufferSourceNode;
};

export default function Soundtrack() {
  const [playing, setPlaying] = useState(false);
  const player = useRef<Player | null>(null);
  const loading = useRef<Promise<Player> | null>(null);

  useEffect(() => () => void player.current?.context.close(), []);

  const load = () => {
    loading.current ??= (async () => {
      const context = new AudioContext();
      const response = await fetch(SRC);
      const buffer = await context.decodeAudioData(
        await response.arrayBuffer(),
      );
      const gain = context.createGain();
      gain.connect(context.destination);
      player.current = { context, gain, buffer };
      return player.current;
    })();
    return loading.current;
  };

  const start = async () => {
    setPlaying(true);
    try {
      const p = await load();
      await p.context.resume();
      const source = p.context.createBufferSource();
      source.buffer = p.buffer;
      source.loop = true;
      if (p.buffer.duration > LENGTH) source.loopEnd = LENGTH;
      source.connect(p.gain);
      const now = p.context.currentTime;
      p.gain.gain.cancelScheduledValues(now);
      p.gain.gain.setValueAtTime(0, now);
      p.gain.gain.linearRampToValueAtTime(1, now + 1.2);
      source.start();
      p.source = source;
    } catch {
      loading.current = null;
      setPlaying(false);
    }
  };

  const stop = () => {
    setPlaying(false);
    const p = player.current;
    if (!p?.source) return;
    const now = p.context.currentTime;
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setValueAtTime(p.gain.gain.value, now);
    p.gain.gain.linearRampToValueAtTime(0, now + 0.4);
    p.source.stop(now + 0.45);
    p.source = undefined;
  };

  return (
    <button
      type="button"
      className={styles.icon}
      aria-label="Night city, an ambient soundtrack"
      aria-pressed={playing}
      onClick={playing ? stop : start}
    >
      {playing ? (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M5.5 3.5v9M10.5 3.5v9" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M5 3.2v9.6L12.6 8z" />
        </svg>
      )}
    </button>
  );
}
