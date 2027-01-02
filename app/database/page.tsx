import Diagram from './Diagram';

export const metadata = {
  title: 'Database diagram | NutriCare',
  description:
    'Explore NutriCare’s PostgreSQL tables, keys and application relationships.',
};

export default function DatabasePage() {
  return <Diagram />;
}
