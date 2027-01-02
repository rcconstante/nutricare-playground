import React from 'react';
import { createRoot } from 'react-dom/client';
import { Image, Alert } from 'react-native';
import { RootNavigator } from '../../nutricare/src/navigation/RootNavigator';
import { useData } from '../../nutricare/src/data/Data';
Image.resolveAssetSource ||= () => ({ width: 3, height: 1 });
const receipt =
  '<svg xmlns="http://www.w3.org/2000/svg" width="340" height="400"><rect width="100%" height="100%" fill="#eff6ff"/><circle cx="170" cy="90" r="34" fill="#174da6"/><path d="M154 90l11 11 22-23" stroke="white" stroke-width="5" fill="none"/><g text-anchor="middle" font-family="Arial" fill="#102444"><text x="170" y="165" font-size="20">Sample receipt</text><text x="170" y="220" font-weight="bold" font-size="32">PHP 1,000</text><text x="170" y="280">Example Foundation</text><text x="170" y="350">DEMO · NO FUNDS SENT</text></g></svg>';
window.proof =
  'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(receipt);
Alert.alert = (title, body, buttons = []) => {
  const el = document.createElement('dialog');
  el.className = 'overlay';
  const card = document.createElement('div');
  el.appendChild(card);
  for (const [tag, txt] of [
    ['strong', title],
    ['p', body],
  ]) {
    const node = document.createElement(tag);
    node.textContent = txt;
    card.appendChild(node);
  }
  for (const b of buttons) {
    const btn = document.createElement('button');
    btn.textContent = b.text;
    card.appendChild(btn);
  }
  document.body.appendChild(el);
  el.showModal();
};
export function Fixture() {
  const data = useData();
  React.useEffect(() => {
    const now = Math.floor(Date.now() / 3600000) * 3600000;
    const query = new URLSearchParams(location.search);
    if (!query.has('empty')) {
      data.setPosts([
        {
          id: 'delivery',
          title: 'Weekend drop-off hours',
          body: 'Our team will receive supplies this Saturday from 9 AM to noon. Please message us before you visit so we can arrange a time to meet you at the main entrance.\n\nPlease keep formula in its original sealed packaging and check the expiry date. Label each box with the item and quantity.\n\nIf you need to change your drop-off time, send a message to the Donation Coordination Team. Thank you for supporting the children in our care.',
          updated: now - 3600000,
          published: true,
        },
        ...(query.has('more')
          ? [
              {
                id: 'drive',
                title: 'School supplies drive',
                body: 'We are collecting notebooks and pencils this month. See Requests for the quantities we still need.',
                published: true,
                updated: now - 86400000,
              },
              {
                id: 'thanks',
                title: 'Thank you for your support',
                body: 'Our team received the last boxes of supplies. You can check your donation status in History.',
                published: true,
                updated: now - 172800000,
              },
            ]
          : []),
      ]);
      data.setRows((old) =>
        old.map((r) =>
          r.id === 'NC-0080' ? { ...r, proofUri: window.proof } : r,
        ),
      );
    }
    if (query.has('photo'))
      data.update({
        ...data.find('donor@example.com'),
        photo:
          'data:image/svg+xml;charset=utf-8,' +
          encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="#dbeafe"/><circle cx="50" cy="34" r="20" fill="#174da6"/><circle cx="50" cy="100" r="42" fill="#174da6"/></svg>',
          ),
      });
    if (query.has('none')) data.setSupplies([]);
    if (query.has('scheduled'))
      data.setChildren((old) =>
        old.map((c) => ({
          ...c,
          medications: [
            {
              name: 'Vitamin D',
              dose: 'As recorded',
              time: '08:00',
              instructions: 'Daily',
            },
          ],
        })),
      );
    if (query.has('history'))
      data.setRows((old) => [
        {
          id: 'NC-0098',
          item: 'Infant formula, Stage 1',
          kind: 'money',
          requestId: 'formula',
          donorId: 'MS',
          createdAt: Date.now(),
          centavos: 100000,
          method: 'GCash',
          recipient: { name: 'Example Foundation', number: '09000000000' },
          proofUri: window.proof,
          state: 'Pending',
        },
        ...old,
      ]);
    if (query.has('daily'))
      data.setChildren((old) =>
        old.map((ch, i) =>
          i
            ? ch
            : {
                ...ch,
                entries: [
                  {
                    time: Date.now(),
                    recordedFor: '2026-12-27',
                    kind: 'Daily record',
                    note: 'Breakfast and morning activities recorded.',
                  },
                ],
              },
        ),
      );
    if (query.has('full'))
      data.setRows((old) => [
        {
          id: 'NC-0099',
          item: 'Infant formula, Stage 1',
          kind: 'items',
          requestId: 'formula',
          unit: 'boxes',
          quantity: 50,
          donorId: 'MS',
          createdAt: Date.now(),
          state: 'Received',
        },
        ...old,
      ]);
    if (query.has('review'))
      data.setRows((old) =>
        old.map((r, i) => (i ? r : { ...r, state: 'Needs review' })),
      );
    if (query.has('closed'))
      data.setSupplies((old) =>
        old.map((r, i) => (i ? r : { ...r, status: 'Closed' })),
      );
    if (query.has('fresh')) {
      data.setRows([]);
      data.setChildren([]);
      data.setSupplies([]);
      data.chats.forEach((t) => data.chat(true).read(t.id));
    }
    if (query.has('blank')) data.setRows([]);
    if (query.has('conversation'))
      data
        .chat(true)
        .send(
          'MS',
          'Saturday at 9 AM works well. Please ask for the coordination team.',
        );
  }, []);
  return null;
}
createRoot(document.getElementById('root')).render(<RootNavigator />);
