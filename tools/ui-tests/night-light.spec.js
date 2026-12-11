const { test, expect } = require('@playwright/test');

// night.followLight: with the light sensor, the night screen (and AOD) is readable in a lit room and stays as dim as
// set in the dark. A fake shell records the brightness the panel asks for.
async function openNight(page, followLight) {
  await page.addInitScript(() => {
    window.__phoneboxKey = 'k';
    window.__brightness = [];
    window.Android = { setBrightness: (key, v) => { window.__brightness.push(v); } };
  });
  await page.clock.install({ time: new Date('2026-01-01T12:00:00') });
  await page.goto('/panel/');
  await expect(page.locator('#dots i')).not.toHaveCount(0);
  await page.evaluate(async (followLight) => {
    // the demo reloads its saved config every so often: keep the night settings there as well
    const key = 'pb-demo-config';
    const night = { enabled: true, start: '00:00', end: '23:59', brightness: 0.02, torch: 'off', torchMin: 5, followLight };
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    localStorage.setItem(key, JSON.stringify({ ...saved, night }));
    (await import('/panel/main.js')).cfg.night = night;
  }, followLight);
  await page.clock.runFor(1_100);
  await expect(page.locator('body')).toHaveClass(/(^|\s)night($|\s)/);
}

const lastBrightness = (page) => page.evaluate(() => window.__brightness.at(-1));
const nightColor = (page) => page.locator('#night').evaluate((el) => getComputedStyle(el).color);
const room = (page, lux) => page.evaluate((l) => window.onAndroidSensor('light', l), lux);
const DIM = 'rgb(74, 58, 51)';

test('the night screen follows the room light: readable when lit, as dim as set in the dark', async ({ page }) => {
  await openNight(page, true);
  await room(page, 2);
  expect(await lastBrightness(page)).toBeCloseTo(0.02, 3);
  expect(await nightColor(page)).toBe(DIM);

  await room(page, 500);
  expect(await lastBrightness(page)).toBeCloseTo(0.6, 3);
  expect(await nightColor(page)).toBe('rgb(216, 204, 196)');

  await room(page, 60); // a dim room: in between
  const mid = await lastBrightness(page);
  expect(mid).toBeGreaterThan(0.1);
  expect(mid).toBeLessThan(0.5);

  await room(page, 1); // lights out: back to the night brightness and the dim text
  expect(await lastBrightness(page)).toBeCloseTo(0.02, 3);
  expect(await nightColor(page)).toBe(DIM);
});

test('without the setting the night screen keeps its own brightness whatever the room', async ({ page }) => {
  await openNight(page, false);
  await room(page, 500);
  expect(await lastBrightness(page)).toBeCloseTo(0.02, 3);
  expect(await nightColor(page)).toBe(DIM);
});
