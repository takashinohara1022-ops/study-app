import React from 'react';

export default function Home({ chapters, navigate, storage }) {
  const accuracy = storage.getChapterAccuracy();

  return (
    <div className="page home-page">
      <div className="page-header">
        <h1>INSEAD MBA Accounting</h1>
        <p className="subtitle">18 Chapters · Flashcards · Quiz · Progress Tracking</p>
      </div>

      <div className="home-stats">
        <div className="stat-card">
          <div className="stat-number">{chapters.length}</div>
          <div className="stat-label">Chapters</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">
            {chapters.reduce((sum, ch) => sum + ch.terms.length, 0)}
          </div>
          <div className="stat-label">Key Terms</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">
            {storage.progress.starredCards.length}
          </div>
          <div className="stat-label">Starred Cards</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">
            {storage.progress.quizHistory.length}
          </div>
          <div className="stat-label">Quiz Answers</div>
        </div>
      </div>

      <h2 className="section-title">All Chapters</h2>
      <div className="chapter-grid">
        {chapters.map(ch => {
          const acc = accuracy[ch.id];
          const pct = acc && acc.total > 0 ? Math.round((acc.correct / acc.total) * 100) : null;
          return (
            <a
              key={ch.id}
              href={`#/chapter/${ch.id}`}
              className="chapter-card"
            >
              <div className="chapter-card-num">Ch. {ch.id}</div>
              <div className="chapter-card-title">{ch.title}</div>
              <div className="chapter-card-meta">
                <span>{ch.terms.length} terms</span>
                {pct !== null && (
                  <span className={`accuracy-badge ${pct >= 80 ? 'good' : pct >= 50 ? 'ok' : 'poor'}`}>
                    {pct}% accuracy
                  </span>
                )}
              </div>
              {acc && (
                <div className="progress-bar-wrap">
                  <div className="progress-bar" style={{ width: `${pct}%` }} />
                </div>
              )}
            </a>
          );
        })}
      </div>

      <div className="quick-actions">
        <h2 className="section-title">Quick Start</h2>
        <div className="quick-action-grid">
          <a href="#/flashcards" className="quick-btn">
            <span className="quick-btn-icon">🃏</span>
            <span>Study Flashcards</span>
          </a>
          <a href="#/quiz" className="quick-btn">
            <span className="quick-btn-icon">✏️</span>
            <span>Take a Quiz</span>
          </a>
          <a href="#/glossary" className="quick-btn">
            <span className="quick-btn-icon">📖</span>
            <span>Browse Glossary</span>
          </a>
          <a href="#/progress" className="quick-btn">
            <span className="quick-btn-icon">📊</span>
            <span>View Progress</span>
          </a>
        </div>
      </div>
    </div>
  );
}
