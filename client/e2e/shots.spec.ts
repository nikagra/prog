import { test } from '@playwright/test';

// Zrzuty do obejrzenia przez człowieka; trafiają do test-results/shots, poza repozytorium.
for (const day of [0, 60, 120, 130, 180]) {
  test(`zrzut, dzień ${day}`, async ({ page }, info) => {
    await page.goto(`/?day=${day}`);
    await page.waitForSelector('html[data-settled=true]');
    await page.screenshot({ path: `test-results/shots/${info.project.name}-${String(day).padStart(3, '0')}.png` });
  });
}
