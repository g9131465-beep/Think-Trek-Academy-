import React, { useEffect, useState } from 'react';

import Page from './Pages.jsx';
import { ANNOUNCEMENTS } from './content.js';
import { useUser } from './Account.jsx';
import ProfilePicker, { Avatar, needsProfile } from './Profile.jsx';
import { WHY } from './why.js';

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const to = name => '#/' + slug(name);
const Ic = ({ n }) => <i className="ic" style={{ backgroundPositionX: (n / 16) * 100 + '%' }} />;

const CLASSES = [['Class 9',0,'violet'],['Class 10',1,'blue'],['Class 11',2,'green'],['Class 12',3,'yellow']];
const SUBJECTS = [[4,'हिंदी','Hindi','pink'],[5,'English','','blue'],[6,'गणित','Maths','violet'],[7,'विज्ञान','Science','green'],[8,'सामाजिक विज्ञान','Social Science','yellow'],['🕉️','संस्कृत','Sanskrit','orange'],[9,'Drawing','','pink']];
const FEATURES = [[10,'Video Lectures','Chapter-wise lessons','pink'],[11,'Notes & PDFs','Handwritten & digital','blue'],[12,'Practice Tests','Chapter & full test','green'],[13,'AI Teacher','Ask any doubt','violet'],[14,'Mind Maps & Flashcards','Visual learning','orange'],['notebook','Digital Notebook','Write & save notes','yellow'],[16,'Study Planner','Plan & track','cyan'],['together','Study Together','Study with friends','pink']];
// [subject, Watch Now area, Notes area] as left, top, width, height in %
const COURSES = [
  ['english', [4.9, 76.8, 45.8, 16.5], [53.6, 76.8, 41.9, 16.4]],
  ['science', [5.3, 77.0, 45.1, 16.4], [53.6, 77.0, 42.0, 15.8]],
  ['hindi', [4.9, 77.0, 46.9, 16.2], [55.1, 77.0, 43.3, 15.8]]
];
const spot = ([left, top, width, height]) => ({ left: left + '%', top: top + '%', width: width + '%', height: height + '%' });
const PERKS = ['UP Board focused content','Easy, exam-oriented explanations','Hindi and English medium','Learn at your own pace'];
const FAQ = [['Who is this platform for?','UP Board students of Class 9 to 12.'],['Is it free?','The plan is to keep learning free for students.'],['Are all features ready?','Not yet. The website is being built in phases.'],['Which languages?','Hindi and English medium.']];

const Panel = ({ title, id, children }) => <section className="panel" id={id}><h2>{title}</h2>{children}</section>;

// [label, position in nav-icons.webp]
const NAV = [['Home', 0], ['Courses', 1], ['Video Lectures', 2], ['Study Materials', 3], ['Tests & Quizzes', 4], ['AI Teacher', 5]];
const NavIcon = ({ n }) => <i className="nicon" style={{ backgroundPositionX: n * 20 + '%' }} />;

function Header() {
  const [q, setQ] = useState('');
  const user = useUser();
  const search = e => { e.preventDefault(); if (q.trim()) location.hash = '#/search?' + encodeURIComponent(q.trim()); };
  const page = location.hash.replace('#/', '');
  const meta = user?.user_metadata;
  return (
    <header>
      <a className="logo" href="#/"><img src="/images/logo.webp" alt="ThinkTrek Academy – Learn, Practice, Revise, Achieve" /></a>
      <nav>{NAV.map(([n, i]) => n === 'Courses'
        ? <details key={n}><summary><NavIcon n={i} />Courses ▾</summary><div>{CLASSES.map(c => <a key={c[0]} href={to(c[0])}>{c[0]}</a>)}<a href="#/courses">All courses</a></div></details>
        : <a key={n} className={page === (n === 'Home' ? '' : slug(n)) ? 'on' : ''} href={n === 'Home' ? '#/' : to(n)}><NavIcon n={i} />{n}</a>)}
      </nav>
      <form onSubmit={search}><input value={q} onChange={e => setQ(e.target.value)} placeholder="🔍 Search chapters, topics..." aria-label="Search" /></form>
      {user ? <a className="me" href="#/student-dashboard" title="My Dashboard"><Avatar n={meta.avatar} size={44} /><b>{meta.nick || 'My Profile'}</b></a>
        : <a className="btn purple" href="#/login">👤 Login / Sign Up</a>}
      {needsProfile(user) && !location.search.includes('reset') && <div className="welcome-box"><section className="panel auth"><h2>👋 Welcome! Make your profile</h2><ProfilePicker user={user} /></section></div>}
    </header>
  );
}

