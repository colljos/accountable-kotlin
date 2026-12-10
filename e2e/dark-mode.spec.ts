import { expect, test } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const screenshotDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/changes/dark-mode');

test('theme toggle covers dashboard, pipeline and dialogs and persists after reload', async ({ page }) => {
  await page.goto('/');

  const themeToggle = page.getByRole('button', { name: 'Dark mode' });
  const documentRoot = page.locator('html');
  await expect(themeToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(documentRoot).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(240, 244, 245)');
  await page.screenshot({ path: path.join(screenshotDirectory, 'dashboard-light.png'), fullPage: true });

  await themeToggle.click();
  await expect(themeToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(documentRoot).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.hero')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await page.screenshot({ path: path.join(screenshotDirectory, 'dashboard-dark.png'), fullPage: true });

  const navigation = page.getByRole('navigation', { name: 'Main' });
  await navigation.getByRole('link', { name: 'Pipeline' }).click();
  await expect(page.getByRole('heading', { name: 'Pipeline', level: 1 })).toBeVisible();
  await expect(documentRoot).toHaveAttribute('data-theme', 'dark');
  await page.screenshot({ path: path.join(screenshotDirectory, 'pipeline-dark.png'), fullPage: true });

  await themeToggle.click();
  await expect(documentRoot).toHaveAttribute('data-theme', 'light');
  await page.screenshot({ path: path.join(screenshotDirectory, 'pipeline-light.png'), fullPage: true });

  await themeToggle.click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Dark mode' })).toHaveAttribute('aria-pressed', 'true');
  await expect(documentRoot).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Organizations' }).click();
  await expect(page.getByRole('heading', { name: 'Organizations', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: /New organization/ }).click();
  const dialog = page.getByRole('dialog', { name: 'New organization' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await expect(dialog.getByLabel('Name')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
});