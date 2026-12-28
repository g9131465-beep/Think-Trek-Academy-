import React, { useEffect, useRef, useState } from 'react';
import { VIDEOS, MATERIALS, CLASSES, ALL_SUBJECTS, subjectsFor } from './data.js';
import { WHY } from './why.js';
import Account from './Account.jsx';
import Quiz from './Quiz.jsx';
import Notes from './Notes.jsx';
import NotesPdfs from './Library.jsx';
import Rooms from './Rooms.jsx';
import Admin from './Admin.jsx';
import Teacher from './Teacher.jsx';
import MyProfile from './MyProfile.jsx';
import PdfViewer, { Cover } from './Pdf.jsx';
import { INFO } from './Info.jsx';
import Planner from './Planner.jsx';
import MindMap from './MindMap.jsx';

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const ytId = u => (u.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/) || [])[1];

function useStore(key, start) {
  const [v, set] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? start; } catch { return start; } });
  useEffect(() => {
    try { const s = JSON.stringify(v); if (localStorage.getItem(key) !== s) { localStorage.setItem(key, s); dispatchEvent(new Event('store')); } } catch {}
  }, [key, v]);
  useEffect(() => {
    const f = () => { try { set(JSON.parse(localStorage.getItem(key)) ?? start); } catch {} };
    addEventListener('loaded', f); return () => removeEventListener('loaded', f);
  }, [key]);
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

const SIDE = [['🏠','Dashboard','student-dashboard'],[10,'Video Lectures','video-lectures'],[11,'Notes & PDFs','notes-pdfs'],[12,'Tests & Quizzes','tests-quizzes'],[13,'AI Teacher','ai-teacher'],[14,'Mind Maps & Flashcards','mind-maps-flashcards'],['notebook','Digital Notebook','digital-notebook'],['👥','Study Together','study-together'],[16,'Study Planner','study-planner'],['👤','My Profile','my-profile']];
const MINE = [[1,'My Courses','courses'],['⬇️','Downloads','downloads'],['🕒','Watch Later','watch-later'],['📊','Progress','progress']];
export const ICON = { Hindi: 4, English: 5, Maths: 6, Science: 7, 'Social Science': 8, Drawing: 9, Sanskrit: '🕉️', Physics: '⚛️', Chemistry: '⚗️', Biology: '🧬' };
export const Art = ({ n }) => typeof n === 'number' ? <i className="sp" style={{ backgroundPositionX: (n / 16) * 100 + '%' }} />
  : n === 'notebook' ? <img className="sp" src="/images/notebook.webp" alt="" /> : <i className="sp tile">{n}</i>;

export function Side({ active }) {
  const item = ([i, label, to]) => <a key={to} href={'#/' + to} className={to === active ? 'on' : ''}><Art n={i} />{label}</a>;
  return <aside className="side">{SIDE.map(item)}<b>My Learning</b>{MINE.map(item)}</aside>;
}

