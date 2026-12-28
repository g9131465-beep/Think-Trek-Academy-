import React, { useEffect, useRef, useState } from 'react';
import { useUser, db, read, write } from './Account.jsx';
import { Side } from './Pages.jsx';
import { Preview } from './Notes.jsx';
import { CLASSES, subjectsFor } from './data.js';
import Menu from './Menu.jsx';

const MODES = [['📘', 'Concept Explain', 'अवधारणा समझाएँ', 'इस concept को आसान भाषा में समझाइए: ', 'blue'], ['📝', 'Chapter Notes', 'अध्याय के नोट्स', 'इस अध्याय के short notes बनाइए: ', 'pink'], ['❓', 'Question Solution', 'प्रश्न हल करें', 'इस प्रश्न को step by step हल कीजिए: ', 'yellow'], ['✅', 'Practice Test', 'अभ्यास टेस्ट', 'इस topic पर 10 MCQ का practice test बनाइए, उत्तर आख़िर में दीजिए: ', 'green'], ['💡', 'Important Qs', 'महत्वपूर्ण प्रश्न', 'इस अध्याय के महत्वपूर्ण प्रश्न बताइए: ', 'violet'], ['🕸️', 'Mind Map', 'माइंड मैप', 'इस topic का mind map lists के रूप में बनाइए: ', 'cyan']];
const TOOLS = [['📖', 'Chapter Summary', 'इस अध्याय का सारांश लिखिए: '], ['📚', 'Detailed Notes (PDF)', 'इस अध्याय के detailed notes बनाइए: '], ['🕸️', 'Mind Map', MODES[5][3]], ['🃏', 'Flashcards', 'इस topic के flashcards (सवाल और जवाब) बनाइए: '], ['✅', 'Important Questions', MODES[4][3]], ['✏️', 'Test Generator', MODES[3][3]]];
const EXAMPLES = ['प्रकाश का परावर्तन समझाओ', 'A Letter to God का सारांश लिखो', 'द्विघात समीकरण के सूत्र क्या हैं?', 'History Chapter 1 के महत्वपूर्ण प्रश्न'];

