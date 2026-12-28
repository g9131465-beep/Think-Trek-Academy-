import React, { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { VIDEOS } from './data.js';
import ProfilePicker, { Avatar } from './Profile.jsx';

export const db = SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: 'pkce' } }) : null;

const KEYS = ['done', 'favVideos', 'lastVideo', 'bookmarks', 'goals', 'days', 'quizHistory', 'notes', 'plan', 'wgoals', 'habits', 'mymaps', 'goalsDone', 'aiHistory'];
export const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const write = (k, v) => { localStorage.setItem(k, JSON.stringify(v)); dispatchEvent(new Event('store')); };
let userId = null, timer;

// local data <-> the signed-in student's row
async function load(id) {
  const { data, error } = await db.from('user_data').select('data').eq('user_id', id).maybeSingle();
  if (error) return; // never overwrite saved data after a failed read
  if (data) KEYS.forEach(k => data.data[k] === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(data.data[k])));
  userId = id;
  const today = new Date().toLocaleDateString('en-CA');
  write('days', [...new Set([...read('days', []), today])].slice(-400));
  dispatchEvent(new Event('loaded'));
}
// save now; used after a pause, when the tab is hidden and before logout
export const ready = () => userId !== null;
function push() {
  clearTimeout(timer); timer = null;
  return db.from('user_data').upsert({ user_id: userId, data: Object.fromEntries(KEYS.map(k => [k, read(k, undefined)])), updated_at: new Date().toISOString() }).then(() => {});
}
addEventListener('store', () => {
  if (!userId) return;
  clearTimeout(timer);
  timer = setTimeout(push, 800);
});
document.addEventListener('visibilitychange', () => { if (document.hidden && timer && userId) push(); });

export function useUser() {
  const [user, setUser] = useState(undefined);
  useEffect(() => {
    if (!db) { setUser(null); return; }
    const { data } = db.auth.onAuthStateChange((_, s) => {
      setUser(s?.user ?? null);
      if (s?.user && s.user.id !== userId) setTimeout(() => load(s.user.id), 0);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}

async function logout() {
  if (timer) await push();
  await db.auth.signOut();
  userId = null;
  KEYS.forEach(k => localStorage.removeItem(k));
  Object.keys(localStorage).filter(k => k.startsWith('pos:')).forEach(k => localStorage.removeItem(k));
  location.hash = '#/login';
}

const Box = ({ title, children }) => <section className="panel auth"><h2>{title}</h2>{children}</section>;
const Setup = () => <Box title="⚙️ Login is not set up yet"><p className="perk">Add your Supabase URL and publishable key in src/config.js.</p></Box>;
const ClassSelect = ({ value }) => <select name="cls" defaultValue={value || '10'}>{[9, 10, 11, 12].map(c => <option key={c} value={c}>Class {c}</option>)}</select>;

function useSubmit(action) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.target));
    setBusy(true); setMsg('');
    try { const { error } = (await action.run(form)) || {}; setMsg(error ? error.message : action.ok || ''); }
    catch { setMsg('Network problem. Please try again.'); }
    setBusy(false);
  };
  return { msg, busy, submit };
}

function Login({ user }) {
  const [mode, setMode] = useState(new URLSearchParams(location.search).has('reset') ? 'reset' : 'in');
  const f = useSubmit({
    ok: mode === 'forgot' ? 'If the account exists, a reset link has been sent.' : mode === 'reset' ? 'Password changed.' : '',
    run: ({ email, password, name, cls }) =>
      mode === 'up' ? db.auth.signUp({ email, password, options: { data: { name, cls } } })
      : mode === 'forgot' ? db.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/?reset=1#/login' })
      : mode === 'reset' ? db.auth.updateUser({ password })
      : db.auth.signInWithPassword({ email, password })
  });
  useEffect(() => { if (user && mode !== 'reset') location.hash = '#/student-dashboard'; }, [user, mode]);
  const title = { in: '👤 Login', up: '✨ Create Free Account', forgot: '🔑 Forgot Password', reset: '🔑 Set New Password' }[mode];
  return (
    <Box title={title}>
      <form onSubmit={f.submit} key={mode}>
        {mode === 'up' && <><input name="name" placeholder="Your name" required maxLength="80" /><ClassSelect /></>}
        {mode !== 'reset' && <input name="email" type="email" placeholder="Email" required autoComplete="email" />}
        {mode !== 'forgot' && <input name="password" type="password" placeholder="Password (8+ characters)" required minLength="8" />}
        <button className="btn purple" disabled={f.busy}>{f.busy ? 'Please wait…' : title.slice(2)}</button>
      </form>
      {f.msg && <p className="perk" role="alert">{f.msg}</p>}
      {mode !== 'in' && <button className="chip" onClick={() => setMode('in')}>Back to Login</button>}
      {mode === 'in' && <><button className="chip" onClick={() => setMode('up')}>New student? Sign up</button><button className="chip" onClick={() => setMode('forgot')}>Forgot password?</button></>}
    </Box>
  );
}

