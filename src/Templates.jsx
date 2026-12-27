import React, { useEffect, useState } from 'react';
import { db } from './Account.jsx';

export default function Templates() {
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState('');
  const load = () => db.from('templates').select('*').order('id').then(({ data, error }) => { setRows(data || []); if (error) setMsg(error.message); });
  useEffect(() => { load(); }, []);
  const add = e => {
    e.preventDefault();
    const form = e.target, file = form.pic.files[0], img = new Image();
    img.onerror = () => setMsg('This picture could not be opened.');
    img.onload = async () => {
      const k = Math.min(1, 1000 / img.width), c = document.createElement('canvas');
      c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const { error } = await db.from('templates').insert({ name: form.label.value.trim(), image: c.toDataURL('image/jpeg', 0.7) });
      setMsg(error ? error.message : 'Added.'); if (!error) { form.reset(); load(); }
    };
    img.src = URL.createObjectURL(file);
  };
  return (
    <section className="panel auth">
      <h2>📚 Page Templates</h2>
      <form onSubmit={add}><input name="label" placeholder="Template name" required maxLength="40" /><input type="file" name="pic" accept="image/*" required /><button className="btn purple">Add template</button></form>
      {msg && <p className="perk">{msg}</p>}
      {rows.map(t => <p className="perk" key={t.id}><img src={t.image} alt="" width="60" /> {t.name} <button className="chip" onClick={async () => { await db.from('templates').delete().eq('id', t.id); load(); }}>🗑 Delete</button></p>)}
    </section>
  );
}
