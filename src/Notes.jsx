import React, { useEffect, useRef, useState } from 'react';
import { useUser, read, write, ready } from './Account.jsx';
import { subjectsFor } from './data.js';
import { Side } from './Pages.jsx';
import Menu from './Menu.jsx';
import ImageEditor from './ImageEditor.jsx';
import { TEMPLATES } from './content.js';

const SUBJECTS = [...new Set([...subjectsFor(10), ...subjectsFor(12)])];

// **bold**, "# heading", "- list", "1. list"
const bold = t => t.split('**').map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : p));
export function Preview({ text }) {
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

const TOOLS = [['text', '🅣 Type'], ['pen', '✏️ Pen'], ['hl', '🖍 Highlight'], ['erase', '🧽 Erase'], ['shapes', '🔷 Shapes'], ['label', '🔤 Add text'], ['select', '👆 Select'], ['scroll', '✋ Scroll'], ['view', '👁 View']];
const PAPER = ['ruled', 'grid', 'dotted', 'plain'];
const COLORS = ['#000000', '#1e1b4b', '#2563eb', '#06b6d4', '#16a34a', '#84cc16', '#eab308', '#f97316', '#dc2626', '#db2777', '#9333ea', '#78350f'];
const MARKERS = ['#fde047', '#86efac', '#7dd3fc', '#f9a8d4', '#fdba74', '#c4b5fd'];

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

const SHAPES = [['line', '╱ Line'], ['arrow', '➜ Arrow'], ['rect', '▭ Rectangle'], ['circle', '◯ Circle'], ['triangle', '△ Triangle'], ['diamond', '◇ Diamond'], ['star', '☆ Star']];
const imagesOf = n => n.imgs || (n.img ? [{ id: 1, src: n.img, x: 40, y: 120, w: 500, r: 0.75 }] : []);

function Stroke({ s }) {
  const [a, b] = [s.p[0], s.p[s.p.length - 1]];
  const look = { stroke: s.c, strokeWidth: s.w, fill: 'none', opacity: s.o, strokeLinecap: 'round', strokeLinejoin: 'round' };
  const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]), cx = x + w / 2, cy = y + h / 2;
  const poly = p => <polygon points={p.join(' ')} {...look} />;
  if (s.t === 'rect') return <rect x={x} y={y} width={w} height={h} {...look} />;
  if (s.t === 'circle') return <ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} {...look} />;
  if (s.t === 'line') return <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} {...look} />;
  if (s.t === 'arrow') {
    const t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const tip = d => [b[0] - 26 * Math.cos(t + d), b[1] - 26 * Math.sin(t + d)];
    return <path d={`M${a}L${b}M${tip(0.5)}L${b}L${tip(-0.5)}`} {...look} />;
  }
  if (s.t === 'triangle') return poly([[cx, y], [x + w, y + h], [x, y + h]]);
  if (s.t === 'diamond') return poly([[cx, y], [x + w, cy], [cx, y + h], [x, cy]]);
  if (s.t === 'star') return poly(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.4 : 1, q = (i * Math.PI) / 5 - Math.PI / 2; return [cx + (r * w * Math.cos(q)) / 2, cy + (r * h * Math.sin(q)) / 2]; }));
  return <polyline points={s.p.join(' ')} {...look} />;
}

