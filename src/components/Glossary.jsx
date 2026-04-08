import React, { useState, useMemo } from 'react';

export default function Glossary({ chapters, glossary }) {
  const [search, setSearch] = useState('');
  const [selectedChapter, setSelectedChapter] = useState('all');
  const [sortBy, setSortBy] = useState('term'); // 'term' | 'chapter'

  const filtered = useMemo(() => {
    let items = glossary;
    if (selectedChapter !== 'all') {
      items = items.filter(g => g.chapterId === parseInt(selectedChapter, 10));
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      items = items.filter(
        g => g.term.toLowerCase().includes(q) || g.definition.toLowerCase().includes(q)
      );
    }
    if (sortBy === 'chapter') {
      items = [...items].sort((a, b) => a.chapterId - b.chapterId || a.term.localeCompare(b.term));
    } else {
      items = [...items].sort((a, b) => a.term.localeCompare(b.term));
    }
    return items;
  }, [glossary, search, selectedChapter, sortBy]);

  return (
    <div className="page glossary-page">
      <div className="page-header">
        <h1>Glossary</h1>
        <p className="subtitle">{glossary.length} terms across {chapters.length} chapters</p>
      </div>

      <div className="glossary-controls">
        <input
          type="search"
          className="search-input"
          placeholder="Search terms or definitions..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select
          value={selectedChapter}
          onChange={e => setSelectedChapter(e.target.value)}
          className="chapter-select"
        >
          <option value="all">All Chapters</option>
          {chapters.map(ch => (
            <option key={ch.id} value={ch.id}>
              Ch. {ch.id}: {ch.title}
            </option>
          ))}
        </select>
        <div className="sort-group">
          <label>Sort: </label>
          <button
            className={`pill${sortBy === 'term' ? ' active' : ''}`}
            onClick={() => setSortBy('term')}
          >A–Z</button>
          <button
            className={`pill${sortBy === 'chapter' ? ' active' : ''}`}
            onClick={() => setSortBy('chapter')}
          >By Chapter</button>
        </div>
      </div>

      <div className="glossary-count">{filtered.length} results</div>

      {filtered.length === 0 ? (
        <div className="empty-state">No terms match your search.</div>
      ) : (
        <div className="glossary-table-wrap">
          <table className="glossary-table">
            <thead>
              <tr>
                <th>Term</th>
                <th>Definition</th>
                <th>Chapter</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((g, i) => (
                <tr key={i}>
                  <td className="glossary-term">
                    <a href={`#/chapter/${g.chapterId}`}>{g.term}</a>
                  </td>
                  <td className="glossary-def">{g.definition}</td>
                  <td className="glossary-chapter">
                    <a href={`#/chapter/${g.chapterId}`} className="chapter-badge">
                      Ch. {g.chapterId}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
