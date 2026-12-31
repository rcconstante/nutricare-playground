import type { Metadata } from 'next';
import './base.css';
export const metadata: Metadata = {
  title: 'NutriCare | Android test build',
  description:
    'Download the NutriCare Android test build or explore the donor and staff screens in your browser.',
  icons: { icon: '/mark.svg' },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
