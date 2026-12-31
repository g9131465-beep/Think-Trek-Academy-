import React, { useState } from 'react';
import { read, write } from './Account.jsx';
import { VIDEOS, MATERIALS, CLASSES, subjectsFor } from './data.js';
import { QUESTIONS } from './quiz-data.js';

const Box = ({ title, children }) => <section className="panel auth"><h2>{title}</h2>{children}</section>;
const P = ({ children }) => <p className="perk">{children}</p>;

const CONTACT = [
  ['✉️ Email', 'g9131465@gmail.com', 'mailto:g9131465@gmail.com'],
  ['📞 Phone', '9667529979', 'tel:+919667529979'],
  ['📸 Instagram', '@thinktrek_academy', 'https://instagram.com/thinktrek_academy'],
  ['💬 WhatsApp Channel', 'Follow our channel', 'https://whatsapp.com/channel/0029Vb9rYGUL7UVSUFgjDD3t'],
  ['▶️ YouTube', 'ThinkTrek Academy', 'https://youtube.com/@thinktrekacademy4255']
];

const Text = ({ title, children }) => <div className="perk"><h3>{title}</h3><p>{children}</p></div>;

const About = () => (
  <Box title="ℹ️ About ThinkTrek Academy">
    <Text title="Who we are">ThinkTrek Academy is an online learning platform for UP Board students of Classes 9 to 12, in both Hindi and English medium. Our motto is Learn, Practice, Revise, Achieve.</Text>
    <Text title="Our mission">We want every student to have clear, organised and exam-focused study material in one place, whatever their school or town.</Text>
    <Text title="What we offer">Chapter-wise video lectures, notes and PDFs, tests and quizzes, a digital notebook, mind maps and flashcards, a study planner, study rooms and an AI Teacher. We keep adding content as the platform grows.</Text>
    <Text title="Our commitment">Simple explanations, steady improvement and a respectful, safe space for learners. Your suggestions are always welcome.</Text>
  </Box>
);

const Contact = () => (
  <Box title="📞 Contact Us">
    <p>Questions, suggestions or a problem with the website? We would be glad to hear from you.</p>
    {CONTACT.map(([label, text, href]) => <a className="lesson" key={label} href={href} target="_blank" rel="noreferrer"><b>{label}</b><small>{text}</small></a>)}
  </Box>
);

const Privacy = () => (
  <Box title="🔒 Privacy Policy">
    <p><small>Last updated: 30 December 2026</small></p>
    <Text title="1. Information we collect">Account details (name, class, email), your nickname and profile picture, and optionally your phone number, district and date of birth. We also store what you create or do here: lesson progress, test results, notes and pictures, plans, goals, mind maps, AI Teacher chats, study room messages and reports.</Text>
    <Text title="2. How we use it">Only to run your account and the learning features, keep the platform safe and respond to you. We do not sell your information and we do not show advertisements.</Text>
    <Text title="3. Who can see it">Your notes, results and plans are private to your account. Site administrators can see names, email addresses, classes and reported messages, and have technical access to stored data in order to run the service. Study room members see your nickname, picture and messages.</Text>
    <Text title="4. Services we use">Supabase (accounts and data), Cloudflare (hosting and the AI Teacher), YouTube (video lectures), Google Fonts and cdnjs (fonts and the PDF viewer). Voice typing uses your browser’s speech service. These services process data under their own policies.</Text>
    <Text title="5. Storage on your device">Your browser stores your login session and study progress so that the website works smoothly.</Text>
    <Text title="6. Children and parents">Students under 18 should use ThinkTrek Academy only with a parent’s or guardian’s permission. Please do not share personal details in study rooms or with the AI Teacher.</Text>
    <Text title="7. Your choices">You can edit your profile at any time. To get a copy of your data or have your account deleted, you or your parent can email g9131465@gmail.com.</Text>
    <Text title="8. Changes">We may update this policy and will change the date above when we do.</Text>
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
