import { defineConfig } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

export default defineConfig({
  testDir: path.dirname(fileURLToPath(import.meta.url)),
  rootDir: repositoryRoot,
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:5173",
    browserName: "chromium",
    channel: "chrome",
    headless: true,
    viewport: { width: 1600, height: 1000 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "npm run dev:backend",
      cwd: repositoryRoot,
      url: "http://127.0.0.1:8080/api/dashboard",
      env: {
        ACCOUNTABLE_DATABASE_PATH: "./build/e2e/accountable",
        ACCOUNTABLE_SAMPLE_DATA: "reset",
      },
      reuseExistingServer: false,
      timeout: 240_000,
    },
    {
      command: "npm run dev:frontend",
      cwd: repositoryRoot,
      url: "http://localhost:5173",
      env: {
        ACCOUNTABLE_API_URL: "http://127.0.0.1:8080",
        ACCOUNTABLE_WEB_PORT: "5173",
      },
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
  timeout: 60_000,
});
