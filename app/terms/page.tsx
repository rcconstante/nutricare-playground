import { ArrowLeft, ArrowUp, Mail } from 'lucide-react';
import terms from '../../public/terms.json';
import s from './terms.module.css';

export const metadata = {
  title: 'Terms and Conditions | NutriCare',
  description:
    'Read the terms for staff and registered donors using NutriCare.',
};

export default function TermsPage() {
  return (
    <main className={s.page} id="top">
      <header>
        <a href="/" className={s.brand}>
          <img src="/mark.svg" width="36" height="36" alt="" /> NutriCare
        </a>
        <a href="/">
          <ArrowLeft size={16} /> Back to home
        </a>
      </header>
      <div className={s.intro}>
        <h1>Terms and Conditions</h1>
        <p>Updated {terms.updated}</p>
      </div>
      <div className={s.layout}>
        <nav aria-label="On this page">
          <strong>On this page</strong>
          {terms.sections.map(({ heading }, i) => (
            <a href={'#section-' + (i + 1)} key={heading}>
              {heading}
            </a>
          ))}
        </nav>
        <article>
          {terms.sections.map(({ heading, body }, i) => (
            <section key={heading} id={'section-' + (i + 1)}>
              <h2>{heading}</h2>
              <p>{body}</p>
            </section>
          ))}
          <footer>
            <a href={'mailto:' + terms.contact}>
              <Mail size={17} />
              {terms.contact}
            </a>
            <a href="#top">
              Back to top <ArrowUp size={16} />
            </a>
          </footer>
        </article>
      </div>
    </main>
  );
}
