import type { Metadata } from "next";

export const SITE_TITLE = "Neil McArdle · Product Designer";
export const SITE_DESCRIPTION =
  "Neil McArdle designs the tools designers use. Performance UI, a design system written for agents; checkout at Avis; and Adams' Synchronological Chart.";
export const SHARE_ALT =
  "Neil McArdle's N mark and illustrated portrait on a dark dot grid, above the line: I design the tools designers use.";

const SHARE_IMAGE = {
  url: "/opengraph-image?v=home1",
  width: 1200,
  height: 630,
  alt: SHARE_ALT,
};

export function share({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Pick<Metadata, "alternates" | "openGraph" | "twitter"> {
  return {
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "Neil McArdle",
      type: "website",
      locale: "en_GB",
      images: [SHARE_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: "@BetterNeil",
      images: [SHARE_IMAGE],
    },
  };
}
