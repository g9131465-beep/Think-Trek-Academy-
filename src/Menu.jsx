import React, { useState } from 'react';

// ⋮ menu with a full page option for the box around it
export default function Menu({ full, setFull }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="menu noprint">
      <button aria-label="More options" onClick={() => setOpen(!open)}>⋮</button>
      {open && <button className="item" onClick={() => { setFull(!full); setOpen(false); }}>{full ? '✖ Exit full page' : '⛶ Full page'}</button>}
    </div>
  );
}
