const assert = require('node:assert/strict');
const terms = require('../public/terms.json');

module.exports = async function checkTerms({ page, open }) {
  let fail = true;
  await page.route(
    'https://nutricare-playground.vercel.app/terms.json',
    (route) => {
      assert(!route.request().headers().authorization);
      return route.fulfill({
        status: fail ? 503 : 200,
        headers: { 'access-control-allow-origin': '*' },
        json: terms,
      });
    },
  );
  await open('screen=Legal&mode=Terms and Conditions');
  await page.getByText('Try again', { exact: true }).waitFor();
  fail = false;
  await page.getByText('Try again', { exact: true }).click();
  for (const section of terms.sections) {
    await page.getByText(section.heading, { exact: true }).waitFor();
    await page.getByText(section.body, { exact: true }).waitFor();
  }
  await page.getByText('Open in browser').waitFor();
  await page.getByRole('button', { name: 'Close terms' }).click();
  assert.equal(await page.evaluate(() => window.didGoBack), true);
  console.log('Terms content, retry and close passed');
};
