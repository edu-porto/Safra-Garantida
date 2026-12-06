import { test as base, expect } from '@playwright/test';

/** Every test fails if the page logs an error or throws. */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(e.message));
      await use(errors);
      expect(errors, 'console errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const ROUTES = [
  { path: '/#/', heading: /Back Brazilian harvests against drought/ },
  { path: '/#/admin', heading: /Platform overview/ },
  { path: '/#/protect', heading: /Protect your harvest/ },
  { path: '/#/about', heading: /The world will need more food/ },
  { path: '/#/replay', heading: /Replay: the 2021\/22 drought/ },
  { path: '/#/impact', heading: /What success looks like in 2035/ },
];
