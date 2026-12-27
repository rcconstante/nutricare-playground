const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
const fs = require('fs');
const groups = require('../app/screens.json');
const screens = groups.flatMap((g) => g.screens);
async function test() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 920 } });
    p.setDefaultTimeout(4000);
    const errors = [];
    const files = screens.flatMap((s) =>
      Array.from(
        { length: s.pages },
        (_, i) => s.id + (i ? '-' + (i + 1) : '') + '.webp',
      ),
    );
    assert.deepEqual(
      files.slice().sort(),
      fs
        .readdirSync('public/screens')
        .filter((f) => f.endsWith('.webp'))
        .sort(),
    );
    const hash = require('node:crypto');
    assert.equal(
      new Set(
        files.map((f) =>
          hash
            .createHash('sha256')
            .update(fs.readFileSync('public/screens/' + f))
            .digest('hex'),
        ),
      ).size,
      files.length,
    );
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(pathToFileURL('NutriCare.html').href);
    await p.waitForSelector('.tile');
    await p.evaluate(() => document.fonts.ready);
    const snap = async (name) => {
      await p.waitForTimeout(220);
      await p.screenshot({ path: 'capture/.output/' + name + '.png' });
    };
    await snap('desktop');
    assert.equal(await p.locator('.tile').count(), screens.length);
    const button = (name) => p.getByRole('button', { name, exact: true });
    await button('Staff').click();
    await snap('staff-board');
    assert.ok(await p.locator('.canvas').evaluate((e) => e.scrollTop > 100));
    const scale = () => p.locator('.percent').innerText();
    const before = await scale();
    await button('Zoom in').click();
    assert.notEqual(await scale(), before);
    await p.mouse.move(950, 470);
    await p.mouse.down();
    await p.mouse.move(540, 420, { steps: 8 });
    await p.mouse.up();
    assert.ok(await p.locator('.canvas').evaluate((e) => e.scrollLeft > 150));
    assert.equal(await p.locator('dialog').count(), 0);
    await button('Fit flow').click();
    await p.locator('input').fill('Privacy policy');
    await p.locator('.result').first().click();
    await snap('viewer');
    await button('Scroll down').click();
    assert.ok(
      (await p.locator('dialog img').getAttribute('alt')).endsWith('2'),
    );
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('dialog').count(), 0);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.reload();
    await snap('mobile');
    await button('Donor').click();
    await snap('mobile-donor');
    await button('Inspect Donor home').click();
    await snap('mobile-view');
    await button('Next screen').click();
    assert.equal(await p.locator('dialog h2').innerText(), 'Notifications');
    await button('Close').click();
    await button('Toggle flows').click();
    await snap('mobile-nav');
    await p.locator('nav button').filter({ hasText: 'Announcements' }).click();
    assert.equal(await p.locator('aside').count(), 0);
    const failed = await p.evaluate(async () => {
      const imgs = Object.values(window.assets).filter((a) =>
        a.startsWith('data:image/'),
      );
      return (
        await Promise.all(
          imgs.map(async (src) => {
            const image = new Image();
            image.src = src;
            return image.decode().then(
              () => true,
              () => false,
            );
          }),
        )
      ).filter((v) => !v).length;
    });
    assert.equal(failed, 0);
    assert.deepEqual(errors, []);
    console.log(
      'Canvas interactions passed. All embedded images decoded.',
      screens.length,
      'screens,',
      screens.reduce((n, s) => n + s.pages, 0),
      'captures',
    );
  } finally {
    await browser.close();
  }
}
fs.mkdirSync('capture/.output', { recursive: true });
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
