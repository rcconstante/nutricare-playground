// Each row is a row of phones. A link names the starting screen and user action.
type Cell = [id: string, from?: string, action?: string];
export const roles = ['Account', 'Registered donor', 'SMC staff'] as const;
export type Role = (typeof roles)[number];
export const names: Record<Role, string> = {
  Account: 'Account',
  'Registered donor': 'Donor',
  'SMC staff': 'Staff',
};
const flow = (role: Role, title: string, ...rows: Cell[][]) => ({
  role,
  title,
  rows,
});
export const flows = [
  flow(
    'Account',
    'Sign-in & registration',
    [
      ['welcome'],
      ['register', 'welcome', 'Get started'],
      ['email', 'register', 'Continue'],
      ['consent', 'email', 'Verify email'],
    ],
    [
      ['login', 'welcome', 'Log in'],
      ['invalid-registration', 'register', 'Missing fields'],
      ['terms', 'register', 'Terms'],
      ['privacy', 'consent', 'Read policy'],
    ],
    [
      ['donor-login', 'login', 'Donor'],
      ['staff-login', 'login', 'Staff'],
      ['invalid-login', 'login', 'Invalid input'],
      ['recover', 'login', 'Forgot password'],
    ],
  ),
  flow(
    'Registered donor',
    'Home & supplies',
    [
      ['home', 'donor-login', 'Log in'],
      ['needs', 'home', 'Requests'],
      ['quantity', 'needs', 'Give supplies'],
      ['review', 'quantity', 'Continue'],
    ],
    [
      ['announcement', 'home', 'See more'],
      ['no-requests', 'needs', 'None open'],
      ['over-limit', 'quantity', 'Too many'],
      ['pledged', 'review', 'Confirm'],
    ],
    [
      ['announcements', 'home', 'View all'],
      ['donor-alerts', 'home', 'Bell'],
    ],
  ),
  flow(
    'Registered donor',
    'Monetary donations',
    [
      ['amount', 'quantity', 'Give money'],
      ['pay', 'amount', 'Continue'],
      ['gcash', 'pay', 'GCash'],
      ['proof', 'gcash', 'Attach proof'],
    ],
    [
      ['wallet-missing', 'pay', 'Unavailable'],
      ['maya', 'pay', 'Maya'],
      ['bank', 'pay', 'Bank transfer'],
      ['saved', 'proof', 'Save pledge'],
    ],
  ),
  flow(
    'Registered donor',
    'History & messages',
    [
      ['history', 'home', 'History'],
      ['receipt', 'history', 'View proof'],
      ['messages', 'home', 'Messages'],
      ['chat', 'messages', 'Open chat'],
    ],
    [
      ['empty', 'history', 'No donations'],
      ['followup', 'history', 'Flagged'],
      ['received-items', 'history', 'Received'],
    ],
  ),
  flow(
    'Registered donor',
    'Profile & security',
    [
      ['profile', 'home', 'Tap name'],
      ['edit', 'profile', 'Edit profile'],
      ['photo', 'profile', 'Change photo'],
    ],
    [
      ['about', 'profile', 'About us'],
      ['change-email', 'profile', 'Email'],
      ['password', 'profile', 'Password'],
    ],
  ),
  flow(
    'SMC staff',
    'Overview & donors',
    [
      ['overview', 'staff-login', 'Log in'],
      ['donors', 'overview', 'Donors'],
      ['donor-card', 'donors', 'Select donor'],
    ],
    [
      ['priority', 'overview', 'View all'],
      ['staff-alerts', 'overview', 'Bell'],
      ['fresh', 'overview', 'No activity'],
    ],
  ),
  flow(
    'SMC staff',
    'Announcements',
    [
      ['posts', 'overview', 'Announcements'],
      ['edit-post', 'posts', 'Edit'],
      ['draft', 'edit-post', 'Unpublish'],
    ],
    [
      ['empty-posts', 'posts', 'None yet'],
      ['new-post', 'posts', 'New post'],
      ['delete-post', 'posts', 'Delete'],
    ],
  ),
  flow(
    'SMC staff',
    'Child health & medicines',
    [
      ['health', 'overview', 'Health'],
      ['daily', 'health', 'Daily record'],
      ['past', 'daily', 'Save record'],
    ],
    [
      ['child', 'health', 'Add child'],
      ['edit-child', 'health', 'Edit profile'],
      ['visit', 'health', 'Check-up'],
    ],
    [
      ['medicines', 'health', 'Medicines'],
      ['dose', 'medicines', 'Add dose'],
      ['scheduled', 'dose', 'Save dose'],
    ],
  ),
  flow(
    'SMC staff',
    'Supply requests',
    [
      ['requests', 'overview', 'Requests'],
      ['manage', 'requests', 'Manage'],
    ],
    [
      ['new-request', 'requests', 'New request'],
      ['closed', 'manage', 'Close request'],
    ],
  ),
  flow(
    'SMC staff',
    'Messages & verification',
    [
      ['support', 'overview', 'History'],
      ['verify', 'support', 'Review'],
      ['confirm', 'verify', 'Verify transfer'],
    ],
    [
      ['delivery', 'support', 'Item pledge'],
      ['flag', 'verify', 'Flag'],
      ['verified', 'support', 'Verified gift'],
    ],
    [
      ['received', 'delivery', 'Confirm'],
      ['staff-inbox', 'overview', 'Messages'],
      ['staff-chat', 'staff-inbox', 'Open chat'],
    ],
  ),
  flow(
    'SMC staff',
    'Settings & donation accounts',
    [
      ['settings', 'overview', 'Settings'],
      ['edit-gcash', 'settings', 'Donation accounts'],
      ['edit-maya', 'edit-gcash', 'Maya'],
    ],
    [
      ['logout', 'settings', 'Log out'],
      ['save-wallet', 'edit-gcash', 'Save account'],
      ['remove-wallet', 'edit-gcash', 'Remove'],
      ['wallet-setup', 'edit-gcash', 'No account'],
    ],
  ),
];