export default function Teacher() {
  const user = useUser();
  const [ok, setOk] = useState(() => localStorage.getItem('aiConsent') === 'yes');
  const [cls, setCls] = useState(10);
  const [subject, setSubject] = useState('All subjects');
  const [lang, setLang] = useState('Hindi');
  const [chat, setChat] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [history, setHistory] = useState(() => read('aiHistory', []));
  const [all, setAll] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [full, setFull] = useState(false);
  const box = useRef();
  useEffect(() => { const f = () => setHistory(read('aiHistory', [])); addEventListener('loaded', f); return () => removeEventListener('loaded', f); }, []);

  const keep = list => { setHistory(list); write('aiHistory', list); };
  const fresh = () => { setChat([]); setChatId(null); setError(''); };
  const use = prompt => { setText(prompt); box.current?.focus(); };
  const ask = async question => {
    const q = question.trim();
    if (!q || busy) return;
    const messages = [...chat, { role: 'user', content: q }];
    setChat(messages); setText(''); setError(''); setBusy(true);
    try {
      const { data } = await db.auth.getSession();
      const res = await fetch('/api/teacher', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session?.access_token }, body: JSON.stringify({ messages, cls, subject, lang }) });
      const out = await res.json();
      if (!out.answer) throw new Error(out.error);
      const next = [...messages, { role: 'assistant', content: out.answer }], id = chatId || Date.now();
      setChat(next); setChatId(id);
      keep([{ id, title: next[0].content.slice(0, 50), chat: next.slice(-12).map(m => ({ ...m, content: m.content.slice(0, 4000) })) }, ...history.filter(h => h.id !== id)].slice(0, 15));
    } catch (e) {
      setError(e.message || 'Network problem. Please try again.'); setChat(chat); setText(q);
    }
    setBusy(false);
  };
  const toNotes = m => {
    write('notes', [{ id: Date.now(), title: 'AI: ' + (chat[0]?.content || '').slice(0, 60), subject: subject === 'All subjects' ? 'English' : subject, chapter: '', text: m.content, paper: 'ruled', strokes: [], at: Date.now() }, ...read('notes', [])]);
    location.hash = '#/digital-notebook';
  };
  const speak = () => {
    const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Speech) return setError('Voice typing does not work in this browser. Use the mic on your keyboard.');
    const r = new Speech();
    r.lang = lang === 'Hindi' ? 'hi-IN' : 'en-IN';
    r.onresult = e => setText(t => (t + ' ' + e.results[0][0].transcript).trim());
    r.onerror = () => setError('Could not hear you. Allow the microphone and try again.');
    r.start();
  };

  let gate = null;
  if (user === undefined) gate = <p>Loading…</p>;
  else if (!user) gate = <><p className="perk">Login to ask your doubts.</p><a className="btn purple" href="#/login">Login / Sign Up</a></>;
  else if (!ok) gate = <>
    <p className="perk">AI Teacher sends your question to an AI service (Cloudflare). Do not write your name, phone number, address or other personal details. AI can make mistakes, so check important answers in your textbook.</p>
    <button className="btn purple" onClick={() => { localStorage.setItem('aiConsent', 'yes'); setOk(true); }}>I am 18+, or my parent has agreed</button>
  </>;

  return (
    <div className="vpage tpage">
      <Side active="ai-teacher" />
      <div className="stack">
        <img className="banner" src="/images/teacher-banner.webp" alt="AI Teacher: your personal study assistant" />
        <div className="tutor">
          <img className="tgirl" src="/images/teacher-girl.webp" alt="" />
          <section className={'panel' + (full ? ' full' : '')}>
            {gate || <>
              <div className="thead"><div>
                <select value={cls} onChange={e => { const c = +e.target.value; setCls(c); if (!subjectsFor(c).includes(subject)) setSubject('All subjects'); }}>{CLASSES.map(c => <option key={c} value={c}>Class {c}</option>)}</select>
                <select value={subject} onChange={e => setSubject(e.target.value)}>{['All subjects', ...subjectsFor(cls)].map(s => <option key={s}>{s}</option>)}</select>
                <select value={lang} onChange={e => setLang(e.target.value)}><option>Hindi</option><option>English</option></select>
              </div><Menu full={full} setFull={setFull} /></div>
              <div className="hello"><b>👋 Hi! मैं आपका AI Teacher हूँ!</b><p>आप मुझसे किसी भी विषय, अध्याय, सवाल, नोट्स या परीक्षा की तैयारी के बारे में पूछ सकते हैं।</p></div>
              {!chat.length && <>
                <div className="modes">{MODES.map(([i, en, hi, p, c]) => <button key={en} className={'card ' + c} onClick={() => use(p)}><span>{i}</span><span><b>{en}</b><small>({hi})</small></span></button>)}</div>
                <h3>💡 उदाहरण के लिए पूछें:</h3>
                <div className="examples">{EXAMPLES.map(x => <button key={x} onClick={() => ask(x)}>{x} ›</button>)}</div>
              </>}
              <div className="chat" aria-live="polite">
                {chat.map((m, i) => <div key={i} className={'msg ' + m.role}><Preview text={m.content} />{m.role === 'assistant' && <button className="chip" onClick={() => toNotes(m)}>📓 Save to Notebook / PDF</button>}</div>)}
                {busy && <div className="msg assistant">Teacher सोच रहे हैं…</div>}
              </div>
              {error && <p className="perk" role="alert">{error}</p>}
              <form className="askbar" onSubmit={e => { e.preventDefault(); ask(text); }}>
                <button type="button" aria-label="New chat" onClick={fresh}>＋</button>
                <textarea ref={box} rows="1" maxLength="2000" value={text} onChange={e => setText(e.target.value)} placeholder="कुछ भी पूछिए… (Ask anything…)" />
                <button type="button" aria-label="Speak" onClick={speak}>🎤</button>
                <button className="send" aria-label="Send" disabled={busy}>➤</button>
              </form>
            </>}
          </section>
          <div className="stack tside">
            <section className="panel"><h2 className="toolhead">⭐ Study Tools with AI</h2>{TOOLS.map(([i, l, p]) => <button className="lesson" key={l} onClick={() => use(p)}>{i} {l}</button>)}</section>
            <section className="panel"><div className="thead"><h2>🕒 My AI History</h2>{history.length > 4 && <button className="chip" onClick={() => setAll(!all)}>{all ? 'Less' : 'View All →'}</button>}</div>
              {!history.length && <p>No questions yet.</p>}
              {history.slice(0, all ? 15 : 4).map(h => <div className="task violet" key={h.id}><span onClick={() => { setChat(h.chat); setChatId(h.id); }}>💬 {h.title}</span><button aria-label="Delete" onClick={() => { keep(history.filter(x => x.id !== h.id)); if (h.id === chatId) fresh(); }}>🗑</button></div>)}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
