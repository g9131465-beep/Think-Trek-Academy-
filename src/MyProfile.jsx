import React, { useEffect, useState } from 'react';
import { useUser, db, read, write, Profile } from './Account.jsx';
import { Side, Art, ICON } from './Pages.jsx';
import { Avatar } from './Profile.jsx';
import { VIDEOS, subjectsFor } from './data.js';

const TABS = [['profile', '👤 My Profile'], ['progress', '📊 My Progress'], ['courses', '🎓 My Courses'], ['badges', '🏆 Achievements'], ['settings', '⚙️ Settings']];
const BAR = ['#ec4899', '#3b82f6', '#9333ea', '#22c55e', '#84cc16', '#f97316', '#06b6d4'];
const FIELDS = [['name', '👤 Full name'], ['phone', '📞 Phone (optional)'], ['place', '📍 District (optional)'], ['dob', '📅 Date of birth (optional)']];
const iso = d => d.toLocaleDateString('en-CA');
const slug = s => s.toLowerCase().replace(/ /g, '-');

function View({ user }) {
  const m = user.user_metadata, cls = +m.cls || 10;
  const [tab, setTab] = useState('profile');
  const [edit, setEdit] = useState(false);
  const [msg, setMsg] = useState('');
  const [, refresh] = useState(0);
  useEffect(() => {
    const f = () => refresh(n => n + 1);
    addEventListener('loaded', f); addEventListener('store', f);
    return () => { removeEventListener('loaded', f); removeEventListener('store', f); };
  }, []);
  const done = read('done', []), days = read('days', []), notes = read('notes', []), tests = read('quizHistory', []), goals = read('goals', []), ticked = read('goalsDone', []);
  const mine = VIDEOS.filter(v => done.includes(v.url));
  const chapters = new Set(mine.map(v => v.cls + v.subject + v.chapter)).size;
  let streak = 0;
  for (const d = new Date(); days.includes(iso(d)); d.setDate(d.getDate() - 1)) streak++;
  const monday = new Date(); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n, i) => { const d = new Date(monday); d.setDate(d.getDate() + i); return [n, days.includes(iso(d))]; });
  const subjects = subjectsFor(cls).map(s => { const all = VIDEOS.filter(v => v.cls === cls && v.subject === s); return { s, p: all.length ? Math.round((100 * all.filter(v => done.includes(v.url)).length) / all.length) : 0 }; });
  const total = VIDEOS.filter(v => v.cls === cls).length;
  const overall = total ? Math.round((100 * mine.filter(v => v.cls === cls).length) / total) : 0;
  const badges = [['🌱', 'Early Learner', days.length > 0, 'Visit while logged in'], ['🔥', '5 Day Streak', streak >= 5, 'Study 5 days in a row'], ['📝', 'Note Maker', notes.length >= 3, 'Write 3 notes'], ['🏆', 'Quiz Master', tests.some(t => t.score / t.total >= 0.9), 'Score 90% in a test']];
  const id = 'TTA' + String(parseInt(user.id.replace(/\D/g, '').slice(0, 9) || '0', 10) % 100000).padStart(5, '0');
  const save = async e => {
    e.preventDefault();
    const { error } = await db.auth.updateUser({ data: Object.fromEntries(new FormData(e.target)) });
    setMsg(error ? error.message : ''); if (!error) setEdit(false);
  };
  const addGoal = e => { e.preventDefault(); const g = e.target.g.value.trim(); if (g && !goals.includes(g)) write('goals', [...goals, g]); e.target.reset(); };

  const Progress = (
    <section className="panel"><div className="thead"><h2>🎯 My Progress</h2><span className="pill">Overall: {overall}%</span></div>
      {subjects.map((x, i) => <a className="sbar" key={x.s} href={`#/class-${cls}-${slug(x.s)}`}><Art n={ICON[x.s]} /><span>{x.s}</span><i><u style={{ width: x.p + '%', background: BAR[i % 7] }} /></i><b>{x.p}%</b></a>)}
    </section>
  );
  const Badges = (
    <section className="panel"><div className="thead"><h2>🏅 My Badges</h2><button className="chip" onClick={() => setTab('badges')}>View All →</button></div>
      <div className="badges">{badges.map(([i, n, ok, how]) => <button key={n} className={ok ? '' : 'locked'} onClick={() => alert(ok ? n + ' earned!' : 'To earn: ' + how)}><span>{i}</span>{n}</button>)}</div>
    </section>
  );
  return (
    <div className="stack">
      <div className="phead">
        <img src="/images/profile-banner.webp" alt="" />
        <button className="chip editbtn" onClick={() => setTab('settings')}>✏️ Edit Profile</button>
        <div className="pinfo">
          <button aria-label="Change picture" onClick={() => setTab('settings')}><Avatar n={m.avatar} size={120} /></button>
          <div><h2>{m.name || m.nick || 'Student'}</h2><p>🎓 Class {cls} (UP Board)</p>
            <button className="chip" onClick={() => navigator.clipboard?.writeText(id).then(() => setMsg('ID copied'))}>ID: {id} 📋</button><p>🟢 Active Learner</p></div>
        </div>
      </div>
      <div className="ptabs">{TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {msg && <p className="perk" role="status">{msg}</p>}
      {tab === 'profile' && (() => { const last = VIDEOS.find(v => v.url === read('lastVideo', '')); return last && <section className="panel"><h2>▶️ Continue watching</h2><a className="chip" href={`#/class-${last.cls}-${slug(last.subject)}`}>{last.title} →</a></section>; })()}
      {tab === 'profile' && (
        <div className="agrid">
          <div className="stack">
            <section className="panel"><div className="thead"><h2>📋 Profile Information</h2><button className="chip" onClick={() => setEdit(!edit)}>✏️</button></div>
              {edit ? <form className="auth" onSubmit={save}>{FIELDS.map(([k, l]) => <input key={k} name={k} type={k === 'dob' ? 'date' : 'text'} aria-label={l} placeholder={l} defaultValue={m[k] || ''} maxLength="80" />)}<button className="btn purple">Save</button></form>
                : <>{FIELDS.map(([k, l]) => <p className="stat" key={k}><span>{l.split(' ')[0]} {m[k] || <small>Not added</small>}</span></p>)}<p className="stat"><span>✉️ {user.email}</span></p></>}
            </section>
            <section className="panel"><h2>🎯 My Goals</h2>
              {goals.map(g => <div className="goal" key={g}><label><input type="checkbox" checked={ticked.includes(g)} onChange={() => write('goalsDone', ticked.includes(g) ? ticked.filter(x => x !== g) : [...ticked, g])} /> {g}</label><button className="chip" onClick={() => write('goals', goals.filter(x => x !== g))}>🗑</button></div>)}
              <form className="ask" onSubmit={addGoal}><input name="g" placeholder="Add a goal" maxLength="80" /><button className="btn purple">Add</button></form>
            </section>
          </div>
          <div className="stack">
            <section className="panel"><h2>📊 Study Overview</h2><div className="quick">{[['📝', tests.length, 'Tests Taken', 'violet', 'tests-quizzes'], ['✅', done.length, 'Lessons Completed', 'green', 'progress'], ['📖', chapters, 'Chapters Covered', 'pink', 'progress'], ['▶️', mine.length, 'Videos Watched', 'orange', 'video-lectures']].map(([i, n, t, c, to]) => <a key={t} className={'card ' + c} href={'#/' + to}><span>{i}</span><b>{n}</b>{t}</a>)}</div></section>
            <section className="panel"><h2>🔥 Study Streak: {streak} {streak === 1 ? 'Day' : 'Days'}</h2><div className="week">{week.map(([n, on]) => <span key={n}>{on ? '✅' : '⚪'}<small>{n}</small></span>)}</div></section>
            {Badges}
          </div>
          <div className="stack">
            {Progress}
            <section className="panel"><h2>⚡ Quick Links</h2><div className="quick">{[['📁', 'My Downloads', 'downloads', 'blue'], ['💗', 'My Bookmarks', 'watch-later', 'pink'], ['📓', 'My Notes', 'digital-notebook', 'violet'], ['📅', 'My Study Plan', 'study-planner', 'green']].map(([i, l, to, c]) => <a key={l} className={'card ' + c} href={'#/' + to}><span>{i}</span>{l}</a>)}</div></section>
          </div>
        </div>
      )}
      {tab === 'progress' && Progress}
      {tab === 'courses' && <section className="panel"><h2>🎓 Class {cls}</h2><div className="grid four">{subjectsFor(cls).map((s, i) => <a key={s} className={'card ' + ['violet', 'blue', 'green', 'pink'][i % 4]} href={`#/class-${cls}-${slug(s)}`}><Art n={ICON[s]} /><b>{s}</b></a>)}</div></section>}
      {tab === 'badges' && Badges}
      {tab === 'settings' && <Profile user={user} />}
    </div>
  );
}

export default function MyProfile() {
  const user = useUser();
  return (
    <div className="vpage tpage">
      <Side active="my-profile" />
      {user ? <View user={user} /> : <section className="panel auth"><h2>{user === null ? 'Login to see your profile' : 'Loading…'}</h2><a className="btn purple" href="#/login">Login</a></section>}
    </div>
  );
}
