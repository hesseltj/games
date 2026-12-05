import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initSync } from './data/syncManager';
import { unlockAudio } from './audio/sfx';
import { refreshMusic } from './audio/music';
import { applyA11y } from './ui/a11y';
import { startOffline } from './offline';
import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import './styles.css';

startOffline();
initSync();
applyA11y();
// Browsers only allow sound after a touch; the first tap anywhere turns audio on.
document.addEventListener('pointerdown', () => { unlockAudio(); refreshMusic(); });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
