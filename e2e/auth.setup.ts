import { expect, test as setup } from "@playwright/test";
import { SIGNED_IN_STATE } from "./playwright.config";
import { TEST_USER } from "./test-user";

setup(
  "sign in as the test user through the sign-in screen",
  async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

    await page.getByLabel("Email").fill(TEST_USER.email);
    await page.getByLabel("Password").fill(TEST_USER.password);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(
      page.getByRole("heading", { name: "Sales, in focus" }),
    ).toBeVisible();
    await page.context().storageState({ path: SIGNED_IN_STATE });
  },
);
