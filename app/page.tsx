import type { Metadata } from "next";
import { FeedPage } from "@/components/feed-page";
import { feedMetadata } from "@/lib/feed-page";

export const metadata: Metadata = feedMetadata;

export default function HomePage() {
  return <FeedPage page={1} />;
}
