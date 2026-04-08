import React, { useState, useEffect } from 'react';
import Nav from './components/Nav.jsx';
import Home from './components/Home.jsx';
import ChapterView from './components/ChapterView.jsx';
import Flashcards from './components/Flashcards.jsx';
import Glossary from './components/Glossary.jsx';
import Quiz from './components/Quiz.jsx';
import Progress from './components/Progress.jsx';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import chaptersData from './data/chapters.json';

function parseHash(hash) {
  const h = hash.replace(/^#\/?/, '') || '/';
  if (h === '/' || h === '') return { view: 'home' };
  if (h.startsWith('chapter/')) {
    const id = parseInt(h.split('/')[1], 10);
    return { view: 'chapter', id };
  }
  if (h === 'flashcards') return { view: 'flashcards' };
  if (h === 'glossary') return { view: 'glossary' };
  if (h === 'quiz') return { view: 'quiz' };
  if (h === 'progress') return { view: 'progress' };
  return { view: 'home' };
}

export default function App() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  const storage = useLocalStorage();

  useEffect(() => {
    function onHashChange() {
      setRoute(parseHash(window.location.hash));
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function navigate(hash) {
    window.location.hash = hash;
  }

  const { chapters, questions, glossary } = chaptersData;

  let content;
  switch (route.view) {
    case 'home':
      content = <Home chapters={chapters} navigate={navigate} storage={storage} />;
      break;
    case 'chapter': {
      const chapter = chapters.find(c => c.id === route.id);
      content = chapter
        ? <ChapterView chapter={chapter} navigate={navigate} />
        : <div className="error-msg">Chapter {route.id} not found.</div>;
      break;
    }
    case 'flashcards':
      content = <Flashcards chapters={chapters} storage={storage} />;
      break;
    case 'glossary':
      content = <Glossary chapters={chapters} glossary={glossary} />;
      break;
    case 'quiz':
      content = <Quiz chapters={chapters} questions={questions} storage={storage} />;
      break;
    case 'progress':
      content = <Progress chapters={chapters} questions={questions} storage={storage} />;
      break;
    default:
      content = <Home chapters={chapters} navigate={navigate} storage={storage} />;
  }

  return (
    <div className="app-layout">
      <Nav route={route} navigate={navigate} />
      <main className="app-main">
        {content}
      </main>
    </div>
  );
}
