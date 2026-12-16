import { PostBreadcrumbs } from "@/components/post-breadcrumbs";
import { findPost, postStaticParams } from "@/lib/post-page";

export const generateStaticParams = postStaticParams;

export default async function CommentsPageBreadcrumbs({ params }: PageProps<"/posts/[id]/comments">) {
  const post = await findPost(params);
  return post ? <PostBreadcrumbs post={post} current="comments" /> : null;
}
