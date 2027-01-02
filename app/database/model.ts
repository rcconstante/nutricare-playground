import {
  BookHeart,
  ClipboardList,
  HeartPulse,
  History,
  KeyRound,
  Mail,
  Megaphone,
  MessageCircle,
  Users,
  Wallet,
  Files,
  type LucideIcon,
} from 'lucide-react';
import schema from './schema.json';

export type Column = {
  name: string;
  type: string;
  pk: boolean;
  required: boolean;
  reference: string | null;
};
export type Table = {
  name: string;
  x: number;
  y: number;
  icon: LucideIcon;
  color: string;
  description: string;
  fields: Column[];
};
const blue = '#195aca',
  teal = '#007868',
  indigo = '#6853bf',
  slate = '#47617c',
  pink = '#b03966';
export const width = 1336,
  height = 674,
  cardWidth = 250;
const external = (name: string, type: string, pk = false): Column => ({
  name,
  type,
  pk,
  required: pk,
  reference: null,
});
const table = (
  id: keyof typeof schema,
  x: number,
  y: number,
  icon: LucideIcon,
  color: string,
  description: string,
): Table => ({
  name: 'nc.' + id,
  fields: schema[id],
  x,
  y,
  icon,
  color,
  description,
});
export const tables: Table[] = [
  {
    name: 'auth.users',
    x: 380,
    y: 22,
    icon: KeyRound,
    color: teal,
    fields: [external('id', 'uuid', true), external('email', 'text')],
    description:
      'Supabase Auth manages sign-in and email verification. An enrolled user has one matching NutriCare account. Only relevant columns are shown.',
  },
  table(
    'accounts',
    380,
    190,
    Users,
    blue,
    'One profile per enrolled user. The staff flag distinguishes staff from donors. The account stores contact information, consent time and notification read state.',
  ),
  table(
    'messages',
    52,
    22,
    MessageCircle,
    indigo,
    'Each message belongs to a donor conversation. The sender is the account that wrote the message, either the donor or a staff member.',
  ),
  table(
    'reads',
    52,
    310,
    Mail,
    indigo,
    'The viewer and donor together identify a read marker. The latest message ID the viewer has read determines which messages are unread.',
  ),
  table(
    'gifts',
    710,
    22,
    BookHeart,
    teal,
    'Each submission connects a donor to a request. Item donations use quantity. Monetary donations record centavos, payment method and optional proof. New GCash and Maya pledges keep the receiving account as it was at submission.',
  ),
  table(
    'requests',
    1054,
    22,
    ClipboardList,
    teal,
    'The request document contains the item name, category, quantity, unit, description and status. Several donations can support the same request.',
  ),
  table(
    'wallets',
    1054,
    214,
    Wallet,
    teal,
    'Each configured wallet holds a receiving name and number. GCash and Maya submissions are checked against the current recipient. Bank transfers have no wallet row.',
  ),
  {
    name: 'storage.objects',
    x: 710,
    y: 398,
    icon: Files,
    color: teal,
    fields: [external('bucket_id', 'text'), external('name', 'text')],
    description:
      'Supabase Storage holds profile pictures and payment evidence in a private bucket. The app stores paths to these files. Only relevant columns are shown.',
  },
  table(
    'events',
    380,
    494,
    History,
    slate,
    'The database records the acting user, operation, optional target and time for selected changes. There is no declared primary key on this table.',
  ),
  table(
    'posts',
    52,
    494,
    Megaphone,
    blue,
    'Announcement title, body, publication flag and update time live in one JSON document. Donors see published posts only.',
  ),
  table(
    'children',
    1054,
    494,
    HeartPulse,
    pink,
    'Each coded child profile keeps health observations, medication schedules and check-up history together in the document field. Only authorized staff can access this data.',
  ),
];
export const typeName = (type: string) =>
  ({ bool: 'boolean', int8: 'bigint', int4: 'integer' })[type] ?? type;
export const cardHeight = (t: Table) => 56 + 25 * t.fields.length;

// Paths start on the referencing table. Field centers are 65px below the
// top edge, then spaced at 25px. Dashed paths have no SQL constraint.
const routes: Record<string, string> = {
  'accounts.id': 'M505 190 V128',
  'messages.donor': 'M302 112 H318 Q330 112 330 124 V243 Q330 255 342 255 H380',
  'messages.sender':
    'M302 137 H306 Q316 137 316 147 V243 Q316 255 328 255 H380',
  'reads.viewer': 'M302 375 H306 Q316 375 316 365 V267 Q316 255 328 255 H380',
  'reads.donor': 'M302 400 H318 Q330 400 330 388 V267 Q330 255 342 255 H380',
  'gifts.donor': 'M710 112 H682 Q670 112 670 124 V243 Q670 255 658 255 H630',
  'gifts.request':
    'M960 137 H995 Q1007 137 1007 125 V99 Q1007 87 1019 87 H1054',
};
const logical = [
  [
    'reads.last_id',
    'nc.messages.id',
    'M52 425 H34 Q22 425 22 413 V99 Q22 87 34 87 H52',
  ],
  [
    'accounts.photo',
    'storage.objects.name',
    'M630 355 H658 Q670 355 670 367 V476 Q670 488 682 488 H710',
  ],
  [
    'gifts.proof',
    'storage.objects.name',
    'M960 262 H995 Q1007 262 1007 274 V476 Q1007 488 995 488 H960',
  ],
  [
    'gifts.method',
    'nc.wallets.id',
    'M960 237 H1016 Q1028 237 1028 249 V267 Q1028 279 1040 279 H1054',
  ],
  ['events.actor', 'nc.accounts.id', 'M505 494 V446'],
];
function edge(source: string, target: string, path: string, foreign: boolean) {
  const lookup = (field: string) => {
    const name = field.slice(0, field.lastIndexOf('.'));
    const result = tables.find((t) => t.name === name);
    if (!result?.fields.some((c) => name + '.' + c.name === field))
      throw Error('Missing field: ' + field);
    return result;
  };
  if (!path) throw Error('Missing connector for ' + source);
  return {
    source,
    target,
    path,
    foreign,
    from: lookup(source),
    to: lookup(target),
  };
}
export const links = [
  ...tables.flatMap((t) =>
    t.fields.flatMap((c) =>
      c.reference
        ? [
            edge(
              t.name + '.' + c.name,
              c.reference,
              routes[t.name.slice(3) + '.' + c.name],
              true,
            ),
          ]
        : [],
    ),
  ),
  ...logical.map(([from, to, path]) => edge('nc.' + from, to, path, false)),
];
export const tableCount = Object.keys(schema).length;
if (tableCount !== tables.filter((t) => t.name.startsWith('nc.')).length)
  throw Error('Review the schema diagram after migration');
