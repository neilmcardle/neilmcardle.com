"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import Dots from "../_dark/Dots";
import styles from "./qr.module.css";

const OWNER = "betterneil";
const YELLOW = "#f5bd2e";
const BG = "#0d0d0c";
const INK = "#0d0d0c";
const X_PATH =
  "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z";
const N_PATHS = [
  "M45 45L32 31.2985V18H45V45Z",
  "M18 18L32 31.6343L32 45L18 45L18 18Z",
];
const VALID = /^[A-Za-z0-9_]{1,15}$/;
const CLEAR = 0.3;
const LOGO = 0.2;

type Code = { size: number; cells: boolean[] };

const PROFILE =
  /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/([^/?#]+)\/?(?:[?#].*)?$/i;

function clean(raw: string) {
  const value = raw.trim();
  const link = value.match(PROFILE);
  return (link ? link[1] : value).replace(/^@/, "");
}

function build(handle: string): Code {
  const { modules } = QRCode.create(`https://x.com/${handle}`, {
    errorCorrectionLevel: "H",
  });
  const size = modules.size;
  const lo = (size * (1 - CLEAR)) / 2;
  const hi = (size * (1 + CLEAR)) / 2;
  const cells: boolean[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inLogo = x + 1 > lo && x < hi && y + 1 > lo && y < hi;
      cells.push(!inLogo && Boolean(modules.get(y, x)));
    }
  }
  return { size, cells };
}

function cellPath(code: Code) {
  let d = "";
  code.cells.forEach((on, i) => {
    if (on) d += `M${i % code.size} ${Math.floor(i / code.size)}h1v1h-1z`;
  });
  return d;
}

function fontVar(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function render(handle: string, code: Code) {
  const W = 1179;
  const H = 2556;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");

  const sans = fontVar("--font-inter", "Inter, system-ui, sans-serif");
  const mono = fontVar("--font-jetbrains-mono", "ui-monospace, monospace");
  await Promise.all([
    document.fonts.load(`600 96px ${sans}`),
    document.fonts.load(`500 76px ${mono}`),
  ]);

  const owner = handle.toLowerCase() === OWNER;
  const avatar = owner ? await loadImage("/neil-avatar.webp") : null;

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgb(255 255 255 / 0.07)";
  for (let x = 24; x < W; x += 48) {
    for (let y = 24; y < H; y += 48) {
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const cx = W / 2;
  const box = 860;
  const pad = 64;
  const card = box + pad * 2;
  const ownerBlock = owner ? 120 + 56 + 320 + 56 + 96 + 40 : 0;
  const total = ownerBlock + 76 + 64 + card;
  let y = (H - total) / 2;

  if (owner && avatar) {
    ctx.save();
    ctx.translate(cx - 60, y);
    ctx.scale(120 / 27, 120 / 27);
    ctx.translate(-18, -18);
    ctx.fillStyle = "#ecebe7";
    N_PATHS.forEach((d) => ctx.fill(new Path2D(d)));
    ctx.restore();
    y += 120 + 56;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, y + 160, 160, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avatar, cx - 160, y, 320, 320);
    ctx.restore();
    y += 320 + 56;

    ctx.fillStyle = "#ecebe7";
    ctx.font = `600 96px ${sans}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("Neil McArdle", cx, y);
    y += 96 + 40;
  }

  ctx.fillStyle = YELLOW;
  ctx.font = `500 76px ${mono}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText(`@${handle}`, cx, y);
  y += 76 + 64;

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(cx - card / 2, y, card, card, 56);
  ctx.fill();

  const unit = box / code.size;
  const left = cx - box / 2;
  const top = y + pad;
  ctx.fillStyle = INK;
  code.cells.forEach((on, i) => {
    if (!on) return;
    const col = i % code.size;
    const row = Math.floor(i / code.size);
    ctx.fillRect(
      Math.floor(left + col * unit),
      Math.floor(top + row * unit),
      Math.ceil(unit),
      Math.ceil(unit),
    );
  });

  const logo = box * LOGO;
  ctx.save();
  ctx.translate(cx - logo / 2, top + box / 2 - logo / 2);
  ctx.scale(logo / 24, logo / 24);
  ctx.fill(new Path2D(X_PATH));
  ctx.restore();

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("No image"))),
      "image/png",
    ),
  );
}

function Card({ handle, code }: { handle: string; code: Code }) {
  const owner = handle.toLowerCase() === OWNER;
  const d = useMemo(() => cellPath(code), [code]);
  const logo = code.size * LOGO;
  const at = (code.size - logo) / 2;

  return (
    <figure className={styles.card}>
      {owner && (
        <div className={styles.owner}>
          <svg className={styles.mark} viewBox="18 18 27 27" aria-hidden="true">
            {N_PATHS.map((p) => (
              <path key={p} d={p} />
            ))}
          </svg>
          <Image
            className={styles.avatar}
            src="/neil-avatar.webp"
            alt=""
            width={96}
            height={96}
          />
          <p className={styles.ownerName}>Neil McArdle</p>
        </div>
      )}
      <figcaption className={styles.handle}>@{handle}</figcaption>
      <div className={styles.code}>
        <svg
          viewBox={`0 0 ${code.size} ${code.size}`}
          shapeRendering="crispEdges"
          role="img"
          aria-label={`QR code for x.com/${handle}`}
        >
          <path d={d} fill={INK} />
          <svg x={at} y={at} width={logo} height={logo} viewBox="0 0 24 24">
            <path d={X_PATH} fill={INK} />
          </svg>
        </svg>
      </div>
    </figure>
  );
}

