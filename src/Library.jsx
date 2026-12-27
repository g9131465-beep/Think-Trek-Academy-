import React, { useState } from 'react';
import { MATERIALS, VIDEOS, CLASSES, subjectsFor } from './data.js';
import { Side, Art, ICON } from './Pages.jsx';
import { read, write } from './Account.jsx';
import Menu from './Menu.jsx';
import PdfViewer, { Cover } from './Pdf.jsx';

export default function Library() {
  const [cls, setCls] = useState(10);
  const [sub, setSub] = useState('English');
  const [view, setView] = useState(''); // '', Notes, PDF, Book
  const [chapter, setChapter] = useState('');
  const [file, setFile] = useState('');
  const [marks, setMarks] = useState(() => read('bookmarks', []));
  const [full, setFull] = useState(false);
  const here = MATERIALS.filter(m => (view === 'PDF' ? true : view ? m.type === view : m.cls === cls && m.subject === sub));
  const chapters = [...new Set([...here, ...(view ? [] : VIDEOS.filter(v => v.cls === cls && v.subject === sub))].map(x => x.chapter))];
  const active = chapter && chapters.includes(chapter) ? chapter : chapters[0];
  const docs = here.filter(m => m.chapter === active);
  const doc = docs.find(m => m.file === file) || docs[0];
  const mark = f => { const next = marks.includes(f) ? marks.filter(x => x !== f) : [...marks, f]; setMarks(next); write('bookmarks', next); };
  const pick = (c, s) => { setCls(c); setSub(subjectsFor(c).includes(s) ? s : 'English'); setView(''); setChapter(''); };

  return (
    <div className="vpage tpage">
      <Side active="notes-pdfs" />
      <div className="stack">
        <img className="banner" src="/images/notes-banner2.webp" alt="Notes and PDFs" />
        <div className="panel picks">
          <div><b>🎓 Select Class</b>{CLASSES.map(c => <button key={c} className={c === cls ? 'on' : ''} onClick={() => pick(c, sub)}>Class {c}</button>)}</div>
          <div><b>📖 Select Subject</b>{subjectsFor(cls).map(s => <button key={s} className={s === sub ? 'on' : ''} onClick={() => pick(cls, s)}><Art n={ICON[s]} />{s}</button>)}</div>
        </div>
        <div className="tgrid">
          <section className={'panel' + (full ? ' full' : '')}>
            <div className="thead"><h2>📖 {view ? 'All ' + view + 's' : `Class ${cls} – ${sub} Notes`}</h2><Menu full={full} setFull={setFull} /></div>
            {here.length > 0 && <div className="covers">{here.map(d => <button key={d.file} className={d.file === doc?.file ? 'on' : ''} onClick={() => { setChapter(d.chapter); setFile(d.file); }}><Cover url={d.file} /><small>{d.title}</small></button>)}</div>}
            <div className="split">
              <div>
                {!chapters.length && <p className="perk">No chapters yet.</p>}
                {chapters.map(c => <button key={c} className={'lesson' + (c === active ? ' on' : '')} onClick={() => setChapter(c)}>📁 {c}</button>)}
              </div>
              <div>
                {!doc ? <div className="empty">📄<p>PDF for this chapter will be added soon.</p></div> : <>
                  <PdfViewer url={doc.file} />
                  <b>{doc.title}</b><br />
                  {docs.length > 1 && docs.map(d => <button key={d.file} className="chip" onClick={() => setFile(d.file)}>{d.title}</button>)}
                  <button className="chip" onClick={() => setFull(!full)}>👁 {full ? 'Close' : 'View full page'}</button>
                  <a className="chip" href={doc.file} download>⬇️ Download PDF</a>
                  <button className="chip" onClick={() => mark(doc.file)}>{marks.includes(doc.file) ? '🔖 Saved' : '🔖 Save'}</button>
                </>}
              </div>
            </div>
          </section>
          <div className="stack">
            <section className="panel"><h2>⚡ Quick Access</h2><div className="quick">
              {[[11, 'All Notes', 'Notes', 'pink'], ['📕', 'All PDFs', 'PDF', 'blue'], [5, 'Books', 'Book', 'green']].map(([n, l, v, c]) => <button key={v} className={'card ' + c} onClick={() => { setView(v); setChapter(''); }}><Art n={n} />{l}</button>)}
              <a className="card yellow" href="#/digital-notebook"><Art n="notebook" />My Notebook</a>
            </div></section>
            <section className="panel"><h2>🏅 Featured PDFs</h2>
              {!MATERIALS.length && <p>PDFs will appear here.</p>}
              {MATERIALS.slice(0, 4).map(m => <a key={m.file} className="lesson" href={m.file} download>📕 {m.title} ⬇️</a>)}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
