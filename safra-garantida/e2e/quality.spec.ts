import AxeBuilder from '@axe-core/playwright';
import { ROUTES, expect, test } from './fixtures';

test.describe('Every page', () => {
  for (const route of ROUTES) {
    test(`${route.path} loads, has no serious accessibility issues and no overflow`, async ({ page }) => {
      await page.goto(route.path);
      await expect(page.getByRole('heading', { level: 1, name: route.heading })).toBeVisible();

      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
      const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(1);
    });
  }

  test('main navigation reaches every page', async ({ page }) => {
    await page.goto('/#/protect');
    for (const name of ['Admin', 'Get covered', 'Drought replay', 'About', 'Pools']) {
      await page.getByRole('link', { name, exact: true }).click();
      await expect(page.getByRole('link', { name, exact: true })).toHaveClass(/is-active/);
    }
  });
});

test.describe('Accessibility inside the flows', () => {
  test('farmer confirmation screen', async ({ page }) => {
    await page.goto('/#/protect');
    await page.getByRole('button', { name: /Fill in an example farm/ }).click();
    for (const label of ['Continue', 'Continue', 'Review my cover']) {
      await page.getByRole('button', { name: label }).click();
    }
    const review = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(review.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual(
      [],
    );

    await page.getByText(/I understand payouts follow the rainfall index/).click();
    await page.getByRole('button', { name: 'Get protected' }).click();
    await expect(page.getByRole('heading', { name: /You’re protected/ })).toBeVisible();
    const done = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(done.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual(
      [],
    );
  });

  test('deposit dialog', async ({ page }) => {
    await page.goto('/#/');
    await page.getByRole('button', { name: 'Deposit in Centre-West Soy' }).click();
    await page.getByRole('button', { name: 'R$1,000' }).click();
    const dialog = await new AxeBuilder({ page }).include('dialog').withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(dialog.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual(
      [],
    );
  });
});
