import { routes } from "./routes";
import type { Post } from "./schemas";
import { absoluteUrl, SITE_NAME } from "./site";
import { authorLabel, capitalize, toSnippet } from "./text";

type Crumb = { name: string; path: string };

export type StructuredData = Record<string, unknown>;

const HEADLINE_MAX_LENGTH = 110;

export function breadcrumbList(crumbs: Crumb[]): StructuredData {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

export function postBreadcrumbs(post: Post, current: "post" | "comments"): StructuredData {
  const crumbs: Crumb[] = [
    { name: SITE_NAME, path: routes.home() },
    { name: capitalize(post.title), path: routes.post(post.id) },
  ];
  return breadcrumbList(current === "comments" ? [...crumbs, { name: "Comments", path: routes.comments(post.id) }] : crumbs);
}

export function blogPosting(post: Post, description: string): StructuredData {
  const url = absoluteUrl(routes.post(post.id));
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": url,
    url,
    mainEntityOfPage: url,
    headline: toSnippet(capitalize(post.title), HEADLINE_MAX_LENGTH),
    description,
    articleBody: post.body,
    author: { "@type": "Person", name: authorLabel(post.userId) },
    publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl(routes.home()) },
    discussionUrl: absoluteUrl(routes.comments(post.id)),
  };
}

export function serializeJsonLd(data: StructuredData | StructuredData[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
