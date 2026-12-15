import { expect, test, type Page } from "@playwright/test";
import { TEST_USER } from "./test-user";

const menuButton = (page: Page) =>
  page.getByRole("button", { name: `Account menu for ${TEST_USER.name}` });

const theme = (page: Page) => page.getByRole("group", { name: "Theme" });

async function chooseTheme(page: Page, choice: "Light" | "Dark" | "System") {
  if (!(await theme(page).isVisible())) await menuButton(page).click();
  await theme(page).getByText(choice, { exact: true }).click();
  await expect(page.getByRole("radio", { name: choice })).toBeChecked();
}

test("the top bar shows the test user's initials, and the menu their name and email", async ({
  page,
}) => {
  await page.goto("/");

  await expect(menuButton(page)).toHaveText("TU");
  await menuButton(page).click();

  const menu = page.locator(".user-menu-panel");
  await expect(menu.getByText(TEST_USER.name, { exact: true })).toBeVisible();
  await expect(menu.getByText(TEST_USER.email, { exact: true })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Light" })).toBeChecked();

  await page.getByRole("heading", { level: 1 }).click();
  await expect(menu).toBeHidden();
});

test("System follows the device's setting, without a reload", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const documentRoot = page.locator("html");

  await chooseTheme(page, "System");
  await expect(documentRoot).toHaveAttribute("data-theme", "dark");

  await page.emulateMedia({ colorScheme: "light" });
  await expect(documentRoot).toHaveAttribute("data-theme", "light");
});

test.describe("signing out", () => {
  // Signs in afresh, so signing out ends only this test's session.
  test.use({ storageState: { cookies: [], origins: [] } });

  test("shows the sign-in screen in the theme chosen, and the API then refuses", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByLabel("Email").fill(TEST_USER.email);
    await page.getByLabel("Password").fill(TEST_USER.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(menuButton(page)).toBeVisible();

    await chooseTheme(page, "Dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await menuButton(page).click();
    await page.getByRole("button", { name: "Sign out" }).click();

    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(4, 35, 46)",
    );

    await page.reload();
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const status = await page.evaluate(async () => {
      const response = await fetch("/api/dashboard", {
        headers: { "X-Time-Zone": "UTC" },
      });
      return response.status;
    });
    expect(status).toBe(401);
  });
});
