import React, { useEffect, useRef, useState } from 'react';
import { VIDEOS, MATERIALS, CLASSES, ALL_SUBJECTS, subjectsFor } from './data.js';
import { WHY } from './why.js';

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const ytId = u => (u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/) || [])[1];

function useStore(key, start) {
  const [v, set] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? start; } catch { return start; } });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} }, [key, v]);
  return [v, set];
}
const toggle = (list, x) => (list.includes(x) ? list.filter(i => i !== x) : [...list, x]);
const match = (x, f) => (!f.cls || x.cls === +f.cls) && (!f.sub || x.subject === f.sub) &&
  `${x.title} ${x.chapter} ${x.subject}`.toLowerCase().includes(f.q.toLowerCase());

const Box = ({ title, children }) => <section className="panel"><h2>{title}</h2>{children}</section>;

function Filters({ f, set }) {
  const change = k => e => set({ ...f, [k]: e.target.value });
  return (
    <div className="filters">
      <select value={f.cls} onChange={change('cls')}><option value="">All classes</option>{CLASSES.map(c => <option key={c} value={c}>Class {c}</option>)}</select>
      <select value={f.sub} onChange={change('sub')}><option value="">All subjects</option>{ALL_SUBJECTS.map(s => <option key={s}>{s}</option>)}</select>
      <input value={f.q} onChange={change('q')} placeholder="🔍 Search chapter or title" />
    </div>
  );
}

function Player({ id, videoKey }) {
  const box = useRef();
  useEffect(() => {
    let player, timer, dead = false;
    const make = () => {
      if (dead) return;
      const el = document.createElement('div');
      box.current.replaceChildren(el);
      let start = 0;
      try { start = +localStorage.getItem('pos:' + videoKey) || 0; } catch {}
      player = new window.YT.Player(el, { videoId: id, width: '100%', height: '100%', playerVars: { start: Math.floor(start), rel: 0 } });
      timer = setInterval(() => {
        const t = player.getCurrentTime?.();
        if (t > 0) try { localStorage.setItem('pos:' + videoKey, t); } catch {}
      }, 5000);
    };
    if (window.YT?.Player) make();
    else {
      window.onYouTubeIframeAPIReady = make;
      if (!document.getElementById('yt-api')) {
        const s = document.createElement('script');
        s.id = 'yt-api'; s.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(s);
      }
    }
    return () => { dead = true; clearInterval(timer); player?.destroy?.(); };
  }, [id, videoKey]);
  return <div className="player" ref={box} />;
}

function Videos({ init }) {
  const [f, setF] = useState(init);
  const [done, setDone] = useStore('done', []);
  const [fav, setFav] = useStore('favVideos', []);
  const [last, setLast] = useStore('lastVideo', '');
  const [onlyFav, setOnlyFav] = useState(false);
  const all = VIDEOS.filter(v => ytId(v.url));
  const list = all.filter(v => match(v, f) && (!onlyFav || fav.includes(v.url)));
  const cur = list.find(v => v.url === last) || list[0];
  const count = list.filter(v => done.includes(v.url)).length;
  const notes = cur ? MATERIALS.filter(m => m.cls === cur.cls && m.subject === cur.subject && m.chapter === cur.chapter) : [];
  return (
    <Box title="▶️ Video Lectures">
      <Filters f={f} set={setF} />
      <button className="chip" onClick={() => setOnlyFav(!onlyFav)}>{onlyFav ? 'Show all' : '❤️ Favourites'}</button>
      {!cur ? <p className="perk">{all.length ? 'No video matches these filters.' : 'Lectures will be added soon.'}</p> : (
        <div className="watch">
          <div>
            <Player id={ytId(cur.url)} videoKey={cur.url} />
            <h3>{cur.title}</h3>
            <p>Class {cur.cls} • {cur.subject} • {cur.chapter}</p>
            <button className="chip" onClick={() => setDone(toggle(done, cur.url))}>{done.includes(cur.url) ? '✅ Completed' : 'Mark as completed'}</button>
            <button className="chip" onClick={() => setFav(toggle(fav, cur.url))}>{fav.includes(cur.url) ? '❤️ Saved' : '🤍 Save'}</button>
            {notes.map(m => <a key={m.file} className="chip" href={m.file} target="_blank" rel="noreferrer">📄 {m.title}</a>)}
          </div>
          <div>
            <b>Progress: {count}/{list.length}</b>
            <progress value={count} max={list.length} />
            {list.map(v => <button key={v.url} className={'lesson' + (v === cur ? ' on' : '')} onClick={() => setLast(v.url)}>{done.includes(v.url) ? '✅' : '▶️'} {v.title}<small>{v.chapter}</small></button>)}
          </div>
        </div>
      )}
    </Box>
  );
}

