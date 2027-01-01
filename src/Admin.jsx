import React, { useEffect, useState } from 'react';
import { useUser, db } from './Account.jsx';
import { VIDEOS, MATERIALS, ALL_SUBJECTS, subjectsFor } from './data.js';
import { QUESTIONS } from './quiz-data.js';
import Templates from './Templates.jsx';

const COMMON = [['cls', 'Class', [9, 10, 11, 12]], ['subject', 'Subject', ALL_SUBJECTS], ['chapter', 'Chapter (e.g. Chapter - 1)']];
const TABS = {
  videos: { label: '▶️ Videos', fields: [...COMMON, ['title', 'Title'], ['url', 'YouTube link']], builtIn: VIDEOS },
  materials: { label: '📄 PDFs', fields: [...COMMON, ['title', 'Title'], ['type', 'Type', ['Notes', 'Book']]] },
  questions: { label: '🏆 Questions', fields: [...COMMON, ['q', 'Question'], ['o0', 'Option 1'], ['o1', 'Option 2'], ['o2', 'Option 3'], ['o3', 'Option 4'], ['answer', 'Correct option', [1, 2, 3, 4]], ['why', 'Explanation'], ['pyq', 'PYQ year (optional)']], builtIn: QUESTIONS },
  announcements: { label: '📢 Announcements', fields: [['text', 'Announcement']] }
};
const toForm = r => (r.options ? { ...r, answer: r.answer + 1, ...Object.fromEntries(r.options.map((o, i) => ['o' + i, o])) } : r);

function Content({ table }) {
  const { fields, builtIn } = TABS[table];
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async () => {
    const { data, error } = await db.from(table).select('*').order('id', { ascending: false }).limit(1000);
    setRows(data || []); if (error) setMsg(error.message);
  };
  useEffect(() => { load(); }, []);
  const done = async (error, text) => { setMsg(error ? error.message : text); setBusy(false); if (!error) { setEdit({}); await load(); } };

  const submit = async e => {
    e.preventDefault(); setBusy(true); setMsg('');
    const form = e.target, row = Object.fromEntries(new FormData(form));
    const file = row.pdf; delete row.pdf;
    if (row.cls) row.cls = +row.cls;
    if (table === 'videos' && !/youtu\.?be/.test(row.url)) return done({ message: 'Paste a YouTube link.' });
    if (table === 'questions') {
      row.options = [0, 1, 2, 3].map(i => { const v = row['o' + i]; delete row['o' + i]; return v; });
      row.answer = row.answer - 1; row.pyq = row.pyq ? +row.pyq : null;
    }
    if (table === 'materials') {
      row.file = edit.file;
      if (file?.size) {
        const path = Date.now() + '.pdf';
        const up = await db.storage.from('materials').upload(path, file, { contentType: 'application/pdf' });
        if (up.error) return done(up.error);
        row.file = db.storage.from('materials').getPublicUrl(path).data.publicUrl;
      }
      if (!row.file) return done({ message: 'Choose a PDF.' });
    }
    const { error } = edit.id ? await db.from(table).update(row).eq('id', edit.id) : await db.from(table).insert(row);
    if (!error) form.reset();
    done(error, 'Saved.');
  };
  const remove = async r => {
    if (edit.del !== r.id) return setEdit({ del: r.id });
    const { error } = await db.from(table).delete().eq('id', r.id);
    if (!error && r.file) await db.storage.from('materials').remove([r.file.split('/').pop()]);
    done(error, 'Deleted.');
  };
  const importAll = async () => { setBusy(true); const { error } = await db.from(table).insert(builtIn.map(({ id, ...r }) => (table === 'questions' ? { id, ...r } : r))); done(error, 'Imported.'); };

  if (!rows) return <p>Loading…</p>;
  if (builtIn && !rows.length && builtIn.length) return <><p className="perk">First bring the {builtIn.length} existing items into the database, so that nothing disappears from the website.</p><button className="btn purple" disabled={busy} onClick={importAll}>Import existing</button>{msg && <p className="perk">{msg}</p>}</>;
  const values = toForm(edit);
  return (
    <>
      <datalist id="chapter-names">{[...new Set([...VIDEOS, ...MATERIALS, ...QUESTIONS].map(x => x.chapter))].map(c => <option key={c} value={c} />)}</datalist>
      <form onSubmit={submit} key={edit.id || 'new'}>
        {fields.map(([k, label, opts]) => opts
          ? <label key={k}>{label}<select name={k} defaultValue={values[k]}>{opts.map(o => <option key={o}>{o}</option>)}</select></label>
          : <input key={k} name={k} list={k === 'chapter' ? 'chapter-names' : undefined} autoComplete="off" placeholder={label} defaultValue={values[k] ?? ''} required={k !== 'pyq' && k !== 'why'} maxLength="500" />)}
        {table === 'materials' && <label>PDF file (max 10 MB)<input type="file" name="pdf" accept="application/pdf" /></label>}
        <button className="btn purple" disabled={busy}>{busy ? 'Saving…' : edit.id ? 'Update' : 'Add'}</button>
      </form>
      {msg && <p className="perk" role="status">{msg}</p>}
      {rows.map(r => <div className="perk" key={r.id}>
        <b>{r.title || r.q || r.text}</b>{r.cls && <small> • Class {r.cls} {r.subject} • {r.chapter}</small>}<br />
        <button className="chip" onClick={() => { setEdit(r); scrollTo(0, 0); }}>✏️ Edit</button>
        <button className="chip" onClick={() => remove(r)}>{edit.del === r.id ? 'Tap again to delete' : '🗑 Delete'}</button>
      </div>)}
    </>
  );
}

