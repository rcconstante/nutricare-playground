import PolicyPage from '../PolicyPage';
import policy from '../../public/terms.json';
export const metadata = {
  title: 'Terms and Conditions | NutriCare',
  description:
    'Read the NutriCare Terms and Conditions for staff and registered donors.',
};
export default function Page() {
  return <PolicyPage title="Terms and Conditions" document={policy} />;
}
