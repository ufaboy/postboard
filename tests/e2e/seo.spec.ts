import { expect, test, type Page } from "@playwright/test";

async function jsonLdTypes(page: Page): Promise<string[]> {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocks.flatMap((block) => [JSON.parse(block)].flat().map((item: { "@type": string }) => item["@type"]));
}

test.describe("search metadata", () => {
  test("home and its pagination share one absolute canonical", async ({ page }) => {
    for (const path of ["/", "/?page=2"]) {
      await page.goto(path);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
    }
  });

  test("a post carries an absolute canonical, an OG image and structured data", async ({ page, request }) => {
    await page.goto("/post-1");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/.+\/post-1$/);
    const image = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(image).toMatch(/^https?:\/\/.+\/post-1\/opengraph-image$/);
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", image!);
    const response = await request.get(new URL(image!).pathname);
    expect(response.headers()["content-type"]).toBe("image/png");
    expect(await jsonLdTypes(page)).toEqual(["BlogPosting", "BreadcrumbList"]);
  });

  test("the comments page has its own public OG image", async ({ page, request }) => {
    await page.goto("/post-1-comments");
    const image = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(image).toMatch(/^https?:\/\/.+\/post-1-comments\/opengraph-image$/);
    const response = await request.get(new URL(image!).pathname);
    expect(response.headers()["content-type"]).toBe("image/png");
  });

  test("the comments page has its own title, description and breadcrumbs", async ({ page }) => {
    await page.goto("/post-1-comments");
    await expect(page).toHaveTitle(/^Comments on Sunt aut facere/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /^5 comments on post #1\./);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Comments on Sunt aut facere/);
    expect(await jsonLdTypes(page)).toEqual(["BreadcrumbList"]);
  });

  test("routes are case-sensitive", async ({ request }) => {
    for (const path of ["/POST-1", "/Post-1-comments"]) {
      expect((await request.get(path)).status()).toBe(404);
    }
  });
});
