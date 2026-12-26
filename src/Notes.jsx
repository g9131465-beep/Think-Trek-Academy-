import React, { useEffect, useRef, useState } from 'react';
import { useUser, read, write, ready } from './Account.jsx';
import { subjectsFor } from './data.js';
import { Side } from './Pages.jsx';
import Menu from './Menu.jsx';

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

const TOOLS = [['text', '🅣 Type'], ['pen', '✏️ Pen'], ['hl', '🖍 Highlight'], ['erase', '🧽 Erase'], ['rect', '⬜'], ['circle', '⭕'], ['view', '👁 View']];
const PAPER = ['ruled', 'grid', 'dotted', 'plain'];
const COLORS = ['#1e1b4b', '#2563eb', '#dc2626', '#16a34a', '#db2777'];

// shrink a photo so that it fits in the account storage
const shrink = file => new Promise((res, rej) => {
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 700 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = img.width * k; c.height = img.height * k;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src); res(c.toDataURL('image/jpeg', 0.6));
  };
  img.onerror = rej; img.src = URL.createObjectURL(file);
});

function Stroke({ s }) {
  const [a, b] = [s.p[0], s.p[s.p.length - 1]];
  const look = { stroke: s.c, strokeWidth: s.w, fill: 'none', opacity: s.o, strokeLinecap: 'round', strokeLinejoin: 'round' };
  if (s.t === 'rect') return <rect x={Math.min(a[0], b[0])} y={Math.min(a[1], b[1])} width={Math.abs(b[0] - a[0])} height={Math.abs(b[1] - a[1])} {...look} />;
  if (s.t === 'circle') return <ellipse cx={(a[0] + b[0]) / 2} cy={(a[1] + b[1]) / 2} rx={Math.abs(b[0] - a[0]) / 2} ry={Math.abs(b[1] - a[1]) / 2} {...look} />;
  return <polyline points={s.p.join(' ')} {...look} />;
}

function Sheet({ note, change, tool, color, area }) {
  const [live, setLive] = useState(null);
  const strokes = note.strokes || [];
  const drawing = !['text', 'view'].includes(tool);
  const point = e => { const r = e.currentTarget.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top].map(v => Math.round((v * 1000) / r.width)); };
  const erase = p => { const left = strokes.filter(s => !s.p.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 30)); if (left.length < strokes.length) change({ strokes: left }); };
  const down = e => {
    if (!drawing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === 'erase') return erase(point(e));
    setLive({ t: tool, c: tool === 'hl' ? '#fde047' : color, w: tool === 'hl' ? 24 : 4, o: tool === 'hl' ? 0.5 : 1, p: [point(e)] });
  };
  const move = e => {
    if (tool === 'erase' && e.buttons) return erase(point(e));
    if (live) setLive({ ...live, p: [...live.p, point(e)] });
  };
  const up = () => { if (live) change({ strokes: [...strokes, live] }); setLive(null); };
  const lines = note.text.split('\n').reduce((n, l) => n + 1 + Math.floor(l.length / 45), 0);
  return (
    <div className={'sheet ' + (note.paper || 'ruled')}>
      {tool === 'view' ? <><h2>{note.title}</h2><Preview text={note.text} /></>
        : <textarea ref={area} rows={Math.max(16, lines + 2)} value={note.text} maxLength="20000" placeholder="Write here…" onChange={e => change({ text: e.target.value })} />}
      {note.img && <img src={note.img} alt="Added to this note" />}
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMinYMin meet" className={drawing ? 'draw' : ''} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {strokes.map((s, i) => <Stroke key={i} s={s} />)}{live && <Stroke s={live} />}
      </svg>
    </div>
  );
}

