import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { loadContent } from './content.js';
import './style.css';
// wait briefly for admin content, then show the site either way
Promise.race([loadContent().catch(() => {}), new Promise(r => setTimeout(r, 3000))])
  .then(() => createRoot(document.getElementById('root')).render(<App />));
