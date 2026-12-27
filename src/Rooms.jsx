import React, { useEffect, useRef, useState } from 'react';
import { useUser, db } from './Account.jsx';
import { Side } from './Pages.jsx';
import { ALL_SUBJECTS } from './data.js';
import Menu from './Menu.jsx';
import Focus, { clock, Music, Rules } from './Focus.jsx';

const nickname = user => user.user_metadata.nick || '';
const Avatar = ({ name }) => <i className="avatar" style={{ background: `hsl(${[...name].reduce((n, c) => n + c.charCodeAt(0) * 37, 0) % 360} 75% 62%)` }}>{name[0]?.toUpperCase()}</i>;

function Nickname({ user }) {
  const [error, setError] = useState('');
  const save = async e => {
    e.preventDefault();
    const nick = e.target.nick.value.trim();
    const real = (user.user_metadata.name || '').toLowerCase().split(' ').filter(w => w.length > 2);
    if (real.some(w => nick.toLowerCase().includes(w))) return setError('Please do not use your real name.');
    const r = await db.auth.updateUser({ data: { nick } });
    if (r.error) setError(r.error.message);
  };
  return (
    <section className="panel auth">
      <h2>🎭 {nickname(user) ? 'Change nickname' : 'Choose a nickname'}</h2>
      <p className="perk">Others see only this nickname. Do not use your real name.</p>
      <form onSubmit={save}><input name="nick" defaultValue={nickname(user)} placeholder="Nickname" required minLength="3" maxLength="20" /><button className="btn purple">Save</button></form>
      {error && <p className="perk" role="alert">{error}</p>}
    </section>
  );
}

function Lobby({ user }) {
  const [rooms, setRooms] = useState([]);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState(0);
  const [rename, setRename] = useState(false);
  useEffect(() => { db.from('rooms').select('*').order('created_at', { ascending: false }).limit(50).then(({ data, error }) => { if (error) setError(error.message); setRooms(data || []); }); }, []);
  const create = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const { data, error } = await db.from('rooms').insert({ name: f.name.trim(), subject: `Class ${f.cls} • ${f.subject}`, is_public: f.kind === 'public' }).select().single();
    if (error) return setError(error.message);
    location.hash = '#/study-room-' + data.id;
  };
  const list = rooms.filter(r => !filter || r.subject.startsWith(`Class ${filter} `));
  const scroll = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  return (
    <div className="sgrid">
      <section className="panel" id="rooms">
        <div className="thead"><h2>📡 Join a Study Room</h2><button className="btn purple" onClick={() => setCreating(!creating)}>+ Create Room</button></div>
        {creating && <form className="auth" onSubmit={create}>
          <input name="name" placeholder="Room name" required maxLength="60" />
          <select name="cls">{[10, 9, 11, 12].map(c => <option key={c} value={c}>Class {c}</option>)}</select>
          <select name="subject">{ALL_SUBJECTS.map(s => <option key={s}>{s}</option>)}</select>
          <select name="kind"><option value="private">🔒 Private (invite link only)</option><option value="public">🌍 Public</option></select>
          <button className="btn purple">Create</button>
        </form>}
        {[0, 9, 10, 11, 12].map(c => <button key={c} className={'chip' + (c === filter ? ' sel' : '')} onClick={() => setFilter(c)}>{c ? 'Class ' + c : 'All Rooms'}</button>)}
        {error && <p className="perk" role="alert">{error}</p>}
        {!list.length && <p className="perk">No rooms yet. Create the first one.</p>}
        {list.map((r, i) => <div key={r.id} className={'task ' + ['green', 'pink', 'blue', 'yellow', 'violet'][i % 5]}><span><b>{r.is_public ? '🌍' : '🔒'} {r.name}</b><small>{r.subject}</small></span><a className="join" href={'#/study-room-' + r.id}>Join</a></div>)}
      </section>
      <div className="stack">
        <section className="panel"><h2>🟢 Focus Desk</h2><Focus /></section>
        <button className="chip" onClick={() => setRename(!rename)}>🎭 {nickname(user)} – change nickname</button>
        {rename && <Nickname user={user} />}
      </div>
      <div className="stack">
        <section className="panel"><h2>🧰 Study Tools</h2><div className="quick"><a className="card pink" href="#/study-planner">🍅 Pomodoro</a><a className="card green" href="#/study-planner">📝 To-Do List</a><a className="card yellow" href="#/student-dashboard">🎯 Study Goals</a><Music /></div></section>
        <Rules />
      </div>
    </div>
  );
}

