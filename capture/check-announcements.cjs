const assert = require('node:assert/strict');
module.exports = async function checkAnnouncements({ page, open }) {
  const home = 'role=donor&tab=Home';
  const text = (t) => page.getByText(t, { exact: true });
  const route = () => page.evaluate(() => window.lastNavigation);
  page.setDefaultTimeout(4000);
  await open(home + '&empty');
  assert.equal(await text('Announcements').count(), 0);
  await text('Our mission').waitFor();
  await open(home);
  await text('See more').waitFor();
  assert.equal(await text('View all').count(), 0);
  await open(home + '&more');
  await text('View all').waitFor();
  assert.equal(await text('Weekend drop-off hours').count(), 1);
  assert.equal(await text('School supplies drive').count(), 0);
  assert.equal(await text('Thank you for your support').count(), 0);
  await text('View all').click();
  assert.equal((await route()).name, 'Announcements');
  await text('See more').click();
  const target = { name: 'Announcement', params: { id: 'delivery' } };
  assert.deepEqual(await route(), target);
  await open('role=donor&screen=Announcements&more');
  await text('Thank you for your support').waitFor();
  await text('School supplies drive').waitFor();
  await text('See more').click();
  assert.deepEqual(await route(), target);
  await open('role=donor&screen=Announcement&more');
  await page
    .getByText(/Thank you for supporting the children in our care/)
    .waitFor();
  await open(home);
  await page.getByLabel(/^Notifications,/).click();
  await text('Weekend drop-off hours').last().click();
  assert.deepEqual(await route(), target);
  console.log(
    'Announcement states, list, detail and notification links passed',
  );
};
