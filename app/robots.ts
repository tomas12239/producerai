import type { MetadataRoute } from "next";

const baseUrl = (
  process.env.NEXT_PUBLIC_BASE_URL || "https://www.producerai.art"
).replace(/\/+$/, "");

const sharedDisallow = [
  "/api/",
  "/admin/",
  "/_vercel/",
  "/.well-known/",
  "/blog",
  "/*/blog",
  "/posts",
  "/*/posts",
  "/search",
  "/month",
];

const aiSearchCrawlers = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "PerplexityBot",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "Google-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: sharedDisallow,
      },
      ...aiSearchCrawlers.map((userAgent) => ({
        userAgent,
        allow: "/",
        disallow: sharedDisallow,
      })),
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
