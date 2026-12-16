import { NextResponse, type NextRequest } from "next/server";
import { knownPosts } from "./lib/known-posts";
import { classifyPath, pageCount, parsePage, POSTS_PER_PAGE, routes } from "./lib/routes";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === routes.home()) return clampFeedPage(request, searchParams.getAll("page"));

  const target = classifyPath(pathname);
  const missing = target.kind === "internal" || (target.kind === "post" && !(await knownPosts.mayExist(target.id)));
  if (missing) return NextResponse.rewrite(new URL(routes.notFound, request.url), { status: 404 });
}

async function clampFeedPage(request: NextRequest, values: string[]) {
  const page = parsePage(values);
  const total = await knownPosts.count((page - 1) * POSTS_PER_PAGE + 1);
  const lastPage = total === null ? page : pageCount(total);
  if (values.length <= 1 && page <= lastPage) return;

  const target = request.nextUrl.clone();
  const normalized = Math.min(page, lastPage);
  if (normalized === 1) target.searchParams.delete("page");
  else target.searchParams.set("page", String(normalized));
  return NextResponse.redirect(target);
}

export const config = {
  matcher: [
    { source: "/", has: [{ type: "query", key: "page" }] },
    "/posts/:path*",
    "/feed/:path*",
    "/post-:slug/:path*",
  ],
};
