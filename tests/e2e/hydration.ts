import { expect, type Locator } from "@playwright/test";

const HYDRATION_TIMEOUT_MS = 15_000;

export async function hydrated(locator: Locator): Promise<Locator> {
  await expect
    .poll(() => locator.evaluate((element) => Object.keys(element).some((key) => key.startsWith("__reactProps$"))), {
      timeout: HYDRATION_TIMEOUT_MS,
    })
    .toBe(true);
  return locator;
}
