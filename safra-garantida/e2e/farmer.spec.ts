import { expect, test } from './fixtures';

const premium = (page: import('@playwright/test').Page) => page.getByTestId('premium');
const toBRL = (text: string) => Number(text.replace(/[^\d]/g, ''));

test.describe('Farmer flow', () => {
  test('shows placeholders before the farm is described', async ({ page }) => {
    await page.goto('/#/protect');
    await expect(page.getByText(/Your price appears here/)).toBeVisible();
    await expect(page.getByLabel('Planted area (hectares)')).toHaveAttribute('placeholder', 'e.g. 120');
    await expect(page.getByRole('combobox', { name: 'Municipality' })).toHaveValue('');
  });

  test('blocks Continue with clear errors until the farm is valid', async ({ page }) => {
    await page.goto('/#/protect');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText('Choose the municipality where the farm is.')).toBeVisible();
    await expect(page.getByText('Enter the planted area in hectares.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Tell us about your farm' })).toBeVisible();
  });

  test('completes the whole journey and plays the season', async ({ page }) => {
    await page.goto('/#/protect');

    // Step 1: farm
    await page.getByRole('combobox', { name: 'Municipality' }).selectOption('passo_fundo');
    await page.getByLabel('Planted area (hectares)').fill('120');
    await expect(premium(page)).toBeVisible();
    await page.getByRole('button', { name: 'Continue' }).click();

    // Step 2: cover
    await expect(page.getByRole('heading', { name: 'Choose your cover' })).toBeFocused();
    await page.getByText('Essential', { exact: true }).click();
    const essential = toBRL(await premium(page).innerText());
    await page.getByText('Plus', { exact: true }).click();
    expect(toBRL(await premium(page).innerText())).toBeGreaterThan(essential);
    await page.getByRole('button', { name: 'Continue' }).click();

    // Step 3: adaptation visibly lowers the price
    const before = toBRL(await premium(page).innerText());
    await page.getByText('No-till with permanent soil cover').click();
    await page.getByText('Up-to-date environmental registration (CAR)').click();
    await expect(page.getByText(/You save R\$/)).toBeVisible();
    expect(toBRL(await premium(page).innerText())).toBeLessThan(before);
    await page.getByRole('button', { name: 'Review my cover' }).click();

    // Step 4: review requires the basis-risk acknowledgement
    await expect(page.getByText(/If Passo Fundo gets less than/)).toBeVisible();
    await page.getByRole('button', { name: 'Get protected' }).click();
    await expect(page.getByText('Please confirm you understand how payouts work.')).toBeVisible();
    await page.getByText(/I understand payouts follow the rainfall index/).click();
    await page.getByRole('button', { name: 'Get protected' }).click();
    await expect(page.getByRole('button', { name: /Working/ })).toBeVisible();

    // Step 5: confirmation with placeholders and a playable lifecycle
    await expect(page.getByRole('heading', { name: /You’re protected/ })).toBeVisible();
    await expect(page.getByText('SG-U0001').first()).toBeVisible();
    await page.getByRole('button', { name: /Play the .* season/ }).click();
    await expect(page.getByText(/mm fell against a \d+ mm trigger/)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: /Play again/ })).toBeVisible({ timeout: 10_000 });

    await page.getByRole('button', { name: 'Start a new quote' }).click();
    await expect(page.getByRole('heading', { name: 'Tell us about your farm' })).toBeVisible();
  });

  test('works from the keyboard: Enter continues, Back keeps answers', async ({ page }) => {
    await page.goto('/#/protect');
    await page.getByRole('button', { name: /Fill in an example farm/ }).click();
    await page.getByLabel('Planted area (hectares)').press('Enter');
    await expect(page.getByRole('heading', { name: 'Choose your cover' })).toBeVisible();
    await page.getByRole('button', { name: '← Back' }).click();
    await expect(page.getByLabel('Planted area (hectares)')).toHaveValue('120');
  });

  test('review step lets you jump back and edit', async ({ page }) => {
    await page.goto('/#/protect');
    await page.getByRole('button', { name: /Fill in an example farm/ }).click();
    for (const label of ['Continue', 'Continue', 'Review my cover']) {
      await page.getByRole('button', { name: label }).click();
    }
    await page.getByRole('button', { name: 'Edit farm' }).click();
    await expect(page.getByRole('heading', { name: 'Tell us about your farm' })).toBeVisible();
  });
});
