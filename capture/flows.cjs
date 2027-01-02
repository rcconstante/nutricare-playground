const fs = require('fs'),
  sharp = require('sharp');
module.exports = async ({ open, page, dir }) => {
  const groups = [],
    errors = [];
  let group;
  const section = (role, title) => {
    group = { role, title, screens: [] };
    groups.push(group);
  };
  const wait = (ms) => page.waitForTimeout(ms);
  async function shot(id, title, route, ...actions) {
    const screen = { id, title, pages: 1 };
    group.screens.push(screen);
    const file = 'public/screens/' + id;
    if (
      process.env.REUSE &&
      fs.existsSync(file + '.webp') &&
      !process.env.RETAKE?.split(',').includes(id)
    ) {
      while (fs.existsSync(file + '-' + (screen.pages + 1) + '.webp'))
        screen.pages++;
      return;
    }
    try {
      await open(route);
      for (const action of actions) {
        if (typeof action === 'string') {
          const found = await page.evaluate((text) => {
            const match =
              (text === 'View all' &&
                [...document.querySelectorAll('div')].find(
                  (el) => el.innerText === 'View all',
                )) ||
              [...document.querySelectorAll('[aria-label]')].find((el) =>
                el.getAttribute('aria-label').startsWith(text),
              ) ||
              [...document.querySelectorAll('div,span,button')]
                .reverse()
                .find((el) => el.innerText?.trim() === text);
            const btn =
              match?.closest('[role=button],button,[tabindex="0"]') || match;
            if (!btn) return false;
            btn.click();
            return true;
          }, action);
          if (!found) throw Error('Missing ' + action);
        } else if (Array.isArray(action)) {
          await page
            .locator('input,textarea')
            .nth(action[0])
            .fill(action[1], { timeout: 900 });
        } else await action();
        await wait(95);
      }
      await wait(actions.length ? 375 : 95);
      await page.evaluate(() => {
        document.activeElement?.blur();
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT,
        );
        while (walker.nextNode()) {
          const t = walker.currentNode;
          const v = t.nodeValue
            .replace('children?s', 'children\u2019s')
            .replace(/^ *\? *$/, ' \u00b7 ')
            .replace(' ? Record each', ' \u00b7 Record each');
          if (v !== t.nodeValue) t.nodeValue = v;
        }
      });
      const content = await page.locator('body').innerText();
      if (content.trim().length < 10) throw Error('Blank screen');
      fs.writeFileSync(dir + '/' + id + '.txt', content);
      const n = await page.evaluate(() => {
        const modal = document.querySelectorAll(
          '[aria-modal=true],[role=dialog]',
        );
        const root = modal[modal.length - 1] || document;
        const els = [...root.querySelectorAll('div')].filter(
          (x) =>
            ['auto', 'scroll'].includes(getComputedStyle(x).overflowY) &&
            x.scrollHeight > x.clientHeight + 10 &&
            x.clientHeight > 150,
        );
        const scroll = els.at(-1);
        if (!scroll || document.querySelector('.overlay')) return 1;
        window.longView = scroll;
        scroll.scrollTop = 0;
        return Math.min(
          12,
          Math.ceil((scroll.scrollHeight - 20) / (scroll.clientHeight - 20)),
        );
      });
      screen.pages = n;
      for (let i = 0; i < n; i++) {
        if (i)
          await page.evaluate((i) => {
            const v = window.longView;
            v.scrollTop = (v.clientHeight - 20) * i;
          }, i);
        await wait(65);
        const out = file + (i ? '-' + (i + 1) : '') + '.webp';
        await sharp(await page.screenshot({ animations: 'disabled' }))
          .webp({ quality: 94 })
          .toFile(out);
      }
      console.log(id, n);
    } catch (e) {
      errors.push(id);
      console.error(
        'FAILED',
        id,
        e.message.slice(0, 130),
        (await page.locator('body').innerText()).slice(-170),
      );
    }
  }
  const A = 'Account',
    D = 'Registered donor',
    S = 'SMC staff';
  const donor = 'role=donor&',
    staff = 'role=smc&',
    home = donor + 'tab=Home',
    overview = staff + 'tab=Overview',
    health = staff + 'tab=Health',
    support = staff + 'tab=History',
    history = donor + 'tab=History',
    needs = donor + 'tab=Request',
    req = staff + 'tab=Request';
  section(A, 'Getting started');
  await shot('welcome', 'Welcome', 'screen=Welcome');
  await shot('login', 'Sign in', 'screen=Login');
  await shot('register', 'Create account', 'screen=Register');
  await shot('email', 'Email verification', 'screen=Verify');
  await shot(
    'consent',
    'Privacy consent',
    'screen=Verify',
    [0, '123456'],
    'Verify email',
  );
  section(A, 'Access & policies');
  await shot('staff-login', 'Staff sign-in', 'screen=Login', 'SMC staff');
  await shot(
    'donor-login',
    'Donor sign-in',
    'screen=Login',
    'Registered donor',
  );
  await shot('invalid-login', 'Sign-in errors', 'screen=Login', 'Log In');
  await shot(
    'invalid-registration',
    'Required fields',
    'screen=Register',
    'Continue',
  );
  await shot('recover', 'Reset password', 'screen=Login', 'Forgot Password ?');
  await shot('privacy', 'Privacy policy', 'screen=Legal&mode=Privacy Policy');
  await shot(
    'terms',
    'Terms & conditions',
    'screen=Legal&mode=Terms and Conditions',
  );
  section(D, 'Home & requests');
  await shot('home', 'Donor home', home + '&more');
  await shot(
    'announcements',
    'All announcements',
    donor + 'screen=Announcements&more',
  );
  await shot(
    'announcement',
    'Announcement detail',
    donor + 'screen=Announcement&more',
  );
  await shot('donor-alerts', 'Notifications', home, 'Notifications,');
  await shot('no-requests', 'No requests', needs + '&none');
  await shot('needs', 'Open requests', needs);
  const give = 'Support Infant formula';
  await shot('quantity', 'Pledge supplies', needs, give);
  await shot('over-limit', 'Quantity limit', needs, give, [0, '51']);
  await shot('review', 'Review pledge', needs, give, [0, '10'], 'Continue');
  await shot(
    'pledged',
    'Pledge recorded',
    needs,
    give,
    [0, '10'],
    'Continue',
    'Confirm item pledge',
  );
  section(D, 'Monetary donations');
  const cash = [give, 'Give money', [0, '1000']];
  await shot('amount', 'Donation amount', needs, ...cash);
  cash.push('Continue');
  await shot('pay', 'Payment method', needs, ...cash);
  await shot(
    'wallet-missing',
    'Account unavailable',
    needs + '&missing',
    ...cash,
  );
  await shot('gcash', 'GCash reference', needs, ...cash, 'Show QR code');
  await shot('maya', 'Maya reference', needs, ...cash, 'Maya', 'Show QR code');
  await shot(
    'bank',
    'Bank transfer',
    needs,
    ...cash,
    'Bank transfer',
    'Show QR code',
  );
  await shot(
    'proof',
    'Attach screenshot',
    needs,
    ...cash,
    'Show QR code',
    'Attach payment screenshot',
  );
  await shot(
    'saved',
    'Submission saved',
    needs,
    ...cash,
    'Show QR code',
    'Save pledge',
  );
  section(D, 'History & messages');
  await shot('empty', 'First donation', history + '&blank');
  await shot('history', 'Donation history', history + '&history');
  await shot(
    'receipt',
    'View payment proof',
    history + '&history',
    'View payment proof',
  );
  await shot('followup', 'Needs review', history + '&review');
  await shot('received-items', 'Delivery received', history + '&full');
  await shot('messages', 'Donor inbox', donor + 'tab=Messages');
  await shot('chat', 'Chat with staff', donor + 'screen=Chat&conversation');
  section(D, 'Profile & security');
  await shot('profile', 'Profile', donor + 'screen=Profile');
  for (const [key, label] of [
    ['edit', 'Edit profile'],
    ['change-email', 'Change email'],
    ['password', 'Change password'],
  ])
    await shot(key, label, donor + 'screen=Edit&mode=' + label);
  await shot(
    'photo',
    'Profile photo options',
    donor + 'screen=Profile&photo',
    'Change profile photo',
  );
  await shot('about', 'About us', donor + 'screen=About');
  section(S, 'Overview & donors');
  await shot('overview', 'Overview', overview);
  await shot('fresh', 'Empty overview', overview + '&fresh');
  await shot('priority', 'All priority updates', overview, 'View all');
  await shot('staff-alerts', 'Notifications', overview, 'Notifications,');
  await shot('donors', 'Donor directory', overview, 'Donors');
  await shot(
    'donor-card',
    'Edit donor & history',
    overview,
    'Donors',
    'Maria Santos',
  );
  section(S, 'Announcements');
  const posts = 'Announcements';
  await shot('empty-posts', 'No announcements', overview + '&empty', posts);
  await shot(
    'new-post',
    'New announcement',
    overview,
    posts,
    '+ New announcement',
  );
  await shot('posts', 'Published updates', overview, posts);
  await shot('edit-post', 'Edit announcement', overview, posts, 'Edit');
  await shot(
    'draft',
    'Saved draft',
    overview,
    posts,
    'Edit',
    'Unpublish and save draft',
  );
  await shot('delete-post', 'Delete confirmation', overview, posts, 'Delete');
  section(S, 'Child health');
  await shot('health', 'Health records', health);
  await shot('child', 'Add child', health, 'Add child');
  await shot('edit-child', 'Edit child profile', health, 'Edit profile');
  await shot('daily', 'Daily record', health, '+ Daily record');
  await shot('visit', 'Medical check-up', health, 'Check-up');
  await shot('past', 'Care history', health + '&daily');
  section(S, 'Medication & supplies');
  await shot('medicines', 'Medicine schedule', health, 'Medicines');
  await shot('scheduled', 'Scheduled dose', health + '&scheduled', 'Medicines');
  await shot('dose', 'Add dose', health, 'Medicines', '+ Add dose');
  await shot('requests', 'Published requests', req);
  await shot('closed', 'Closed request', req + '&closed');
  await shot('new-request', 'New request', req, 'New public request');
  await shot('manage', 'Manage request', req, 'Manage Infant formula');
  section(S, 'Messages & verification');
  await shot('staff-inbox', 'Staff inbox', staff + 'tab=Message');
  await shot(
    'staff-chat',
    'Chat with donor',
    staff + 'screen=StaffChat&conversation',
  );
  await shot('support', 'Support history', support);
  await shot('verify', 'Review payment', support, 'Pediatric paracetamol');
  await shot(
    'verified',
    'Verified payment',
    support,
    'Infant formula, Stage 1',
  );
  await shot(
    'confirm',
    'Verify transfer',
    support,
    'Pediatric paracetamol',
    'Verify transfer',
  );
  await shot(
    'flag',
    'Flag for review',
    support,
    'Pediatric paracetamol',
    'Flag for review',
  );
  await shot(
    'delivery',
    'Physical delivery',
    support,
    'Children’s multivitamins',
  );
  await shot(
    'received',
    'Confirm delivery',
    support,
    'Children’s multivitamins',
    'Confirm delivery',
  );
  section(S, 'Settings & donation accounts');
  const settings = staff + 'screen=Settings';
  const accounts = 'Donation accounts';
  await shot('settings', 'Settings', settings);
  await shot('edit-gcash', 'GCash account', settings, accounts);
  await shot('wallet-setup', 'Set up account', settings + '&missing', accounts);
  await shot('edit-maya', 'Maya account', settings, accounts, 'Maya');
  await shot(
    'save-wallet',
    'Save account',
    settings,
    accounts,
    'Save GCash account',
  );
  await shot(
    'remove-wallet',
    'Remove account',
    settings,
    accounts,
    'Remove account',
  );
  await shot('logout', 'Log out', settings, 'Log out');
  if (errors.length) throw Error('Recapture: ' + errors.join(','));
  fs.writeFileSync('app/screens.json', JSON.stringify(groups, null, 2) + '\n');
};
