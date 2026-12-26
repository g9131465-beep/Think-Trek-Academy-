import React, { useEffect, useRef, useState } from 'react';
import { useUser, read, write, ready } from './Account.jsx';
import { subjectsFor } from './data.js';

const SUBJECTS = [...new Set([...subjectsFor(10), ...subjectsFor(12)])];

// **bold**, "# heading", "- list", "1. list"
const bold = t => t.split('**').map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : p));
function Preview({ text }) {
  const out = [];
  let items = [], tag = null;
  const flush = () => { if (items.length) out.push(React.createElement(tag, { key: out.length }, items)); items = []; };
  text.split('\n').forEach((line, i) => {
    const m = line.match(/^(- |\d+\. )(.*)/);
    if (m) {
      const t = m[1] === '- ' ? 'ul' : 'ol';
      if (t !== tag) flush();
      tag = t; items.push(<li key={i}>{bold(m[2])}</li>);
      return;
    }
    flush();
    out.push(line.startsWith('# ') ? <h3 key={i}>{bold(line.slice(2))}</h3> : <p key={i}>{bold(line) }&nbsp;</p>);
  });
  flush();
  return <>{out}</>;
}

export default function Notes() {
  const user = useUser();
  const [notes, setNotes] = useState(() => read('notes', []));
  const [id, setId] = useState(null);
  const [q, setQ] = useState('');
  const [sub, setSub] = useState('');
  const [ask, setAsk] = useState(false);
  const area = useRef();
  useEffect(() => {
    const f = () => setNotes(read('notes', []));
    f(); addEventListener('loaded', f); return () => removeEventListener('loaded', f);
  }, []);

  if (user === undefined) return <section className="panel auth"><h2>Loading…</h2></section>;
  if (!user) return <section className="panel auth"><h2>📓 Digital Notebook</h2><p className="perk">Login to write and save your private notes.</p><a className="btn purple" href="#/login">Login / Sign Up</a></section>;
  if (!ready()) return <section className="panel auth"><h2>Loading your notes…</h2><p>If this does not finish, check your internet and reload.</p></section>;

  const save = list => { setNotes(list); write('notes', list); };
  const note = notes.find(n => n.id === id);
  const change = patch => save(notes.map(n => (n.id === id ? { ...n, ...patch, at: Date.now() } : n)));
  const create = () => {
    const n = { id: Date.now(), title: '', subject: sub || 'Hindi', chapter: '', text: '', at: Date.now() };
    save([n, ...notes]); setId(n.id); setAsk(false);
  };
  const format = mark => {
    const el = area.current, a = el.selectionStart, b = el.selectionEnd, t = note.text;
    const start = t.lastIndexOf('\n', a - 1) + 1;
    change({ text: mark === '**' ? t.slice(0, a) + '**' + t.slice(a, b) + '**' + t.slice(b) : t.slice(0, start) + mark + t.slice(start) });
    el.focus();
  };
  const list = notes.filter(n => (!sub || n.subject === sub) && `${n.title} ${n.chapter} ${n.text}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="notebook">
      <section className="panel noprint">
        <h2>📓 My Notes</h2>
        <button className="btn purple" onClick={create}>+ New note</button>
        <div className="filters">
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="🔍 Search notes" />
          <select value={sub} onChange={e => setSub(e.target.value)}><option value="">All subjects</option>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select>
        </div>
        {!list.length && <p className="perk">No notes yet.</p>}
        {list.map(n => <button key={n.id} className={'lesson' + (n.id === id ? ' on' : '')} onClick={() => { setId(n.id); setAsk(false); }}>{n.title || 'Untitled'}<small>{n.subject} {n.chapter && '• ' + n.chapter}</small></button>)}
      </section>
      {note && (
        <section className="panel auth">
          <div className="noprint">
            <form onSubmit={e => e.preventDefault()}>
              <input value={note.title} maxLength="120" placeholder="Title" onChange={e => change({ title: e.target.value })} />
              <select value={note.subject} onChange={e => change({ subject: e.target.value })}>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select>
              <input value={note.chapter} maxLength="120" placeholder="Chapter" onChange={e => change({ chapter: e.target.value })} />
            </form>
            {[['# ', 'Heading'], ['- ', '• List'], ['1. ', '1. List'], ['**', 'Bold']].map(([m, l]) => <button key={l} className="chip" onClick={() => format(m)}>{l}</button>)}
            <textarea ref={area} value={note.text} maxLength="20000" placeholder="Write here…" onChange={e => change({ text: e.target.value })} />
            <small>Saves automatically</small><br />
            <button className="chip" onClick={() => window.print()}>⬇️ Export PDF</button>
            <button className="chip" onClick={() => { if (!ask) return setAsk(true); save(notes.filter(n => n.id !== id)); setId(null); setAsk(false); }}>{ask ? 'Tap again to delete' : '🗑 Delete'}</button>
          </div>
          <div className="paper"><h2>{note.title || 'Untitled'}</h2><small>{note.subject} {note.chapter && '• ' + note.chapter}</small><Preview text={note.text} /></div>
        </section>
      )}
    </div>
  );
}
