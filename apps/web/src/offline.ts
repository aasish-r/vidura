import { ownScript } from './trusted.ts';

/** In a browser the app's files are kept for when there is no connection. The phone's shell has them already. */
export function keepFiles() {
  const inShell = location.protocol === 'https:' && location.hostname === 'localhost';
  if (!import.meta.env.PROD || inShell || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => { void navigator.serviceWorker.register(ownScript('./sw.js')).catch(() => {}); });   // refused: the app still works, with a connection
}
