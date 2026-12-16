import { NextResponse, type NextRequest } from "next/server";
import { knownPosts } from "./lib/known-posts";
import { classifyPath, pageCount, parsePage, routes } from "./lib/routes";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === routes.home()) return clampFeedPage(request, parsePage(searchParams.get("page") ?? undefined));

  const target = classifyPath(pathname);
  const missing = target.kind === "internal" || (target.kind === "post" && !(await knownPosts.mayExist(target.id)));
  if (missing) return NextResponse.rewrite(new URL(routes.notFound, request.url), { status: 404 });
}

async function clampFeedPage(request: NextRequest, page: number) {
  const total = await knownPosts.count();
  const lastPage = total === null ? page : pageCount(total);
  if (page > lastPage) return NextResponse.redirect(new URL(routes.home(lastPage), request.url));
}

export const config = {
  matcher: [
    { source: "/", has: [{ type: "query", key: "page" }] },
    "/posts/:path*",
    "/feed/:path*",
    "/post-:slug/:path*",
  ],
};
