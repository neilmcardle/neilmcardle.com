"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./work.module.css";

export default function Film({
  film,
  poster,
}: {
  film: string;
  poster: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [moving, setMoving] = useState(false);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;

    const sync = () => {
      if (!inView || still.matches || document.hidden) {
        video.pause();
        return;
      }
      if (!video.src) {
        video.muted = true;
        video.setAttribute("muted", "");
        video.src = film;
      }
      video.play().catch((error: DOMException) => {
        if (error.name === "NotAllowedError") setBlocked(true);
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[entries.length - 1].isIntersecting;
        sync();
      },
      { threshold: 0.25 },
    );
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    still.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      still.removeEventListener("change", sync);
    };
  }, [film]);

  return (
    <>
      <img className={styles.film} src={poster} alt="" />
      {blocked ? (
        <img
          className={styles.film}
          src={film}
          alt=""
          data-moving={moving || undefined}
          onLoad={() => setMoving(true)}
        />
      ) : (
        <video
          ref={ref}
          className={styles.film}
          data-moving={moving || undefined}
          onPlaying={() => setMoving(true)}
          onPause={() => setMoving(false)}
          muted
          loop
          playsInline
          disablePictureInPicture
          preload="none"
          aria-hidden="true"
        />
      )}
    </>
  );
}
