import React, { useState } from 'react';

const NAV_ITEMS = [
  { label: 'Home', hash: '#/' },
  { label: 'Flashcards', hash: '#/flashcards' },
  { label: 'Glossary', hash: '#/glossary' },
  { label: 'Quiz', hash: '#/quiz' },
  { label: 'Progress', hash: '#/progress' },
];

export default function Nav({ route, navigate }) {
  const [menuOpen, setMenuOpen] = useState(false);

  function isActive(hash) {
    const view = hash.replace('#/', '') || 'home';
    if (view === 'home' || view === '') return route.view === 'home';
    return route.view === view;
  }

  return (
    <nav className="sidebar-nav">
      <div className="nav-header">
        <a href="#/" className="nav-brand">
          <span className="nav-brand-icon">📚</span>
          <span className="nav-brand-text">INSEAD<br />Accounting</span>
        </a>
        <button
          className="nav-hamburger"
          aria-label="Toggle menu"
          onClick={() => setMenuOpen(o => !o)}
        >
          {menuOpen ? '✕' : '☰'}
        </button>
      </div>
      <ul className={`nav-links${menuOpen ? ' open' : ''}`}>
        {NAV_ITEMS.map(item => (
          <li key={item.hash}>
            <a
              href={item.hash}
              className={`nav-link${isActive(item.hash) ? ' active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
      <div className={`nav-links-backdrop${menuOpen ? ' open' : ''}`} onClick={() => setMenuOpen(false)} />
    </nav>
  );
}
