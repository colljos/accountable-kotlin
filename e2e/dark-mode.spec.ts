import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const screenshotDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../docs/changes/dark-mode",
);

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
  await page.screenshot({
    path: path.join(screenshotDirectory, "dashboard-light.png"),
    fullPage: true,
  });

  await chooseTheme(page, "Dark");
  await expect(documentRoot).toHaveAttribute("data-theme", "dark");
  await expect(page.locator(".hero")).toHaveCSS(
    "background-color",
    "rgb(0, 0, 0)",
  );
  await page.screenshot({
    path: path.join(screenshotDirectory, "dashboard-dark.png"),
    fullPage: true,
  });

  const navigation = page.getByRole("navigation", { name: "Main" });
  await navigation.getByRole("link", { name: "Pipeline" }).click();
  await expect(
    page.getByRole("heading", { name: "Pipeline", level: 1 }),
  ).toBeVisible();
  await expect(documentRoot).toHaveAttribute("data-theme", "dark");
  await page.screenshot({
    path: path.join(screenshotDirectory, "pipeline-dark.png"),
    fullPage: true,
  });

  await chooseTheme(page, "Light");
  await expect(documentRoot).toHaveAttribute("data-theme", "light");
  await page.screenshot({
    path: path.join(screenshotDirectory, "pipeline-light.png"),
    fullPage: true,
  });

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