export function Profile({ user }) {
  const f = useSubmit({ ok: 'Saved.', run: ({ name, cls, password }) => db.auth.updateUser({ data: { name, cls }, ...(password && { password }) }) });
  return (
    <Box title="🧑‍🎓 My Profile">
      <ProfilePicker user={user} />
      <p>{user.email}</p>
      <form onSubmit={f.submit}>
        <input name="name" defaultValue={user.user_metadata.name} required maxLength="80" />
        <ClassSelect value={user.user_metadata.cls} />
        <input name="password" type="password" placeholder="New password (optional)" minLength="8" />
        <button className="btn purple" disabled={f.busy}>Save</button>
      </form>
      {f.msg && <p className="perk" role="alert">{f.msg}</p>}
      <button className="chip" onClick={logout}>Logout</button>
    </Box>
  );
}

function streak(days) {
  let n = 0; const d = new Date();
  while (days.includes(d.toLocaleDateString('en-CA'))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function Dashboard({ user }) {
  const [, refresh] = useState(0);
  useEffect(() => {
    const f = () => refresh(n => n + 1);
    addEventListener('loaded', f); addEventListener('store', f);
    return () => { removeEventListener('loaded', f); removeEventListener('store', f); };
  }, []);
  const done = read('done', []), fav = read('favVideos', []), goals = read('goals', []);
  const last = VIDEOS.find(v => v.url === read('lastVideo', ''));
  const cls = user.user_metadata.cls || 10;
  const addGoal = e => { e.preventDefault(); const g = e.target.goal.value.trim(); if (g) write('goals', [...goals, g]); e.target.reset(); };
  const stats = [['🔥', streak(read('days', [])), 'day streak'], ['✅', done.length, 'completed'], ['🕒', fav.length, 'watch later'], ['🔖', read('bookmarks', []).length, 'saved PDFs'], ['🏆', read('quizHistory', []).length, 'tests taken']];
  return (
    <div className="stack">
      <section className="welcome"><Avatar n={user.user_metadata.avatar} size={84} /><h2>Welcome, {user.user_metadata.nick || 'Student'}! 👋</h2><p>Class {cls} • UP Board</p><a className="btn gold" href="#/my-profile">My Profile</a></section>
      <div className="stats">{stats.map(([i, n, t]) => <div key={t}><span>{i}</span><p><b>{n}</b>{t}</p></div>)}</div>
      <Box title="▶️ Continue watching">{last ? <a className="chip" href="#/video-lectures">{last.title} →</a> : <p>No lecture watched yet.</p>}
        <p><a className="chip" href={'#/class-' + cls}>My Class {cls} subjects</a><a className="chip" href="#/digital-notebook">My Notes</a><a className="chip" href="#/tests-quizzes">Tests & results</a><a className="chip" href="#/study-together">Study rooms</a><a className="chip" href="#/watch-later">Watch Later</a></p></Box>
      <Box title="🎯 My study goals">
        {goals.map((g, i) => <p className="perk" key={i}>{g} <button className="chip" onClick={() => write('goals', goals.filter((_, j) => j !== i))}>Done</button></p>)}
        <form onSubmit={addGoal}><input name="goal" placeholder="Add a goal" maxLength="120" /><button className="btn purple">Add</button></form>
      </Box>
    </div>
  );
}

export default function Account({ route }) {
  const user = useUser();
  if (!db) return <Setup />;
  if (user === undefined) return <Box title="Loading…" />;
  if (route === 'login' || !user) return <Login user={user} />;
  return route === 'my-profile' ? <Profile user={user} /> : <Dashboard user={user} />;
}
