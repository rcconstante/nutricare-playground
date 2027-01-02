const assert = require('node:assert/strict');

module.exports = async function checkLogin({ page, open }) {
  for (const role of ['smc', 'donor']) {
    await open('screen=Login');
    assert.equal(
      await page
        .getByText(/SMC staff|Registered donor|Select your role/i)
        .count(),
      0,
    );
    assert.equal(
      await page.getByRole('button', { name: /Autofill/i }).count(),
      0,
    );
    const inputs = page.locator('input');
    await inputs.nth(0).fill(role + '@example.com');
    await inputs.nth(1).fill('incorrect');
    const submit = page.getByRole('button', { name: 'Log In', exact: true });
    await submit.click();
    await page
      .getByText('Email or password is incorrect.')
      .waitFor({ timeout: 3000 });
    assert.equal(await page.evaluate(() => window.lastNavigation), undefined);
    await inputs.nth(1).fill('Preview123');
    await submit.click();
    await page.waitForFunction(() => window.lastNavigation, undefined, {
      timeout: 3000,
    });
    const route = await page.evaluate(() => window.lastNavigation);
    assert.equal(route.name, 'Workspace');
    assert.equal(route.params.role, role);
  }
  console.log('Shared login, rejected passwords and both role routes passed');
};