// Additional destinations, including handoffs between roles, stay in the inspector.
export const links: Record<string, string[]> = {
  login: ['privacy', 'terms'],
  register: ['privacy', 'login'],
  consent: ['home'],
  recover: ['login'],
  'invalid-login': ['login'],
  'invalid-registration': ['register'],
  health: ['settings'],
  requests: ['settings'],
  'staff-inbox': ['settings'],
  support: ['settings'],
  settings: ['privacy', 'terms'],
  logout: ['welcome'],
  announcements: ['announcement'],
  announcement: ['announcements'],
  'donor-alerts': ['announcement', 'history', 'messages'],
  quantity: ['needs'],
  'over-limit': ['quantity'],
  pledged: ['history', 'chat', 'support'],
  needs: ['amount'],
  saved: ['history', 'support'],
  gcash: ['saved'],
  maya: ['proof', 'saved'],
  bank: ['proof', 'saved'],
  'wallet-missing': ['pay'],
  history: ['needs'],
  empty: ['needs'],
  followup: ['chat'],
  chat: ['staff-chat'],
  profile: ['privacy', 'terms', 'welcome'],
  edit: ['profile'],
  'change-email': ['profile'],
  password: ['profile'],
  priority: ['health', 'requests', 'staff-inbox'],
  'staff-alerts': ['health', 'support', 'staff-inbox'],
  'donor-card': ['support', 'staff-chat'],
  'empty-posts': ['new-post'],
  'new-post': ['posts', 'home'],
  'edit-post': ['posts'],
  draft: ['edit-post'],
  'delete-post': ['posts'],
  child: ['health'],
  'edit-child': ['health'],
  visit: ['past'],
  scheduled: ['health'],
  'new-request': ['requests', 'needs'],
  manage: ['requests'],
  closed: ['manage'],
  'staff-chat': ['chat'],
  confirm: ['verified'],
  verified: ['history'],
  flag: ['followup'],
  received: ['received-items'],
  'wallet-setup': ['save-wallet'],
  'remove-wallet': ['wallet-setup'],
  'save-wallet': ['settings', 'gcash'],
};
