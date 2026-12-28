import { expect, test, type Page } from '@playwright/test';

interface Spot { id: string; x: number; y: number; ruin: boolean }
type Prog = { spots(): Spot[]; turn(yaw: number): void };

const open = async (page: Page, query: string) => {
  await page.goto(`/?${query}`);
  await settled(page);
};
const settled = (page: Page) => page.waitForSelector('html[data-settled=true]');
const spots = (page: Page) => page.evaluate(() => (window as unknown as { prog: Prog }).prog.spots());

async function tap(page: Page, id: string, touch: boolean) {
  const { x, y } = (await spots(page)).find((s) => s.id === id)!;
  await (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
}

test('shadery się kompilują, a konsola jest czysta', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page, 'day=60');
  await expect(page.locator('#list')).toHaveClass('sr-only');
  expect(errors).toEqual([]);
});

test('dotknięcie progu pokazuje gościa, rzecz, ostatnie przekroczenie i dzień zniknięcia', async ({ page }, info) => {
  await open(page, 'day=60');
  await tap(page, 't04', info.project.name === 'iphone');
  const card = page.locator('#card');
  await expect(card).toContainText('Ciocia');
  await expect(card).toContainText('Album: lato, 64 elementy');
  await expect(card).toContainText('dzień 3 (57 dni temu)');
  await expect(card).toContainText('dzień 63');
});

test('ruina nie zdradza gościa ani rzeczy', async ({ page }, info) => {
  await open(page, 'day=60');
  await tap(page, 't16', info.project.name === 'iphone');
  const card = page.locator('#card');
  await expect(card).toContainText('Ruina');
  await expect(card).toContainText('dzień 54');
  await expect(card).toContainText('tak');
  await expect(card).not.toContainText(/Rekruter|CV/);
});

test('po obrocie w każdy próg da się trafić środkiem bramy', async ({ page }, info) => {
  test.skip(info.project.name !== 'laptop', 'ta sama logika trafiania');
  await open(page, 'day=0');
  const ids = (await spots(page)).map((s) => s.id);
  const names = await page.locator('#list li strong').allTextContents();
  expect(names).toHaveLength(ids.length);
  const reached = new Set<string>();
  for (let turn = 0; turn < 8; turn++) {
    await page.evaluate((yaw) => (window as unknown as { prog: Prog }).prog.turn(yaw), (turn * Math.PI) / 4);
    for (const [i, id] of ids.entries()) {
      await tap(page, id, false);
      const text = await page.locator('#card h2, #card p').allTextContents();
      if (text.join(' · ') === names[i]) reached.add(id);
    }
  }
  expect([...reached].sort()).toEqual([...ids].sort());
});

test('suwak zmienia dzień, a karta idzie za progiem aż do ruiny', async ({ page }, info) => {
  await open(page, 'day=62');
  await tap(page, 't04', info.project.name === 'iphone');
  await expect(page.locator('#card')).toContainText('kruszy się');
  await page.locator('#slider').press('ArrowRight');
  await expect(page.locator('#day')).toHaveText('Dzień 63');
  await expect(page.locator('#card')).toContainText('Ruina');
  await expect(page.locator('#card')).not.toContainText('Ciocia');
});

test('przeciągnięcie obraca świat i niczego nie wybiera', async ({ page }) => {
  await open(page, 'day=0');
  const before = await spots(page);
  await page.mouse.move(200, 300);
  await page.mouse.down();
  await page.mouse.move(280, 300, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await spots(page))[0].x).not.toBeCloseTo(before[0].x, 0);
  await expect(page.locator('#card')).toBeHidden();
});

test('cały świat mieści się w kadrze przy każdym obrocie', async ({ page }) => {
  await open(page, 'day=180');
  const { width, height } = page.viewportSize()!;
  for (let turn = 0; turn < 8; turn++) {
    await page.evaluate((yaw) => (window as unknown as { prog: Prog }).prog.turn(yaw), (turn * Math.PI) / 4);
    for (const s of await spots(page)) {
      expect(s.x, s.id).toBeGreaterThan(0);
      expect(s.x, s.id).toBeLessThan(width);
      expect(s.y, s.id).toBeGreaterThan(50);
      expect(s.y, s.id).toBeLessThan(height - 60);
    }
  }
});

test('lista mówi to samo co świat', async ({ page }) => {
  await open(page, 'day=120');
  await page.getByRole('button', { name: 'Lista' }).click();
  const all = await spots(page);
  await expect(page.locator('#list h2').first()).toHaveText(`Progi (${all.filter((s) => !s.ruin).length})`);
  await expect(page.locator('#list h2').last()).toHaveText(`Ruiny (${all.filter((s) => s.ruin).length})`);
  await expect(page.locator('#list')).toContainText('Dziadek · Album: lato, 64 elementy');
});
