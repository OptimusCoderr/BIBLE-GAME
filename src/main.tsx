import '@fontsource/bangers';
import '@fontsource/comic-neue/400.css';
import '@fontsource/comic-neue/700.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './styles.css';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

// Test hook: open the game with ?debug to inspect state from the console / automated tests.
if (location.search.includes('debug')) {
  import('./game/scene').then((m) => Object.assign(window, { __scene: m.useScene }));
  import('./three/player').then((m) => Object.assign(window, { __player: m.player }));
  import('./game/store').then((m) => Object.assign(window, { __game: m.useGame }));
}
