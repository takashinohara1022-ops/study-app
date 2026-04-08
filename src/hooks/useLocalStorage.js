import { useState, useEffect } from 'react';

const STORAGE_KEY = 'bookStudyProgress';

const defaultProgress = {
  quizHistory: [],
  starredCards: [],
  quizSessions: [],
};

export function useLocalStorage() {
  const [data, setData] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...defaultProgress, ...parsed };
      }
    } catch (e) {
      // ignore
    }
    return defaultProgress;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // ignore
    }
  }, [data]);

  function recordQuizAnswer(chapterId, questionId, correct) {
    setData(prev => ({
      ...prev,
      quizHistory: [
        ...prev.quizHistory,
        { chapterId, questionId, correct, timestamp: Date.now() },
      ],
    }));
  }

  function recordQuizSession(chapterIds, difficulty, score, total) {
    setData(prev => ({
      ...prev,
      quizSessions: [
        ...prev.quizSessions,
        { date: new Date().toISOString(), chapterIds, difficulty, score, total },
      ],
    }));
  }

  function toggleStar(cardKey) {
    setData(prev => {
      const starred = prev.starredCards || [];
      if (starred.includes(cardKey)) {
        return { ...prev, starredCards: starred.filter(k => k !== cardKey) };
      }
      return { ...prev, starredCards: [...starred, cardKey] };
    });
  }

  function isStarred(cardKey) {
    return (data.starredCards || []).includes(cardKey);
  }

  function clearProgress() {
    setData(defaultProgress);
  }

  // Compute per-chapter accuracy
  function getChapterAccuracy() {
    const map = {};
    for (const h of data.quizHistory) {
      if (!map[h.chapterId]) map[h.chapterId] = { correct: 0, total: 0 };
      map[h.chapterId].total++;
      if (h.correct) map[h.chapterId].correct++;
    }
    return map;
  }

  // Compute weak terms (answered wrong multiple times)
  function getWeakTerms() {
    const termMap = {};
    for (const h of data.quizHistory) {
      if (!h.correct) {
        const key = h.questionId;
        termMap[key] = (termMap[key] || 0) + 1;
      }
    }
    return termMap;
  }

  return {
    progress: data,
    recordQuizAnswer,
    recordQuizSession,
    toggleStar,
    isStarred,
    clearProgress,
    getChapterAccuracy,
    getWeakTerms,
  };
}
