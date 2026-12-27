import type { Metadata } from 'next';
import './styles.css';
export const metadata: Metadata = {
  title: 'NutriCare · Screen flows',
  description: 'Explore the registered donor and SMC staff mobile screens.',
  icons: { icon: '/mark.svg' },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