const SIDE = [['home', '🏠 Dashboard'], ['videos', '▶️ Video Lectures'], ['materials', '📄 Notes, PDFs & Books'], ['questions', '🏆 Tests & Quizzes'], ['classes', '🎓 Classes & Subjects'], ['users', '👥 Users & Community'], ['rooms', '📡 Study Together'], ['announcements', '📢 Home Announcements'], ['templates', '📚 Page Templates'], ['roles', '🛡️ Manage Team'], ['help', '❓ Help & Support']];
const day = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

function Chart({ students }) {
  const now = new Date();
  const points = Array.from({ length: 8 }, (_, i) => {
    const end = new Date(now.getFullYear(), now.getMonth() - 6 + i, 1);
    return { label: new Date(end - 1).toLocaleDateString('en-IN', { month: 'short' }), n: students.filter(s => new Date(s.joined) < end).length };
  });
  const top = Math.max(4, ...points.map(p => p.n));
  const xy = points.map((p, i) => [30 + i * 50, 130 - (110 * p.n) / top]);
  return (
    <svg viewBox="0 0 400 155" className="chart" role="img" aria-label="Total users by month">
      {[0, 0.5, 1].map(f => <g key={f}><line x1="30" x2="380" y1={130 - 110 * f} y2={130 - 110 * f} stroke="#e9d5ff" /><text x="2" y={134 - 110 * f}>{Math.round(top * f)}</text></g>)}
      <polygon points={`30,130 ${xy.join(' ')} 380,130`} fill="#c4b5fd66" />
      <polyline points={xy.join(' ')} fill="none" stroke="#7c3aed" strokeWidth="3" />
      {xy.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="4" fill="#fff" stroke="#7c3aed" strokeWidth="2" /><text x={x - 9} y="148">{points[i].label}</text></g>)}
    </svg>
  );
}

function Home({ go }) {
  const [d, setD] = useState({ students: [], videos: [], materials: [], questions: [], reports: [] });
  useEffect(() => {
    (async () => {
      const get = async (t, o = 'id') => (await db.from(t).select('*').order(o, { ascending: false }).limit(1000)).data || [];
      const [videos, materials, questions, reports] = await Promise.all([get('videos'), get('materials'), get('questions', 'chapter'), get('reports')]);
      setD({ students: (await db.rpc('admin_students')).data || [], videos, materials, questions, reports });
    })();
  }, []);
  const { students, videos, materials, questions, reports } = d;
  const month = students.filter(s => Date.now() - new Date(s.joined) < 30 * 864e5).length;
  const chapters = new Set([...videos, ...materials, ...questions].map(x => x.cls + x.subject + x.chapter)).size;
  const cards = [['👥', students.length, 'Total Users', 'users'], ['▶️', videos.length, 'Video Lectures', 'videos'], ['📄', materials.length, 'Notes & PDFs', 'materials'], ['🏆', questions.length, 'Quiz Questions', 'questions'], ['🚩', reports.length, 'Open Reports', 'users']];
  const actions = [['▶️', 'Upload Video', 'videos', 'pink'], ['📄', 'Upload PDF', 'materials', 'blue'], ['✅', 'Create Test', 'questions', 'green'], ['📖', 'Add Book', 'materials', 'yellow'], ['👥', 'Manage Users', 'users', 'violet'], ['🏠', 'Edit Home', 'announcements', 'orange']];
  const latest = [...videos.slice(0, 3).map(v => ['▶️', v, 'videos']), ...materials.slice(0, 2).map(v => ['📄', v, 'materials'])];
  return (
    <>
      <img className="banner" src="/images/admin-banner2.webp" alt="Welcome to Admin Panel" />
      <div className="astats">{cards.map(([i, n, t, to]) => <button key={t} onClick={() => go(to)}><span>{i}</span><span><b>{n.toLocaleString('en-IN')}</b>{t}</span></button>)}</div>
      <div className="agrid">
        <section className="panel"><h2>📊 Users Overview</h2><Chart students={students} /></section>
        <section className="panel"><h2>⚡ Quick Actions</h2><div className="quick three">{actions.map(([i, l, to, c]) => <button key={l} className={'card ' + c} onClick={() => go(to)}><span>{i}</span>{l}</button>)}</div></section>
        <section className="panel"><h2>🕒 Recent Users</h2>{!students.length && <p>No users yet.</p>}{students.slice(0, 5).map(s => <p className="stat" key={s.id}><span>👤 {s.name || 'Student'}</span><small>{day(s.joined)}</small></p>)}<button className="chip" onClick={() => go('users')}>View All →</button></section>
        <section className="panel"><h2>📚 Content Summary</h2><div className="quick">{[['🎓', 'Classes', 4, 'violet'], ['📚', 'Subjects', ALL_SUBJECTS.length, 'green'], ['📖', 'Chapters', chapters, 'orange'], ['📁', 'Resources', videos.length + materials.length, 'pink']].map(([i, l, n, c]) => <button key={l} className={'card ' + c} onClick={() => go('classes')}><span>{i}</span>{l}<b>{n}</b></button>)}</div></section>
        <section className="panel"><h2>🏅 Latest Content</h2>{!latest.length && <p className="perk">Use “Import existing” in Video Lectures first.</p>}{latest.map(([i, v, to]) => <button key={to + v.id} className="lesson" onClick={() => go(to)}>{i} {v.title}<small>Class {v.cls} {v.subject}</small></button>)}</section>
        <section className="panel"><h2>👥 User Management</h2><div className="quick"><button className="card blue" onClick={() => go('users')}><span>👥</span>All Users<b>{students.length}</b></button><button className="card green" onClick={() => go('users')}><span>🆕</span>Joined in 30 days<b>{month}</b></button><button className="card pink" onClick={() => go('users')}><span>🚩</span>Reports<b>{reports.length}</b></button><button className="card orange" onClick={() => go('roles')}><span>🛡️</span>Manage Roles</button></div></section>
      </div>
    </>
  );
}