export default function Notes() {
  const user = useUser();
  const [notes, setNotes] = useState(() => read('notes', []));
  const [id, setId] = useState(null);
  const [q, setQ] = useState('');
  const [sub, setSub] = useState('');
  const [tool, setTool] = useState('text');
  const [color, setColor] = useState(COLORS[0]);
  const [redo, setRedo] = useState([]);
  const [ask, setAsk] = useState(false);
  const [full, setFull] = useState(false);
  const area = useRef();
  useEffect(() => {
    const f = () => setNotes(read('notes', []));
    f(); addEventListener('loaded', f); return () => removeEventListener('loaded', f);
  }, []);

  const note = notes.find(n => n.id === id) || notes[0];
  const save = list => { setNotes(list); write('notes', list); };
  const change = patch => save(notes.map(n => (n.id === note.id ? { ...n, ...patch, at: Date.now() } : n)));
  const open = n => { setId(n); setRedo([]); setAsk(false); };
  const add = from => {
    const n = { title: '', subject: sub || 'English', chapter: '', text: '', paper: 'ruled', strokes: [], ...from, id: Date.now() };
    save([n, ...notes]); open(n.id); setTool('text');
  };
  const format = mark => {
    const t = note.text, a = area.current?.selectionStart ?? t.length, b = area.current?.selectionEnd ?? t.length;
    const start = t.lastIndexOf('\n', a - 1) + 1;
    change({ text: mark === '**' ? t.slice(0, a) + '**' + t.slice(a, b) + '**' + t.slice(b) : t.slice(0, start) + mark + t.slice(start) });
  };
  const undo = () => { const s = note.strokes || []; if (s.length) { setRedo([...redo, s[s.length - 1]]); change({ strokes: s.slice(0, -1) }); } };
  const again = () => { if (redo.length) { change({ strokes: [...(note.strokes || []), redo[redo.length - 1]] }); setRedo(redo.slice(0, -1)); } };
  const photo = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (notes.filter(n => n.img).length >= 10 && !note.img) return alert('Limit: 10 pages with a picture.');
    try { change({ img: await shrink(f) }); } catch { alert('This picture could not be opened.'); }
  };
  const share = () => navigator.share?.({ title: note.title || 'My note', text: note.text }).catch(() => {});

  let gate = null;
  if (user === undefined) gate = <p>Loading…</p>;
  else if (!user) gate = <><p className="perk">Login to write and save your private notes.</p><a className="btn purple" href="#/login">Login / Sign Up</a></>;
  else if (!ready()) gate = <p>Loading your notes… If this does not finish, check your internet and reload.</p>;
  const list = notes.filter(n => (!sub || n.subject === sub) && `${n.title} ${n.chapter} ${n.text}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="vpage tpage">
      <Side active="digital-notebook" />
      <div className="stack">
        <img className="banner" src="/images/notebook-banner.webp" alt="Digital Notebook: write, organise, revise" />
        {gate ? <section className="panel auth">{gate}</section> : (
          <div className={'nbgrid' + (full ? ' full' : '')}>
            <section className="panel noprint">
              <h2>📒 My Notebooks</h2>
              <button className="btn gold" onClick={() => add()}>+ New Note</button>
              <div className="filters">
                <input value={q} onChange={e => setQ(e.target.value)} placeholder="🔍 Search notes" />
                <select value={sub} onChange={e => setSub(e.target.value)}><option value="">All subjects ({notes.length})</option>{SUBJECTS.map(s => <option key={s} value={s}>{s} ({notes.filter(n => n.subject === s).length})</option>)}</select>
              </div>
              {list.map(n => <button key={n.id} className={'lesson' + (n.id === note.id ? ' on' : '')} onClick={() => open(n.id)}>📘 {n.title || 'Untitled'}<small>{n.subject}</small></button>)}
            </section>
            <section className="panel">
              <div className="thead noprint"><span>{note ? '✅ Saved' : ''}</span><Menu full={full} setFull={setFull} /></div>
              {!note ? <p className="perk">Tap “+ New Note” to start.</p> : <>
                <div className="noprint">
                  <div className="meta">
                    <input value={note.title} maxLength="120" placeholder="Title" onChange={e => change({ title: e.target.value })} />
                    <select value={note.subject} onChange={e => change({ subject: e.target.value })}>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select>
                    <input value={note.chapter} maxLength="120" placeholder="Chapter" onChange={e => change({ chapter: e.target.value })} />
                  </div>
                  <button className="chip" onClick={undo}>↶</button><button className="chip" onClick={again}>↷</button>
                  {TOOLS.map(([t, l]) => <button key={t} className={'chip' + (t === tool ? ' sel' : '')} onClick={() => setTool(t)}>{l}</button>)}
                  <label className="chip">🖼 Image<input type="file" accept="image/*" hidden onChange={photo} /></label>
                  {tool === 'text' && [['# ', 'Heading'], ['- ', '• List'], ['1. ', '1. List'], ['**', 'Bold']].map(([m, l]) => <button key={l} className="chip" onClick={() => format(m)}>{l}</button>)}
                  {['pen', 'rect', 'circle'].includes(tool) && COLORS.map(c => <button key={c} aria-label="Ink colour" className={'dot' + (c === color ? ' sel' : '')} style={{ background: c }} onClick={() => setColor(c)} />)}
                </div>
                <Sheet note={note} change={p => { if (p.strokes && p.strokes.length > (note.strokes || []).length) setRedo([]); change(p); }} tool={tool} color={color} area={area} />
              </>}
            </section>
            {note && (
              <div className="stack noprint tools">
                <section className="panel"><h2>⚙️ Page Tools</h2><div className="quick">
                  <button className="card blue" onClick={() => add({ subject: note.subject })}>➕ Add Page</button>
                  <button className="card orange" onClick={() => add({ ...note, title: note.title + ' (copy)' })}>📑 Duplicate</button>
                  {note.img && <button className="card green" onClick={() => change({ img: '' })}>🖼 Remove image</button>}
                  <button className="card pink" onClick={() => { if (!ask) return setAsk(true); save(notes.filter(n => n.id !== note.id)); open(null); }}>{ask ? 'Tap again' : '🗑 Delete'}</button>
                </div></section>
                <section className="panel"><h2>📚 Templates</h2><div className="quick">{PAPER.map(p => <button key={p} className={'card violet' + ((note.paper || 'ruled') === p ? ' chosen' : '')} onClick={() => change({ paper: p })}>{p}</button>)}</div></section>
                <section className="panel"><h2>⚡ Quick Actions</h2><div className="quick">
                  <button className="card blue" onClick={share}>📤 Share text</button>
                  <button className="card green" onClick={() => window.print()}>⬇️ PDF / Print</button>
                </div></section>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
