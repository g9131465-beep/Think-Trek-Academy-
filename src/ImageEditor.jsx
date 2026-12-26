import React, { useEffect, useRef, useState } from 'react';

// crop or erase one picture on a canvas
export default function ImageEditor({ src, done, cancel }) {
  const ref = useRef();
  const [mode, setMode] = useState('crop');
  const [box, setBox] = useState(null);
  const from = useRef(null);
  const load = url => { const i = new Image(); i.onload = () => { const c = ref.current; c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); }; i.src = url; };
  useEffect(() => { load(src); }, [src]);
  const at = e => { const c = ref.current, r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  const erase = p => { const g = ref.current.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(p[0], p[1], ref.current.width / 30, 0, 7); g.fill(); };
  const down = e => { e.currentTarget.setPointerCapture(e.pointerId); from.current = at(e); if (mode === 'erase') erase(from.current); };
  const move = e => {
    if (!from.current) return;
    const p = at(e), a = from.current, c = ref.current;
    if (mode === 'erase') return erase(p);
    const x = Math.max(0, Math.min(a[0], p[0])), y = Math.max(0, Math.min(a[1], p[1]));
    setBox([x, y, Math.min(c.width - x, Math.abs(p[0] - a[0])), Math.min(c.height - y, Math.abs(p[1] - a[1]))]);
  };
  const crop = () => {
    const c = document.createElement('canvas');
    c.width = box[2]; c.height = box[3];
    c.getContext('2d').drawImage(ref.current, ...box, 0, 0, box[2], box[3]);
    setBox(null); load(c.toDataURL('image/jpeg', 0.8));
  };
  const pc = (v, t) => (100 * v) / t + '%';
  return (
    <div className="full editor noprint">
      <button className={'chip' + (mode === 'crop' ? ' sel' : '')} onClick={() => setMode('crop')}>✂️ Crop</button>
      <button className={'chip' + (mode === 'erase' ? ' sel' : '')} onClick={() => { setMode('erase'); setBox(null); }}>🧽 Erase</button>
      {box && box[2] > 10 && box[3] > 10 && <button className="chip" onClick={crop}>Apply crop</button>}
      <button className="chip" onClick={() => load(src)}>↺ Reset</button>
      <button className="chip" onClick={cancel}>Cancel</button>
      <button className="btn purple" onClick={() => done(ref.current.toDataURL('image/jpeg', 0.7), ref.current.height / ref.current.width)}>Save</button>
      <div className="stage">
        <canvas ref={ref} onPointerDown={down} onPointerMove={move} onPointerUp={() => { from.current = null; }} />
        {box && <i style={{ left: pc(box[0], ref.current.width), top: pc(box[1], ref.current.height), width: pc(box[2], ref.current.width), height: pc(box[3], ref.current.height) }} />}
      </div>
    </div>
  );
}
