import { expect, type Locator } from "@playwright/test";

const HYDRATION_TIMEOUT_MS = 15_000;

export async function hydrated(locator: Locator): Promise<Locator> {
  await expect(locator).toHaveAttribute("data-interactive", "true", { timeout: HYDRATION_TIMEOUT_MS });
  return locator;
}
