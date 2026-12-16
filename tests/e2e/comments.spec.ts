import { expect, test } from "@playwright/test";
import { hydrated } from "./hydration";

test.describe("comment form", () => {
  test("keeps the draft and rolls back the optimistic comment after a 503", async ({ page }) => {
    test.skip(Boolean(process.env.E2E_BASE_URL), "Requires the local API fixture");
    await page.goto("/post-2-comments");
    await expect(page.getByTestId("comment").first()).toContainText("reader's response to article 2");
    await hydrated(page.getByRole("button", { name: "Send" }));
    const email = page.getByLabel("Email", { exact: true });
    const body = page.getByLabel("Comment", { exact: true });
    await email.fill("unavailable@example.com");
    await body.fill("Keep this draft if the service is down.");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("The comment service is unavailable. Please try again.")).toBeVisible();
    await expect(page.getByTestId("comments-count")).toHaveText("5 comments");
    await expect(body).toHaveValue("Keep this draft if the service is down.");
    await email.fill("retry@example.com");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.locator('[data-variant="local"]')).toContainText("Keep this draft");
    await expect(page.getByTestId("comments-count")).toHaveText("6 comments");
  });

  test("validates fields before sending", async ({ page }) => {
    await page.goto("/post-2-comments");
    await hydrated(page.getByRole("button", { name: "Send" }));
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.locator("form").getByRole("alert")).toHaveCount(2);
  });

  test("shows a new comment and keeps it after reload", async ({ page }) => {
    await page.goto("/post-2-comments");
    await hydrated(page.getByRole("button", { name: "Send" }));
    await expect(page.getByTestId("comments-count")).toHaveText("5 comments");

    await page.getByLabel("Email", { exact: true }).fill("e2e@example.com");
    await page.getByLabel("Comment", { exact: true }).fill("Playwright was here, and this comment should stay visible.");
    await page.getByRole("button", { name: "Send" }).click();

    const mine = page.locator('[data-testid="comment"][data-variant="local"]');
    await expect(mine).toHaveCount(1);
    await expect(mine).toContainText("Playwright was here");
    await expect(page.getByTestId("comments-count")).toHaveText("6 comments");
    await expect(page.getByLabel("Comment", { exact: true })).toHaveValue("");

    await page.reload();
    await expect(mine).toHaveCount(1);

    await mine.getByRole("button", { name: "Remove my comment" }).click();
    await expect(mine).toHaveCount(0);
    await expect(page.getByTestId("comments-count")).toHaveText("5 comments");
  });

  test("keeps a saved comment visible when deleting it fails", async ({ page }) => {
    await page.goto("/post-2-comments");
    const send = await hydrated(page.getByRole("button", { name: "Send" }));
    await page.getByLabel("Email", { exact: true }).fill("remove@example.com");
    await page.getByLabel("Comment", { exact: true }).fill("Keep this comment until deletion succeeds.");
    await send.click();
    const remove = page.getByRole("button", { name: "Remove my comment" });
    await expect(remove).toBeVisible();
    await page.evaluate(() => {
      const original = Storage.prototype.removeItem;
      Storage.prototype.removeItem = function (key) {
        if (key.startsWith("postboard:comments:")) throw new DOMException("Storage blocked", "SecurityError");
        original.call(this, key);
      };
    });
    await remove.click();
    await expect(page.getByText(/Could not remove the comment/)).toBeVisible();
    await expect(remove).toBeVisible();
    await page.reload();
    await expect(remove).toBeVisible();
  });

  test("keeps a comment for the session when storage is full", async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
      };
    });
    await page.goto("/post-3-comments");
    await hydrated(page.getByRole("button", { name: "Send" }));
    await page.getByLabel("Email", { exact: true }).fill("full@example.com");
    await page.getByLabel("Comment", { exact: true }).fill("Storage is full, but this comment must still show up.");
    await page.getByRole("button", { name: "Send" }).click();

    const mine = page.locator('[data-testid="comment"][data-variant="local"]');
    await expect(mine).toContainText("Storage is full");
    await expect(page.getByText("Comment published, but not saved")).toBeVisible();
    await expect(page.getByLabel("Email", { exact: true })).toHaveValue("full@example.com");

    await mine.getByRole("button", { name: "Remove my comment" }).click();
    await expect(mine).toHaveCount(0);

    await page.reload();
    await expect(page.getByTestId("comments-count")).toHaveText("5 comments");
  });

  test("uses browser autocomplete hints on every field", async ({ page }) => {
    await page.goto("/post-4-comments");
    await expect(page.getByLabel("Title", { exact: true })).toHaveCount(0);
    await expect(page.getByLabel("Comment", { exact: true })).toHaveAttribute("autocomplete", "off");
    const email = page.getByLabel("Email", { exact: true });
    await expect(email).toHaveAttribute("autocomplete", "email");
    await expect(email).toHaveAttribute("type", "email");
    await expect(email).toHaveAttribute("spellcheck", "false");
    await expect(email).toHaveAttribute("autocapitalize", "off");
  });

  test("remembers the email after a successful comment", async ({ page }) => {
    const send = async (text: string) => {
      await page.getByLabel("Comment", { exact: true }).fill(text);
      await page.getByRole("button", { name: "Send" }).click();
      await expect(page.locator('[data-testid="comment"][data-variant="local"]')).toContainText(text);
    };

    await page.goto("/post-5-comments");
    await hydrated(page.getByRole("button", { name: "Send" }));
    await expect(page.getByLabel("Email", { exact: true })).toHaveValue("");
    await page.getByLabel("Email", { exact: true }).fill("returning@example.com");
    await send("First visit, long enough to pass validation.");
    await expect(page.getByLabel("Email", { exact: true })).toHaveValue("returning@example.com");
    await expect(page.getByLabel("Comment", { exact: true })).toHaveValue("");

    await page.goto("/post-6-comments");
    await expect(page.getByLabel("Email", { exact: true })).toHaveValue("returning@example.com");
    await send("Second visit, long enough to pass validation.");
  });

  test("highlights the comment a link points to", async ({ page }) => {
    await page.goto("/post-1-comments#comment-3");
    const target = page.locator("#comment-3");
    await expect(target).toBeInViewport();
    expect(await target.evaluate((element) => element.matches(":target"))).toBe(true);
  });

  test("copies a link to a comment", async ({ page, context, baseURL }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
    await page.goto("/post-1-comments");
    const comment = page.locator("#comment-2");
    await comment.hover();
    await (await hydrated(comment.getByRole("button", { name: /Copy link to/ }))).click();
    await expect(page).toHaveURL(/\/post-1-comments#comment-2$/);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/post-1-comments#comment-2$/);
    expect(await comment.evaluate((element) => element.matches(":target"))).toBe(true);
  });

  test("sends with Ctrl+Enter from the comment field", async ({ page }) => {
    await page.goto("/post-7-comments");
    await hydrated(page.getByRole("button", { name: "Send" }));
    await page.getByLabel("Email", { exact: true }).fill("keyboard@example.com");
    const body = page.getByLabel("Comment", { exact: true });
    await body.fill("Sent from the keyboard without touching the mouse.");
    await body.press("Control+Enter");
    await expect(page.locator('[data-testid="comment"][data-variant="local"]')).toContainText("Sent from the keyboard");
    await expect(body).toHaveValue("");
  });

  test("wraps a long unbroken comment inside its card", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/post-8-comments");
    await hydrated(page.getByRole("button", { name: "Send" }));
    await page.getByLabel("Email", { exact: true }).fill("overflow@example.com");
    await page.getByLabel("Comment", { exact: true }).fill(`${"a".repeat(300)} https://example.com/${"b".repeat(200)}`);
    await page.getByRole("button", { name: "Send" }).click();

    const mine = page.locator('[data-testid="comment"][data-variant="local"]');
    await expect(mine).toHaveCount(1);
    const overflow = await mine.evaluate((card) => {
      const body = card.querySelector<HTMLElement>('[data-testid="comment-body"]')!;
      return {
        card: card.scrollWidth - card.clientWidth,
        body: body.scrollWidth - body.clientWidth,
        page: Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
      };
    });
    expect(overflow).toEqual({ card: 0, body: 0, page: 0 });
  });
});
