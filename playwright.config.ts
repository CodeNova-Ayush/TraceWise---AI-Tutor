import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  use: {
    baseURL: "http://127.0.0.1:3199",
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: "node_modules/.bin/next start -p 3199 -H 127.0.0.1",
    url: "http://127.0.0.1:3199",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
