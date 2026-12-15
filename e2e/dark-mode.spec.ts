import { expect, test, type Page } from "@playwright/test";

/**
 * Saves a full-page screenshot in this test's folder under test-results/, which git ignores, so running the tests
 * changes no tracked files.
 */
async function saveScreenshot(page: Page, name: string) {
  await page.screenshot({ path: test.info().outputPath(name), fullPage: true });
}

/** Chooses a theme in the user menu, then closes the menu. */
async function chooseTheme(page: Page, theme: "Light" | "Dark" | "System") {
  await page.getByRole("button", { name: /Account menu/ }).click();
  await page
    .getByRole("group", { name: "Theme" })
    .getByText(theme, { exact: true })
    .click();
  await expect(page.getByRole("radio", { name: theme })).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("group", { name: "Theme" })).toBeHidden();
}

test("the menu's theme covers the dashboard, pipeline and dialogs, and persists after reload", async ({
  page,
}) => {
  await page.goto("/");
  const documentRoot = page.locator("html");
  await expect(documentRoot).toHaveAttribute("data-theme", "light");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(240, 244, 245)",
  );
  await saveScreenshot(page, "dashboard-light.png");

  await chooseTheme(page, "Dark");
  await expect(documentRoot).toHaveAttribute("data-theme", "dark");
  await expect(page.locator(".hero")).toHaveCSS(
    "background-color",
    "rgb(0, 0, 0)",
  );
  await saveScreenshot(page, "dashboard-dark.png");

  const navigation = page.getByRole("navigation", { name: "Main" });
  await navigation.getByRole("link", { name: "Pipeline" }).click();
  await expect(
    page.getByRole("heading", { name: "Pipeline", level: 1 }),
  ).toBeVisible();
  await expect(documentRoot).toHaveAttribute("data-theme", "dark");
  await saveScreenshot(page, "pipeline-dark.png");

  await chooseTheme(page, "Light");
  await expect(documentRoot).toHaveAttribute("data-theme", "light");
  await saveScreenshot(page, "pipeline-light.png");

  await chooseTheme(page, "Dark");
  await page.reload();
  await expect(documentRoot).toHaveAttribute("data-theme", "dark");

  await navigation.getByRole("link", { name: "Organizations" }).click();
  await expect(
    page.getByRole("heading", { name: "Organizations", level: 1 }),
  ).toBeVisible();
  await page.getByRole("button", { name: /New organization/ }).click();
  const dialog = page.getByRole("dialog", { name: "New organization" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(dialog.getByLabel("Name")).toHaveCSS(
    "background-color",
    "rgb(0, 0, 0)",
  );
});
