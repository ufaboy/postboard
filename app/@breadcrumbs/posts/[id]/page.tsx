import { PostBreadcrumbs } from "@/components/post-breadcrumbs";
import { findPost, postStaticParams } from "@/lib/post-page";

export const generateStaticParams = postStaticParams;

export default async function PostPageBreadcrumbs({ params }: PageProps<"/posts/[id]">) {
  const post = await findPost(params);
  return post ? <PostBreadcrumbs post={post} current="post" /> : null;
}
