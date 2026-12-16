import Link from "next/link";
import { BreadcrumbItem, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { routes } from "@/lib/routes";
import type { Post } from "@/lib/schemas";
import { capitalize } from "@/lib/text";

const crumbClass = "block truncate sm:max-w-xs";

export function PostBreadcrumbs({ post, current }: { post: Post; current: "post" | "comments" }) {
  const title = capitalize(post.title);

  return (
    <>
      <BreadcrumbSeparator />
      <BreadcrumbItem className="min-w-0">
        {current === "post" ? (
          <BreadcrumbPage className={crumbClass} title={title}>
            {title}
          </BreadcrumbPage>
        ) : (
          <Link href={routes.post(post.id)} className={`${crumbClass} transition-colors hover:text-foreground`} title={title}>
            {title}
          </Link>
        )}
      </BreadcrumbItem>
      {current === "comments" && (
        <>
          <BreadcrumbSeparator />
          <BreadcrumbItem className="shrink-0">
            <BreadcrumbPage>Comments</BreadcrumbPage>
          </BreadcrumbItem>
        </>
      )}
    </>
  );
}
