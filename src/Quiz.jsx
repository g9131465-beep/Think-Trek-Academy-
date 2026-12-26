import React, { useEffect, useState } from 'react';
import { QUESTIONS } from './quiz-data.js';
import { read, write } from './Account.jsx';
import { Side } from './Pages.jsx';
import { subjectsFor } from './data.js';

const SECONDS = 60; // per question
// [key, title, hint, colour]; the first four match the icons in test-icons.webp
const TYPES = [['chapter', 'Chapter-wise Test', 'Test your chapter learning', 'pink'], ['quick', 'Quick Quiz', '5–10 min practice', 'blue'], ['unit', 'Unit Test', 'Multiple chapters together', 'orange'], ['mock', 'Full Mock Test', 'All subjects together', 'green']];
const SUBJECTS = [[4, 'Hindi', 'pink'], [5, 'English', 'blue'], [6, 'Maths', 'violet'], [7, 'Science', 'green'], [8, 'Social Science', 'orange'], [9, 'Drawing', 'pink']];

function makeTests(type, cls, sub) {
  const groups = {};
  QUESTIONS.filter(q => q.cls === cls && (!sub || q.subject === sub) && (type !== 'pyq' || q.pyq)).forEach(q => {
    const name = type === 'chapter' ? `${q.subject}: ${q.chapter}`
      : type === 'quick' ? `${q.subject} quick quiz`
      : type === 'unit' ? `${q.subject} unit test`
      : type === 'mock' ? `Class ${cls} mock test`
      : `${q.subject} PYQ ${q.pyq}`;
    (groups[name] ||= { name: `Class ${cls} ${name}`, list: [] }).list.push(q);
  });
  return Object.values(groups).map(t => (type === 'quick' ? { ...t, list: t.list.slice(0, 10) } : t));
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
  const [cls, setCls] = useState(10);
  const [pick, setPick] = useState(null); // { type, sub }
  const [all, setAll] = useState(false);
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
    write('quizHistory', [r, ...history].slice(0, 100));
    setTest(null); setRecord(r); scrollTo(0, 0);
  };
  if (test) return <Attempt test={test} finish={finish} />;
  if (record) return <Result record={record} back={() => setRecord(null)} />;

  const sum = f => history.reduce((s, r) => s + f(r), 0);
  const percent = history.map(r => Math.round((100 * r.score) / r.total));
  const average = history.length ? Math.round(percent.reduce((a, b) => a + b, 0) / history.length) : 0;
  const overall = history.length ? Math.round((100 * sum(r => r.score)) / sum(r => r.total)) : 0;
  const answered = sum(r => Object.keys(r.ans).length);
  const stats = [['✅', 'Tests Attempted', history.length], ['🏆', 'Average Score', average + '%'], ['📈', 'Best Score', Math.max(0, ...percent) + '%'], ['🎯', 'Accuracy', (answered ? Math.round((100 * sum(r => r.score)) / answered) : 0) + '%']];
  const tests = pick && makeTests(pick.type, cls, pick.sub);
  const choose = next => { setPick(next); setTimeout(() => document.getElementById('test-list')?.scrollIntoView({ behavior: 'smooth' }), 50); };

  return (
    <div className="vpage tpage">
      <Side active="tests-quizzes" />
      <div className="stack">
        <img className="banner" src="/images/test-banner.webp" alt="Tests & Quizzes: practice, assess, improve" />
        <div className="tgrid">
          <div className="stack">
            <section className="panel">
              <h2>🎯 Choose Test Type</h2>
              <div className="types">{TYPES.map(([key, title, hint, c], i) => <button key={key} className={'type ' + c} onClick={() => choose({ type: key })}><i style={{ backgroundPositionX: (i / 3) * 100 + '%' }} /><b>{title}</b><small>{hint}</small><u>➜</u></button>)}</div>
              <button className="chip" onClick={() => choose({ type: 'pyq' })}>📜 Previous Year Questions</button>
            </section>
            {tests && (
              <section className="panel" id="test-list">
                <h2>📝 {pick.sub || TYPES.find(t => t[0] === pick.type)?.[1] || 'Previous Year Questions'} – Class {cls}</h2>
                {!tests.length && <p className="perk">Questions will be added soon.</p>}
                {tests.map(t => <div className="perk" key={t.name}><b>{t.name}</b><p>{t.list.length} questions • {t.list.length} minutes</p><button className="btn purple" onClick={() => setTest(t)}>Start test</button></div>)}
              </section>
            )}
            <section className="panel">
              <div className="thead"><h2>📚 Subject-wise Tests – Class {cls}</h2><select value={cls} onChange={e => { setCls(+e.target.value); setPick(null); }}>{[9, 10, 11, 12].map(c => <option key={c} value={c}>Class {c}</option>)}</select></div>
              <div className="subjects">{SUBJECTS.filter(s => subjectsFor(cls).includes(s[1])).map(([icon, name, c]) => { const n = makeTests('chapter', cls, name).length; return <button key={name} className={'type row ' + c} onClick={() => choose({ type: 'chapter', sub: name })}><i className="sp" style={{ backgroundPositionX: (icon / 16) * 100 + '%' }} /><span><b>{name}</b><small>{n} {n === 1 ? 'Test' : 'Tests'}</small></span><u>➜</u></button>; })}</div>
            </section>
          </div>
          <div className="stack">
            <section className="panel">
              <h2>📊 My Test Performance</h2>
              <div className="donut" style={{ '--p': overall }}><div><b>{overall}%</b><small>Overall Score</small></div></div>
              {stats.map(([i, label, v]) => <p className="stat" key={label}><span>{i} {label}</span><b>{v}</b></p>)}
            </section>
            <section className="panel">
              <div className="thead"><h2>🕒 Recent Tests</h2>{history.length > 3 && <button className="chip" onClick={() => setAll(!all)}>{all ? 'Show less' : 'View All →'}</button>}</div>
              {!history.length && <p>No test attempted yet.</p>}
              {history.slice(0, all ? 100 : 3).map(r => <button key={r.at} className="lesson recent" onClick={() => setRecord(r)}><span>📋 {r.name}<small>{r.total} Q • {new Date(r.at).toLocaleDateString('en-IN')}</small></span><i>{r.score}/{r.total}</i></button>)}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
