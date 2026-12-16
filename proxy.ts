import { NextResponse, type NextRequest } from "next/server";
import { postMayExist } from "./lib/known-posts";
import { classifyPath, routes } from "./lib/routes";

export async function proxy(request: NextRequest) {
  const target = classifyPath(request.nextUrl.pathname);
  const missing = target.kind === "internal" || (target.kind === "post" && !(await postMayExist(target.id)));
  if (missing) return NextResponse.rewrite(new URL(routes.notFound, request.url), { status: 404 });
}

export const config = {
  matcher: ["/posts/:path*", "/post-:slug/:path*"],
};
