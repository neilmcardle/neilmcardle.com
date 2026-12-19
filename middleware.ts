import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const MAKEEBOOK_DOMAIN = "makeebook.ink";

export async function middleware(request: NextRequest) {
  const hostname = (request.headers.get("host") || "")
    .toLowerCase()
    .replace(/:\d+$/, "");
  const { pathname } = request.nextUrl;

  if (hostname === `www.${MAKEEBOOK_DOMAIN}`) {
    const url = request.nextUrl.clone();
    url.host = MAKEEBOOK_DOMAIN;
    return NextResponse.redirect(url, 301);
  }

  if (hostname === MAKEEBOOK_DOMAIN) {
    if (pathname.startsWith("/api/") || pathname.startsWith("/auth/")) {
      return NextResponse.next();
    }

    if (pathname === "/sitemap.xml" || pathname === "/robots.txt") {
      const url = request.nextUrl.clone();
      url.pathname = `/make-ebook${pathname}`;
      return NextResponse.rewrite(url);
    }

    if (
      pathname.startsWith("/_next/") ||
      pathname.startsWith("/favicon") ||
      pathname.includes(".")
    ) {
      return NextResponse.next();
    }

    if (pathname.startsWith("/make-ebook")) {
      return NextResponse.next();
    }

    if (pathname === "/start" || pathname.startsWith("/start/")) {
      return NextResponse.next();
    }

    const url = request.nextUrl.clone();
    url.pathname = `/make-ebook${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }

  if (
    pathname.startsWith("/make-ebook") &&
    !pathname.includes(".") &&
    !hostname.includes("localhost")
  ) {
    const newPath = pathname.replace("/make-ebook", "") || "/";
    const search = request.nextUrl.search;
    return NextResponse.redirect(
      `https://${MAKEEBOOK_DOMAIN}${newPath}${search}`,
      301,
    );
  }

  if (!isLocal(hostname) && !isKept(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url, 307);
  }

  return NextResponse.next();
}

function isLocal(hostname: string) {
  return (
    hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]"
  );
}

const KEPT_PAGES = new Set([
  "/",
  "/cv",
  "/privacy",
  "/qr",
  "/opengraph-image",
  "/work",
  "/work/avis",
  "/work/performance-ui",
  "/work/adams-chart",
  "/work/makeebook",
  "/explorations/self-healing-checkout",
  "/explorations/history-of-ui",
  "/writing",
  "/writing/history-of-design-tools",
  "/writing/history-of-design-tools/scorecard",
  "/ui-taste",
  "/ui-taste/",
  "/explorations/adams-chart",
  "/explorations/adams-chart/",
]);
const KEPT_PREFIXES = [
  "/_next/",
  "/api/",
  "/auth/",
  "/make-ebook",
  "/start",
  "/ui-sandbox/",
];

function isKept(pathname: string) {
  if (KEPT_PAGES.has(pathname)) return true;
  if (pathname.includes(".")) return true;
  return KEPT_PREFIXES.some(
    (p) => pathname === p.replace(/\/$/, "") || pathname.startsWith(p),
  );
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