function Videos({ init, later }) {
  const [f, setF] = useState(init);
  const [done, setDone] = useStore('done', []);
  const [fav, setFav] = useStore('favVideos', []);
  const [last, setLast] = useStore('lastVideo', '');
  const [shared, setShared] = useState('');
  const all = VIDEOS.filter(v => ytId(v.url));
  const list = all.filter(v => (later ? fav.includes(v.url) : match(v, f)));
  const cur = list.find(v => v.url === last) || list[0];
  const count = list.filter(v => done.includes(v.url)).length;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: cur.title, url: cur.url });
      else { await navigator.clipboard.writeText(cur.url); setShared(cur.url); }
    } catch {}
  };
  return (
    <div className="vpage">
      <Side active={later ? 'watch-later' : 'video-lectures'} />
      <div className="stack">
        <img className="banner" src="/images/video-teacher.webp" alt="Video Lectures: chapter-wise video classes by Think Trek Academy" />
        {!later && (
          <div className="panel picks">
            <div><b>🎓 Select Class</b>{CLASSES.map(c => <button key={c} className={+f.cls === c ? 'on' : ''} onClick={() => setF({ cls: String(c), sub: subjectsFor(c).includes(f.sub) ? f.sub : 'English', q: '' })}>Class {c}</button>)}</div>
            <div><b>📖 Select Subject</b>{subjectsFor(+f.cls || 10).map(s => <button key={s} className={f.sub === s ? 'on' : ''} onClick={() => setF({ cls: f.cls || '10', sub: s, q: '' })}><Art n={ICON[s]} />{s}</button>)}</div>
          </div>
        )}
        {!cur ? <p className="perk">{later ? 'Videos you save will appear here.' : 'Lectures for this selection will be added soon.'}</p> : (
          <div className="watch">
            <div className="panel">
              <h2>📚 {later ? 'Watch Later' : f.sub ? `${f.sub} – Class ${f.cls}` : 'Search results'}</h2>
              <small>Completed: {count}/{list.length}</small>
              <progress value={count} max={list.length} />
              <div className="lessons">{list.map((v, i) => <button key={v.url} className={'lesson' + (v === cur ? ' on' : '')} onClick={() => setLast(v.url)}><i>{i + 1}</i>{v.title}<span>{done.includes(v.url) ? '✅' : '▶'}</span></button>)}</div>
            </div>
            <div className="panel">
              <Player id={ytId(cur.url)} videoKey={cur.url} />
              <h3>{cur.title} | Class {cur.cls} {cur.subject}</h3>
              <button className="chip" onClick={() => setDone(toggle(done, cur.url))}>{done.includes(cur.url) ? '✅ Completed' : 'Mark as completed'}</button>
              <button className="chip" onClick={() => setFav(toggle(fav, cur.url))}>{fav.includes(cur.url) ? '🕒 Saved' : '🕒 Watch Later'}</button>
              <button className="chip" onClick={share}>{shared === cur.url ? 'Link copied' : '↗ Share'}</button>
              <a className="chip notes" href={`#/notes-${cur.cls}-${slug(cur.subject)}`}>📄 Notes (PDF)</a>
            </div>
          </div>
        )}
      </div>
    </div>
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
          <Cover url={m.file} /><b>{m.title}</b><p>Class {m.cls} • {m.subject} • {m.chapter}</p>
          <button className="chip" onClick={() => setOpen(open === m.file ? '' : m.file)}>👁 Preview</button>
          <a className="chip" href={m.file} download>⬇️ Download</a>
          <button className="chip" onClick={() => setMarks(toggle(marks, m.file))}>{marks.includes(m.file) ? '🔖 Saved' : 'Bookmark'}</button>
          {open === m.file && <PdfViewer url={m.file} />}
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
  if (route === 'my-profile' || route === 'student-dashboard') return <MyProfile key="me" />;
  if (['login', 'student-dashboard', 'my-profile'].includes(route)) return <Account key={route} route={route} />;
  if (route === 'tests-quizzes' || route === 'practice-tests') return <Quiz key={route} />;
  if (route === 'digital-notebook' || route === 'my-notes') return <Notes key="notes" />;
  if (route === 'study-together') return <Rooms key="rooms" />;
  if (route.startsWith('study-room-')) return <Rooms key={route} id={route.slice(11)} />;
  if (route === 'admin') return <Admin key="admin" />;
  if (route === 'study-planner') return <Planner key="planner" />;
  if (route === 'mind-maps-flashcards') return <MindMap key="mind" />;
  if (INFO[route]) { const View = INFO[route]; return <View key={route} />; }
  if (route === 'ai-teacher') return <Teacher key="ai" />;
  if (route === 'courses') return <Box title="🎓 Courses"><Tiles items={CLASSES.map((c, i) => ['Class ' + c, '#/class-' + c, COLORS[i]])} /></Box>;
  if (route === 'subjects') return <Box title="📚 Subjects"><Tiles items={ALL_SUBJECTS.map((s, i) => [s, '#/' + slug(s), COLORS[i % 7]])} /></Box>;
  if (route === 'video-lectures') return <Videos key={path} init={{ cls: '10', sub: 'English', q: '' }} />;
  if (route === 'watch-later') return <Videos key={path} init={none} later />;
  if (route === 'study-materials') return <Library key={path} init={none} title="📄 Study Materials" />;
  if (route === 'notes-pdfs') return <NotesPdfs key="pdfs" />;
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
