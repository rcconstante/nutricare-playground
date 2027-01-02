const assert = require('node:assert/strict');
const privacy = require('../public/privacy.json');
module.exports = async function checkCare({ page, open }) {
  const text = (t) => page.getByText(t, { exact: true });
  const button = (name) => page.getByRole('button', { name, exact: true });
  let fail = true;
  await page.route(
    'https://nutricare-playground.vercel.app/privacy.json',
    (route) => {
      assert(!route.request().headers().authorization);
      return route.fulfill({
        status: fail ? 503 : 200,
        json: privacy,
        headers: { 'access-control-allow-origin': '*' },
      });
    },
  );
  await open('screen=Verify');
  await page.locator('input').first().fill('123456');
  await text('Verify email').click();
  await text('Try again').waitFor();
  assert(await button('Continue to my account').isDisabled());
  fail = false;
  await text('Try again').click();
  for (const summary of privacy.summary) await text(summary).waitFor();
  await page.getByRole('checkbox').click();
  assert(await button('Continue to my account').isEnabled());
  await open('screen=Legal&mode=Privacy Policy');
  for (const section of privacy.sections) await text(section.body).waitFor();
  await button('Close privacy').click();
  await open('role=smc&tab=Overview&fresh');
  await text('No priority updates').waitFor();
  await text('No donations yet').waitFor();
  await open('role=smc&tab=Health');
  assert.equal(await text('AUTHORIZED PERSONNEL ONLY').count(), 0);
  assert((await button('Add child').boundingBox()).height >= 44);
  await button('Add child').click();
  const age = page.getByLabel('Age (years)', { exact: true });
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const field of ['age', 'height', 'weight']) {
      const plus = button('Increase ' + field);
      const box = await plus.boundingBox();
      const frame = await plus.locator('..').boundingBox();
      assert(
        box.x + box.width <= Math.min(width, frame.x + frame.width),
        field + ' overflows',
      );
    }
  }
  await age.fill('17');
  assert(await button('Increase age').isDisabled());
  await button('Decrease age').click();
  assert.equal(await age.inputValue(), '16');
  const cm = page.getByLabel('Height (cm)', { exact: true });
  await cm.fill('123.5');
  await button('Increase height').click();
  assert.equal(await cm.inputValue(), '124.5');
  const kg = page.getByLabel('Weight (kg)', { exact: true });
  await kg.fill('22,6');
  await button('Decrease weight').click();
  assert.equal(await kg.inputValue(), '22.5');
  console.log(
    'Web privacy, consent retry, dashboard empty states and measurements passed',
  );
};
