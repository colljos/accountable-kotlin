import { expect, test, type Locator, type Page } from "@playwright/test";
import { TEST_USER } from "./test-user";

/** The value next to a label in a record's details. */
const detail = (page: Page, label: string): Locator =>
  page
    .locator("dl.details dt", { hasText: label })
    .locator("xpath=following-sibling::dd[1]");

test("a new organization shows the signed-in person as who added it", async ({
  page,
}) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: /New organization/ }).click();
  const dialog = page.getByRole("dialog", { name: "New organization" });
  await dialog.getByLabel("Name").fill("Added By Test Supply");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("link", { name: "Added By Test Supply" }).click();

  await expect(
    page.getByRole("heading", { name: "Added By Test Supply", level: 1 }),
  ).toBeVisible();
  await expect(detail(page, "Added by")).toHaveText(TEST_USER.name);
});

test("a sample deal shows Sample data, and a new activity on it shows the signed-in person", async ({
  page,
}) => {
  await page.goto("/deals");
  await page.getByRole("link", { name: "Advisory retainer" }).click();
  await expect(
    page.getByRole("heading", { name: "Advisory retainer", level: 1 }),
  ).toBeVisible();
  await expect(detail(page, "Added by")).toHaveText("Sample data");

  await page.getByRole("button", { name: /Log activity/ }).click();
  const dialog = page.getByRole("dialog", {
    name: "Log activity for Advisory retainer",
  });
  await dialog.getByLabel("Description").fill("Added-by check call");
  await dialog.getByRole("button", { name: "Log activity" }).click();
  await expect(dialog).toBeHidden();

  const entry = page
    .getByRole("list", { name: "Timeline" })
    .getByRole("listitem")
    .filter({ hasText: "Added-by check call" });
  await expect(entry).toContainText(`Added by ${TEST_USER.name}`);
});
