import { expect, test } from "@playwright/test";

test.describe("non-standard routing", () => {
  test("serves a post at /post-{id}", async ({ page }) => {
    const response = await page.goto("/post-1");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Sunt aut facere/);
    await expect(page.getByTestId("post-body")).toBeVisible();
    await expect(page.getByTestId("post-meta")).toContainText("User 1");
  });

  test("serves comments at /post-{id}-comments", async ({ page }) => {
    const response = await page.goto("/post-1-comments");
    expect(response?.status()).toBe(200);
    await expect(page.getByTestId("comments-count")).toHaveText("5 comments");
  });

  test("redirects internal URLs to the public form", async ({ request }) => {
    for (const [from, to] of [
      ["/posts/3", "/post-3"],
      ["/posts/3/comments", "/post-3-comments"],
    ]) {
      const response = await request.get(from, { maxRedirects: 0 });
      expect(response.status()).toBe(308);
      expect(new URL(response.headers().location, "http://x").pathname).toBe(to);
    }
  });

  for (const path of ["/post-abc", "/post-0", "/post-01", "/post-1-comments/extra", "/post--1"]) {
    test(`answers 404 for ${path}`, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(404);
    });
  }

  test("renders the not-found UI for a post that does not exist", async ({ page }) => {
    await page.goto("/post-999");
    await expect(page.getByRole("heading", { name: "This page is not on the board" })).toBeVisible();
  });

  test("navigates home → post → comments on the client", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("post-card").first().click();
    await expect(page).toHaveURL("/post-1");
    await page.getByRole("link", { name: /View 5 comments/ }).click();
    await expect(page).toHaveURL("/post-1-comments");
    await page.getByRole("navigation", { name: "breadcrumb" }).getByRole("link", { name: /Sunt aut facere/ }).click();
    await expect(page).toHaveURL("/post-1");
  });

  for (const width of [320, 360]) {
    test(`fits the breadcrumbs header into ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      for (const path of ["/post-1", "/post-1-comments"]) {
        await page.goto(path);
        const header = page.getByRole("banner").locator("> div");
        await expect(header.getByRole("navigation", { name: "breadcrumb" })).toContainText("Sunt aut");
        expect(await header.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
        await expect(page.getByRole("button", { name: "Toggle color theme" })).toBeInViewport({ ratio: 1 });
      }
    });
  }
});
