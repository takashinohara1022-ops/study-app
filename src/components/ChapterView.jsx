import React, { useEffect, useRef } from 'react';
import { marked } from 'marked';

export default function ChapterView({ chapter, navigate }) {
  const contentRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [chapter.id]);

  const html = marked.parse(chapter.content || '');

  return (
    <div className="page chapter-view-page">
      <div className="chapter-view-header">
        <a href="#/" className="back-link">← All Chapters</a>
        <h1>{chapter.fullTitle}</h1>
        <div className="chapter-view-meta">
          <span>{chapter.terms.length} key terms</span>
          <span>{chapter.lessons.length} key lessons</span>
        </div>
        <div className="chapter-view-actions">
          <a href={`#/flashcards`} className="btn btn-secondary">
            Study Flashcards
          </a>
          <a href={`#/quiz`} className="btn btn-primary">
            Take Quiz
          </a>
        </div>
      </div>

      {chapter.lessons.length > 0 && (
        <div className="key-lessons-box">
          <h2>Key Lessons</h2>
          <ul>
            {chapter.lessons.map((lesson, i) => (
              <li key={i}>{lesson}</li>
            ))}
          </ul>
        </div>
      )}

      {chapter.terms.length > 0 && (
        <div className="key-terms-box">
          <h2>Key Terms ({chapter.terms.length})</h2>
          <div className="terms-table-wrap">
            <table className="terms-table">
              <thead>
                <tr>
                  <th>Term</th>
                  <th>Definition</th>
                </tr>
              </thead>
              <tbody>
                {chapter.terms.map((t, i) => (
                  <tr key={i}>
                    <td className="term-name">{t.term}</td>
                    <td>{t.definition}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div
        className="chapter-markdown-content"
        ref={contentRef}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
