import React from 'react';

function ProgressBar({ value, max, color }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  const barColor = color || (pct >= 80 ? '#16a34a' : pct >= 50 ? '#ca8a04' : '#dc2626');
  return (
    <div className="progress-bar-wrap" title={`${pct}%`}>
      <div className="progress-bar" style={{ width: `${pct}%`, background: barColor }} />
      <span className="progress-bar-label">{pct}%</span>
    </div>
  );
}

export default function Progress({ chapters, questions, storage }) {
  const accuracy = storage.getChapterAccuracy();
  const weakTerms = storage.getWeakTerms();
  const { quizHistory, starredCards, quizSessions } = storage.progress;

  const totalAnswered = quizHistory.length;
  const totalCorrect = quizHistory.filter(h => h.correct).length;
  const overallPct = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : null;

  // Get weak term details
  const weakList = Object.entries(weakTerms)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([qid, count]) => {
      const q = questions.find(q => q.id === qid);
      return q ? { term: q.termRef, chapterId: q.chapterId, count } : null;
    })
    .filter(Boolean);

  // Recent sessions
  const recentSessions = [...(quizSessions || [])].reverse().slice(0, 10);

  return (
    <div className="page progress-page">
      <div className="page-header">
        <h1>Progress Dashboard</h1>
        <p className="subtitle">Track your study performance and identify weak areas</p>
      </div>

      <div className="progress-overview">
        <div className="overview-card">
          <div className="overview-number">{totalAnswered}</div>
          <div className="overview-label">Total Answers</div>
        </div>
        <div className="overview-card">
          <div className="overview-number">{totalCorrect}</div>
          <div className="overview-label">Correct</div>
        </div>
        <div className="overview-card">
          <div className="overview-number">
            {overallPct !== null ? `${overallPct}%` : '—'}
          </div>
          <div className="overview-label">Overall Accuracy</div>
        </div>
        <div className="overview-card">
          <div className="overview-number">{starredCards.length}</div>
          <div className="overview-label">Starred Cards</div>
        </div>
        <div className="overview-card">
          <div className="overview-number">{quizSessions.length}</div>
          <div className="overview-label">Quiz Sessions</div>
        </div>
      </div>

      <div className="progress-sections">
        <section className="progress-section">
          <h2>Accuracy by Chapter</h2>
          {chapters.map(ch => {
            const acc = accuracy[ch.id];
            if (!acc) {
              return (
                <div key={ch.id} className="chapter-accuracy-row">
                  <div className="chapter-accuracy-label">
                    <a href={`#/chapter/${ch.id}`}>Ch. {ch.id}: {ch.title}</a>
                  </div>
                  <div className="chapter-accuracy-bar">
                    <div className="progress-bar-wrap">
                      <div className="progress-bar" style={{ width: '0%' }} />
                      <span className="progress-bar-label no-data">Not attempted</span>
                    </div>
                  </div>
                  <div className="chapter-accuracy-count">—</div>
                </div>
              );
            }
            return (
              <div key={ch.id} className="chapter-accuracy-row">
                <div className="chapter-accuracy-label">
                  <a href={`#/chapter/${ch.id}`}>Ch. {ch.id}: {ch.title}</a>
                </div>
                <div className="chapter-accuracy-bar">
                  <ProgressBar value={acc.correct} max={acc.total} />
                </div>
                <div className="chapter-accuracy-count">
                  {acc.correct}/{acc.total}
                </div>
              </div>
            );
          })}
        </section>

        {weakList.length > 0 && (
          <section className="progress-section">
            <h2>Weak Areas (Most Missed Terms)</h2>
            <div className="weak-terms-list">
              {weakList.map((item, i) => (
                <div key={i} className="weak-term-row">
                  <span className="weak-rank">#{i + 1}</span>
                  <span className="weak-term-name">
                    <a href={`#/chapter/${item.chapterId}`}>{item.term}</a>
                  </span>
                  <span className="weak-chapter">Ch. {item.chapterId}</span>
                  <span className="weak-count">{item.count}✗</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {recentSessions.length > 0 && (
          <section className="progress-section">
            <h2>Recent Quiz Sessions</h2>
            <div className="sessions-table-wrap">
              <table className="sessions-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Difficulty</th>
                    <th>Score</th>
                    <th>Accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  {recentSessions.map((s, i) => {
                    const pct = s.total > 0 ? Math.round((s.score / s.total) * 100) : 0;
                    return (
                      <tr key={i}>
                        <td>{new Date(s.date).toLocaleDateString()}</td>
                        <td><span className={`diff-badge diff-${s.difficulty}`}>{s.difficulty}</span></td>
                        <td>{s.score}/{s.total}</td>
                        <td>
                          <span className={pct >= 80 ? 'text-good' : pct >= 50 ? 'text-ok' : 'text-poor'}>
                            {pct}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {starredCards.length > 0 && (
          <section className="progress-section">
            <h2>Starred Cards ({starredCards.length})</h2>
            <div className="starred-list">
              {starredCards.map((key, i) => {
                // key format: "ch1_Balance Sheet"
                const match = key.match(/^ch(\d+)_(.+)$/);
                if (!match) return null;
                const chId = parseInt(match[1], 10);
                const term = match[2];
                return (
                  <div key={i} className="starred-item">
                    <a href={`#/chapter/${chId}`} className="starred-term">{term}</a>
                    <span className="starred-chapter">Ch. {chId}</span>
                  </div>
                );
              })}
            </div>
            <a href="#/flashcards" className="btn btn-secondary" style={{ marginTop: '1rem', display: 'inline-block' }}>
              Study Starred Cards →
            </a>
          </section>
        )}
      </div>

      <div style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
        <button
          className="btn btn-danger"
          onClick={() => {
            if (window.confirm('Reset all progress data? This cannot be undone.')) {
              storage.clearProgress();
            }
          }}
        >
          Reset All Progress
        </button>
      </div>
    </div>
  );
}
