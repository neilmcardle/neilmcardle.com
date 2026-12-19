import type { MetadataRoute } from "next";
import { CONTROLS } from "./tactile-ui/controls";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://neilmcardle.com";
  const now = new Date();

  return [
    {
      url: `${base}/`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 1.0,
    },
    {
      url: `${base}/cv`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    ...[
      "/work",
      "/work/avis",
      "/work/performance-ui",
      "/work/adams-chart",
      "/work/makeebook",
      "/writing/history-of-design-tools",
      "/explorations/history-of-ui",
      "/tactile-ui",
      ...CONTROLS.map((control) => `/tactile-ui/${control.slug}`),
    ].map((path) => ({
      url: `${base}${path}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
