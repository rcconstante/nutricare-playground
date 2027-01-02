import PolicyPage from '../PolicyPage';
import policy from '../../public/privacy.json';
export const metadata = {
  title: 'Privacy Policy | NutriCare',
  description:
    'Read the NutriCare Privacy Policy for staff and registered donors.',
};
export default function Page() {
  return <PolicyPage title="Privacy Policy" document={policy} />;
}
