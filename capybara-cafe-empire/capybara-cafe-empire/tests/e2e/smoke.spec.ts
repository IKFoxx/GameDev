import { expect, test, type Page } from '@playwright/test';

/** Reads from the read-only window.__cce debug hook. */
async function snapshot(page: Page) {
  return page.evaluate(() => {
    const { sim } = (window as unknown as { __cce: { sim: { state: any } } }).__cce;
    const s = sim.state;
    return {
      coins: s.currencies.coins,
      clicks: s.stats.totalClicks,
      view: s.ui.view,
      orders: s.stats.ordersPaid,
      simMs: s.time.simMs,
      customers: s.restaurant.customers.length,
      employees: s.restaurant.employees.length,
      paws: s.upgrades.click['better-paws'] ?? 0,
    };
  });
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e;
  });
  await page.goto('/');
  await page.waitForFunction(() => (window as unknown as { __cce?: unknown }).__cce);
  await page.waitForTimeout(500);
});

test('boots with both views and a working HUD', async ({ page }) => {
  await expect(page.locator('#hud')).toContainText('Coins');
  await expect(page.getByRole('button', { name: /Boop the capybara/ })).toBeVisible();
  await expect(page.locator('#nav').getByRole('button', { name: 'Clicker', exact: true })).toBeVisible();
  await expect(page.locator('#nav').getByRole('button', { name: 'Restaurant', exact: true })).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(1);
});

test('clicking the capybara earns coins and buying an upgrade spends them', async ({ page }) => {
  const boop = page.getByRole('button', { name: /Boop the capybara/ });
  // spaced out so the 25-clicks-per-second limiter does not drop any
  for (let i = 0; i < 40; i++) await boop.click({ delay: 5, force: true });
  const after = await snapshot(page);
  expect(after.clicks).toBeGreaterThanOrEqual(40);
  expect(after.coins).toBeGreaterThan(30);

  await page.getByRole('button', { name: /^Better Paws/ }).click();
  const bought = await snapshot(page);
  expect(bought.paws).toBe(1);
  expect(bought.coins).toBeLessThan(after.coins + 5);
});

test('keyboard can boop and switch views', async ({ page }) => {
  await page.getByRole('button', { name: /Boop the capybara/ }).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Enter');
  expect((await snapshot(page)).clicks).toBe(2);
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('2');
  expect((await snapshot(page)).view).toBe('restaurant');
  await page.keyboard.press('1');
  expect((await snapshot(page)).view).toBe('clicker');
});

test('the restaurant keeps simulating while the clicker view is shown, and switching does not pay', async ({ page }) => {
  const a = await snapshot(page);
  await page.waitForTimeout(4000);
  const b = await snapshot(page);
  expect(b.simMs - a.simMs).toBeGreaterThan(3000);
  expect(b.customers + b.orders).toBeGreaterThan(0);

  const before = await snapshot(page);
  for (let i = 0; i < 20; i++) {
    await page.locator('#nav').getByRole('button', { name: i % 2 ? 'Clicker' : 'Restaurant', exact: true }).click();
  }
  const after = await snapshot(page);
  // coins can only rise from completed orders during this window; never by switching
  const paidDelta = after.orders - before.orders;
  if (paidDelta === 0) expect(after.coins).toBeCloseTo(before.coins, 6);
});

test('progress survives a reload (IndexedDB)', async ({ page }) => {
  const boop = page.getByRole('button', { name: /Boop the capybara/ });
  for (let i = 0; i < 15; i++) await boop.click({ delay: 5, force: true });
  await page.evaluate(async () => {
    const { sim, saves } = (window as unknown as { __cce: { sim: { state: unknown }; saves: { save: (s: unknown) => Promise<void> } } }).__cce;
    await saves.save(sim.state);
  });
  const before = await snapshot(page);
  await page.reload();
  await page.waitForFunction(() => (window as unknown as { __cce?: unknown }).__cce);
  const after = await snapshot(page);
  expect(after.clicks).toBe(before.clicks);
  expect(after.coins).toBeGreaterThanOrEqual(before.coins - 0.001);
});

