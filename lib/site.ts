import type { Metadata } from "next";

export const SITE_NAME = "Postboard";
export const SITE_DESCRIPTION = "A small reading room for JSONPlaceholder posts, built with the Next.js App Router.";
const VERCEL_PRODUCTION_HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = new URL(
  process.env.SITE_URL ?? (VERCEL_PRODUCTION_HOST ? `https://${VERCEL_PRODUCTION_HOST}` : "http://localhost:3000"),
);

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

export const ogImageSize = { width: 1200, height: 630 };
export const ogImageContentType = "image/png";

export function socialImages(path: string, alt: string) {
  const image = { url: path, alt, type: ogImageContentType, ...ogImageSize };
  return {
    openGraph: { images: [image] },
    twitter: { card: "summary_large_image", images: [image] },
  } satisfies Pick<Metadata, "openGraph" | "twitter">;
}

export const baseOpenGraph = {
  siteName: SITE_NAME,
  locale: "en_US",
} satisfies Metadata["openGraph"];
