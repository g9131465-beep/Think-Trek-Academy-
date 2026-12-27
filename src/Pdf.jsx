import React, { useEffect, useRef, useState } from 'react';
const BASE = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let lib;
const load = () => lib ||= new Promise((res, rej) => {
  const s = document.createElement('script');
  s.src = BASE + 'pdf.min.js';
  s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + 'pdf.worker.min.js'; res(window.pdfjsLib); };
  s.onerror = () => { lib = null; rej(new Error('viewer')); };
  document.head.appendChild(s);
});
const docs = {};
const open = url => docs[url] ||= load().then(l => l.getDocument({ url, isEvalSupported: false }).promise).catch(e => { delete docs[url]; throw e; });

function useDoc(url) {
  const [state, set] = useState({});
  useEffect(() => { let off; set({}); open(url).then(doc => off || set({ doc }), () => off || set({ error: true })); return () => { off = true; }; }, [url]);
  return state;
}
// draws one page when it comes near the screen
function Sheet({ doc, n, width }) {
  const ref = useRef();
  useEffect(() => {
    let done;
    const see = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting || done) return;
      done = true;
      const page = await doc.getPage(n), c = ref.current;
      if (!c) return;
      const view = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
      c.width = view.width; c.height = view.height; c.style.minHeight = '0';
      page.render({ canvasContext: c.getContext('2d'), viewport: view });
    }, { rootMargin: '300px' });
    see.observe(ref.current);
    return () => see.disconnect();
  }, [doc, n]);
  return <canvas ref={ref} />;
}
export function Cover({ url }) {
  const { doc, error } = useDoc(url);
  return <span className="cover">{doc ? <Sheet doc={doc} n={1} width={240} /> : error ? '📕' : '⏳'}</span>;
}
export default function PdfViewer({ url }) {
  const { doc, error } = useDoc(url);
  const [zoom, setZoom] = useState(1);
  if (error) return <p className="perk">This PDF could not be shown. Check your internet, or download it.</p>;
  if (!doc) return <p className="perk">Opening PDF…</p>;
  return (
    <div>
      <button className="chip" onClick={() => setZoom(Math.max(1, zoom - 0.5))}>➖</button>
      <button className="chip" onClick={() => setZoom(Math.min(3, zoom + 0.5))}>➕</button>
      <small> {doc.numPages} pages</small>
      <div className="pdfbox"><div style={{ width: zoom * 100 + '%' }}>{Array.from({ length: doc.numPages }, (_, i) => <Sheet key={url + i} doc={doc} n={i + 1} width={1200} />)}</div></div>
    </div>
  );
}
