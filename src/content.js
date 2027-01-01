// loads what the admin added; a table with rows replaces the built-in list
import { db } from './Account.jsx';
import { VIDEOS, MATERIALS } from './data.js';
import { QUESTIONS } from './quiz-data.js';

export const ANNOUNCEMENTS = [];
export const TEMPLATES = [];
const LISTS = { videos: VIDEOS, materials: MATERIALS, questions: QUESTIONS, announcements: ANNOUNCEMENTS, templates: TEMPLATES };

// "Chapter - 1", "chapter 1", "Ch.1" and "1" are all the same folder
export const chapterKey = x => {
  const t = String(x.chapter).split(':')[0].toLowerCase().replace(/\bch(\.|apter)?(?![a-z])/g, 'chapter').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
  return x.cls + x.subject + (/^\d+$/.test(t) ? 'chapter' + t : t);
};
function sameFolders() {
  const names = {};
  [VIDEOS, MATERIALS, QUESTIONS].forEach(list => list.forEach(x => { x.chapter = names[chapterKey(x)] ||= x.chapter; }));
}

export async function loadContent() {
  if (!db) return;
  await Promise.all(Object.entries(LISTS).map(async ([table, list]) => {
    const { data } = await db.from(table).select('*').order(table === 'questions' ? 'chapter' : 'id').limit(1000);
    if (data?.length) list.splice(0, list.length, ...data);
  }));
  sameFolders();
}
