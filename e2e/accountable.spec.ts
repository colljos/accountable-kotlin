import { expect, test, type Locator } from '@playwright/test';

const saveForm = async (dialog: Locator) => {
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog).toBeHidden();
};

const localDate = (date: Date) =>
  [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');

test('completes the CRM workflow in Chrome against an isolated database', async ({ page }) => {
  const browserErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) browserErrors.push(`HTTP ${response.status()} ${response.url()}`);
  });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Sales, in focus' })).toBeVisible();
  await expect(page.getByTestId('open-pipeline')).toContainText('$');
  await expect(page.getByRole('heading', { name: 'Deal value by stage' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Today and next' })).toBeVisible();

  const navigation = page.getByRole('navigation', { name: 'Main' });
  await navigation.getByRole('link', { name: 'Organizations' }).click();
  await expect(page.getByRole('heading', { name: 'Organizations', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: /New organization/ }).click();
  const newOrganization = page.getByRole('dialog', { name: 'New organization' });
  await newOrganization.getByLabel('Name').fill('E2E Northwind');
  await newOrganization.getByLabel('Industry').fill('Consulting');
  await newOrganization.getByLabel('Website').fill('northwind.example');
  await saveForm(newOrganization);

  const organizationSearch = page.getByRole('searchbox', { name: 'Search organizations' });
  await organizationSearch.fill('E2E Northwind');
  await expect(page.getByRole('row', { name: /E2E Northwind/ })).toBeVisible();
  await organizationSearch.fill('');
  await page.getByRole('button', { name: /Name/ }).click();
  await expect(page.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'descending');
  await page.getByRole('button', { name: /Name/ }).click();
  await page.getByRole('button', { name: /Name/ }).click();
  await expect(page.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'ascending');

  await page.getByRole('link', { name: 'E2E Northwind', exact: true }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const editOrganization = page.getByRole('dialog', { name: 'Edit organization' });
  await editOrganization.getByLabel('Industry').fill('Technology');
  await saveForm(editOrganization);
  await expect(page.locator('dd').filter({ hasText: /^Technology$/ })).toBeVisible();

  await page.getByRole('button', { name: /Add contact/ }).click();
  const newContact = page.getByRole('dialog', { name: 'New contact' });
  await newContact.getByLabel('Name').fill('Taylor Example');
  await newContact.getByLabel('Job title').fill('Operations Manager');
  await newContact.getByLabel('Email').fill('taylor@example.test');
  await newContact.getByLabel('Phone').fill('555-0101');
  await saveForm(newContact);

  await navigation.getByRole('link', { name: 'Contacts' }).click();
  const statusFilter = page.getByRole('group', { name: 'Filter by status' });
  await statusFilter.getByRole('button', { name: /Lead/ }).click();
  await expect(page.getByRole('row', { name: /Taylor Example/ })).toBeVisible();
  await statusFilter.getByRole('button', { name: /Customer/ }).click();
  await expect(page.getByRole('row', { name: /Taylor Example/ })).toHaveCount(0);
  await statusFilter.getByRole('button', { name: /Lead/ }).click();
  await page.getByRole('link', { name: 'Taylor Example', exact: true }).click();

  await expect(page.getByRole('link', { name: 'E2E Northwind' })).toBeVisible();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const editContact = page.getByRole('dialog', { name: 'Edit contact' });
  await editContact.getByLabel('Status').selectOption('CUSTOMER');
  await editContact.getByLabel('Job title').fill('Sales Director');
  await saveForm(editContact);
  await expect(page.getByText('Sales Director at E2E Northwind')).toBeVisible();

  await page.getByRole('button', { name: /Log activity/ }).click();
  const contactActivity = page.getByRole('dialog', { name: 'Log activity for Taylor Example' });
  await contactActivity.getByLabel('Type').selectOption('CALL');
  await contactActivity.getByLabel('Description').fill('E2E renewal follow-up');
  await contactActivity.getByLabel('Follow-up date').fill(localDate(new Date()));
  await contactActivity.getByRole('button', { name: 'Log activity' }).click();
  await expect(contactActivity).toBeHidden();
  await expect(page.getByRole('list', { name: 'Timeline' })).toContainText('E2E renewal follow-up');

  await page.getByRole('button', { name: /Add deal/ }).click();
  const newDeal = page.getByRole('dialog', { name: 'New deal' });
  await newDeal.getByLabel('Name').fill('E2E Renewal');
  await newDeal.getByLabel('Value (USD)').fill('12500');
  await expect(newDeal.getByLabel('Stage')).toHaveValue('NEW');
  await expect(newDeal.getByLabel('Probability (%)')).toHaveValue('10');
  await saveForm(newDeal);
  await expect(page.getByRole('link', { name: 'E2E Renewal' })).toBeVisible();

  await navigation.getByRole('link', { name: 'Deals' }).click();
  const dealSearch = page.getByRole('searchbox', { name: 'Search deals' });
  await dealSearch.fill('E2E Renewal');
  await expect(page.getByRole('row', { name: /E2E Renewal/ })).toBeVisible();
  await page.getByRole('button', { name: /Deal/ }).click();
  await expect(page.getByRole('columnheader', { name: /Deal/ })).toHaveAttribute('aria-sort', 'ascending');
  await page.getByRole('button', { name: /Deal/ }).click();
  await expect(page.getByRole('columnheader', { name: /Deal/ })).toHaveAttribute('aria-sort', 'descending');
  await dealSearch.fill('');
  await page.getByRole('link', { name: 'E2E Renewal', exact: true }).click();

  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const editDeal = page.getByRole('dialog', { name: 'Edit deal' });
  await editDeal.getByLabel('Probability (%)').fill('37');
  await saveForm(editDeal);
  await expect(page.getByText('37%', { exact: true })).toBeVisible();

  await navigation.getByRole('link', { name: 'Organizations' }).click();
  await page.getByRole('searchbox', { name: 'Search organizations' }).fill('E2E Northwind');
  await page.getByRole('link', { name: 'E2E Northwind', exact: true }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  const deleteOrganization = page.getByRole('dialog', { name: 'Delete E2E Northwind?' });
  await expect(deleteOrganization).toContainText('Its 1 contact and 1 deal will be kept');
  await deleteOrganization.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(deleteOrganization).toBeHidden();
  await expect(page.getByRole('row', { name: /E2E Northwind/ })).toHaveCount(0);

  await navigation.getByRole('link', { name: 'Contacts' }).click();
  const customerFilter = page.getByRole('group', { name: 'Filter by status' });
  await customerFilter.getByRole('button', { name: /Customer/ }).click();
  await expect(page.getByRole('row', { name: /Taylor Example/ })).toBeVisible();
  await page.getByRole('link', { name: 'Taylor Example', exact: true }).click();
  await expect(page.getByText('No organization', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'E2E Renewal' })).toBeVisible();
  await page.getByRole('link', { name: 'E2E Renewal', exact: true }).click();
  await expect(page.getByText('No organization', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Taylor Example' })).toBeVisible();

  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  const changeStage = page.getByRole('dialog', { name: 'Edit deal' });
  await changeStage.getByLabel('Stage').selectOption('QUALIFIED');
  await expect(changeStage.getByLabel('Probability (%)')).toHaveValue('25');
  await saveForm(changeStage);
  await expect(page.getByText('25%', { exact: true })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Timeline' })).toContainText('Moved from New to Qualified');

  await page.getByRole('button', { name: /Log activity/ }).click();
  const dealActivity = page.getByRole('dialog', { name: 'Log activity for E2E Renewal' });
  await dealActivity.getByLabel('Description').fill('E2E deal note');
  await dealActivity.getByRole('button', { name: 'Log activity' }).click();
  await expect(dealActivity).toBeHidden();

  await navigation.getByRole('link', { name: 'Pipeline' }).click();
  const proposal = page.getByRole('region', { name: 'Proposal column' });
  await proposal.getByRole('button', { name: 'Add a deal to Proposal' }).click();
  const boardDeal = page.getByRole('dialog', { name: 'New deal' });
  await boardDeal.getByLabel('Name').fill('E2E Board Deal');
  await boardDeal.getByLabel('Value (USD)').fill('5000');
  await expect(boardDeal.getByLabel('Stage')).toHaveValue('PROPOSAL');
  await expect(boardDeal.getByLabel('Probability (%)')).toHaveValue('50');
  await saveForm(boardDeal);

  const qualified = page.getByRole('region', { name: 'Qualified column' });
  await qualified.getByRole('button', { name: /more deals/ }).click();
  const renewalCard = qualified.locator('.deal-card').filter({ hasText: 'E2E Renewal' });
  await expect(renewalCard).toBeVisible();
  const targetCard = proposal.locator('.deal-card').filter({ hasText: 'Forecasting toolkit' });
  const stageMove = page.waitForResponse(
    (response) => response.url().endsWith('/api/pipeline/moves') && response.request().method() === 'POST',
    { timeout: 10_000 },
  );
  const renewalBounds = await renewalCard.boundingBox();
  const targetBounds = await targetCard.boundingBox();
  expect(renewalBounds).not.toBeNull();
  expect(targetBounds).not.toBeNull();
  const start = { x: renewalBounds!.x + renewalBounds!.width - 20, y: renewalBounds!.y + renewalBounds!.height - 20 };
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 10, start.y, { steps: 2 });
  await page.mouse.move(targetBounds!.x + targetBounds!.width / 2, targetBounds!.y + targetBounds!.height / 2, { steps: 20 });
  await page.mouse.up();
  await stageMove;
  await expect(proposal.getByRole('link', { name: 'E2E Renewal' })).toBeVisible();
  await expect(proposal.locator('.deal-card').filter({ hasText: 'E2E Renewal' }).locator('.prob')).toHaveText('50%');

  const boardDealCard = proposal.locator('.deal-card').filter({ hasText: 'E2E Board Deal' });
  const movedRenewalCard = proposal.locator('.deal-card').filter({ hasText: 'E2E Renewal' });
  const orderBeforeReorder = await proposal.locator('.deal-card h4 a').allTextContents();
  const reorder = page.waitForResponse(
    (response) => response.url().endsWith('/api/pipeline/moves') && response.request().method() === 'POST',
    { timeout: 10_000 },
  );
  const boardDealBounds = await boardDealCard.boundingBox();
  const renewalTargetBounds = await movedRenewalCard.boundingBox();
  expect(boardDealBounds).not.toBeNull();
  expect(renewalTargetBounds).not.toBeNull();
  const reorderStart = { x: boardDealBounds!.x + boardDealBounds!.width - 20, y: boardDealBounds!.y + boardDealBounds!.height - 20 };
  await page.mouse.move(reorderStart.x, reorderStart.y);
  await page.mouse.down();
  await page.mouse.move(reorderStart.x + 10, reorderStart.y, { steps: 2 });
  await page.mouse.move(renewalTargetBounds!.x + renewalTargetBounds!.width / 2, renewalTargetBounds!.y + renewalTargetBounds!.height / 2, { steps: 20 });
  await page.mouse.up();
  await reorder;
  const savedOrder = await proposal.locator('.deal-card h4 a').allTextContents();
  expect(savedOrder).not.toEqual(orderBeforeReorder);
  await page.reload();
  const persistedProposal = page.getByRole('region', { name: 'Proposal column' });
  await persistedProposal.getByRole('button', { name: /more deals/ }).click();
  await expect(persistedProposal.getByRole('link', { name: 'E2E Renewal' })).toBeVisible();
  await expect.poll(() => persistedProposal.locator('.deal-card h4 a').allTextContents()).toEqual(savedOrder);
  await persistedProposal.getByRole('link', { name: 'E2E Renewal' }).click();
  await expect(page.getByRole('list', { name: 'Timeline' })).toContainText('Moved from Qualified to Proposal');
  await expect(page.getByRole('list', { name: 'Timeline' })).toContainText('E2E deal note');

  await navigation.getByRole('link', { name: 'Dashboard' }).click();
  const wonBefore = await page.getByTestId('won-this-month').innerText();
  await page.getByRole('button', { name: /New deal/ }).click();
  const wonDeal = page.getByRole('dialog', { name: 'New deal' });
  await wonDeal.getByLabel('Name').fill('E2E Closed Won');
  await wonDeal.getByLabel('Value (USD)').fill('4200');
  await wonDeal.getByLabel('Stage').selectOption('WON');
  await expect(wonDeal.getByLabel('Probability (%)')).toHaveValue('100');
  await saveForm(wonDeal);
  await expect.poll(() => page.getByTestId('won-this-month').innerText()).not.toBe(wonBefore);

  const followUpDone = page.getByRole('button', { name: 'Mark done: E2E renewal follow-up' });
  await expect(followUpDone).toBeVisible();
  await followUpDone.click();
  await expect(page.getByRole('button', { name: 'Mark done: E2E renewal follow-up' })).toHaveCount(0);

  await navigation.getByRole('link', { name: 'Contacts' }).click();
  await page.getByRole('group', { name: 'Filter by status' }).getByRole('button', { name: /Customer/ }).click();
  await page.getByRole('link', { name: 'Taylor Example', exact: true }).click();
  await page.getByRole('button', { name: 'Delete Taylor Example' }).click();
  const blockedContact = page.getByRole('dialog', { name: 'Taylor Example cannot be deleted yet' });
  await expect(blockedContact).toContainText('E2E Renewal');
  await blockedContact.getByRole('button', { name: 'Close' }).last().click();
  await page.getByRole('link', { name: 'E2E Renewal', exact: true }).click();

  await page.getByRole('button', { name: 'Delete E2E Renewal' }).click();
  const deleteDeal = page.getByRole('dialog', { name: 'Delete E2E Renewal?' });
  await expect(deleteDeal).toContainText('Its 1 activity and 2 stage changes will also be deleted');
  await deleteDeal.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Deals', level: 1 })).toBeVisible();
  await expect(page.getByRole('row', { name: /E2E Renewal/ })).toHaveCount(0);

  await navigation.getByRole('link', { name: 'Contacts' }).click();
  await page.getByRole('group', { name: 'Filter by status' }).getByRole('button', { name: /Customer/ }).click();
  await page.getByRole('link', { name: 'Taylor Example', exact: true }).click();
  await page.getByRole('button', { name: 'Delete Taylor Example' }).click();
  const deleteContact = page.getByRole('dialog', { name: 'Delete Taylor Example?' });
  await expect(deleteContact).toContainText('Their 1 activity will also be deleted');
  await deleteContact.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Contacts', level: 1 })).toBeVisible();
  await expect(page.getByRole('row', { name: /Taylor Example/ })).toHaveCount(0);

  expect(browserErrors).toEqual([]);
});