function Users() {
  const [students, setStudents] = useState([]);
  const [reports, setReports] = useState([]);
  const [q, setQ] = useState('');
  const [ask, setAsk] = useState('');
  const load = async () => {
    setStudents((await db.rpc('admin_students')).data || []);
    setReports((await db.from('reports').select('*').order('id', { ascending: false })).data || []);
  };
  useEffect(() => { load(); }, []);
  return (
    <section className="panel auth">
      <h2>🚩 Reports ({reports.length})</h2>
      {reports.map(r => <p className="perk" key={r.id}>{r.text} <button className="chip" onClick={async () => { await db.from('reports').delete().eq('id', r.id); load(); }}>Checked</button></p>)}
      <h2>👥 Users ({students.length})</h2>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="🔍 Search name or email" />
      {students.filter(s => `${s.name} ${s.email}`.toLowerCase().includes(q.toLowerCase())).map(s => <p className="perk" key={s.id}><b>{s.name || 'No name'}</b> • Class {s.cls || '?'}<br />{s.email}<br />
        <button className="chip" onClick={async () => { if (ask !== s.id) return setAsk(s.id); await db.rpc('admin_delete_student', { target: s.id }); load(); }}>{ask === s.id ? 'Tap again: deletes all their data' : '🗑 Delete account'}</button></p>)}
    </section>
  );
}

const INFO = {
  classes: ['🎓 Classes & Subjects', [...[9, 10, 11, 12].map(c => `Class ${c}: ${subjectsFor(c).join(', ')}`), 'Changing this list needs a code change.']],
  rooms: ['📡 Study Together', ['Reported messages appear under Users & Community.', 'Room owners can delete messages and remove students.']],
  roles: ['🛡️ Manage Team', ['To add an admin, run this in the Supabase SQL Editor with their login email:', "insert into public.admins select id from auth.users where email = 'email@example.com';"]],
  help: ['❓ Help & Support', ['Press “Import existing” once in Videos and Questions before adding new items.', 'Website changes show after a page refresh.', 'PDFs must be smaller than 10 MB. Upload only files you are allowed to share.']]
};

export default function Admin() {
  const user = useUser();
  const [admin, setAdmin] = useState(null);
  const [tab, setTab] = useState('home');
  useEffect(() => { if (user) db.rpc('is_admin').then(({ data }) => setAdmin(data === true)); }, [user?.id]);
  if (!user) return <section className="panel auth"><h2>🔐 Admin</h2><a className="btn purple" href="#/login">Login</a></section>;
  if (!admin) return <section className="panel auth"><h2>{admin === null ? 'Checking…' : '⛔ Admins only'}</h2></section>;
  const go = t => { setTab(t); scrollTo(0, 0); };
  const name = user.user_metadata.name || 'Admin';
  return (
    <div className="admin">
      <aside className="aside">
        <div className="who"><i>{name[0].toUpperCase()}</i><span><b>{name}</b><small>🟢 Administrator</small></span></div>
        {SIDE.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => go(k)}>{l}</button>)}
        <a href="#/">↗ View Site</a>
      </aside>
      <div className="stack">
        {tab === 'home' ? <Home go={go} />
          : tab === 'users' ? <Users />
          : tab === 'templates' ? <Templates />
          : TABS[tab] ? <section className="panel auth"><h2>{TABS[tab].label}</h2><Content key={tab} table={tab} /></section>
          : <section className="panel auth"><h2>{INFO[tab][0]}</h2>{INFO[tab][1].map(x => <p className="perk" key={x}>{x}</p>)}</section>}
      </div>
    </div>
  );
}
