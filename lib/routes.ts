export const POSTS_PER_PAGE = 12;

export const POST_ID_PATTERN = "[1-9]\\d{0,8}";
export const PAGE_PATTERN = "[1-9]\\d{0,2}";

const POST_ID_REGEX = new RegExp(`^${POST_ID_PATTERN}$`);
const PAGE_REGEX = new RegExp(`^${PAGE_PATTERN}$`);
const PUBLIC_POST_PATH_REGEX = new RegExp(`^/post-(${POST_ID_PATTERN})(?:-comments)?(?:/opengraph-image)?$`);
const INTERNAL_PATH_REGEX = /^\/(?:posts|feed)(?:\/|$)/;

export const routes = {
  home: (page = 1) => (page > 1 ? `/?page=${page}` : "/"),
  post: (id: number) => `/post-${id}`,
  comments: (id: number) => `/post-${id}-comments`,
  postImage: (id: number) => `/post-${id}/opengraph-image`,
  commentsImage: (id: number) => `/post-${id}-comments/opengraph-image`,
  notFound: "/404",
} as const;

export const internalRoutes = {
  feed: "/feed/:page",
  post: "/posts/:id",
  comments: "/posts/:id/comments",
  postImage: "/posts/:id/opengraph-image",
  commentsImage: "/posts/:id/comments/opengraph-image",
} as const;

export const publicRoutes = {
  feed: "/?page=:page",
  post: "/post-:id",
  comments: "/post-:id-comments",
} as const;

export const publicRoutePatterns = {
  feed: { source: "/", query: "page", value: `(?<page>${PAGE_PATTERN})` },
  post: `/post-:id(${POST_ID_PATTERN})`,
  comments: `/post-:id(${POST_ID_PATTERN})-comments`,
  postImage: `/post-:id(${POST_ID_PATTERN})/opengraph-image`,
  commentsImage: `/post-:id(${POST_ID_PATTERN})-comments/opengraph-image`,
} as const;

export const internalRoutePatterns = {
  feed: `/feed/:page(${PAGE_PATTERN})`,
  post: `/posts/:id(${POST_ID_PATTERN})`,
  comments: `/posts/:id(${POST_ID_PATTERN})/comments`,
} as const;

export function parsePostId(raw: string): number | null {
  return POST_ID_REGEX.test(raw) ? Number(raw) : null;
}

export function pageCount(total: number): number {
  return Math.max(1, Math.ceil(total / POSTS_PER_PAGE));
}

export function parsePage(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value && PAGE_REGEX.test(value) ? Number(value) : 1;
}

export type PathTarget = { kind: "internal" } | { kind: "post"; id: number } | { kind: "other" };

export function classifyPath(pathname: string): PathTarget {
  if (INTERNAL_PATH_REGEX.test(pathname)) return { kind: "internal" };
  const match = PUBLIC_POST_PATH_REGEX.exec(pathname);
  return match ? { kind: "post", id: Number(match[1]) } : { kind: "other" };
}
