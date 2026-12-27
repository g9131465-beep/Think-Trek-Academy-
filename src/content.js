// loads what the admin added; a table with rows replaces the built-in list
import { db } from './Account.jsx';
import { VIDEOS, MATERIALS } from './data.js';
import { QUESTIONS } from './quiz-data.js';

export const ANNOUNCEMENTS = [];
export const TEMPLATES = [];
const LISTS = { videos: VIDEOS, materials: MATERIALS, questions: QUESTIONS, announcements: ANNOUNCEMENTS, templates: TEMPLATES };

export async function loadContent() {
  if (!db) return;
  await Promise.all(Object.entries(LISTS).map(async ([table, list]) => {
    const { data } = await db.from(table).select('*').order(table === 'questions' ? 'chapter' : 'id').limit(1000);
    if (data?.length) list.splice(0, list.length, ...data);
  }));
}
