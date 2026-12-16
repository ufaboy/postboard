import type { NextConfig } from "next";
import { internalRoutePatterns, internalRoutes, publicRoutePatterns, publicRoutes } from "./lib/routes";
import { securityHeaders } from "./lib/security-headers";

const nextConfig: NextConfig = {
  output: "standalone",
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
    return [
      { source: publicRoutePatterns.commentsImage, destination: internalRoutes.commentsImage },
      { source: publicRoutePatterns.postImage, destination: internalRoutes.postImage },
      { source: publicRoutePatterns.comments, destination: internalRoutes.comments },
      { source: publicRoutePatterns.post, destination: internalRoutes.post },
    ];
  },
  async redirects() {
    return [
      { source: internalRoutePatterns.comments, destination: publicRoutes.comments, permanent: true },
      { source: internalRoutePatterns.post, destination: publicRoutes.post, permanent: true },
    ];
  },
};

export default nextConfig;
