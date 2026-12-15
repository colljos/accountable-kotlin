import { defineConfig } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const e2eDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryRoot = path.resolve(e2eDirectory, "..");

/** The browser state after the setup project signs in as the test user. */
export const SIGNED_IN_STATE = path.join(
  e2eDirectory,
  ".auth",
  "test-user.json",
);

export default defineConfig({
  testDir: e2eDirectory,
  rootDir: repositoryRoot,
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
  projects: [
    { name: "sign-in setup", testMatch: "auth.setup.ts" },
    {
      // Every spec runs signed in as the test user, unless it says otherwise.
      name: "chrome",
      testMatch: "**/*.spec.ts",
      dependencies: ["sign-in setup"],
      use: { storageState: SIGNED_IN_STATE },
    },
  ],
  webServer: [
    {
      // Local test mode, on an in-memory database reset to the sample data: the tests never reach Supabase.
      command: "npm run dev:backend",
      cwd: repositoryRoot,
      url: "http://127.0.0.1:8080/config.json",
      env: {
        SPRING_PROFILES_ACTIVE: "local",
        ACCOUNTABLE_LOCAL_DATABASE: "mem:e2e;DB_CLOSE_DELAY=-1",
        ACCOUNTABLE_SAMPLE_DATA: "reset",
        DATABASE_URL: "",
        SUPABASE_URL: "",
        SUPABASE_PUBLISHABLE_KEY: "",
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
