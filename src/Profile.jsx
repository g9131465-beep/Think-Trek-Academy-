import React, { useState } from 'react';
import { db } from './Account.jsx';

// pictures 0–3 are girls, 4–7 are boys (order in avatars.webp)
export const Avatar = ({ n, size = 46 }) => <i className="pfp" style={{ width: size, height: size, backgroundPositionX: ((n || 0) / 7) * 100 + '%' }} />;
export const needsProfile = user => user && (!user.user_metadata.nick || user.user_metadata.avatar === undefined);

const A = ['Blue', 'Happy', 'Bright', 'Smart', 'Cool', 'Lucky', 'Brave', 'Quick'];
const B = ['Star', 'Tiger', 'Panda', 'Comet', 'Lotus', 'Falcon', 'River', 'Rocket'];
const pick = l => l[Math.floor(Math.random() * l.length)];
const random = () => pick(A) + pick(B) + (10 + Math.floor(Math.random() * 90));

export default function ProfilePicker({ user }) {
  const [nick, setNick] = useState(user.user_metadata.nick || random);
  const [av, setAv] = useState(user.user_metadata.avatar ?? 0);
  const [boys, setBoys] = useState(av > 3);
  const [msg, setMsg] = useState('');
  const save = async e => {
    e.preventDefault();
    const name = nick.trim();
    const real = (user.user_metadata.name || '').toLowerCase().split(' ').filter(w => w.length > 2);
    if (real.some(w => name.toLowerCase().includes(w))) return setMsg('Please do not use your real name.');
    const { error } = await db.auth.updateUser({ data: { nick: name, avatar: av } });
    setMsg(error ? error.message : 'Saved.');
  };
  return (
    <form className="picker" onSubmit={save}>
      <Avatar n={av} size={110} />
      <div>
        <button type="button" className={'chip' + (!boys ? ' sel' : '')} onClick={() => setBoys(false)}>👧 Girls</button>
        <button type="button" className={'chip' + (boys ? ' sel' : '')} onClick={() => setBoys(true)}>👦 Boys</button>
      </div>
      <div className="choices">{[0, 1, 2, 3].map(i => i + (boys ? 4 : 0)).map(n => <button type="button" key={n} aria-label={'Picture ' + (n + 1)} className={n === av ? 'on' : ''} onClick={() => setAv(n)}><Avatar n={n} size={64} /></button>)}</div>
      <label>Nickname (others see this)<input value={nick} onChange={e => setNick(e.target.value)} required minLength="3" maxLength="20" /></label>
      <button type="button" className="chip" onClick={() => setNick(random())}>🎲 New nickname</button>
      <button className="btn purple">Save profile</button>
      {msg && <p className="perk" role="status">{msg}</p>}
    </form>
  );
}
