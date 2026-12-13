import type { MetadataRoute } from "next";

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
      "/writing/what-designers-are-saying",
      "/explorations/history-of-ui",
    ].map((path) => ({
      url: `${base}${path}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
