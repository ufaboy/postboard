import { ogImageContentType, ogImageSize, renderOgCard } from "@/lib/og-card";
import { findPost, postStaticParams } from "@/lib/post-page";
import { SITE_NAME } from "@/lib/site";
import { capitalize } from "@/lib/text";

export const generateStaticParams = postStaticParams;
export const alt = `${SITE_NAME} discussion`;
export const size = ogImageSize;
export const contentType = ogImageContentType;

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const post = await findPost(params);
  return renderOgCard({
    kicker: post ? `Discussion of post #${post.id}` : SITE_NAME,
    title: post ? capitalize(post.title) : "Post not found",
  });
}
