import React, { useEffect, useRef, useState } from 'react';
export const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// picture of the study desk with a personal focus timer on it
export default function Focus() {
  const [min, setMin] = useState(25);
  const [left, setLeft] = useState(1500);
  const [on, setOn] = useState(false);
  useEffect(() => { if (!on) return; const t = setInterval(() => setLeft(s => Math.max(0, s - 1)), 1000); return () => clearInterval(t); }, [on]);
  useEffect(() => { if (!left) setOn(false); }, [left]);
  const reset = m => { setMin(m); setLeft(m * 60); setOn(false); };
  return (
    <div className="desk">
      <img src="/images/study-girl.webp" alt="Study together, stay focused" />
      <div className="fcard">
        <small>Focus Timer ⏱</small><b>{clock(left)}</b>
        <button aria-label="Start or pause" onClick={() => setOn(!on && left > 0)}>{on ? '⏸' : '▶'}</button>
        <button aria-label="Reset" onClick={() => reset(min)}>↺</button>
        <button aria-label="Change length" onClick={() => reset(min === 25 ? 50 : min === 50 ? 5 : 25)}>⚙</button>
      </div>
    </div>
  );
}

// soft noise made in the browser, so no music file is needed
export function Music() {
  const ctx = useRef();
  const [on, setOn] = useState(false);
  useEffect(() => () => ctx.current?.close(), []);
  const toggle = () => {
    if (on) { ctx.current.close(); ctx.current = null; return setOn(false); }
    const a = new AudioContext(), buf = a.createBuffer(1, a.sampleRate * 3, a.sampleRate), d = buf.getChannelData(0);
    let v = 0;
    for (let i = 0; i < d.length; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 1.5; }
    const src = a.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(a.destination); src.start();
    ctx.current = a; setOn(true);
  };
  return <button className="card blue" onClick={toggle}>🎧 {on ? 'Stop sound' : 'Focus sound'}</button>;
}

export const Rules = () => <section className="panel"><h2>🛡️ Study Rules</h2>{['Respect everyone', 'Keep the room distraction-free', 'No personal information', 'Be a positive study partner'].map(r => <p className="stat" key={r}>✅ {r}</p>)}</section>;
