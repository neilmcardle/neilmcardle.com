const isDev = process.env.NODE_ENV === "development";

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob: https://unpkg.com https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "media-src 'self' blob: https://*.elevenlabs.io https://pub-d3a3778411424ab6a9fd45ec805109ce.r2.dev",
  "connect-src 'self' blob: data: https://pub-d3a3778411424ab6a9fd45ec805109ce.r2.dev https://lbwlsmxfmkjhugrdwtqn.supabase.co https://hhsiuvalashrqtpluxan.supabase.co https://api.elevenlabs.io https://api.us.elevenlabs.io wss://api.elevenlabs.io wss://api.us.elevenlabs.io https://fonts.googleapis.com https://fonts.gstatic.com https://www.googletagmanager.com https://www.google-analytics.com https://www.google.com https://www.google.co.uk https://googleads.g.doubleclick.net https://stats.g.doubleclick.net",
  "worker-src 'self' blob:",
  "frame-src 'self' https://embed.ask.jig.com",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig = {
  turbopack: {},

  experimental: {
    cssChunking: "graph",
  },

  devIndicators: {
    position: "bottom-right",
  },

  serverExternalPackages: ["@resvg/resvg-js", "@react-pdf/renderer"],

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.isbndb.com",
        pathname: "/covers/**",
      },
    ],
  },

  webpack: (config, { isServer }) => {
    config.resolve.alias.canvas = false;

    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        canvas: false,
        fs: false,
        path: false,
      };
    }

    return config;
  },
  async rewrites() {
    const speakui = process.env.SPEAKUI_ORIGIN;
    return [
      { source: "/kids-alphabet", destination: "/kids-alphabet/index.html" },
      { source: "/kids-alphabet/", destination: "/kids-alphabet/index.html" },
      {
        source: "/logo-animator-studio",
        destination: "/logo-animator-studio/index.html",
      },
      {
        source: "/logo-animator-studio/",
        destination: "/logo-animator-studio/index.html",
      },
      {
        source: "/chess",
        destination: "/chess/index.html",
      },
      {
        source: "/ui-taste",
        destination: "/ui-taste/index.html",
      },
      {
        source: "/chess/",
        destination: "/chess/index.html",
      },
      { source: "/pixel-bonsai", destination: "/pixel-bonsai/index.html" },
      {
        source: "/explorations/adams-chart",
        destination: "/adams-chart/index.html",
      },
      {
        source: "/explorations/adams-chart/",
        destination: "/adams-chart/index.html",
      },
      { source: "/pixel-bonsai/", destination: "/pixel-bonsai/index.html" },
      ...(speakui
        ? [
            { source: "/speakui", destination: `${speakui}/speakui` },
            {
              source: "/speakui/:path+",
              destination: `${speakui}/speakui/:path+`,
            },
          ]
        : []),
    ];
  },
  async redirects() {
    return [
      {
        source: "/ui-sandbox/:path*",
        destination: "/tactile-ui/:path*",
        permanent: true,
      },
      {
        source: "/next",
        destination: "/",
        permanent: true,
      },
      {
        source: "/next/:path*",
        destination: "/:path*",
        permanent: true,
      },
      {
        source: "/time-teacher/ybo",
        destination: "/time-teacher",
        permanent: true,
      },
      {
        source: "/explorations/orbit",
        destination: "/",
        permanent: false,
      },
      {
        source: "/coverly/brand",
        destination: "/coverly",
        permanent: false,
      },
      {
        source: "/make-ebook/book-mind",
        destination: "/make-ebook",
        permanent: true,
      },
      {
        source: "/make-ebook/book-mind/:path*",
        destination: "/make-ebook",
        permanent: true,
      },

      {
        source: "/wireframe",
        destination: "/doodlewire",
        permanent: true,
      },
      {
        source: "/wireframe/:path*",
        destination: "/doodlewire/:path*",
        permanent: true,
      },
      {
        source: "/design",
        destination: "/",
        permanent: true,
      },
      {
        source: "/hello",
        destination: "/",
        permanent: true,
      },
      {
        source: "/paintings",
        destination: "/",
        permanent: true,
      },
      {
        source: "/archive",
        destination: "/",
        permanent: true,
      },
      {
        source: "/studio",
        destination: "/?filter=explorations",
        permanent: true,
      },
      {
        source: "/studio/:path*",
        destination: "/?filter=explorations",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/writing/review/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      ...(isDev
        ? [
            {
              source: "/(.*)",
              headers: [
                {
                  key: "Cache-Control",
                  value: "no-cache, no-store, must-revalidate",
                },
              ],
            },
          ]
        : [
            {
              source: "/((?!_next/static|_next/image|favicon.ico).*)",
              headers: [
                {
                  key: "Content-Security-Policy",
                  value: contentSecurityPolicy,
                },
                {
                  key: "Cache-Control",
                  value: "private, max-age=0, must-revalidate",
                },
                {
                  key: "X-Frame-Options",
                  value: "SAMEORIGIN",
                },
                {
                  key: "X-Content-Type-Options",
                  value: "nosniff",
                },
                {
                  key: "Referrer-Policy",
                  value: "strict-origin-when-cross-origin",
                },
                {
                  key: "Permissions-Policy",
                  value: "camera=(), microphone=(self), geolocation=()",
                },
              ],
            },

            {
              source: "/_next/static/(.*)",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=31536000, immutable",
                },
              ],
            },

            {
              source: "/_next/image/(.*)",
              headers: [
                {
                  key: "Cache-Control",
                  value: "public, max-age=86400",
                },
              ],
            },
          ]),
    ];
  },
};

export default nextConfig;
