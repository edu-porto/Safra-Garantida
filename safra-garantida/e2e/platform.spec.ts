import { expect, test } from './fixtures';

test.describe('Pools: see products and deposit', () => {
  test('lists the open pools and a coming-soon one, with an empty positions state', async ({ page }) => {
    await page.goto('/#/');
    for (const name of ['Brazil Soy Multi-Region', 'Centre-West Soy', 'Rio Grande do Sul Soy']) {
      await expect(page.getByRole('button', { name: `Deposit in ${name}` })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Not open yet' })).toBeDisabled();
    await expect(page.getByText(/You have no deposits yet/)).toBeVisible();
  });

  test('blocks an invalid deposit, then places one that shows in positions and admin', async ({ page }) => {
    await page.goto('/#/');
    await page.getByRole('button', { name: 'Deposit in Brazil Soy Multi-Region' }).click();
    const dialog = page.getByRole('dialog', { name: 'Brazil Soy Multi-Region' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Enter an amount to see/)).toBeVisible();

    await dialog.getByRole('button', { name: 'Deposit', exact: true }).click();
    await expect(dialog.getByRole('alert')).toHaveText(/Enter an amount/);

    await dialog.getByLabel('Amount (R$)').fill('7500');
    await dialog.getByText('Junior: higher return').click();
    await expect(dialog.getByText('Extreme season')).toBeVisible();
    await dialog.getByRole('button', { name: 'Deposit R$7,500' }).click();
    await expect(dialog.getByRole('alert')).toHaveText(/understand the risks/);

    await dialog.getByText(/I understand I can lose money, including all of it/).click();
    await dialog.getByRole('button', { name: 'Deposit R$7,500' }).click();
    await expect(dialog.getByRole('button', { name: /Processing/ })).toBeVisible();
    await expect(dialog.getByText('Deposit received')).toBeVisible();
    await expect(dialog.getByRole('list', { name: 'Deposit lifecycle' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Done' }).click();
    await expect(dialog).toBeHidden();

    const positions = page.getByRole('region', { name: 'My deposits' });
    await expect(positions.getByText('DEP-U0001')).toBeVisible();
    await expect(positions.getByText('R$7,500')).toBeVisible();

    await page.getByRole('link', { name: 'Admin', exact: true }).click();
    const deposits = page.getByRole('region', { name: 'Deposits table' });
    const row = deposits.getByRole('row', { name: /DEP-U0001/ });
    await expect(row).toContainText('You');
    await expect(row).toContainText('New');
    await expect(row).toContainText('Junior');
  });

  test('Escape closes the dialog', async ({ page }) => {
    await page.goto('/#/');
    await page.getByRole('button', { name: 'Deposit in Rio Grande do Sul Soy' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});

test.describe('Admin: contracts, amounts and profit per pool', () => {
  test('shows revenue per pool, placeholder farmers and filters', async ({ page }) => {
    await page.goto('/#/admin');
    await expect(page.getByText(/Platform revenue: our 7% of premiums/)).toBeVisible();
    const pools = page.getByRole('region', { name: 'Pools table' });
    for (const name of ['Brazil Soy Multi-Region', 'Centre-West Soy', 'Rio Grande do Sul Soy']) {
      await expect(pools.getByRole('rowheader', { name })).toBeVisible();
    }
    const contracts = page.getByRole('region', { name: 'Contracts table' });
    await expect(contracts.getByRole('row', { name: /SG-0001/ })).toContainText('Passo Fundo');

    await page.getByLabel('Pool', { exact: true }).selectOption({ label: 'Centre-West Soy' });
    await expect(page.getByText(/Showing 12 of 54 contracts/)).toBeVisible();
    await page.getByLabel('Search').fill('no such farm');
    await expect(contracts.getByText('No contracts match these filters.')).toBeVisible();
  });

  test('replaying a season changes claims but not our revenue', async ({ page }) => {
    await page.goto('/#/admin');
    const revenue = page.locator('.stat--accent .stat__value');
    const claims = page.locator('.stat', { hasText: 'Paid to farmers' }).locator('.stat__value');
    const revenueBefore = await revenue.textContent();
    const claimsBefore = await claims.textContent();

    await page.getByLabel('Season to apply to this book').selectOption('2021/22');
    await expect(claims).not.toHaveText(claimsBefore ?? '');
    await expect(revenue).toHaveText(revenueBefore ?? '');
    await expect(page.getByText(/would pay out with 2021\/22 rainfall/)).toBeVisible();
  });

  test('a contract bought in the farmer flow appears in admin, and reset removes it', async ({ page }) => {
    await page.goto('/#/protect');
    await page.getByRole('button', { name: /Fill in an example farm/ }).click();
    for (const label of ['Continue', 'Continue', 'Review my cover']) {
      await page.getByRole('button', { name: label }).click();
    }
    await page.getByText(/I understand payouts follow the rainfall index/).click();
    await page.getByRole('button', { name: 'Get protected' }).click();
    await expect(page.getByText('SG-U0001').first()).toBeVisible();

    await page.goto('/#/admin');
    const row = page.getByRole('region', { name: 'Contracts table' }).getByRole('row', { name: /SG-U0001/ });
    await expect(row).toContainText('Passo Fundo');
    await expect(row).toContainText('120 ha');
    await expect(page.getByText(/Contracts \(55\)/)).toBeVisible();

    await page.getByRole('button', { name: /Clear my test records/ }).click();
    await expect(page.getByText(/Contracts \(54\)/)).toBeVisible();
    await expect(row).toHaveCount(0);
  });
});
