const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const release = require('../app/release.json');
async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      const name = decodeURIComponent(url.pathname);
      if (url.host !== 'nutricare.test' || name.includes('..'))
        return route.abort();
      const file = [
        '/',
        '/playground',
        '/terms',
        '/privacy',
        '/database',
      ].includes(name)
        ? '.next/server/app/' +
          (name === '/' ? 'index' : name.slice(1)) +
          '.html'
        : name.startsWith('/_next/')
          ? '.next/' + name.slice(7)
          : 'public' + name;
      if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ path: path.resolve(file) });
    });
    page.setDefaultTimeout(15000);
    await page.goto('https://nutricare.test/');
    await page.evaluate(() => document.fonts.ready);
    const getButton = (name) => page.getByRole('button', { name, exact: true });
    for (const width of [1366, 390, 320, 768]) {
      await page.setViewportSize({ width, height: width > 950 ? 800 : 844 });
      await getButton('Donor').click();
      await page.getByAltText(/Donor home/).waitFor();
      await page.evaluate(() =>
        Promise.all([...document.images].map((img) => img.decode())),
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if ([1366, 390].includes(width))
        await page.screenshot({
          path: 'capture/.output/landing-' + width + '.png',
          fullPage: true,
        });
      await getButton('SMC staff').click();
      await page.getByAltText(/Staff overview/).waitFor();
      await getButton('How to install').click();
      await page.locator('dialog[open]').waitFor();
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('dialog[open]').count(), 0);
    }
    const download = page.getByRole('link', { name: 'Download APK' });
    const href = await download.getAttribute('href');
    assert.equal(href, '/downloads/' + release.filename);
    assert.match(release.sha256, /^[a-f0-9]{64}$/);
    {
      const content = fs.readFileSync('public' + href);
      assert.equal(
        createHash('sha256').update(content).digest('hex'),
        release.sha256,
      );
    }
    await page.getByRole('link', { name: 'View playground' }).click();
    await page.getByLabel('Choose flow').waitFor();
    assert.equal(new URL(page.url()).pathname, '/playground');
    await page.getByRole('link', { name: 'NutriCare home' }).click();
    await download.waitFor();
    await page.getByRole('link', { name: 'Privacy Policy' }).click();
    await page.getByRole('heading', { name: 'Privacy Policy' }).waitFor();
    for (const section of require('../public/privacy.json').sections)
      await page.getByText(section.body, { exact: true }).waitFor();
    await page.getByRole('link', { name: 'Back to home' }).click();
    const terms = require('../public/terms.json');
    await page.getByRole('link', { name: 'Terms and Conditions' }).click();
    await page.getByRole('heading', { name: 'Terms and Conditions' }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/terms');
    for (const section of terms.sections) {
      await page.getByRole('heading', { name: section.heading }).waitFor();
      await page.getByText(section.body, { exact: true }).waitFor();
    }
    for (const width of [320, 390, 768, 1366]) {
      await page.setViewportSize({ width, height: 800 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await page
      .getByRole('link', { name: terms.sections.at(-1).heading })
      .click();
    assert.equal(new URL(page.url()).hash, '#section-' + terms.sections.length);
    await page.getByRole('link', { name: 'Back to home' }).click();
    await download.waitFor();
    await require('./check-database.cjs')(page);
    assert.deepEqual(errors, []);
    console.log(
      'Landing page passed at 4 widths. Role previews, install guide, download and gallery navigation passed.',
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
