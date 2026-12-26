import React, { useEffect, useState } from 'react';
import { QUESTIONS } from './quiz-data.js';
import { read, write } from './Account.jsx';

const SECONDS = 60; // per question
const TYPES = ['Chapter', 'Subject', 'Mock Test', 'PYQ'];

function makeTests(type) {
  const groups = {};
  QUESTIONS.filter(q => type !== 'PYQ' || q.pyq).forEach(q => {
    const name = type === 'Chapter' ? `Class ${q.cls} ${q.subject}: ${q.chapter}`
      : type === 'Subject' ? `Class ${q.cls} ${q.subject} quiz`
      : type === 'Mock Test' ? `Class ${q.cls} mock test`
      : `Class ${q.cls} ${q.subject} PYQ ${q.pyq}`;
    (groups[name] ||= { name, cls: q.cls, list: [] }).list.push(q);
  });
  return Object.values(groups);
}

function Attempt({ test, finish }) {
  const [ans, setAns] = useState({});
  const [i, setI] = useState(0);
  const [end] = useState(() => Date.now() + test.list.length * SECONDS * 1000);
  const [left, setLeft] = useState(test.list.length * SECONDS);
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 500);
    return () => clearInterval(t);
  }, [end]);
  useEffect(() => { if (left === 0) finish(ans); }, [left]);
  const q = test.list[i];
  return (
    <section className="panel auth">
      <h2>{test.name}</h2>
      <p className="timer">⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} • {Object.keys(ans).length}/{test.list.length} answered</p>
      <h3>{i + 1}. {q.q}</h3>
      {q.options.map((o, n) => <button key={n} className={'option' + (ans[q.id] === n ? ' on' : '')} onClick={() => setAns({ ...ans, [q.id]: n })}>{o}</button>)}
      <button className="chip" disabled={i === 0} onClick={() => setI(i - 1)}>← Previous</button>
      <button className="chip" disabled={i === test.list.length - 1} onClick={() => setI(i + 1)}>Next →</button>
      <button className="btn purple" onClick={() => (ask ? finish(ans) : setAsk(true))}>{ask ? 'Tap again to submit' : 'Submit test'}</button>
    </section>
  );
}

function Result({ record, back }) {
  const [onlyWrong, setOnly] = useState(false);
  const list = record.ids.map(id => QUESTIONS.find(q => q.id === id)).filter(Boolean);
  return (
    <section className="panel auth">
      <h2>🏆 {record.score}/{record.total} ({Math.round((record.score / record.total) * 100)}%)</h2>
      <p>{record.name}</p>
      <button className="chip" onClick={() => setOnly(!onlyWrong)}>{onlyWrong ? 'Show all' : 'Show only incorrect'}</button>
      <button className="chip" onClick={back}>Back to tests</button>
      {list.filter(q => !onlyWrong || record.ans[q.id] !== q.answer).map(q => (
        <div className="perk" key={q.id}>
          <b>{q.q}</b>
          <p>{record.ans[q.id] === q.answer ? '✅' : '❌'} Your answer: {q.options[record.ans[q.id]] ?? 'Not answered'}</p>
          <p>✔ Correct: {q.options[q.answer]}</p>
          <p>💡 {q.why}</p>
        </div>
      ))}
    </section>
  );
}

export default function Quiz() {
  const [type, setType] = useState('Chapter');
  const [cls, setCls] = useState('');
  const [test, setTest] = useState(null);
  const [record, setRecord] = useState(null);
  const [, refresh] = useState(0);
  useEffect(() => {
    const f = () => refresh(n => n + 1);
    addEventListener('loaded', f); return () => removeEventListener('loaded', f);
  }, []);
  const history = read('quizHistory', []);
  const finish = ans => {
    const r = { at: Date.now(), name: test.name, total: test.list.length, ids: test.list.map(q => q.id), ans, score: test.list.filter(q => ans[q.id] === q.answer).length };
    write('quizHistory', [r, ...read('quizHistory', [])].slice(0, 100));
    setTest(null); setRecord(r); scrollTo(0, 0);
  };
  if (test) return <Attempt test={test} finish={finish} />;
  if (record) return <Result record={record} back={() => setRecord(null)} />;
  const tests = makeTests(type).filter(t => !cls || t.cls === +cls);
  const pct = list => Math.round((100 * list.reduce((s, r) => s + r.score, 0)) / list.reduce((s, r) => s + r.total, 0));
  const names = [...new Set(history.map(r => r.name))];
  return (
    <div className="stack">
      <section className="welcome"><h2>🏆 Tests & Quizzes</h2><p>Timed tests with instant score and explanations.</p></section>
      <section className="panel">
        {TYPES.map(t => <button key={t} className={'chip' + (t === type ? ' sel' : '')} onClick={() => setType(t)}>{t}</button>)}
        <div className="filters"><select value={cls} onChange={e => setCls(e.target.value)}><option value="">All classes</option>{[9, 10, 11, 12].map(c => <option key={c} value={c}>Class {c}</option>)}</select></div>
        {!tests.length && <p className="perk">Questions will be added soon.</p>}
        {tests.map(t => <div className="perk" key={t.name}><b>{t.name}</b><p>{t.list.length} questions • {t.list.length} minutes</p><button className="btn purple" onClick={() => setTest(t)}>Start test</button></div>)}
      </section>
      <section className="panel">
        <h2>📊 My performance</h2>
        {!history.length ? <p>No test attempted yet.</p> : <>
          <p>Attempts: {history.length} • Average: {pct(history)}% • Best: {Math.max(...history.map(r => Math.round((100 * r.score) / r.total)))}%</p>
          {names.map(n => { const p = pct(history.filter(r => r.name === n)); return <div key={n}>{n}: {p}%<progress value={p} max="100" /></div>; })}
          <h3>Quiz history</h3>
          {history.map(r => <button key={r.at} className="lesson" onClick={() => setRecord(r)}>{r.name} — {r.score}/{r.total}<small>{new Date(r.at).toLocaleString('en-IN')}</small></button>)}
        </>}
      </section>
    </div>
  );
}