function Home() {
  return (<main>
    <div className="top">
      <div className="hero">
        <div className="copy">
          <span className="pill">UP Board | Class 9 – 12</span>
          <h1>Your Complete <em>Learning Platform</em></h1>
          <p className="tag">Learn • Practice • Revise • Achieve</p>
          <p>Video lectures, notes, quizzes, PYQs, mind maps and AI Teacher, all in one place.</p>
          <a className="btn gold" href="#/courses">Explore Courses →</a>
          <a className="btn ghost" href="#/login">▶ Start Learning Free</a>
        </div>
        <img className="school" src="/images/school.webp" alt="" />
        <img className="stu" src="/images/students.webp" alt="Two students with a notebook and a laptop" />
      </div>
      <aside className="start">
        <h2>Get Started Today 🚀</h2>
        {['▶️ Learn at your pace','📄 Chapter-wise notes','✅ Practice tests & PYQs','🤖 AI doubt solver','📊 Track your progress'].map(x => <p key={x}>{x}<i>✔</i></p>)}
        <a className="btn purple" href="#/login">Create Free Account →</a>
      </aside>
    </div>
    <div className="stats">{[['👥','Class 9–12','UP Board'],['📚','6','Core subjects'],['🌐','2','Mediums'],['🧠','Mind Maps','& Flashcards'],['🎯','Exam','Focused']].map(([i,a,b]) => <div key={b}><span>{i}</span><p><b>{a}</b>{b}</p></div>)}</div>
    <div className="two">
      <Panel title="🎓 Choose Your Class"><div className="grid four">{CLASSES.map(([n,i,c]) => <a key={n} className={'card ' + c} href={to(n)}><b>{n}</b><small>UP Board</small><Ic n={i} /><u>›</u></a>)}</div></Panel>
      <Panel title="📚 Explore Popular Subjects"><div className="grid six">{SUBJECTS.map(([i,n,e,c]) => <a key={n} className={'card ' + c} href={to(e || n)}>{typeof i === 'number' ? <Ic n={i} /> : <span>{i}</span>}<b>{n}</b>{e && <small>({e})</small>}</a>)}</div></Panel>
    </div>
    <Panel title="⚡ Our Top Features"><div className="grid four">{FEATURES.map(([i,n,d,c]) => <a key={n} className={'card row ' + c} href={to(n)}>{typeof i === 'number' ? <Ic n={i} /> : <img className="pic" src={`/images/${i}.webp`} alt="" />}<p><b>{n}</b><small>{d}</small></p></a>)}</div></Panel>
    <Panel title="🔥 Trending Courses"><div className="trend">{COURSES.map(([n, watch, notes]) => <div key={n} className="art"><img src={`/images/course-${n}.webp`} alt={`Class 10 ${n}`} /><a href={`#/class-10-${n}`} style={spot(watch)} aria-label={`Watch ${n} lectures`} /><a href={`#/notes-10-${n}`} style={spot(notes)} aria-label={`${n} notes PDF`} /></div>)}<div className="whycard"><h3>⭐ Why Choose <em>Think Trek Academy?</em></h3>{WHY.map(w => <a key={w.id} href={'#/why-' + w.id}>✅ {w.title}</a>)}</div></div></Panel>
    <Panel title="💬 Student Testimonials"><p className="perk">No reviews yet. Real student reviews will appear here after launch.</p></Panel>
    <Panel title="❓ Frequently Asked Questions">{FAQ.map(([q,a]) => <details className="perk" key={q}><summary>{q}</summary><p>{a}</p></details>)}</Panel>
  </main>);
}

export default function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const f = () => { setHash(location.hash); scrollTo(0, 0); };
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f);
  }, []);
  const page = hash.replace('#/', '');
  return (<>
    <Header />
    {page ? (Page({ path: page }) !== null ? <main><Page key={page} path={page} /></main> : <main><Panel title="🚧 Coming soon"><p className="perk">The “{decodeURIComponent(page).replace('search?', 'search: ').replace(/-/g, ' ')}” page is not built yet. It will be added in a later phase.</p><a className="btn purple" href="#/">← Back to Home</a></Panel></main>) : <>{ANNOUNCEMENTS.length > 0 && <div className="notice">{ANNOUNCEMENTS.slice(-3).map(a => <p key={a.id}>📢 {a.text}</p>)}</div>}<Home /></>}
    <footer><img className="flogo" src="/images/logo.webp" alt="ThinkTrek Academy" /><div>{['Courses','Study Materials','Books & PDFs','Tests & Quizzes','About Us','Contact Us','Privacy'].map(n => <a key={n} href={to(n)}>{n}</a>)}</div><small>© 2026 ThinkTrek Academy</small></footer>
  </>);
}
