import type { ReactNode } from 'react';

export interface DocumentSection {
  id: string;
  title: string;
  body: ReactNode;
}

export interface DocumentLink {
  label: string;
  onClick?: () => void;
  current?: boolean;
}

interface DocumentPageProps {
  title: string;
  lede: string;
  updated: string;
  sections: DocumentSection[];
  nav: DocumentLink[];
}

export function DocumentPage({ title, lede, updated, sections, nav }: DocumentPageProps) {
  return (
    <div className="read-layout">
      <nav className="read-nav" aria-label="Document">
        <div>
          <p className="read-nav__label">On this page</p>
          <ul>
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="read-nav__label">Porter</p>
          <ul>
            {nav.map((item) => (
              <li key={item.label}>
                <button
                  type="button"
                  onClick={item.onClick}
                  disabled={item.current || !item.onClick}
                  aria-current={item.current ? 'page' : undefined}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <article className="read-article">
        <header className="read-article__header">
          <h1 data-intro className="font-display">
            {title}
          </h1>
          <p data-intro className="read-lede">
            {lede}
          </p>
          <p className="read-updated">Updated {updated}</p>
        </header>

        {sections.map((section) => (
          <section key={section.id} id={section.id}>
            <h2>{section.title}</h2>
            {section.body}
          </section>
        ))}
      </article>
    </div>
  );
}
