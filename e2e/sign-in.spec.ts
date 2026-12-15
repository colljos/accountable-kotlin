import { expect, test, type Page } from "@playwright/test";
import { TEST_USER } from "./test-user";

// These start signed out.
test.use({ storageState: { cookies: [], origins: [] } });

const signIn = async (page: Page, password = TEST_USER.password) => {
  await page.getByLabel("Email").fill(TEST_USER.email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
};

test("shows the sign-in screen at every address, and the API refuses requests, while signed out", async ({
  page,
  request,
}) => {
  for (const address of ["/", "/deals/1", "/pipeline"]) {
    await page.goto(address);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
    await expect(page).toHaveURL(address);
  }

  const response = await request.get("/api/dashboard", {
    headers: { "X-Time-Zone": "UTC" },
  });
  expect(response.status()).toBe(401);
  expect(await response.json()).toMatchObject({
    message: "Sign in to continue.",
  });
});

test("says when the email or password is wrong", async ({ page }) => {
  await page.goto("/");

  await signIn(page, "wrong-password");

  await expect(page.getByRole("alert")).toHaveText("Wrong email or password.");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("opens the page that was asked for after signing in, and stays signed in after a reload", async ({
  page,
}) => {
  await page.goto("/pipeline");

  await signIn(page);

  await expect(
    page.getByRole("heading", { name: "Pipeline", level: 1 }),
  ).toBeVisible();
  await expect(page).toHaveURL("/pipeline");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Pipeline", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeHidden();
});
