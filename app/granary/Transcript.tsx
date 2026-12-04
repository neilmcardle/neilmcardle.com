"use client";
import { useState } from "react";

export function Transcript({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="transcript-box">
      <pre className="transcript" tabIndex={0} aria-label="Demo transcript">
        {text}
      </pre>
      <button
        className="copy"
        aria-label={copied ? "Copied" : "Copy transcript"}
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }}
      >
        {copied ? (
          <svg
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden
          >
            <path d="M4 9.5l3 3 7-7" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden
          >
            <rect x="6" y="6" width="9" height="9" rx="2" />
            <path d="M12 3.5H5A1.5 1.5 0 0 0 3.5 5v7" />
          </svg>
        )}
      </button>
    </div>
  );
}
