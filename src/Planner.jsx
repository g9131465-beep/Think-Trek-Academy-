import React, { useEffect, useState } from 'react';
import { read, write } from './Account.jsx';
import { Side } from './Pages.jsx';
import { ALL_SUBJECTS } from './data.js';

const iso = d => d.toLocaleDateString('en-CA');
const TABS = [['planner', '🗓️ My Planner'], ['schedule', '🕒 Study Schedule'], ['goals', '🎯 Goals'], ['habits', '✅ Habits'], ['progress', '📊 Progress'], ['reminders', '🔔 Reminders']];
const C = ['green', 'orange', 'blue', 'pink', 'violet', 'yellow'];

function useList(key) {
  const [v, set] = useState(() => read(key, []));
  useEffect(() => { const f = () => set(read(key, [])); addEventListener('loaded', f); return () => removeEventListener('loaded', f); }, [key]);
  return [v, next => { set(next); write(key, next); }];
}
const flip = (list, id) => list.map(x => (x.id === id ? { ...x, done: !x.done } : x));

export default function Planner() {
  const today = iso(new Date());
  const [tab, setTab] = useState('planner');
  const [day, setDay] = useState(today);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [plan, setPlan] = useList('plan');
  const [goals, setGoals] = useList('wgoals');
  const [habits, setHabits] = useList('habits');
  const [edit, setEdit] = useState(null);
  const [timer, setTimer] = useState({ left: 1500, on: false, up: false });
  useEffect(() => {
    if (!timer.on) return;
    const t = setInterval(() => setTimer(s => { const left = s.left + (s.up ? 1 : -1); return { ...s, left, on: s.up || left > 0 }; }), 1000);
    return () => clearInterval(t);
  }, [timer.on]);

  const sorted = [...plan].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const todays = sorted.filter(p => p.date === day);
  const done = plan.filter(p => p.done).length;
  const percent = plan.length ? Math.round((100 * done) / plan.length) : 0;
  const clockText = `${Math.floor(timer.left / 60)}:${String(timer.left % 60).padStart(2, '0')}`;
  const addTask = () => { setEdit({ date: day, time: '', task: '', subject: 'English' }); setTab('planner'); };
  const saveTask = e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    setPlan(edit.id ? plan.map(p => (p.id === edit.id ? { ...p, ...f } : p)) : [...plan, { ...f, id: Date.now(), done: false }]);
    setDay(f.date); setEdit(null);
  };
  const submit = fn => e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); e.target.reset(); fn(f); };

  const Task = (p, i) => (
    <div key={p.id} className={'task ' + C[i % 6]}>
      <button aria-label="Done" onClick={() => setPlan(flip(plan, p.id))}>{p.done ? '✅' : '⭕'}</button>
      <span><b>{p.subject ? p.subject + ' – ' : ''}{p.task}</b><small>{p.date} {p.time}</small></span>
      <button aria-label="Edit" onClick={() => { setEdit(p); setTab('planner'); }}>✏️</button>
      <button aria-label="Duplicate" onClick={() => setPlan([...plan, { ...p, id: Date.now(), done: false }])}>📑</button>
      <button aria-label="Delete" onClick={() => setPlan(plan.filter(x => x.id !== p.id))}>🗑</button>
    </div>
  );
  const none = <p className="perk">Nothing here yet.</p>;

  const calendar = () => {
    const first = month.getDay(), count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const move = n => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
    return (
      <section className="panel cal">
        <div className="thead"><button className="chip" onClick={() => move(-1)}>‹</button><h2>{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h2><button className="chip" onClick={() => move(1)}>›</button></div>
        <div className="days">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <b key={d}>{d}</b>)}
          {Array.from({ length: first }, (_, i) => <span key={'e' + i} />)}
          {Array.from({ length: count }, (_, i) => { const d = iso(new Date(month.getFullYear(), month.getMonth(), i + 1)); return <button key={d} className={(d === day ? 'on' : '') + (plan.some(p => p.date === d) ? ' has' : '')} onClick={() => setDay(d)}>{i + 1}</button>; })}
        </div>
      </section>
    );
  };

  return (
    <div className="vpage tpage">
      <Side active="study-planner" />
      <div className="stack">
        <img className="banner" src="/images/planner-banner.webp" alt="Study Planner: plan, study, track, achieve" />
        <div className="ptabs">{TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
        {tab === 'planner' && (
          <div className="pgrid">
            {calendar()}
            <section className="panel">
              <h2>🗓️ {day === today ? 'Today’s' : day} Study Plan</h2>
              {edit && <form className="auth" onSubmit={saveTask} key={edit.id || 'new'}>
                <input name="task" defaultValue={edit.task} placeholder="What will you study?" required maxLength="120" />
                <select name="subject" defaultValue={edit.subject}>{ALL_SUBJECTS.map(s => <option key={s}>{s}</option>)}</select>
                <input type="date" name="date" defaultValue={edit.date} required /><input type="time" name="time" defaultValue={edit.time} />
                <button className="btn purple">Save</button><button type="button" className="chip" onClick={() => setEdit(null)}>Cancel</button>
              </form>}
              {todays.length ? todays.map(Task) : none}
              <button className="btn purple" onClick={addTask}>+ Add Task</button>
              {todays.length > 0 && <button className="chip" onClick={() => setPlan(plan.filter(p => p.date !== day || !p.done))}>🧹 Clear done</button>}
            </section>
          </div>
        )}
        {tab === 'schedule' && <section className="panel"><h2>🕒 Coming up</h2>{sorted.filter(p => p.date >= today).length ? sorted.filter(p => p.date >= today).map(Task) : none}</section>}
        {tab === 'goals' && <section className="panel auth"><h2>🎯 Weekly Goals</h2>
          {goals.map(g => <div className="perk" key={g.id}>{g.text}: {g.n}/{g.of}<progress value={g.n} max={g.of} />
            <button className="chip" onClick={() => setGoals(goals.map(x => (x.id === g.id ? { ...x, n: Math.min(x.of, x.n + 1) } : x)))}>+1</button>
            <button className="chip" onClick={() => setGoals(goals.filter(x => x.id !== g.id))}>🗑</button></div>)}
          <form onSubmit={submit(f => setGoals([...goals, { id: Date.now(), text: f.text, n: 0, of: +f.of }]))}><input name="text" placeholder="Goal, e.g. Complete 3 chapters" required maxLength="80" /><input name="of" type="number" min="1" max="1000" placeholder="Target number" required /><button className="btn purple">Add goal</button></form>
        </section>}
        {tab === 'habits' && <section className="panel auth"><h2>✅ Daily Habits</h2>
          {habits.map(h => <div className="perk" key={h.id}><label><input type="checkbox" checked={h.days.includes(today)} onChange={() => setHabits(habits.map(x => (x.id === h.id ? { ...x, days: x.days.includes(today) ? x.days.filter(d => d !== today) : [...x.days, today].slice(-100) } : x)))} /> {h.name} • {h.days.length} days</label><button className="chip" onClick={() => setHabits(habits.filter(x => x.id !== h.id))}>🗑</button></div>)}
          <form onSubmit={submit(f => setHabits([...habits, { id: Date.now(), name: f.name, days: [] }]))}><input name="name" placeholder="New habit" required maxLength="60" /><button className="btn purple">Add habit</button></form>
        </section>}
        {tab === 'progress' && <section className="panel auth"><h2>📊 Study Progress</h2>
          <div className="donut" style={{ '--p': percent }}><div><b>{percent}%</b><small>Completed</small></div></div>
          <p className="perk">Tasks completed: {done}/{plan.length}</p>
          {ALL_SUBJECTS.filter(s => plan.some(p => p.subject === s)).map(s => { const all = plan.filter(p => p.subject === s), n = all.filter(p => p.done).length; return <div className="perk" key={s}>{s}: {n}/{all.length}<progress value={n} max={all.length} /></div>; })}
        </section>}
        {tab === 'reminders' && <section className="panel"><h2>🔔 Due today or late</h2><p className="perk">The website cannot ring an alarm. Set one in your phone’s clock.</p>{sorted.filter(p => !p.done && p.date <= today).length ? sorted.filter(p => !p.done && p.date <= today).map(Task) : none}</section>}
        <section className="panel"><h2>⚡ Quick Tools <span className="bigtime">{clockText}</span></h2>
          <button className="chip" onClick={() => setTimer({ left: 1500, on: true, up: false })}>🍅 Pomodoro</button>
          <button className="chip" onClick={() => setTimer({ left: 0, on: true, up: true })}>▶️ Study Timer</button>
          <button className="chip" onClick={() => setTimer({ ...timer, on: !timer.on })}>⏯ Pause / Resume</button>
          <button className="chip" onClick={() => setTab('habits')}>✅ To-Do Habits</button>
          <button className="chip" onClick={addTask}>🔔 Add Reminder</button>
          <button className="chip" onClick={() => setTab('schedule')}>🗓️ Weekly Plan</button>
          <button className="chip" onClick={() => setTab('progress')}>📚 Subject Plan</button>
        </section>
      </div>
    </div>
  );
}