function Room({ id, user }) {
  const [state, setState] = useState(null); // { room, members, messages, goals }
  const [online, setOnline] = useState([]);
  const [note, setNote] = useState('Joining…');
  const [now, setNow] = useState(Date.now());
  const [study, setStudy] = useState(0);
  const [running, setRunning] = useState(false);
  const [full, setFull] = useState(false);
  const channel = useRef();

  const load = async () => {
    const [room, members, messages, goals] = await Promise.all([
      db.from('rooms').select('*').eq('id', id).maybeSingle(),
      db.from('members').select('*').eq('room_id', id),
      db.from('messages').select('*').eq('room_id', id).order('id', { ascending: false }).limit(100),
      db.from('goals').select('*').eq('room_id', id).order('id')
    ]);
    const me = members.data?.find(m => m.user_id === user.id);
    if (!room.data || !me || me.banned) { setState(null); setNote('This room is not available to you.'); return false; }
    setState({ room: room.data, members: members.data, messages: (messages.data || []).reverse(), goals: goals.data || [] });
    return true;
  };

  useEffect(() => {
    let dead = false, poll;
    (async () => {
      // a second join fails harmlessly on the primary key; a removed student stays removed
      await db.from('members').insert({ room_id: id, name: nickname(user) });
      if (dead || !(await load())) return;
      await db.realtime.setAuth();
      if (dead) return;
      const c = db.channel('room:' + id, { config: { private: true, presence: { key: user.id } } });
      c.on('presence', { event: 'sync' }, () => setOnline(Object.values(c.presenceState()).map(p => ({ id: p[0].id, name: p[0].name }))))
        .on('broadcast', { event: 'refresh' }, load)
        .subscribe(s => { if (s === 'SUBSCRIBED') c.track({ id: user.id, name: nickname(user) }); });
      channel.current = c;
      poll = setInterval(load, 15000);
    })();
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => { dead = true; clearInterval(poll); clearInterval(tick); if (channel.current) db.removeChannel(channel.current); };
  }, [id]);
  useEffect(() => { if (!running) return; const t = setInterval(() => setStudy(s => s + 1), 1000); return () => clearInterval(t); }, [running]);

  if (!state) return <section className="panel"><h2>{note}</h2><a className="chip" href="#/study-together">← All rooms</a></section>;
  const { room, members, messages, goals } = state;
  const owner = room.owner === user.id;
  const act = async query => {
    const { error } = await query;
    if (error) return alert(error.message);
    await load(); channel.current?.send({ type: 'broadcast', event: 'refresh', payload: {} });
  };
  const field = (e, fn) => { e.preventDefault(); const v = e.target.v.value.trim(); if (v) { e.target.reset(); act(fn(v)); } };
  const left = room.timer_end ? Math.max(0, Math.round((new Date(room.timer_end) - now) / 1000)) : 0;
  const start = (label, min) => act(db.from('rooms').update({ timer_label: label, timer_end: min ? new Date(Date.now() + min * 60000).toISOString() : null }).eq('id', id));
  const invite = async () => {
    const link = location.origin + '/#/study-room-' + id;
    try { if (navigator.share) await navigator.share({ title: room.name, url: link }); else { await navigator.clipboard.writeText(link); alert('Invite link copied'); } } catch {}
  };

  return (
    <div className={'stack' + (full ? ' full' : '')}>
      <section className="welcome">
        <div className="thead"><h2>{room.is_public ? '🌍' : '🔒'} {room.name}</h2><Menu full={full} setFull={setFull} /></div>
        <p>{room.subject} • You are the {owner ? 'owner' : 'participant'}</p>
        <button className="chip" onClick={invite}>🔗 Invite link</button>
        <a className="chip" href="#/study-together">← Leave page</a>
        {owner && <button className="chip" onClick={async () => { if (confirmDelete()) { await db.from('rooms').delete().eq('id', id); location.hash = '#/study-together'; } }}>🗑 Delete room</button>}
      </section>
      <div className="tgrid">
        <div className="stack">
          <section className="panel"><Focus /><div className="people">{online.map(p => <span key={p.id}><Avatar name={p.name || 'S'} />{p.id === user.id ? 'You' : p.name}</span>)}</div></section>
          <section className="panel">
            <h2>💬 Group chat</h2>
            <p className="perk">Stay kind. Never share your phone number, address, school or passwords. Tell a trusted adult if someone makes you uncomfortable.</p>
            <div className="chat">
              {messages.map(m => (
                <div key={m.id} className={'msg ' + (m.user_id === user.id ? 'user' : 'assistant')}>
                  <b>{m.name}</b><p>{m.text}</p>
                  {(owner || m.user_id === user.id) && <button className="chip" onClick={() => act(db.from('messages').delete().eq('id', m.id))}>Delete</button>}
                  {m.user_id !== user.id && <button className="chip" onClick={async () => { const { error } = await db.from('reports').insert({ room_id: id, text: m.name + ': ' + m.text }); alert(error ? error.message : 'Reported'); }}>🚩 Report</button>}
                </div>
              ))}
            </div>
            <form className="ask" onSubmit={e => field(e, v => db.from('messages').insert({ room_id: id, name: nickname(user), text: v }))}><input name="v" maxLength="500" placeholder="Message…" /><button className="btn purple">Send</button></form>
          </section>
        </div>
        <div className="stack">
          <section className="panel">
            <h2>⏱ Focus session</h2>
            <p className="bigtime">{clock(left)}</p><p>{left ? room.timer_label : 'No session running'}</p>
            {owner ? <><button className="chip" onClick={() => start('Pomodoro: focus', 25)}>🍅 25 min</button><button className="chip" onClick={() => start('Short break', 5)}>☕ 5 min</button><button className="chip" onClick={() => start('Long focus', 50)}>🎯 50 min</button><button className="chip" onClick={() => start(null, 0)}>Stop</button></> : <small>The owner starts the session.</small>}
            <p>My study time: <b>{clock(study)}</b> <button className="chip" onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Start'}</button></p>
          </section>
          <section className="panel">
            <h2>🟢 Online now ({online.length})</h2>
            {online.map(p => <p className="perk" key={p.id}>{p.name} {p.id === room.owner && '👑'} {owner && p.id !== user.id && members.some(m => m.user_id === p.id && !m.banned) && <button className="chip" onClick={() => act(db.from('members').update({ banned: true }).eq('room_id', id).eq('user_id', p.id))}>Remove</button>}</p>)}
          </section>
          <section className="panel"><div className="quick"><Music /><a className="card green" href="#/study-planner">📝 To-Do List</a></div></section>
          <Rules />
          <section className="panel">
            <h2>🎯 Shared goals</h2>
            {goals.map(g => <label className="perk" key={g.id}><input type="checkbox" checked={g.done} onChange={() => act(db.from('goals').update({ done: !g.done }).eq('id', g.id))} /> {g.text}</label>)}
            <form className="ask" onSubmit={e => field(e, v => db.from('goals').insert({ room_id: id, text: v }))}><input name="v" maxLength="120" placeholder="Add a goal" /><button className="btn purple">Add</button></form>
          </section>
        </div>
      </div>
    </div>
  );
}

// two taps within 4 seconds, without a browser dialog
let asked = 0;
function confirmDelete() {
  if (Date.now() - asked < 4000) return true;
  asked = Date.now(); alert('Tap “Delete room” again to delete it.'); return false;
}

export default function Rooms({ id }) {
  const user = useUser();
  return (
    <div className="vpage tpage">
      <Side active="study-together" />
      <div className="stack">
        {user === undefined ? <section className="panel"><h2>Loading…</h2></section>
          : !user ? <section className="panel auth"><h2>👥 Study Together</h2><p className="perk">Login to join study rooms. If you came from an invite link, open it again after login.</p><a className="btn purple" href="#/login">Login / Sign Up</a></section>
          : !nickname(user) ? <Nickname user={user} />
          : id ? <Room key={id} id={id} user={user} /> : <><img className="banner" src="/images/together-banner.webp" alt="Study Together" /><Lobby user={user} /></>}
      </div>
    </div>
  );
}