function Library({ init, type, title }) {
  const [f, setF] = useState(init);
  const [marks, setMarks] = useStore('bookmarks', []);
  const [only, setOnly] = useState(false);
  const [open, setOpen] = useState('');
  const list = MATERIALS.filter(m => (!type || m.type === type) && match(m, f) && (!only || marks.includes(m.file)));
  return (
    <Box title={title}>
      <Filters f={f} set={setF} />
      <button className="chip" onClick={() => setOnly(!only)}>{only ? 'Show all' : '🔖 Bookmarks'}</button>
      {!list.length && <p className="perk">No PDF here yet.</p>}
      {list.map(m => (
        <div className="perk" key={m.file}>
          <b>{m.title}</b><p>Class {m.cls} • {m.subject} • {m.chapter}</p>
          <button className="chip" onClick={() => setOpen(open === m.file ? '' : m.file)}>👁 Preview</button>
          <a className="chip" href={m.file} download>⬇️ Download</a>
          <button className="chip" onClick={() => setMarks(toggle(marks, m.file))}>{marks.includes(m.file) ? '🔖 Saved' : 'Bookmark'}</button>
          {open === m.file && <><p><a href={m.file} target="_blank" rel="noreferrer">Preview not showing? Open in new tab</a></p><iframe className="pdf" src={m.file} title={m.title} /></>}
        </div>
      ))}
    </Box>
  );
}

const Tiles = ({ items }) => <div className="grid four">{items.map(([label, href, c]) => <a key={label} className={'card ' + c} href={href}><b>{label}</b><u>›</u></a>)}</div>;
const COLORS = ['violet', 'blue', 'green', 'yellow', 'pink', 'orange', 'cyan'];

export default function Page({ path }) {
  const [route, query = ''] = path.split('?');
  const none = { cls: '', sub: '', q: '' };
  if (route === 'courses') return <Box title="🎓 Courses"><Tiles items={CLASSES.map((c, i) => ['Class ' + c, '#/class-' + c, COLORS[i]])} /></Box>;
  if (route === 'subjects') return <Box title="📚 Subjects"><Tiles items={ALL_SUBJECTS.map((s, i) => [s, '#/' + slug(s), COLORS[i % 7]])} /></Box>;
  if (route === 'video-lectures') return <Videos key={path} init={none} />;
  if (route === 'study-materials') return <Library key={path} init={none} title="📄 Study Materials" />;
  if (route === 'notes-pdfs') return <Library key={path} init={none} type="Notes" title="📝 Notes & PDFs" />;
  if (route === 'books-pdfs') return <Library key={path} init={none} type="Book" title="📚 Books & PDFs" />;
  if (route === 'search') {
    const init = { ...none, q: decodeURIComponent(query) };
    return <div key={path} className="stack"><Videos init={init} /><Library init={init} title="📄 Study Materials" /></div>;
  }
  const nt = route.match(/^notes-(9|10|11|12)-(.+)$/);
  const ns = nt && ALL_SUBJECTS.find(s => slug(s) === nt[2]);
  if (ns) return <Library key={path} init={{ ...none, cls: nt[1], sub: ns }} type="Notes" title={`📄 Class ${nt[1]} ${ns} notes`} />;
  const why = WHY.find(w => 'why-' + w.id === route);
  if (why) return <Box title={'⭐ ' + why.title}><p className="perk why-text">{why.text || 'Content will be added soon.'}</p><a className="chip" href="#/">← Back to Home</a></Box>;
  const cls = route.match(/^class-(9|10|11|12)$/);
  if (cls) return <Box title={`🎓 Class ${cls[1]} – choose a subject`}><Tiles items={subjectsFor(+cls[1]).map((s, i) => [s, `#/class-${cls[1]}-${slug(s)}`, COLORS[i % 7]])} /></Box>;
  const cs = route.match(/^class-(9|10|11|12)-(.+)$/);
  const sub = ALL_SUBJECTS.find(s => slug(s) === (cs ? cs[2] : route));
  if (sub) {
    const init = { ...none, cls: cs ? cs[1] : '', sub };
    return <div key={path} className="stack"><Videos init={init} /><Library init={init} title={`📄 ${sub} materials`} /></div>;
  }
  return null;
}
