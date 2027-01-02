const assert = require('node:assert/strict');
const fs = require('node:fs');
const schema = require('../app/database/schema.json');

module.exports = async function checkDatabase(page) {
  const button = (name) => page.getByRole('button', { name, exact: true });
  const link = page.getByRole('link', { name: 'Database diagram' });
  const canvas = page.getByRole('region', { name: 'Database canvas' });
  await link.click();
  await canvas.waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(new URL(page.url()).pathname, '/database');
  const nodes = canvas.locator('[data-table]');
  assert.equal(await nodes.count(), Object.keys(schema).length + 2);
  assert.equal(
    await canvas
      .locator('svg > path[marker-end]:not([stroke-dasharray])')
      .count(),
    7,
  );
  for (const [width, height] of [
    [1366, 800],
    [390, 844],
    [320, 635],
    [768, 780],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(140);
    if (width === 390)
      await page.screenshot({ path: 'capture/.output/mobile-db.png' });
    await button('Fit diagram').click();
    await page.waitForTimeout(180);
    const bounds = await canvas.boundingBox();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      'Overflow ' + width,
    );
    for (const node of await nodes.all()) {
      const rect = await node.boundingBox();
      assert(
        rect.x >= 0 &&
          rect.x + rect.width <= width &&
          rect.y >= bounds.y &&
          rect.y + rect.height <= bounds.y + bounds.height,
        'Fit ' + width,
      );
    }
    if (width === 1366 || width === 390)
      await page.screenshot({
        path: 'capture/.output/diagram-' + width + '.png',
      });
    await page.getByLabel('Inspect a table').selectOption('nc.gifts');
    const dialog = page.getByRole('dialog');
    await dialog.waitFor();
    assert.equal(await dialog.locator('h2').innerText(), 'nc.gifts');
    if (width === 390)
      await page.screenshot({ path: 'capture/.output/inspect-phone.png' });
    await dialog
      .getByRole('button', { name: /gifts[.]donor.*accounts[.]id/ })
      .click();
    assert.equal(await dialog.locator('h2').innerText(), 'nc.accounts');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
  }
  await page.setViewportSize({ width: 1280, height: 860 });
  await button('Fit diagram').click();
  await button('Inspect nc.children').click();
  await button('Close details').click();
  await button('Actual size').click();
  await button('Zoom in').click();
  assert.equal(await button('Actual size').textContent(), '125%');
  const before = await canvas.evaluate((el) => el.scrollLeft);
  await page.mouse.move(660, 400);
  await page.mouse.down();
  await page.mouse.move(450, 365, { steps: 8 });
  await page.mouse.up();
  assert(
    (await canvas.evaluate((el) => el.scrollLeft)) > before,
    'drag to pan',
  );
  assert.equal(await page.getByRole('dialog').count(), 0);
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    button('Download SVG').click(),
  ]);
  const svg = fs.readFileSync(await file.path(), 'utf8');
  assert.equal((svg.match(/data-table=/g) || []).length, 11);
  assert(
    await page.evaluate(
      (text) =>
        !new DOMParser()
          .parseFromString(text, 'image/svg+xml')
          .querySelector('parsererror'),
      svg,
    ),
  );
  await page.getByRole('link', { name: 'Playground' }).click();
  await page.getByLabel('Choose flow').waitFor();
  for (const width of [1366, 971, 781, 390, 320]) {
    await page.setViewportSize({ width, height: 820 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      'Playground overflow ' + width,
    );
  }
  await link.click();
  await canvas.waitFor();
  await page.getByRole('link', { name: 'NutriCare home' }).click();
  await link.waitFor();
  console.log(
    'Database links, layout, inspector, navigation, pan, zoom and SVG export passed',
  );
};
