import React, { useState } from 'react';
import { read, write } from './Account.jsx';
import { VIDEOS, MATERIALS, CLASSES, subjectsFor } from './data.js';
import { QUESTIONS } from './quiz-data.js';

const CONTACT_EMAIL = ''; // यहाँ academy का email लिखें

const Box = ({ title, children }) => <section className="panel auth"><h2>{title}</h2>{children}</section>;
const P = ({ children }) => <p className="perk">{children}</p>;

const About = () => <Box title="ℹ️ About Us"><P>Think Trek Academy is a learning website for UP Board students of Class 9 to 12, in Hindi and English medium.</P><P>Video lectures, notes, tests, a digital notebook and study rooms in one place.</P></Box>;

const Contact = () => <Box title="📞 Contact">{CONTACT_EMAIL ? <P>Email: <a href={'mailto:' + CONTACT_EMAIL}>{CONTACT_EMAIL}</a></P> : <P>Contact details will be added soon.</P>}</Box>;

const Privacy = () => (
  <Box title="🔒 Privacy">
    <P><b>What we keep:</b> your name, class, email, the optional phone, district and date of birth, and what you save here (progress, test results, notes, plans, study room messages).</P>
    <P><b>Who can see it:</b> your notes and results are private to your account. The site administrator can see names, classes, emails and reported messages. Study room members see your nickname and messages.</P>
    <P><b>Services used:</b> Supabase (accounts and data), Cloudflare (hosting and the AI Teacher; your AI chats are saved in your account), YouTube (videos).</P>
    <P><b>Under 18:</b> please use this site with your parent’s permission. A parent can ask for the account to be deleted.</P>
  </Box>
);

function Planner() {
  const [plan, setPlan] = useState(() => read('plan', []));
  const save = list => { list.sort((a, b) => a.date.localeCompare(b.date)); setPlan(list); write('plan', list); };
  const add = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    save([...plan, { id: Date.now(), date: f.date, task: f.task.trim(), done: false }]); e.target.reset();
  };
  return (
    <Box title="📅 Study Planner">
      <form onSubmit={add}><input type="date" name="date" required /><input name="task" placeholder="What will you study?" required maxLength="120" /><button className="btn purple">Add</button></form>
      {!plan.length && <P>No plan yet.</P>}
      {plan.map(p => <p className="perk" key={p.id}><b>{new Date(p.date + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</b> — {p.done ? <s>{p.task}</s> : p.task}<br />
        <button className="chip" onClick={() => save(plan.map(x => (x.id === p.id ? { ...x, done: !x.done } : x)))}>{p.done ? 'Undo' : '✅ Done'}</button>
        <button className="chip" onClick={() => save(plan.filter(x => x.id !== p.id))}>🗑</button></p>)}
    </Box>
  );
}

function Progress() {
  const done = read('done', []), history = read('quizHistory', []);
  const rows = [...new Set(VIDEOS.map(v => `Class ${v.cls} ${v.subject}`))].map(name => {
    const all = VIDEOS.filter(v => `Class ${v.cls} ${v.subject}` === name);
    return { name, n: all.filter(v => done.includes(v.url)).length, of: all.length };
  });
  return (
    <Box title="📊 My Progress">
      <P>Tests taken: <b>{history.length}</b></P>
      {rows.map(r => <div className="perk" key={r.name}>{r.name}: {r.n}/{r.of} lectures<progress value={r.n} max={r.of} /></div>)}
    </Box>
  );
}

function Downloads() {
  const marks = read('bookmarks', []), list = MATERIALS.filter(m => marks.includes(m.file));
  return <Box title="⬇️ Saved PDFs">{list.length ? list.map(m => <a className="lesson" key={m.file} href={m.file} download>📕 {m.title}</a>) : <P>PDFs you save will appear here.</P>}<a className="chip" href="#/notes-pdfs">Notes & PDFs</a></Box>;
}

function MindCards() {
  const [cls, setCls] = useState(10);
  const [sub, setSub] = useState('Science');
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const cards = QUESTIONS.filter(q => q.cls === cls && q.subject === sub);
  const chapters = [...new Set([...VIDEOS, ...cards, ...MATERIALS].filter(x => x.cls === cls && x.subject === sub).map(x => x.chapter))];
  const card = cards[i % (cards.length || 1)];
  const go = n => { setI(n); setFlip(false); };
  return (
    <Box title="🧠 Mind Maps & Flashcards">
      <select value={cls} onChange={e => { setCls(+e.target.value); setSub('Maths'); go(0); }}>{CLASSES.map(c => <option key={c} value={c}>Class {c}</option>)}</select>
      <select value={sub} onChange={e => { setSub(e.target.value); go(0); }}>{subjectsFor(cls).map(s => <option key={s}>{s}</option>)}</select>
      <h3>🗺️ Mind map</h3>
      {!chapters.length ? <P>Chapters will be added soon.</P> : <div className="map"><b>{sub}</b><ul>{chapters.map(c => <li key={c}><span>{c}</span></li>)}</ul></div>}
      <h3>🃏 Flashcards</h3>
      {!card ? <P>Flashcards will be added soon.</P> : <>
        <button className={'flash' + (flip ? ' back' : '')} onClick={() => setFlip(!flip)}>{flip ? `${card.options[card.answer]} — ${card.why}` : card.q}<small>Tap to flip</small></button>
        <button className="chip" onClick={() => go((i + cards.length - 1) % cards.length)}>← Previous</button>
        <button className="chip" onClick={() => go((i + 1) % cards.length)}>Next →</button>
      </>}
    </Box>
  );
}

export const INFO = { 'about-us': About, 'contact-us': Contact, privacy: Privacy, 'study-planner': Planner, progress: Progress, downloads: Downloads, 'mind-maps-flashcards': MindCards };
