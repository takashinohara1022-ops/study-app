import React, { useState, useCallback } from 'react';

const DIFFICULTIES = ['easy', 'normal', 'hard', 'expert'];
const DIFF_LABELS = { easy: 'Easy', normal: 'Normal', hard: 'Hard', expert: 'Expert' };
const DIFF_DESCRIPTIONS = {
  easy: 'See a definition → pick the matching term',
  normal: 'See a term → pick the correct definition',
  hard: 'Term → definition (distractors from all chapters)',
  expert: 'Term → definition (closest distractors, highest difficulty)',
};

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function Quiz({ chapters, questions, storage }) {
  const [phase, setPhase] = useState('setup'); // setup | quiz | summary
  const [selectedChapters, setSelectedChapters] = useState(['all']);
  const [selectedDiff, setSelectedDiff] = useState('normal');
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [questionCount, setQuestionCount] = useState(10);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [chosen, setChosen] = useState(null); // index chosen
  const [results, setResults] = useState([]); // { question, chosen, correct }
  const [showFeedback, setShowFeedback] = useState(false);

  function toggleChapter(val) {
    if (val === 'all') {
      setSelectedChapters(['all']);
      return;
    }
    setSelectedChapters(prev => {
      const withoutAll = prev.filter(c => c !== 'all');
      if (withoutAll.includes(val)) {
        const next = withoutAll.filter(c => c !== val);
        return next.length === 0 ? ['all'] : next;
      }
      return [...withoutAll, val];
    });
  }

  function startQuiz() {
    let pool = questions.filter(q => q.difficulty === selectedDiff);
    if (!selectedChapters.includes('all')) {
      const ids = selectedChapters.map(Number);
      pool = pool.filter(q => ids.includes(q.chapterId));
    }
    if (pool.length === 0) {
      alert('No questions available for the selected filters. Try different settings.');
      return;
    }
    const shuffled = shuffle(pool).slice(0, Math.min(questionCount, pool.length));
    setQuizQuestions(shuffled);
    setCurrentIdx(0);
    setChosen(null);
    setResults([]);
    setShowFeedback(false);
    setPhase('quiz');
  }

  function handleChoice(idx) {
    if (showFeedback) return;
    setChosen(idx);
    setShowFeedback(true);
    const q = quizQuestions[currentIdx];
    const correct = idx === q.correctIndex;
    storage.recordQuizAnswer(q.chapterId, q.id, correct);
    setResults(prev => [...prev, { question: q, chosen: idx, correct }]);
  }

  function handleNext() {
    if (currentIdx + 1 >= quizQuestions.length) {
      // End of quiz
      const score = results.filter(r => r.correct).length;
      storage.recordQuizSession(
        selectedChapters.includes('all') ? chapters.map(c => c.id) : selectedChapters.map(Number),
        selectedDiff,
        score,
        quizQuestions.length
      );
      setPhase('summary');
    } else {
      setCurrentIdx(i => i + 1);
      setChosen(null);
      setShowFeedback(false);
    }
  }

  function restartQuiz() {
    setPhase('setup');
    setResults([]);
    setChosen(null);
    setShowFeedback(false);
  }

  if (phase === 'setup') {
    return (
      <div className="page quiz-page">
        <div className="page-header">
          <h1>Quiz</h1>
          <p className="subtitle">Test your knowledge with multiple-choice questions</p>
        </div>

        <div className="quiz-setup">
          <div className="setup-section">
            <h2>Difficulty</h2>
            {DIFFICULTIES.map(d => (
              <label key={d} className={`radio-card${selectedDiff === d ? ' selected' : ''}`}>
                <input
                  type="radio"
                  name="difficulty"
                  value={d}
                  checked={selectedDiff === d}
                  onChange={() => setSelectedDiff(d)}
                />
                <div>
                  <div className="radio-card-title">{DIFF_LABELS[d]}</div>
                  <div className="radio-card-desc">{DIFF_DESCRIPTIONS[d]}</div>
                </div>
              </label>
            ))}
          </div>

          <div className="setup-section">
            <h2>Chapters</h2>
            <label className={`chapter-check${selectedChapters.includes('all') ? ' selected' : ''}`}>
              <input
                type="checkbox"
                checked={selectedChapters.includes('all')}
                onChange={() => toggleChapter('all')}
              />
              All Chapters
            </label>
            <div className="chapter-check-grid">
              {chapters.map(ch => (
                <label
                  key={ch.id}
                  className={`chapter-check${selectedChapters.includes(String(ch.id)) ? ' selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedChapters.includes(String(ch.id))}
                    onChange={() => toggleChapter(String(ch.id))}
                  />
                  Ch. {ch.id}: {ch.title}
                </label>
              ))}
            </div>
          </div>

          <div className="setup-section">
            <h2>Number of Questions</h2>
            <div className="pill-group">
              {[5, 10, 20, 30].map(n => (
                <button
                  key={n}
                  className={`pill${questionCount === n ? ' active' : ''}`}
                  onClick={() => setQuestionCount(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <button className="btn btn-primary btn-large" onClick={startQuiz}>
            Start Quiz
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'quiz') {
    const q = quizQuestions[currentIdx];
    const progress = ((currentIdx) / quizQuestions.length) * 100;

    return (
      <div className="page quiz-page">
        <div className="quiz-progress-bar-wrap">
          <div className="quiz-progress-bar" style={{ width: `${progress}%` }} />
        </div>
        <div className="quiz-header">
          <span className="quiz-counter">Question {currentIdx + 1} / {quizQuestions.length}</span>
          <span className={`diff-badge diff-${q.difficulty}`}>{DIFF_LABELS[q.difficulty]}</span>
          <span className="quiz-chapter-tag">Ch. {q.chapterId}</span>
        </div>

        <div className="quiz-question-card">
          <p className="quiz-prompt">{q.prompt}</p>
        </div>

        <div className="quiz-choices">
          {q.choices.map((choice, idx) => {
            let cls = 'choice-btn';
            if (showFeedback) {
              if (idx === q.correctIndex) cls += ' correct';
              else if (idx === chosen) cls += ' wrong';
            } else if (chosen === idx) {
              cls += ' selected';
            }
            return (
              <button
                key={idx}
                className={cls}
                onClick={() => handleChoice(idx)}
                disabled={showFeedback}
              >
                <span className="choice-letter">{String.fromCharCode(65 + idx)}</span>
                <span className="choice-text">{choice}</span>
                {showFeedback && idx === q.correctIndex && <span className="choice-mark">✓</span>}
                {showFeedback && idx === chosen && idx !== q.correctIndex && <span className="choice-mark">✗</span>}
              </button>
            );
          })}
        </div>

        {showFeedback && (
          <div className={`feedback-box ${results[results.length - 1]?.correct ? 'feedback-correct' : 'feedback-wrong'}`}>
            {results[results.length - 1]?.correct
              ? '✓ Correct!'
              : `✗ Incorrect. The correct answer is: "${q.choices[q.correctIndex]}"`
            }
            <button className="btn btn-primary" style={{ marginLeft: '1rem' }} onClick={handleNext}>
              {currentIdx + 1 >= quizQuestions.length ? 'See Results' : 'Next Question →'}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (phase === 'summary') {
    const score = results.filter(r => r.correct).length;
    const total = results.length;
    const pct = Math.round((score / total) * 100);
    const wrongItems = results.filter(r => !r.correct);

    return (
      <div className="page quiz-page">
        <div className="quiz-summary">
          <h1>Quiz Complete!</h1>
          <div className={`score-display ${pct >= 80 ? 'score-good' : pct >= 50 ? 'score-ok' : 'score-poor'}`}>
            <div className="score-number">{score} / {total}</div>
            <div className="score-pct">{pct}%</div>
          </div>

          <div className="summary-bar-wrap">
            <div className="summary-bar" style={{ width: `${pct}%`, background: pct >= 80 ? '#16a34a' : pct >= 50 ? '#ca8a04' : '#dc2626' }} />
          </div>

          {wrongItems.length > 0 && (
            <div className="review-section">
              <h2>Review Incorrect Answers</h2>
              {wrongItems.map((r, i) => (
                <div key={i} className="review-item">
                  <div className="review-prompt">{r.question.prompt}</div>
                  <div className="review-your-answer">
                    Your answer: <span className="wrong-text">{r.question.choices[r.chosen]}</span>
                  </div>
                  <div className="review-correct-answer">
                    Correct: <span className="correct-text">{r.question.choices[r.question.correctIndex]}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="summary-actions">
            <button className="btn btn-primary" onClick={startQuiz}>Retry Same Settings</button>
            <button className="btn btn-secondary" onClick={restartQuiz}>New Quiz</button>
            <a href="#/progress" className="btn btn-secondary">View Progress</a>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
