import React, { useState } from 'react';
import { read, write } from './Account.jsx';
import { Side, Art, ICON } from './Pages.jsx';
import { VIDEOS, MATERIALS, CLASSES, subjectsFor } from './data.js';
import { QUESTIONS } from './quiz-data.js';

const C = ['green', 'violet', 'yellow', 'blue', 'pink', 'orange'];
// picks a picture from the chapter name, otherwise by its position
const WORDS = [/रासायन|chemical|अम्ल|acid/i, /atom|परमाणु|carbon|कार्बन|धातु|metal/i, /electric|विद्युत|magnet|चुंबक/i, /light|प्रकाश|eye|नेत्र/i, /life|जीव|heredity|आनुवंशिक/i, /control|नियंत्रण|environment|पर्यावरण/i];
const iconFor = (name, i) => { const n = WORDS.findIndex(w => w.test(name)); return n < 0 ? i % 6 : n; };

function Map({ title, items }) {
  return <div className="map"><b>{title}</b><ul>{items.map((c, i) => <li key={i}><span>{c}</span></li>)}</ul></div>;
}

export default function MindMap() {
  const [tab, setTab] = useState('maps');
  const [cls, setCls] = useState(10);
  const [sub, setSub] = useState('Science');
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState('');
  const [mine, setMine] = useState(() => read('mymaps', []));
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const save = list => { setMine(list); write('mymaps', list); };
  const chapters = [...new Set([...VIDEOS, ...QUESTIONS, ...MATERIALS].filter(x => x.cls === cls && x.subject === sub).map(x => x.chapter))];
  const cards = open?.kind === 'cards' ? open.items.map(l => l.split('=')).map(([q, ...a]) => ({ q, a: a.join('=') || '—' }))
    : QUESTIONS.filter(q => q.cls === cls && q.subject === sub && (!open || q.chapter === open.title)).map(q => ({ q: q.q, a: `${q.options[q.answer]} — ${q.why}` }));
  const card = cards[i % (cards.length || 1)];
  const show = (next, t) => { setOpen(next); setTab(t); setI(0); setFlip(false); };
  const create = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const item = { id: Date.now(), kind: form, title: f.title, items: f.lines.split('\n').map(s => s.trim()).filter(Boolean) };
    save([item, ...mine]); setForm(''); show(item, form);
  };

  return (
    <div className="vpage tpage">
      <Side active="mind-maps-flashcards" />
      <div className="stack">
        <img className="banner" src="/images/mindmap-banner.webp" alt="Mind Map and Flashcards" />
        <div className="ptabs">{[['maps', '🕸️ Mind Maps'], ['cards', '🃏 Flashcards']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => show(null, k)}>{l}</button>)}</div>
        <div className="mgrid">
          <section className="panel pick">
            <h2>🎓 Select Class</h2>
            <div className="quick">{CLASSES.map(c => <button key={c} className={'chip' + (c === cls ? ' sel' : '')} onClick={() => { setCls(c); setSub('Maths'); setOpen(null); }}>Class {c}</button>)}</div>
            <h2>📖 Select Subject</h2>
            {subjectsFor(cls).map((s, n) => <button key={s} className={'sbtn ' + C[n % 6] + (s === sub ? ' on' : '')} onClick={() => { setSub(s); show(null, tab); }}><Art n={ICON[s]} />{s}</button>)}
          </section>
          <section className="panel">
            <h2>{open ? open.title : `${tab === 'maps' ? 'Mind Maps' : 'Flashcards'} – Class ${cls} ${sub}`}</h2>
            {open && <button className="chip" onClick={() => show(null, tab)}>← Back</button>}
            {tab === 'maps' && open && <Map title={open.title} items={open.items} />}
            {tab === 'maps' && !open && (chapters.length ? <div className="chapters">{chapters.map((c, n) => (
              <div key={c} className={'chcard ' + C[n % 6]}>
                <i style={{ backgroundPositionX: iconFor(c, n) * 20 + '%' }} />
                <div><b>{c}</b>
                  <button className="tag purple" onClick={() => show({ title: c, items: [...VIDEOS.filter(v => v.cls === cls && v.subject === sub && v.chapter === c).map(v => '▶ ' + v.title), ...QUESTIONS.filter(q => q.cls === cls && q.subject === sub && q.chapter === c).map(q => q.options[q.answer])] }, 'maps')}>Mind Map</button>
                  <a className="tag red" href={`#/notes-${cls}-${sub.toLowerCase().replace(/ /g, '-')}`}>PDF</a>
                  <button className="tag dark" aria-label="Flashcards" onClick={() => show({ title: c }, 'cards')}>›</button>
                </div>
              </div>))}</div> : <p className="perk">Chapters will be added soon.</p>)}
            {tab === 'cards' && (card ? <>
              <button className={'flash' + (flip ? ' back' : '')} onClick={() => setFlip(!flip)}>{flip ? card.a : card.q}<small>Tap to flip • {(i % cards.length) + 1}/{cards.length}</small></button>
              <button className="chip" onClick={() => { setI((i + cards.length - 1) % cards.length); setFlip(false); }}>← Previous</button>
              <button className="chip" onClick={() => { setI((i + 1) % cards.length); setFlip(false); }}>Next →</button>
            </> : <p className="perk">No flashcards yet. Create your own.</p>)}
          </section>
          <div className="stack side2">
            <section className="panel"><h2>⚡ Quick Actions</h2><div className="quick"><button className="card blue" onClick={() => setForm('maps')}>+ Create Mind Map</button><button className="card pink" onClick={() => setForm('cards')}>+ Create Flashcards</button></div>
              {form && <form className="auth" onSubmit={create}><input name="title" placeholder="Title" required maxLength="80" /><textarea name="lines" rows="5" required maxLength="3000" placeholder={form === 'maps' ? 'One branch on each line' : 'One card on each line: question = answer'} /><button className="btn purple">Save</button><button type="button" className="chip" onClick={() => setForm('')}>Cancel</button></form>}
            </section>
            <section className="panel"><h2>🔖 My Saved</h2>{!mine.length && <p>Nothing saved yet.</p>}
              {mine.map(m => <div className="task violet" key={m.id}><span onClick={() => show(m, m.kind)}><b>{m.kind === 'maps' ? '🕸️' : '🃏'} {m.title}</b></span><button aria-label="Open" onClick={() => show(m, m.kind)}>›</button><button aria-label="Delete" onClick={() => { save(mine.filter(x => x.id !== m.id)); setOpen(null); }}>🗑</button></div>)}
            </section>
            <section className="panel smart"><h2>🎯 Smart Revision</h2>{['Key definitions', 'Formulas & diagrams', 'Important questions'].map(x => <button className="lesson" key={x} onClick={() => show(null, 'cards')}>✅ {x}</button>)}</section>
          </div>
        </div>
      </div>
    </div>
  );
}
