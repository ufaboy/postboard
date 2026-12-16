import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false });

test.describe("without JavaScript", () => {
  test("shows the feed and links Show More to the next page", async ({ page }) => {
    await page.goto("/");
    const cards = page.getByTestId("post-card");
    await expect(cards).toHaveCount(12);
    for (const card of await cards.all()) await expect(card).toBeVisible();

    await page.getByRole("link", { name: "Show More" }).click();
    await expect(page).toHaveURL("/?page=2");
    await expect(cards).toHaveCount(24);
    await expect(cards.nth(23)).toBeVisible();
    await expect(page.getByRole("link", { name: "Show More" })).toHaveAttribute("href", "/?page=3");
  });

  test("reaches the end of the feed", async ({ page }) => {
    await page.goto("/?page=9");
    await expect(page.getByTestId("post-card")).toHaveCount(100);
    await expect(page.getByTestId("post-card").last()).toBeVisible();
    await expect(page.getByText("You have reached the end.")).toBeVisible();
  });

  test("shows a post with its breadcrumbs", async ({ page }) => {
    await page.goto("/post-1");
    await expect(page.getByTestId("post-body")).toBeVisible();
    await expect(page.getByRole("link", { name: /View 5 comments/ })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "breadcrumb" })).toContainText("Sunt aut facere");
  });

  test("shows the comments and the form", async ({ page }) => {
    await page.goto("/post-1-comments");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByTestId("comments-count")).toHaveText("5 comments");
    await expect(page.getByTestId("comment").first()).toBeVisible();
    await expect(page.getByRole("navigation", { name: "breadcrumb" })).toContainText("Sunt aut facere");
  });
});
