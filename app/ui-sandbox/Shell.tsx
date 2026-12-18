import Link from "next/link";
import Dots from "../_dark/Dots";
import dark from "../_dark/dark.module.css";

export default function Shell({
  title,
  back,
  children,
}: {
  title: string;
  back: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <>
      <style>{"html,body{background:#0d0d0c}"}</style>
      <main id="main" className={dark.root}>
        <Dots />
        <div className={`${dark.line} ${dark.workWide}`}>
          <Link href="/" className={dark.home} aria-label="Neil McArdle, home">
            <svg className={dark.mark} viewBox="18 18 27 27" aria-hidden="true">
              <path d="M45 45L32 31.2985V18H45V45Z" />
              <path d="M18 18L32 31.6343L32 45L18 45L18 18Z" />
            </svg>
          </Link>
          <h1 className={dark.name}>{title}</h1>
          <nav className={`${dark.links} ${dark.backRow}`} aria-label="Back">
            <Link href={back.href} className={dark.cv}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M13 8H3.5M7.5 4 3.5 8l4 4" />
              </svg>
              {back.label}
            </Link>
          </nav>
          {children}
        </div>
      </main>
    </>
  );
}
