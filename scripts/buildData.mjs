import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Source: two levels up from scripts/ → Claude_memo/
const SOURCE_DIR = path.join(__dirname, '..', '..');
const OUTPUT_FILE = path.join(__dirname, '..', 'src', 'data', 'chapters.json');

function stripBold(text) {
  return text.replace(/\*\*(.*?)\*\*/g, '$1').trim();
}

function parseChapter(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  // Extract chapter number and title from H1
  let chapterNum = null;
  let title = '';
  for (const line of lines) {
    const h1Match = line.match(/^#\s+Chapter\s+(\d+):\s+(.+)/i);
    if (h1Match) {
      chapterNum = parseInt(h1Match[1], 10);
      title = h1Match[2].trim();
      break;
    }
  }
  if (chapterNum === null) return null;

  // Parse Key Terms table - handle both "## Key Terms" and "## Key Terms and Concepts"
  const terms = [];
  let inKeyTerms = false;
  let inTable = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Detect Key Terms section (but not "Key Lessons" or "Key Ratio Summary")
    if (/^##\s+Key Terms/i.test(line)) {
      inKeyTerms = true;
      inTable = false;
      continue;
    }

    // For chapter 6: handle "Key Ratio Summary" as the terms section
    if (/^##\s+Key Ratio Summary/i.test(line)) {
      inKeyTerms = true;
      inTable = false;
      continue;
    }

    // Exit on next H2 section
    if (inKeyTerms && /^##\s+/.test(line) && !/^##\s+Key Terms/i.test(line) && !/^##\s+Key Ratio Summary/i.test(line)) {
      inKeyTerms = false;
      inTable = false;
      continue;
    }

    if (inKeyTerms) {
      // Skip separator rows (|---|---|)
      if (/^\|\s*[-:]+\s*\|/.test(line)) {
        inTable = true;
        continue;
      }
      // Parse table rows
      if (line.startsWith('|') && inTable) {
        const parts = line.split('|').map(s => s.trim()).filter(Boolean);
        if (parts.length >= 2) {
          const term = stripBold(parts[0]);
          const definition = stripBold(parts[1]);
          if (term && definition && term !== 'Term' && term !== 'Ratio') {
            terms.push({ term, definition });
          }
        }
      }
      // First table row (header)
      if (line.startsWith('|') && !inTable) {
        inTable = true;
        // don't parse header row as data
      }
      // Parse bullet-point format: - **Term** — definition
      const bulletMatch = line.match(/^[-*]\s+\*\*(.+?)\*\*\s+[—–-]+\s+(.+)/);
      if (bulletMatch) {
        const term = bulletMatch[1].trim();
        const definition = stripBold(bulletMatch[2].trim());
        if (term && definition) {
          terms.push({ term, definition });
        }
      }
    }
  }

  // Parse Key Lessons
  const lessons = [];
  let inLessons = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^##\s+Key Lessons from the Chapter/i.test(line)) {
      inLessons = true;
      continue;
    }
    if (inLessons && /^##\s+/.test(line)) {
      inLessons = false;
      continue;
    }
    if (inLessons && /^[-*]\s+/.test(line)) {
      lessons.push(stripBold(line.replace(/^[-*]\s+/, '')));
    }
  }

  return {
    id: chapterNum,
    title,
    fullTitle: `Chapter ${chapterNum}: ${title}`,
    content,
    terms,
    lessons,
  };
}

