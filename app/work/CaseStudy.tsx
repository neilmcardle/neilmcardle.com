import type { ReactNode } from "react";
import CaseLayout from "../_signature/CaseLayout";

export type Frame =
  | { kind: "full"; src: string; alt: string }
  | { kind: "pair"; items: { src: string; alt: string }[] }
  | { kind: "film"; src: string; poster: string; label: string }
  | { kind: "custom"; id: string; node: ReactNode };

export type Fact = { label: string; value: ReactNode };
export type Action = { href: string; label: string };

export default function CaseStudy({
  hero,
  title,
  overview,
  facts,
  frames,
  home,
  brief,
  action,
  children,
}: {
  home?: string;
  brief?: ReactNode;
  action?: Action;
  children?: ReactNode;
  hero: ReactNode;
  title?: string;
  overview: string;
  facts?: Fact[];
  frames: Frame[];
}) {
  return (
    <CaseLayout
      hero={hero}
      title={title}
      overview={overview}
      facts={facts}
      frames={frames}
      home={home}
      brief={brief}
      action={action}
    >
      {children}
    </CaseLayout>
  );
}
