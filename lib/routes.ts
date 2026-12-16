export const POSTS_PER_PAGE = 12;

export const POST_ID_PATTERN = "[1-9]\\d{0,8}";

const POST_ID_REGEX = new RegExp(`^${POST_ID_PATTERN}$`);
const PAGE_REGEX = /^[1-9]\d{0,3}$/;

export const routes = {
  home: (page = 1) => (page > 1 ? `/?page=${page}` : "/"),
  post: (id: number) => `/post-${id}`,
  comments: (id: number) => `/post-${id}-comments`,
} as const;

export const internalRoutes = {
  post: "/posts/:id",
  comments: "/posts/:id/comments",
} as const;

export const publicRoutes = {
  post: "/post-:id",
  comments: "/post-:id-comments",
} as const;

export const publicRoutePatterns = {
  post: `/post-:id(${POST_ID_PATTERN})`,
  comments: `/post-:id(${POST_ID_PATTERN})-comments`,
} as const;

export const internalRoutePatterns = {
  post: `/posts/:id(${POST_ID_PATTERN})`,
  comments: `/posts/:id(${POST_ID_PATTERN})/comments`,
} as const;

export function parsePostId(raw: string): number | null {
  return POST_ID_REGEX.test(raw) ? Number(raw) : null;
}

export function parsePage(raw: string | string[] | undefined): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value && PAGE_REGEX.test(value) ? Number(value) : 1;
}
