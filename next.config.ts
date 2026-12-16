import type { NextConfig } from "next";
import { internalRoutePatterns, internalRoutes, publicRoutePatterns, publicRoutes } from "./lib/routes";
import { securityHeaders } from "./lib/security-headers";

const e2e = process.env.POSTBOARD_E2E === "1";

const nextConfig: NextConfig = {
  distDir: e2e ? ".next-e2e" : ".next",
  output: e2e ? undefined : "standalone",
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    caseSensitiveRoutes: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders(process.env.NODE_ENV === "development") }];
  },
  async rewrites() {
    const { feed } = publicRoutePatterns;
    return {
      beforeFiles: [
        {
          source: feed.source,
          has: [{ type: "query", key: feed.query, value: feed.value }],
          destination: internalRoutes.feed,
        },
      ],
      afterFiles: [
        { source: publicRoutePatterns.commentsImage, destination: internalRoutes.commentsImage },
        { source: publicRoutePatterns.postImage, destination: internalRoutes.postImage },
        { source: publicRoutePatterns.comments, destination: internalRoutes.comments },
        { source: publicRoutePatterns.post, destination: internalRoutes.post },
      ],
      fallback: [],
    };
  },
  async redirects() {
    return [
      { source: internalRoutePatterns.feed, destination: publicRoutes.feed, permanent: true },
      { source: internalRoutePatterns.comments, destination: publicRoutes.comments, permanent: true },
      { source: internalRoutePatterns.post, destination: publicRoutes.post, permanent: true },
    ];
  },
};

export default nextConfig;
