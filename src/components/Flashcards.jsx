import React, { useState, useCallback } from 'react';

const DIFFICULTY_LABELS = ['All', 'Starred', 'Easy', 'Normal', 'Hard', 'Expert'];

export default function Flashcards({ chapters, storage }) {
  const [selectedChapter, setSelectedChapter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('All');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Build card pool
  const allCards = [];
  for (const ch of chapters) {
    for (const t of ch.terms) {
      const key = `ch${ch.id}_${t.term}`;
      allCards.push({
        key,
        chapterId: ch.id,
        chapterTitle: ch.title,
        term: t.term,
        definition: t.definition,
      });
    }
  }

  const filtered = allCards.filter(card => {
    if (selectedChapter !== 'all' && card.chapterId !== parseInt(selectedChapter, 10)) return false;
    if (difficultyFilter === 'Starred') return storage.isStarred(card.key);
    return true;
  });

  const total = filtered.length;
  const safeIndex = total > 0 ? Math.min(cardIndex, total - 1) : 0;
  const card = filtered[safeIndex] || null;

  function next() {
    setFlipped(false);
    setTimeout(() => setCardIndex(i => (i + 1) % total), 150);
  }
  function prev() {
    setFlipped(false);
    setTimeout(() => setCardIndex(i => (i - 1 + total) % total), 150);
  }
  function handleFlip() {
    setFlipped(f => !f);
  }

  function handleChapterChange(e) {
    setSelectedChapter(e.target.value);
    setCardIndex(0);
    setFlipped(false);
  }

  function handleDifficultyChange(label) {
    setDifficultyFilter(label);
    setCardIndex(0);
    setFlipped(false);
  }

  return (
    <div className="page flashcards-page">
      <div className="page-header">
        <h1>Flashcards</h1>
        <p className="subtitle">Click a card to flip it. Study term → definition or definition → term.</p>
      </div>

      <div className="flashcard-controls">
        <div className="control-group">
          <label htmlFor="chapter-select">Chapter:</label>
          <select
            id="chapter-select"
            value={selectedChapter}
            onChange={handleChapterChange}
          >
            <option value="all">All Chapters</option>
            {chapters.map(ch => (
              <option key={ch.id} value={ch.id}>
                Ch. {ch.id}: {ch.title}
              </option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <label>Filter:</label>
          <div className="pill-group">
            {DIFFICULTY_LABELS.map(label => (
              <button
                key={label}
                className={`pill${difficultyFilter === label ? ' active' : ''}`}
                onClick={() => handleDifficultyChange(label)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {total === 0 ? (
        <div className="empty-state">
          <p>No cards match your filters.</p>
          {difficultyFilter === 'Starred' && <p>Star some cards by clicking the ☆ button!</p>}
        </div>
      ) : (
        <>
          <div className="flashcard-counter">
            Card {safeIndex + 1} of {total}
            <span className="flashcard-chapter-tag"> — Ch. {card.chapterId}: {card.chapterTitle}</span>
          </div>

          <div className="flashcard-area">
            <button className="nav-arrow nav-arrow-left" onClick={prev} aria-label="Previous card">‹</button>

            <div
              className={`flashcard${flipped ? ' flipped' : ''}`}
              onClick={handleFlip}
              role="button"
              tabIndex={0}
              onKeyDown={e => e.key === 'Enter' || e.key === ' ' ? handleFlip() : null}
              aria-label={flipped ? 'Definition side' : 'Term side. Click to flip.'}
            >
              <div className="flashcard-inner">
                <div className="flashcard-front">
                  <div className="flashcard-side-label">TERM</div>
                  <div className="flashcard-content">{card.term}</div>
                  <div className="flashcard-hint">Click to reveal definition</div>
                </div>
                <div className="flashcard-back">
                  <div className="flashcard-side-label">DEFINITION</div>
                  <div className="flashcard-content">{card.definition}</div>
                  <div className="flashcard-term-ref">{card.term}</div>
                </div>
              </div>
            </div>

            <button className="nav-arrow nav-arrow-right" onClick={next} aria-label="Next card">›</button>
          </div>

          <div className="flashcard-actions">
            <button
              className={`star-btn${storage.isStarred(card.key) ? ' starred' : ''}`}
              onClick={() => storage.toggleStar(card.key)}
              aria-label={storage.isStarred(card.key) ? 'Unstar card' : 'Star card'}
            >
              {storage.isStarred(card.key) ? '★ Starred' : '☆ Star'}
            </button>
            <button className="btn btn-secondary" onClick={next}>Next Card →</button>
          </div>
        </>
      )}
    </div>
  );
}
