import React, { useState } from 'react';
import { useUser, db } from './Account.jsx';
import { Side } from './Pages.jsx';
import { Preview } from './Notes.jsx';
import { CLASSES, subjectsFor } from './data.js';
import Menu from './Menu.jsx';

export default function Teacher() {
  const user = useUser();
  const [ok, setOk] = useState(() => localStorage.getItem('aiConsent') === 'yes');
  const [cls, setCls] = useState(10);
  const [subject, setSubject] = useState('All subjects');
  const [lang, setLang] = useState('Hindi');
  const [chat, setChat] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [full, setFull] = useState(false);

  const ask = async question => {
    const q = question.trim();
    if (!q || busy) return;
    const messages = [...chat, { role: 'user', content: q }];
    setChat(messages); setText(''); setError(''); setBusy(true);
    try {
      const { data } = await db.auth.getSession();
      const res = await fetch('/api/teacher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session?.access_token },
        body: JSON.stringify({ messages, cls, subject, lang })
      });
      const out = await res.json();
      if (!out.answer) throw new Error(out.error);
      setChat([...messages, { role: 'assistant', content: out.answer }]);
    } catch (e) {
      setError(e.message || 'Network problem. Please try again.'); setChat(chat); setText(q);
    }
    setBusy(false);
  };

  let gate = null;
  if (user === undefined) gate = <p>Loading…</p>;
  else if (!user) gate = <><p className="perk">Login to ask your doubts.</p><a className="btn purple" href="#/login">Login / Sign Up</a></>;
  else if (!ok) gate = <>
    <p className="perk">AI Teacher sends your question to an AI service (Cloudflare Workers AI). Do not write your name, phone number, address or other personal details. AI can make mistakes, so check important answers in your textbook.</p>
    <button className="btn purple" onClick={() => { localStorage.setItem('aiConsent', 'yes'); setOk(true); }}>I am 18+, or my parent has agreed</button>
  </>;

  return (
    <div className="vpage tpage">
      <Side active="ai-teacher" />
      <div className="stack">
        <section className="welcome"><h2>🤖 AI Teacher</h2><p>अपना doubt पूछें, step by step समझें।</p></section>
        <section className={'panel' + (full ? ' full' : '')}>
          {gate || <>
            <div className="thead">
              <div>
                <select value={cls} onChange={e => { const c = +e.target.value; setCls(c); if (subject !== 'All subjects' && !subjectsFor(c).includes(subject)) setSubject('All subjects'); }}>{CLASSES.map(c => <option key={c} value={c}>Class {c}</option>)}</select>
                <select value={subject} onChange={e => setSubject(e.target.value)}>{['All subjects', ...subjectsFor(cls)].map(s => <option key={s}>{s}</option>)}</select>
                <select value={lang} onChange={e => setLang(e.target.value)}><option>Hindi</option><option>English</option></select>
                <button className="chip" onClick={() => { setChat([]); setError(''); }}>New chat</button>
              </div>
              <Menu full={full} setFull={setFull} />
            </div>
            <div className="chat" aria-live="polite">
              {!chat.length && ['प्रकाश का परावर्तन समझाइए', 'वास्तविक संख्याएँ क्या होती हैं?', 'Explain the poem Dust of Snow', 'भारत में राष्ट्रवाद समझाइए', 'संज्ञा के कितने भेद हैं?'].map(s => <button key={s} className="chip" onClick={() => ask(s)}>{s}</button>)}
              {chat.map((m, i) => <div key={i} className={'msg ' + m.role}><Preview text={m.content} /></div>)}
              {busy && <div className="msg assistant">Teacher सोच रहे हैं…</div>}
            </div>
            {error && <p className="perk" role="alert">{error}</p>}
            <form className="ask" onSubmit={e => { e.preventDefault(); ask(text); }}>
              <textarea rows="2" maxLength="2000" value={text} onChange={e => setText(e.target.value)} placeholder="अपना सवाल लिखें…" />
              <button className="btn purple" disabled={busy}>Ask ➜</button>
            </form>
          </>}
        </section>
      </div>
    </div>
  );
}
