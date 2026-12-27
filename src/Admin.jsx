import React, { useEffect, useState } from 'react';
import { useUser, db } from './Account.jsx';
import { VIDEOS, ALL_SUBJECTS } from './data.js';
import { QUESTIONS } from './quiz-data.js';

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
      <form onSubmit={submit} key={edit.id || 'new'}>
        {fields.map(([k, label, opts]) => opts
          ? <label key={k}>{label}<select name={k} defaultValue={values[k]}>{opts.map(o => <option key={o}>{o}</option>)}</select></label>
          : <input key={k} name={k} placeholder={label} defaultValue={values[k] ?? ''} required={k !== 'pyq' && k !== 'why'} maxLength="500" />)}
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

function People() {
  const [students, setStudents] = useState([]);
  const [reports, setReports] = useState([]);
  const [counts, setCounts] = useState({});
  const [ask, setAsk] = useState('');
  const load = async () => {
    setStudents((await db.rpc('admin_students')).data || []);
    setReports((await db.from('reports').select('*').order('id', { ascending: false })).data || []);
    const c = {};
    for (const t of ['videos', 'materials', 'questions']) c[t] = (await db.from(t).select('*', { count: 'exact', head: true })).count || 0;
    setCounts(c);
  };
  useEffect(() => { load(); }, []);
  return (
    <>
      <div className="stats">{[['👥', students.length, 'students'], ['▶️', counts.videos, 'videos'], ['📄', counts.materials, 'PDFs'], ['🏆', counts.questions, 'questions']].map(([i, n, t]) => <div key={t}><span>{i}</span><p><b>{n ?? 0}</b>{t}</p></div>)}</div>
      <h3>🚩 Reports ({reports.length})</h3>
      {reports.map(r => <p className="perk" key={r.id}>{r.text} <button className="chip" onClick={async () => { await db.from('reports').delete().eq('id', r.id); load(); }}>Checked</button></p>)}
      <h3>👥 Students</h3>
      {students.map(s => <p className="perk" key={s.id}><b>{s.name || 'No name'}</b> • Class {s.cls || '?'}<br />{s.email}<br />
        <button className="chip" onClick={async () => { if (ask !== s.id) return setAsk(s.id); await db.rpc('admin_delete_student', { target: s.id }); load(); }}>{ask === s.id ? 'Tap again: deletes all their data' : '🗑 Delete account'}</button></p>)}
    </>
  );
}

export default function Admin() {
  const user = useUser();
  const [admin, setAdmin] = useState(null);
  const [tab, setTab] = useState('people');
  useEffect(() => { if (user) db.rpc('is_admin').then(({ data }) => setAdmin(data === true)); }, [user?.id]);
  if (!user) return <section className="panel auth"><h2>🔐 Admin</h2><a className="btn purple" href="#/login">Login</a></section>;
  if (!admin) return <section className="panel auth"><h2>{admin === null ? 'Checking…' : '⛔ Admins only'}</h2></section>;
  return (
    <section className="panel auth">
      <img className="banner" src="/images/admin-banner.webp" alt="Welcome to Admin Panel" />
      <h2>🛠 Admin Panel</h2>
      {[['people', '📊 Overview'], ...Object.entries(TABS).map(([k, v]) => [k, v.label])].map(([k, l]) => <button key={k} className={'chip' + (tab === k ? ' sel' : '')} onClick={() => setTab(k)}>{l}</button>)}
      {tab === 'people' ? <People /> : <Content key={tab} table={tab} />}
      <p><small>Website पर बदलाव page refresh करने के बाद दिखते हैं।</small></p>
    </section>
  );
}
