import { ArrowLeft, ArrowUp, Mail } from 'lucide-react';
import s from './terms/terms.module.css';
type Document = {
  updated: string;
  contact: string;
  sections: { heading: string; body: string }[];
  links?: string[][];
};
export default function PolicyPage({
  title,
  document,
}: {
  title: string;
  document: Document;
}) {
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
        <h1>{title}</h1>
        <p>Updated {document.updated}</p>
      </div>
      <div className={s.layout}>
        <nav aria-label="On this page">
          <strong>On this page</strong>
          {document.sections.map(({ heading }, i) => (
            <a href={'#section-' + (i + 1)} key={heading}>
              {heading}
            </a>
          ))}
        </nav>
        <article>
          {document.sections.map(({ heading, body }, i) => (
            <section key={heading} id={'section-' + (i + 1)}>
              <h2>{heading}</h2>
              <p>{body}</p>
            </section>
          ))}
          {document.links?.map(([label, url]) => (
            <p key={url}>
              <a href={url}>{label}</a>
            </p>
          ))}
          <footer>
            <a href={'mailto:' + document.contact}>
              <Mail size={17} />
              {document.contact}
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
