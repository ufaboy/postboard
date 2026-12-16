import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3200);
const baseURL = process.env.E2E_BASE_URL ?? `http://127.0.0.1:${PORT}`;
const apiPort = Number(process.env.E2E_API_PORT ?? PORT + 1);
const apiURL = `http://127.0.0.1:${apiPort}`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 4,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : [
        {
          command: `node tests/mock-api.mts ${apiPort}`,
          url: `${apiURL}/posts/1`,
          reuseExistingServer: false,
        },
        {
          command: `npm run build && npm run start -- -H 127.0.0.1 -p ${PORT}`,
          env: { JSONPLACEHOLDER_URL: apiURL, POSTBOARD_E2E: "1" },
          url: baseURL,
          timeout: 240_000,
          reuseExistingServer: false,
        },
      ],
});
