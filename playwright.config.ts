import { defineConfig } from "@playwright/test";
if (process.env.BHAVYTA_E2E !== "1")
  throw Error("Use npm test to create the isolated test build");
export default defineConfig({
  testDir: "tests",
  timeout: 60000,
  workers: 1,
  use: {
    baseURL: "http://localhost:3311",
    channel: process.env.CHROME_CHANNEL || "chrome",
  },
  webServer: [
    {
      command: "node tests/fixture.cjs",
      url: "http://localhost:3310/ready",
      timeout: 90000,
    },
    {
      command: "node node_modules/next/dist/bin/next start -p 3311",
      url: "http://localhost:3311",
    },
  ],
});