test('every visible navigation control opens something', async ({ page }) => {
  await page.evaluate(() => {
    const s = (window as unknown as { __cce: { sim: { state: any } } }).__cce.sim.state;
    s.currencies.coins = 1e6;
    s.stats.lifetimeCoins = 1e6;
    s.restaurant.level = 6;
    s.achievements.unlocked.push('first-click');
  });
  await page.waitForTimeout(400);
  for (const [name, title] of [
    ['Shop', 'Café shop'],
    ['Staff', 'Staff'],
    ['Recipes', 'Recipes'],
    ['Quests', 'Quests'],
    ['Map', 'Map'],
    ['Collection', 'Collection'],
    ['Prestige', 'Capybara Legacy'],
    ['Settings', 'Settings'],
  ]) {
    await page.locator('#nav').getByRole('button', { name }).click();
    await expect(page.locator('#drawer-title')).toHaveText(title);
  }
});

test('furniture can be bought and placed with the keyboard, then undone', async ({ page }) => {
  await page.evaluate(() => {
    const s = (window as unknown as { __cce: { sim: { state: any } } }).__cce.sim.state;
    s.currencies.coins = 50_000;
    s.stats.lifetimeCoins = 50_000;
    s.tutorial.skipped = true;
  });
  const tables = () => page.evaluate(() => (window as any).__cce.sim.state.restaurant.furniture.filter((f: any) => f.itemId.startsWith('table')).length);
  expect(await tables()).toBe(1);
  await page.locator('#nav').getByRole('button', { name: 'Shop' }).click();
  await page.getByRole('button', { name: /^Round Table/ }).click();
  await expect(page.getByRole('toolbar', { name: 'Arrange café' })).toContainText('Place the Round Table');
  await page.getByRole('button', { name: 'Place here' }).click();
  await expect.poll(tables).toBe(2);
  await expect(page.getByRole('toolbar', { name: 'Arrange café' })).toContainText('Click a piece');
  await page.keyboard.press('Control+z');
  await expect.poll(tables).toBe(1);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('toolbar', { name: 'Arrange café' })).toBeHidden();
});

test('daily quests appear and a finished long-term quest can be claimed once', async ({ page }) => {
  await page.evaluate(() => {
    const s = (window as any).__cce.sim.state;
    s.stats.lifetimeCoins = 1000;
    s.stats.ordersPaid = 55;
    s.tutorial.skipped = true;
  });
  await page.locator('#nav').getByRole('button', { name: 'Quests' }).click();
  await expect(page.locator('#drawer')).toContainText('New daily quests in');
  const acorns = await page.evaluate(() => (window as any).__cce.sim.state.currencies.goldenAcorns);
  const row = page.locator('.person', { hasText: 'Get paid for 50 orders' });
  await row.getByRole('button', { name: 'Claim' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__cce.sim.state.currencies.goldenAcorns)).toBe(acorns + 1);
  await expect(page.locator('.person', { hasText: 'Get paid for 50 orders' })).toHaveCount(0);
});

test('the Forest Bakery can be opened and visited from the map', async ({ page }) => {
  await page.evaluate(() => {
    const s = (window as any).__cce.sim.state;
    s.currencies.coins = 1e6;
    s.stats.lifetimeCoins = 1e6;
    s.currencies.reputation = 150;
    s.restaurant.level = 3;
    s.tutorial.skipped = true;
  });
  await page.locator('#nav').getByRole('button', { name: 'Map' }).click();
  await page.getByRole('button', { name: /Open for 750K/ }).click();
  await page.getByRole('button', { name: 'Travel here' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__cce.sim.state.restaurant.locationId)).toBe('forest-bakery');
  await expect(page.locator('.status-strip')).toContainText('Forest Bakery');
});
