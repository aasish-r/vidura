// Keeps the app's own files on the device, so that it opens with no connection. Files only: never a record, never an answer
// from the server. A new version waits until the old one's windows are closed, so no window ever mixes the two. It comes in earlier
// only when a window asks for it (newer.ts), because the old version can no longer open the records or reach the vault.
import { FILES, VERSION } from 'virtual:files';

const here = self as unknown as ServiceWorkerGlobalScope;
const SHELF = `files-${VERSION}`;
/** The app's page, by the one name a site answers to. Under any other name it would be sent on, and a page that was sent on cannot be opened from here. */
const PAGE = './';
/** Addresses that open the same page: an invite, and the link for a second device. */
const SAME = ['./i', './link'];

here.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELF).then((shelf) => shelf.addAll([new Request(PAGE, { cache: 'reload' }), ...FILES])));
});
// The word that lets this version in now. The window that says it is of an older version, so every later version has to listen for the same word.
here.addEventListener('message', (e) => { if (e.data === 'come in') void here.skipWaiting(); });
here.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const old = (await caches.keys()).filter((k) => k.startsWith('files-') && k !== SHELF);
    // Let in early, there are windows of the version before. They go on with their own files, which the site no longer has. The next version tidies up.
    if (!(await here.clients.matchAll({ includeUncontrolled: true, type: 'window' })).length) await Promise.all(old.map((k) => caches.delete(k)));
    await here.clients.claim();
  })());
});
here.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), home = new URL('./', here.location.href);
  if (e.request.method !== 'GET' || url.origin !== home.origin) return;
  const asked = `./${url.pathname.slice(home.pathname.length)}`.replace(/^\.\/index\.html$|\.html$/, (x) => (x === '.html' ? '' : PAGE)), name = SAME.includes(asked) ? PAGE : asked;
  if (name === PAGE || FILES.includes(name)) e.respondWith(caches.open(SHELF).then(async (shelf) => (await shelf.match(name)) ?? fetch(e.request)));
  // The name of a file in here says what is in it, so another version's can be handed out as well.
  else if (name.startsWith('./assets/')) e.respondWith(caches.match(name).then((r) => r ?? fetch(e.request)));
});
