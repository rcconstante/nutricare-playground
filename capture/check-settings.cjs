const assert = require('node:assert/strict');

module.exports = async function checkSettings({ page, open }) {
  const text = (value) => page.getByText(value, { exact: true });
  const route = () => page.evaluate(() => window.lastNavigation);
  for (const tab of ['Overview', 'Health', 'Request', 'Message', 'History']) {
    await open('role=smc&tab=' + tab);
    assert.equal(await text('Log out').count(), 0);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    assert.equal((await route()).name, 'Settings');
  }
  for (const role of ['donor&screen=Profile', 'smc&screen=Settings']) {
    await open('role=' + role);
    for (const policy of ['Terms and Conditions', 'Privacy Policy']) {
      const box = await text(policy).boundingBox();
      assert(box.y + box.height < (await text('Log out').boundingBox()).y);
      await text(policy).click();
      assert.deepEqual(await route(), { name: 'Legal', params: { policy } });
    }
  }
  await text('Donation accounts').click();
  await text('GCash mobile number').waitFor();
  await text('Maya').click();
  await text('Maya mobile number').waitFor();
  await text('Close').click();
  await text('Log out').click();
  await text('Log out?').waitFor();
  await text('Cancel').waitFor();
  console.log(
    'Staff navigation, wallet access, policies and logout order passed',
  );
};
