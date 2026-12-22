import { createRoot } from 'react-dom/client';
import '@fontsource-variable/manrope';
import '@fontsource/dm-serif-display';
import './index.css';
import App from './App';
import { StoreProvider } from './lib/store';
import { AuthProvider } from './lib/auth';
try { if (localStorage.getItem('theme') === 'sombre') document.documentElement.classList.add('sombre'); } catch { /* ignoré */ }

createRoot(document.getElementById('root')!).render(<AuthProvider><StoreProvider><App /></StoreProvider></AuthProvider>);

if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* hors ligne indisponible */ });
}
