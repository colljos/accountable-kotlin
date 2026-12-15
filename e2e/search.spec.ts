import { expect, test, type Page } from "@playwright/test";

/** Types part of a name into the top bar's search box and returns the result in the named group. */
async function search(page: Page, text: string, group: string, name: string) {
  await page.getByRole("combobox", { name: "Search" }).fill(text);
  return page
    .getByRole("group", { name: group })
    .getByRole("option")
    .filter({ hasText: name });
}

test("finds an organization, a contact and a deal by part of a name in any case, and opens each", async ({
  page,
}) => {
  await page.goto("/");
  const box = page.getByRole("combobox", { name: "Search" });

  const organization = await search(
    page,
    "ONEER anal",
    "Organizations",
    "Pioneer Analytics",
  );
  await organization.click();
  await expect(
    page.getByRole("heading", { name: "Pioneer Analytics", level: 1 }),
  ).toBeVisible();
  await expect(box).toHaveValue("");

  const contact = await search(page, "aYA cH", "Contacts", "Maya Chen");
  await expect(contact).toContainText("Atlas Freight");
  await contact.click();
  await expect(
    page.getByRole("heading", { name: "Maya Chen", level: 1 }),
  ).toBeVisible();

  const deal = await search(page, "HOUSE sen", "Deals", "Warehouse sensors");
  await expect(deal).toContainText("Atlas Freight");
  await expect(deal).toHaveAttribute("aria-selected", "true");
  await box.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Warehouse sensors", level: 1 }),
  ).toBeVisible();
  await expect(box).toHaveValue("");
});

test("says when nothing matches, and closes the results with Escape", async ({
  page,
}) => {
  await page.goto("/pipeline");
  const box = page.getByRole("combobox", { name: "Search" });

  const noMatch = page.getByText(
    "No organizations, contacts, or deals match “100% no such record”",
  );

  await box.fill("100% no such record");
  await expect(noMatch).toBeVisible();

  await box.press("Escape");
  await expect(noMatch).toBeHidden();
  await expect(box).toHaveValue("100% no such record");
});