function generateQuizQuestions(chapters) {
  const allTerms = [];
  for (const ch of chapters) {
    for (const t of ch.terms) {
      allTerms.push({ ...t, chapterId: ch.id });
    }
  }

  const questions = [];

  for (const ch of chapters) {
    if (ch.terms.length === 0) continue;

    const chTerms = ch.terms;

    ch.terms.forEach((termObj, idx) => {
      const { term, definition } = termObj;

      // Helper: get N distractors from a pool (excluding the correct term)
      function getDistractors(pool, exclude, n, useDefinition) {
        const candidates = pool
          .filter(t => t.term !== exclude)
          .map(t => (useDefinition ? t.definition : t.term));
        // Shuffle
        for (let i = candidates.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
        }
        return candidates.slice(0, n);
      }

      // Ensure at least 3 distractors are available; fall back to allTerms if chapter is too small
      function buildChoices(correctAnswer, distractors, n = 3) {
        const chosen = distractors.slice(0, n);
        const all = [correctAnswer, ...chosen];
        // Shuffle choices
        for (let i = all.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [all[i], all[j]] = [all[j], all[i]];
        }
        const correctIndex = all.indexOf(correctAnswer);
        return { choices: all, correctIndex };
      }

      const chPool = chTerms.length >= 4 ? chTerms : allTerms.filter(t => t.chapterId !== ch.id || true);
      const globalPool = allTerms;

      // EASY: show definition → pick correct term
      {
        const distractors = getDistractors(
          chPool.length >= 4 ? chPool : globalPool,
          term, 3, false
        );
        if (distractors.length >= 3) {
          const { choices, correctIndex } = buildChoices(term, distractors);
          questions.push({
            id: `ch${ch.id}_easy_${idx}`,
            chapterId: ch.id,
            difficulty: 'easy',
            prompt: `Which term matches this definition?\n\n"${definition}"`,
            choices,
            correctIndex,
            termRef: term,
          });
        }
      }

      // NORMAL: show term → pick correct definition
      {
        const distractors = getDistractors(
          chPool.length >= 4 ? chPool : globalPool,
          term, 3, true
        );
        if (distractors.length >= 3) {
          const { choices, correctIndex } = buildChoices(definition, distractors);
          questions.push({
            id: `ch${ch.id}_normal_${idx}`,
            chapterId: ch.id,
            difficulty: 'normal',
            prompt: `What is the definition of: "${term}"?`,
            choices,
            correctIndex,
            termRef: term,
          });
        }
      }

      // HARD: show term → pick correct definition (distractors from ALL chapters)
      {
        const distractors = getDistractors(globalPool, term, 3, true);
        if (distractors.length >= 3) {
          const { choices, correctIndex } = buildChoices(definition, distractors);
          questions.push({
            id: `ch${ch.id}_hard_${idx}`,
            chapterId: ch.id,
            difficulty: 'hard',
            prompt: `Define the term: "${term}"`,
            choices,
            correctIndex,
            termRef: term,
          });
        }
      }

      // EXPERT: show term → pick correct definition with very close distractors
      // Use definitions from terms whose names share words with the current term, or from same chapter
      {
        const termWords = term.toLowerCase().split(/\s+/);
        const closePool = globalPool.filter(t => {
          if (t.term === term) return false;
          const tWords = t.term.toLowerCase().split(/\s+/);
          return tWords.some(w => termWords.includes(w)) || t.chapterId === ch.id;
        });
        const expertPool = closePool.length >= 3 ? closePool : globalPool;
        const distractors = getDistractors(expertPool, term, 3, true);
        if (distractors.length >= 3) {
          const { choices, correctIndex } = buildChoices(definition, distractors);
          questions.push({
            id: `ch${ch.id}_expert_${idx}`,
            chapterId: ch.id,
            difficulty: 'expert',
            prompt: `[Expert] Identify the precise definition for: "${term}"`,
            choices,
            correctIndex,
            termRef: term,
          });
        }
      }
    });
  }

  return questions;
}

// Main
console.log(`Reading chapter files from: ${SOURCE_DIR}`);

const files = fs.readdirSync(SOURCE_DIR)
  .filter(f => /^chapter\d+.*\.md$/.test(f))
  .sort((a, b) => {
    const numA = parseInt(a.match(/chapter(\d+)/)[1], 10);
    const numB = parseInt(b.match(/chapter(\d+)/)[1], 10);
    return numA - numB;
  });

console.log(`Found ${files.length} chapter files: ${files.join(', ')}`);

const chapters = [];
for (const file of files) {
  const filePath = path.join(SOURCE_DIR, file);
  const chapter = parseChapter(filePath);
  if (chapter) {
    chapters.push(chapter);
    console.log(`  Chapter ${chapter.id}: "${chapter.title}" — ${chapter.terms.length} terms, ${chapter.lessons.length} lessons`);
  } else {
    console.warn(`  WARNING: Could not parse chapter from ${file}`);
  }
}

console.log(`\nGenerating quiz questions...`);
const questions = generateQuizQuestions(chapters);
console.log(`Generated ${questions.length} quiz questions`);

// Build glossary (all terms across all chapters, sorted)
const glossary = [];
for (const ch of chapters) {
  for (const t of ch.terms) {
    glossary.push({ term: t.term, definition: t.definition, chapterId: ch.id, chapterTitle: ch.title });
  }
}
glossary.sort((a, b) => a.term.localeCompare(b.term));

const output = {
  chapters: chapters.map(ch => ({
    id: ch.id,
    title: ch.title,
    fullTitle: ch.fullTitle,
    content: ch.content,
    terms: ch.terms,
    lessons: ch.lessons,
  })),
  questions,
  glossary,
};

fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2), 'utf-8');
console.log(`\nOutput written to: ${OUTPUT_FILE}`);
console.log(`  Chapters: ${output.chapters.length}`);
console.log(`  Quiz questions: ${output.questions.length}`);
console.log(`  Glossary entries: ${output.glossary.length}`);