export default function QrMaker() {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [handle, setHandle] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [busy, setBusy] = useState<"save" | "share" | null>(null);
  const sheet = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);

  const code = useMemo(() => (handle ? build(handle) : null), [handle]);

  const open = useCallback((next: string) => {
    setHandle(next);
    const url = new URL(window.location.href);
    url.searchParams.set("u", next);
    window.history.replaceState(null, "", url);
    if (!sheet.current?.open) sheet.current?.showModal();
  }, []);

  useEffect(() => {
    const probe = new File([new Blob()], "x.png", { type: "image/png" });
    setCanShare(Boolean(navigator.canShare?.({ files: [probe] })));
    const start = clean(
      new URLSearchParams(window.location.search).get("u") ?? "",
    );
    if (VALID.test(start)) {
      setValue(start);
      open(start);
    }
  }, [open]);

  useEffect(() => {
    if (!handle) return;
    let lock: WakeLockSentinel | null = null;
    const hold = async () => {
      try {
        if (document.visibilityState === "visible" && "wakeLock" in navigator) {
          lock = await navigator.wakeLock.request("screen");
        }
      } catch {
        lock = null;
      }
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      document.removeEventListener("visibilitychange", hold);
      lock?.release().catch(() => {});
    };
  }, [handle]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next = clean(value);
    if (!VALID.test(next)) {
      setError(
        next
          ? "Thaaaat doesn't seem to be an X handle :\\"
          : "Type your X handle first.",
      );
      field.current?.focus();
      return;
    }
    setError("");
    setValue(next);
    open(next);
  };

  const close = () => sheet.current?.close();

  const onClosed = () => {
    setHandle(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("u");
    window.history.replaceState(null, "", url);
  };

  const file = async () => {
    if (!handle || !code) throw new Error("No code");
    const blob = await render(handle, code);
    return new File([blob], `x-qr-${handle}.png`, { type: "image/png" });
  };

  const save = async () => {
    setBusy("save");
    try {
      const png = await file();
      const href = URL.createObjectURL(png);
      const a = document.createElement("a");
      a.href = href;
      a.download = png.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } finally {
      setBusy(null);
    }
  };

  const share = async () => {
    setBusy("share");
    try {
      const png = await file();
      await navigator.share({ files: [png], title: `@${handle} on X` });
    } catch {
    } finally {
      setBusy(null);
    }
  };

  return (
    <main id="main" className={styles.root}>
      <Dots />
      <div className={styles.column}>
        <Link className={styles.home} href="/" aria-label="Neil McArdle, home">
          <svg
            className={styles.homeMark}
            viewBox="18 18 27 27"
            aria-hidden="true"
          >
            {N_PATHS.map((p) => (
              <path key={p} d={p} />
            ))}
          </svg>
        </Link>
        <h1 className={styles.title}>Get your X handle QR code</h1>
        <form className={styles.form} onSubmit={submit} noValidate>
          <label className={styles.label} htmlFor="handle">
            X handle
          </label>
          <div className={styles.row}>
            <span className={styles.at} aria-hidden="true">
              @
            </span>
            <div className={styles.field} data-error={error ? "" : undefined}>
              <input
                ref={field}
                id="handle"
                className={styles.input}
                value={value}
                onChange={(event) => {
                  setValue(event.target.value);
                  if (error) setError("");
                }}
                placeholder="yourhandle"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="go"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? "handle-error" : undefined}
              />
            </div>
          </div>
          {error && (
            <p id="handle-error" className={styles.error}>
              {error}
            </p>
          )}
          <button type="submit" className={styles.primary}>
            Generate
          </button>
        </form>
      </div>

      <dialog
        ref={sheet}
        className={styles.sheet}
        aria-label={handle ? `QR code for @${handle}` : "QR code"}
        onClose={onClosed}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        {handle && code && (
          <div className={styles.sheetBody}>
            <Card handle={handle} code={code} />
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.download}
                onClick={canShare ? share : save}
                disabled={busy !== null}
                aria-label={canShare ? "Save or share image" : "Download image"}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 4v11" />
                  <path d="m7 10.5 5 5 5-5" />
                  <path d="M5 20h14" />
                </svg>
              </button>
              <button type="button" className={styles.plain} onClick={close}>
                Done
              </button>
            </div>
          </div>
        )}
      </dialog>
    </main>
  );
}
