import type { NextConfig } from "next";

const securityHeaders = [
  // מניעת Clickjacking
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // מניעת MIME sniffing
  { key: "X-Content-Type-Options", value: "nosniff" },
  // מדיניות Referrer
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // הגנת DNS prefetch
  { key: "X-DNS-Prefetch-Control", value: "on" },
  // Permissions Policy
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  // Strict Transport Security (HTTPS בלבד)
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Content Security Policy
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Next.js + Tailwind inline styles
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      // Google Fonts
      "font-src 'self' https://fonts.gstatic.com",
      // Scripts: self + Vercel analytics + Cloudflare Turnstile + Google Analytics
      "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://challenges.cloudflare.com https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net",
      // Images: self + YouTube thumbnails + Sanity CDN + GA4
      "img-src 'self' data: blob: https://img.youtube.com https://i.ytimg.com https://i1.ytimg.com https://i2.ytimg.com https://i3.ytimg.com https://i4.ytimg.com https://cdn.sanity.io https://www.google-analytics.com https://www.googletagmanager.com https://www.google.com https://www.google.co.il https://googleads.g.doubleclick.net https://www.googleadservices.com",
      // Frames: YouTube embeds בלבד
      "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://challenges.cloudflare.com",
      // Connect: Sanity API + external APIs + Google Analytics
      "connect-src 'self' https://*.sanity.io https://vitals.vercel-insights.com https://www.google-analytics.com https://analytics.google.com https://stats.g.doubleclick.net https://region1.google-analytics.com https://*.google-analytics.com https://www.google.com https://googleads.g.doubleclick.net https://www.googleadservices.com",
      // Manifest
      "manifest-src 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // Sanity Studio uses its own React internally — prevent bundling conflicts
  serverExternalPackages: ["sanity", "@sanity/ui", "@sanity/vision", "sharp", "opentype.js"],

  // הטופס המקורי והגופן שהתצהיר נבנה מהם
  outputFileTracingIncludes: {
    "/api/tatzhir-garin": ["./lib/tatzhir/assets/**/*"],
  },

  // קישור קצר לשיתוף: haravroiamgar.com/w פותח צ'אט וואטסאפ עם הרב
  async redirects() {
    return [
      {
        source: "/w",
        destination:
          "https://wa.me/972504305525?text=%D7%A9%D7%9C%D7%95%D7%9D%20%D7%94%D7%A8%D7%91%20%D7%A8%D7%95%D7%A2%D7%99%2C%20%D7%A0%D7%A9%D7%9E%D7%97%20%D7%9C%D7%A7%D7%91%D7%95%D7%A2%20%D7%A4%D7%92%D7%99%D7%A9%D7%94%20%D7%9C%D7%92%D7%91%D7%99%20%D7%94%D7%97%D7%95%D7%A4%D7%94%20%D7%A9%D7%9C%D7%A0%D7%95",
        permanent: false,
      },
      // קישורים קצרים לפי מקור, למשל haravroiamgar.com/h/ig בביו של אינסטגרם
      ...Object.entries({
        ig: "instagram",
        fb: "facebook",
        yt: "youtube",
        tt: "tiktok",
        wa: "whatsapp",
        mit: "mit4mit",
        ulam: "venue",
      }).map(([short, source]) => ({
        source: `/h/${short}`,
        destination: `/hupot?utm_source=${source}&utm_medium=link`,
        permanent: false,
      })),
    ];
  },

  async headers() {
    return [
      {
        // Allow Service Worker to control the entire origin
        source: "/sw.js",
        headers: [
          { key: "Service-Worker-Allowed", value: "/" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
      {
        // Skip strict CSP for Sanity Studio (it needs blob: and unsafe-eval)
        source: "/studio/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/((?!studio).*)",
        headers: securityHeaders,
      },
    ];
  },

  // דחיית צרוף תמונות ממקורות מורשים
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "cdn.sanity.io" },
      { protocol: "https", hostname: "i.ytimg.com" },
    ],
  },

  // מניעת חשיפת source maps ב-production
  productionBrowserSourceMaps: false,

  // הסתרת X-Powered-By header
  poweredByHeader: false,
};

export default nextConfig;
