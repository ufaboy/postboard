import type { Metadata } from "next";
import { FeedPage } from "@/components/feed-page";
import { feedMetadata, feedPageFromParams, feedStaticParams } from "@/lib/feed-page";

export const generateStaticParams = feedStaticParams;

export const metadata: Metadata = feedMetadata;

export default async function FeedPageRoute({ params }: PageProps<"/feed/[page]">) {
  return <FeedPage page={await feedPageFromParams(params)} />;
}
