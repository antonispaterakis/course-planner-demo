import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

for (const extension of ['csv', 'xlsx']) {
  test(`imports the synthetic ${extension.toUpperCase()} and persists the 12 ECTS result`, async ({ page }) => {
    if (extension === 'csv') await page.setViewportSize({ width: 390, height: 844 });
    const offOrigin: string[] = [];
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === '127.0.0.1') return route.continue();
      offOrigin.push(url.origin);
      return route.abort();
    });
    await page.goto('/');
    const modal = page.getByRole('dialog', { name: 'Import transcript' });
    await expect(modal).toBeVisible();
    const sample = fileURLToPath(new URL(`../examples/synthetic-transcript.${extension}`, import.meta.url));
    await modal.locator('input[type=file]').setInputFiles(sample);
    await expect(modal.getByRole('status')).toContainText('2 passed (12 ECTS), 2 owed');
    await expect(modal.getByRole('status')).toContainText('1 declared but not yet graded');
    await modal.getByRole('button', { name: 'Confirm imported result' }).click();
    await expect(modal).toBeHidden();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Study overview' })).toBeVisible();
    await expect(page.locator('.premium-degree-hero__stats')).toContainText('12 passed');
    await expect(modal).toBeHidden();
    expect(offOrigin).toEqual([]);
  });
}

test('moves a fictional elective through the library and updates planned ECTS', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('dialog', { name: 'Import transcript' }).getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('progressbar', { name: 'in the plan ECTS' })).toHaveAttribute('aria-valuenow', '164');
  await page.locator('[data-premium-navigation] [data-view="courses"]').click();
  await page.getByRole('textbox').fill('Keyboard Interaction Lab');
  const course = page.locator('article').filter({ hasText: 'Keyboard Interaction Lab' });
  await course.locator('button.premium-course__place').click();
  const placement = page.getByRole('dialog', { name: 'Move course' });
  await expect(placement).toBeVisible();
  await expect(placement.getByRole('button', { name: /^Semester 6/ })).toBeDisabled();
  await placement.getByRole('button', { name: 'Semester 5', exact: true }).click();
  await page.locator('[data-premium-navigation] [data-view="overview"]').click();
  await expect(page.getByRole('progressbar', { name: 'in the plan ECTS' })).toHaveAttribute('aria-valuenow', '169');

  await page.getByRole('button', { name: 'Review ECTS' }).click();
  await expect(page.locator('[data-ects-review-sheet]')).toBeVisible();
  await expect(page.locator('[data-ects-review-sheet]')).toContainText('169');
});