const box = s => { const x = s.p.map(q => q[0]), y = s.p.map(q => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };

function Sheet({ note, change, tool, color, marker, area, sel, setSel, label }) {
  const svg = useRef();
  const [wide, setWide] = useState(1000);
  useEffect(() => { const o = new ResizeObserver(([e]) => setWide(e.contentRect.width || 1000)); o.observe(svg.current); return () => o.disconnect(); }, []);
  const [live, setLive] = useState(null);
  const drag = useRef(null);
  const strokes = note.strokes || [], imgs = imagesOf(note), texts = note.labels || [];
  const active = !['text', 'view', 'scroll'].includes(tool);
  const point = e => { const r = e.currentTarget.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top].map(v => Math.round((v * 1000) / r.width)); };
  const erase = p => { const left = strokes.filter(s => !s.p.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 30)); if (left.length < strokes.length) change({ strokes: left }); };
  const down = e => {
    if (!active) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    if (tool === 'label') { if (label.trim()) change({ labels: [...texts, { id: Date.now(), text: label.trim(), c: color, x: p[0], y: p[1] }] }); return; }
    if (tool === 'select') {
      const hit = [...texts].reverse().find(t => p[0] > t.x - 10 && p[0] < t.x + t.text.length * 18 + 10 && Math.abs(p[1] - t.y + 10) < 30)
        || [...strokes].reverse().find(s => { const [a, b, c, d] = box(s); return p[0] > a - 20 && p[0] < c + 20 && p[1] > b - 20 && p[1] < d + 20; })
        || [...imgs].reverse().find(i => p[0] > i.x && p[0] < i.x + i.w && p[1] > i.y && p[1] < i.y + i.w * i.r);
      setSel(hit ? hit.id : null);
      if (hit?.p) { drag.current = { id: hit.id, last: p }; return; }
      drag.current = hit ? { id: hit.id, dx: p[0] - hit.x, dy: p[1] - hit.y } : null;
      return;
    }
    if (tool === 'erase') return erase(p);
    setLive({ t: tool, id: Date.now(), c: tool === 'hl' ? marker : color, w: tool === 'hl' ? 24 : 4, o: tool === 'hl' ? 0.5 : 1, p: [p] });
  };
  const move = e => {
    const p = point(e), d = drag.current;
    if (d?.last) { const dx = p[0] - d.last[0], dy = p[1] - d.last[1]; d.last = p; return change({ strokes: strokes.map(s => (s.id === d.id ? { ...s, p: s.p.map(q => [q[0] + dx, q[1] + dy]) } : s)) }); }
    if (d) { const at = o => (o.id === d.id ? { ...o, x: p[0] - d.dx, y: p[1] - d.dy } : o); return change({ imgs: imgs.map(at), img: '', labels: texts.map(at) }); }
    if (tool === 'erase' && e.buttons) return erase(p);
    if (live) setLive({ ...live, p: [...live.p, p] });
  };
  const up = () => { if (live) change({ strokes: [...strokes, live] }); setLive(null); drag.current = null; };
  const lines = note.text.split('\n').reduce((n, l) => n + 1 + Math.floor(l.length / 45), 0);
  const bottom = Math.max(note.h || 1414, ...imgs.map(i => i.y + i.w * i.r), ...strokes.map(s => box(s)[3]));
  return (
    <div className={'sheet ' + (note.paper || 'ruled')} style={{ minHeight: ((bottom + 40) * wide) / 1000, ...(TEMPLATES.find(t => 't' + t.id === note.paper) && { backgroundImage: `url(${TEMPLATES.find(t => 't' + t.id === note.paper).image})`, backgroundSize: '100% auto' }) }}>
      {tool === 'view' ? <><h2>{note.title}</h2><Preview text={note.text} /></>
        : <textarea ref={area} rows={Math.max(16, lines + 2)} value={note.text} maxLength="20000" placeholder="Write here…" onChange={e => change({ text: e.target.value })} />}
      <svg ref={svg} className={active ? 'draw' : ''} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <g transform={`scale(${wide / 1000})`}>
        {imgs.map(i => <g key={i.id} transform={`rotate(${i.rot || 0} ${i.x + i.w / 2} ${i.y + (i.w * i.r) / 2})`}>
          <image href={i.src} x={i.x} y={i.y} width={i.w} height={i.w * i.r} preserveAspectRatio="none" style={{ filter: `brightness(${i.b || 100}%) contrast(${i.k || 100}%)` }} />
          {sel === i.id && tool === 'select' && <rect x={i.x} y={i.y} width={i.w} height={i.w * i.r} fill="none" stroke="#7c3aed" strokeWidth="6" strokeDasharray="14 8" />}
        </g>)}
        {strokes.map((s, i) => <Stroke key={i} s={s} />)}{live && <Stroke s={live} />}
        {texts.map(t => <text key={t.id} x={t.x} y={t.y} fill={t.c} fontSize="32" fontWeight="700" stroke={sel === t.id ? '#fde047' : '#fff'} strokeWidth="5" paintOrder="stroke">{t.text}</text>)}
        {tool === 'select' && strokes.filter(x => x.id && x.id === sel).map(x => { const [l, t, r, m] = box(x); return <rect key="s" x={l - 8} y={t - 8} width={r - l + 16} height={m - t + 16} fill="none" stroke="#7c3aed" strokeWidth="4" strokeDasharray="12 8" />; })}
        </g>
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
  const [sel, setSel] = useState(null);
  const [label, setLabel] = useState('');
  const [edit, setEdit] = useState(false);
  const [marker, setMarker] = useState(MARKERS[0]);
  const [more, setMore] = useState(false);
  const roll = useRef();
  useEffect(() => {
    const f = () => setNotes(read('notes', []));
    f(); addEventListener('loaded', f); return () => removeEventListener('loaded', f);
  }, []);

  const note = notes.find(n => n.id === id) || notes[0];
  const save = list => { try { write('notes', list); setNotes(list); } catch { alert('Storage is full. Remove some pictures.'); } };
  const change = patch => save(notes.map(n => (n.id === note.id ? { ...n, ...patch, at: Date.now() } : n)));
  const open = n => { setId(n); setRedo([]); setAsk(false); setSel(null); };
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
  const pics = note ? imagesOf(note) : [];
  const pic = pics.find(i => i.id === sel);
  const word = note?.labels?.find(t => t.id === sel);
  const shape = note?.strokes?.find(s => s.id && s.id === sel);
  const setShape = fn => change({ strokes: note.strokes.map(s => (s.id === sel ? fn(s) : s)) });
  const resize = (kx, ky) => setShape(s => { const [a, b] = box(s); return { ...s, p: s.p.map(q => [a + (q[0] - a) * kx, b + (q[1] - b) * ky]) }; });
  const setPic = patch => change({ img: '', imgs: pics.map(i => (i.id === sel ? { ...i, ...patch } : i)) });
  const photo = async e => {
    const files = [...e.target.files]; e.target.value = '';
    const added = [];
    for (const f of files) {
      if (notes.reduce((n, x) => n + imagesOf(x).length, 0) + added.length >= 30) { alert('Limit: 30 pictures in all.'); break; }
      try {
        const src = await shrink(f);
        const size = await new Promise(res => { const m = new Image(); m.onload = () => res(m.height / m.width); m.src = src; });
        const n = pics.length + added.length;
        added.push({ id: Date.now() + added.length, src, r: size, w: 420, x: 40 + (n % 2) * 460, y: 120 + Math.floor(n / 2) * 360 });
      } catch { alert('This picture could not be opened.'); }
    }
    if (added.length) { change({ img: '', imgs: [...pics, ...added] }); setTool('select'); setSel(added[added.length - 1].id); }
  };
  const share = () => navigator.share?.({ title: note.title || 'My note', text: note.text }).catch(() => {});

  let gate = null;
  if (user === undefined) gate = <p>Loading…</p>;
  else if (!user) gate = <><p className="perk">Login to write and save your private notes.</p><a className="btn purple" href="#/login">Login / Sign Up</a></>;
  else if (!ready()) gate = <p>Loading your notes… If this does not finish, check your internet and reload.</p>;
  const list = notes.filter(n => (!sub || n.subject === sub) && `${n.title} ${n.chapter} ${n.text}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="vpage tpage">
      <div className="leftcol noprint">
        <Side active="digital-notebook" />
        {!gate && note && (
              <div className="stack noprint tools">
                <section className="panel"><h2>⚙️ Page Tools</h2><div className="quick">
                  <button className="card blue" onClick={() => add({ subject: note.subject })}>➕ Add Page</button>
                  <button className="card orange" onClick={() => add({ ...note, title: note.title + ' (copy)' })}>📑 Duplicate</button>
                  <button className="card pink" onClick={() => { if (!ask) return setAsk(true); save(notes.filter(n => n.id !== note.id)); open(null); }}>{ask ? 'Tap again' : '🗑 Delete'}</button>
                </div></section>
                <section className="panel"><h2>📚 Templates</h2><div className="quick">{PAPER.map(p => <button key={p} className={'card violet' + ((note.paper || 'ruled') === p ? ' chosen' : '')} onClick={() => change({ paper: p })}>{p}</button>)}
                  {more && TEMPLATES.map(t => <button key={t.id} className={'card violet' + (note.paper === 't' + t.id ? ' chosen' : '')} onClick={() => change({ paper: 't' + t.id })}><img src={t.image} alt="" width="50" />{t.name}</button>)}
                  <button className="card pink" onClick={() => setMore(!more)}>{more ? 'Less' : '➕ More'}</button></div>{more && !TEMPLATES.length && <small>More templates will be added soon.</small>}</section>
                <section className="panel"><h2>⚡ Quick Actions</h2><div className="quick">
                  <button className="card blue" onClick={share}>📤 Share text</button>
                  <button className="card green" onClick={() => window.print()}>⬇️ PDF / Print</button>
                </div></section>
              </div>
            )}
      </div>
      <div className="stack">
        <img className="banner" src="/images/notebook-banner2.webp" alt="Digital Notebook: write, organise, revise" />
        {gate ? <section className="panel auth">{gate}</section> : (
          <div className={'nbgrid' + (full ? ' full' : '')}>
            <div className="stack noprint">
            <section className="panel">
              <h2>📒 My Notebooks</h2>
              <button className="btn gold" onClick={() => add()}>+ New Note</button>
              <div className="filters">
                <input value={q} onChange={e => setQ(e.target.value)} placeholder="🔍 Search notes" />
                <select value={sub} onChange={e => setSub(e.target.value)}><option value="">All subjects ({notes.length})</option>{SUBJECTS.map(s => <option key={s} value={s}>{s} ({notes.filter(n => n.subject === s).length})</option>)}</select>
              </div>
              {list.map(n => <button key={n.id} className={'lesson' + (n.id === note.id ? ' on' : '')} onClick={() => open(n.id)}>📘 {n.title || 'Untitled'}<small>{n.subject}</small></button>)}
            </section>
            
            </div>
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
                  {TOOLS.map(([t, l]) => <button key={t} className={'chip' + (t === tool || (t === 'shapes' && SHAPES.some(x => x[0] === tool)) ? ' sel' : '')} onClick={() => setTool(t)}>{l}</button>)}
                  <label className="chip">🖼 Image<input type="file" accept="image/*" multiple hidden onChange={photo} /></label>
                  {tool === 'text' && [['# ', 'Heading'], ['- ', '• List'], ['1. ', '1. List'], ['**', 'Bold']].map(([m, l]) => <button key={l} className="chip" onClick={() => format(m)}>{l}</button>)}
                  {(tool === 'shapes' || SHAPES.some(x => x[0] === tool)) && <div>{SHAPES.map(([t, l]) => <button key={t} className={'chip' + (t === tool ? ' sel' : '')} onClick={() => setTool(t)}>{l}</button>)}</div>}
                  {tool === 'label' && <div className="filters"><input value={label} maxLength="60" onChange={e => setLabel(e.target.value)} placeholder="Type text, then tap on the page or picture" /></div>}
                  {tool === 'select' && shape && <div>
                    {[['↔ Wider', 1.15, 1], ['↔ Narrower', 0.87, 1], ['↕ Taller', 1, 1.15], ['↕ Shorter', 1, 0.87]].map(([l, x, y]) => <button key={l} className="chip" onClick={() => resize(x, y)}>{l}</button>)}
                    {COLORS.map(c => <button key={c} aria-label="Shape colour" className="dot" style={{ background: c }} onClick={() => setShape(s => ({ ...s, c }))} />)}
                    <button className="chip" onClick={() => { change({ strokes: note.strokes.filter(s => s.id !== sel) }); setSel(null); }}>🗑 Delete shape</button>
                  </div>}
                  {tool === 'hl' && MARKERS.map(c => <button key={c} aria-label="Highlighter colour" className={'dot' + (c === marker ? ' sel' : '')} style={{ background: c }} onClick={() => setMarker(c)} />)}
                  <div><button className="chip" onClick={() => roll.current.scrollBy({ top: -250, behavior: 'smooth' })}>▲ Up</button><button className="chip" onClick={() => roll.current.scrollBy({ top: 250, behavior: 'smooth' })}>▼ Down</button><button className="chip" onClick={() => roll.current.scrollBy({ left: -250, behavior: 'smooth' })}>◀ Left</button><button className="chip" onClick={() => roll.current.scrollBy({ left: 250, behavior: 'smooth' })}>▶ Right</button><button className="chip" onClick={() => change({ h: (note.h || 1414) + 500 })}>➕ Longer page</button></div>
                  {tool === 'select' && !pic && !word && !shape && <p>Tap a picture or added text to select it. Drag to move.</p>}
                  {tool === 'select' && pic && <div className="adjust">
                    {[['Size', 'w', 100, 900, 420], ['Brightness', 'b', 40, 180, 100], ['Contrast', 'k', 40, 180, 100]].map(([l, k, lo, hi, d]) => <label key={k}>{l}<input type="range" min={lo} max={hi} value={pic[k] || d} onChange={e => setPic({ [k]: +e.target.value })} /></label>)}
                    <button className="chip" onClick={() => setPic({ rot: ((pic.rot || 0) + 90) % 360 })}>⟳ Rotate</button>
                    <button className="chip" onClick={() => setEdit(true)}>✂️ Crop / Erase</button>
                    <button className="chip" onClick={() => { change({ img: '', imgs: pics.filter(i => i.id !== sel) }); setSel(null); }}>🗑 Remove picture</button>
                  </div>}
                  {tool === 'select' && word && <button className="chip" onClick={() => { change({ labels: note.labels.filter(t => t.id !== sel) }); setSel(null); }}>🗑 Remove text</button>}
                  {edit && pic && <ImageEditor src={pic.src} cancel={() => setEdit(false)} done={(src, r) => { setPic({ src, r }); setEdit(false); }} />}
                  {['pen', 'label', 'shapes', ...SHAPES.map(x => x[0])].includes(tool) && COLORS.map(c => <button key={c} aria-label="Ink colour" className={'dot' + (c === color ? ' sel' : '')} style={{ background: c }} onClick={() => setColor(c)} />)}
                </div>
                <div className="roll" ref={roll}><Sheet marker={marker} note={note} change={p => { if (p.strokes && p.strokes.length > (note.strokes || []).length) setRedo([]); change(p); }} tool={tool === 'shapes' ? 'rect' : tool} color={color} area={area} sel={sel} setSel={setSel} label={label} /></div>
              </>}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
