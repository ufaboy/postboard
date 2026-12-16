import { ogImageContentType, ogImageSize, renderOgCard } from "@/lib/og-card";
import { SITE_NAME } from "@/lib/site";

export const alt = `${SITE_NAME}: posts worth a slow read`;
export const size = ogImageSize;
export const contentType = ogImageContentType;

export default function Image() {
  return renderOgCard({ kicker: "The latest from the board", title: "Posts worth a slow read" });
}
