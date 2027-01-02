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
    await p.waitForSelector('.node');
    await p.evaluate(() => document.fonts.ready);
    const snap = async (name) => {
      await p.waitForTimeout(110);
      await p.screenshot({ path: 'capture/.output/' + name + '.png' });
    };
    const title = (name) => p.locator('button[title="' + name + '"]');
    const button = (name) => p.getByRole('button', { name, exact: true });
    const node = (id) => p.locator('[data-id="' + id + '"] .device');
    const step = (name) =>
      p.locator('.paths').getByRole('button', { name, exact: true }).click();
    const getScale = () => title('Reset view').innerText();
    const pos = () => p.locator('.paper').getAttribute('style');
    await snap('desktop');
    const initial = await getScale();
    await title('Zoom in').click();
    assert.notEqual(initial, await getScale());
    const before = await pos();
    const a = await node('welcome').boundingBox();
    await p.mouse.move(a.x + 30, a.y + 70);
    await p.mouse.down();
    await p.mouse.move(a.x + 176, a.y + 160, { steps: 12 });
    await p.mouse.up();
    assert.notEqual(before, await pos());
    assert.equal(await p.locator('dialog').count(), 0);
    await p.locator('.wire').click();
    assert.equal(await p.locator('.wires').count(), 0);
    await p.locator('.wire').click();
    const found = [];
    for (const role of ['Account', 'Donor', 'Staff']) {
      await button(role).click();
      const indices = await p
        .locator('option')
        .evaluateAll((options) => options.map((o) => o.value));
      for (const idx of indices) {
        await p.locator('select').selectOption(idx);
        await title('Fit flow').click();
        await p.evaluate(() =>
          Promise.all([...document.images].map((img) => img.decode())),
        );
        const result = await p.evaluate(() => {
          const nodes = [...document.querySelectorAll('.node')];
          const rect = (s) => s.getBoundingClientRect();
          const viewport = rect(document.querySelector('.canvas'));
          const boxes = nodes.map((n) => rect(n.querySelector('.device')));
          const labels = [...document.querySelectorAll('.wires rect')].map(
            rect,
          );
          const hits = (a, b) =>
            a.left < b.right &&
            a.right > b.left &&
            a.top < b.bottom &&
            a.bottom > b.top;
          return {
            ids: nodes.map((n) => n.dataset.id),
            rows: new Set(boxes.map((b) => b.top)).size,
            outside: boxes.some(
              (b) =>
                b.left < 0 ||
                b.top < viewport.top ||
                b.right > viewport.right ||
                b.bottom > viewport.bottom - 50,
            ),
            badLabel: labels.some(
              (a, i) =>
                boxes.some((b) => hits(a, b)) ||
                labels.slice(i + 1).some((b) => hits(a, b)),
            ),
          };
        });
        found.push(...result.ids);
        assert(result.rows >= 2, 'Single row ' + idx);
        assert(!result.outside, 'Fit bounds ' + idx);
        assert(!result.badLabel, 'Wire collision ' + idx);
        await snap('flow' + idx);
      }
    }
    assert.deepEqual(found.sort(), screens.map((n) => n.id).sort());
    await button('Donor').click();
    await node('home').click();
    await snap('viewer');
    await title('Scroll down').click();
    assert.equal(
      await p.locator('dialog img').getAttribute('alt'),
      'Donor home screenshot 2',
    );
    await step('Announcement detail');
    await step('All announcements');
    await step('Announcement detail');
    assert.equal(
      await p.locator('dialog h2').innerText(),
      'Announcement detail',
    );
    await title('Show flow').click();
    assert.equal(
      await p.locator('.focused').getAttribute('data-id'),
      'announcement',
    );
    await title('All screens').click();
    assert.equal(await p.locator('.gallery img').count(), screens.length);
    await p.locator('input').fill('Privacy policy');
    await p.locator('.gallery section div button').first().click();
    const pages = screens.find((s) => s.id === 'privacy').pages;
    for (let i = 1; i < pages; i++) await p.keyboard.press('ArrowDown');
    assert.equal(
      await p.locator('dialog img').getAttribute('alt'),
      'Privacy policy screenshot ' + pages,
    );
    await p.keyboard.press('Escape');
    for (const id of [
      'overview',
      'health',
      'requests',
      'staff-inbox',
      'support',
    ]) {
      await p.evaluate((id) => (location.hash = id), id);
      await step('Settings');
      await step('GCash account');
      await step('Settings');
      await step('Log out');
      assert.equal(await p.locator('dialog h2').innerText(), 'Log out');
      await p.keyboard.press('Escape');
    }
    await p.evaluate(() => (location.hash = 'support'));
    await step('Review payment');
    await step('Verify transfer');
    await step('Verified payment');
    await step('Donor / Donation history');
    await title('Show flow').click();
    assert.equal(
      await p.locator('.focused').getAttribute('data-id'),
      'history',
    );
    for (const [width, height] of [
      [390, 844],
      [320, 635],
      [740, 368],
    ]) {
      await p.setViewportSize({ width, height });
      await button('Donor').click();
      await title('Fit flow').click();
      await snap('mobile' + width);
      assert(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.querySelector('.zoom').getBoundingClientRect().left >=
              document.querySelector('.steps').getBoundingClientRect().right,
        ),
      );
      await node('home').click();
      await snap('mobile-view' + width);
      assert(
        await p.locator('dialog img,.parts,dialog .info').evaluateAll((els) =>
          els.every((el) => {
            const b = el.getBoundingClientRect();
            return (
              b.left >= 0 &&
              b.right <= innerWidth &&
              b.top >= 0 &&
              b.bottom <= innerHeight
            );
          }),
        ),
        'Inspector bounds ' + width,
      );
      await title('Next screen').click();
      assert.equal(await p.locator('dialog h2').innerText(), 'Open requests');
      await title('Close').click();
    }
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
