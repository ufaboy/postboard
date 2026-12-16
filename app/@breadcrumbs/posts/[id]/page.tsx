import { Suspense } from "react";
import { PostBreadcrumbs } from "@/components/post-breadcrumbs";
import { findPost, postStaticParams } from "@/lib/post-page";

export const generateStaticParams = postStaticParams;

export default function PostPageBreadcrumbs({ params }: PageProps<"/posts/[id]">) {
  return (
    <Suspense>
      <Crumbs params={params} />
    </Suspense>
  );
}

async function Crumbs({ params }: Pick<PageProps<"/posts/[id]">, "params">) {
  const post = await findPost(params);
  return post ? <PostBreadcrumbs post={post} current="post" /> : null;
}
