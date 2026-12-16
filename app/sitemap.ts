import type { MetadataRoute } from "next";
import { getPostIds } from "@/lib/api";
import { routes } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site";
import { fallbackTo } from "@/lib/failures";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const ids = await getPostIds().catch(fallbackTo("sitemap post ids", [] as number[]));
  return [
    { url: absoluteUrl(routes.home()), changeFrequency: "daily", priority: 1 },
    ...ids.flatMap((id) => [
      { url: absoluteUrl(routes.post(id)), changeFrequency: "weekly" as const, priority: 0.8 },
      { url: absoluteUrl(routes.comments(id)), changeFrequency: "daily" as const, priority: 0.5 },
    ]),
  ];
}
