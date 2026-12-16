import { expect, test } from "@playwright/test";
import { hydrated } from "./hydration";

test.describe("home feed", () => {
  test("shows 12 posts and loads 12 more on Show More", async ({ page }) => {
    await page.goto("/");
    const cards = page.getByTestId("post-card");
    await expect(cards).toHaveCount(12);
    await expect(cards.first().getByTestId("post-meta")).toHaveText(/User 1\s*5 comments/);

    await (await hydrated(page.getByRole("link", { name: "Show More" }))).click();
    await expect(cards).toHaveCount(24);
    await expect(page).toHaveURL("/");
  });

  test("keeps the loaded feed when coming back from a post", async ({ page }) => {
    await page.goto("/");
    const cards = page.getByTestId("post-card");
    await (await hydrated(page.getByRole("link", { name: "Show More" }))).click();
    await expect(cards).toHaveCount(24);

    await cards.nth(12).click();
    await expect(page).toHaveURL("/post-13");
    await page.goBack();
    await expect(page).toHaveURL("/");
    await expect(cards).toHaveCount(24);
  });

  test("brings the first new post into view and focus after Show More", async ({ page }) => {
    await page.goto("/");
    await (await hydrated(page.getByRole("link", { name: "Show More" }))).click();
    const firstNew = page.getByTestId("post-card").nth(12);
    await expect(firstNew).toBeFocused();
    await expect(firstNew).toBeInViewport();
  });

  test("reaches the end after 100 posts", async ({ page }) => {
    await page.goto("/?page=9");
    await expect(page.getByTestId("post-card")).toHaveCount(100);
    await expect(page.getByText("You have reached the end.")).toBeVisible();
  });
});

test.describe("page parameter", () => {
  test("serves /?page=N with the first N pages", async ({ page }) => {
    await page.goto("/?page=2");
    await expect(page.getByTestId("post-card")).toHaveCount(24);
    await expect(page.getByRole("link", { name: "Show More" })).toHaveAttribute("href", "/?page=3");
  });

  test("normalizes repeated pages before rewriting and preserves other parameters", async ({ page }) => {
    await page.goto("/?page=2&page=3&source=test");
    await expect(page).toHaveURL("/?page=2&source=test");
    await expect(page.getByTestId("post-card")).toHaveCount(24);
    await page.goto("/?page=bad&page=2");
    await expect(page).toHaveURL("/");
    await expect(page.getByTestId("post-card")).toHaveCount(12);
  });

  test("ignores an invalid page parameter", async ({ page }) => {
    await page.goto("/?page=abc");
    await expect(page.getByTestId("post-card")).toHaveCount(12);
  });
});

test("credits the author in the footer", async ({ page }) => {
  await page.goto("/");
  const author = page.getByTestId("footer-author");
  await expect(author.getByRole("link", { name: "Azat Kashapov" })).toHaveAttribute("href", "https://ufaboy.github.io/");
  await expect(author.getByRole("link")).toHaveCount(1);
});
