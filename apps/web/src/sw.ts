// Keeps the app's own files on the device, so that it opens with no connection. Files only: never a record, never an answer
// from the server. A new version waits until the old one's windows are closed, so no window ever mixes the two.
import { FILES, VERSION } from 'virtual:files';

const here = self as unknown as ServiceWorkerGlobalScope;
const SHELF = `files-${VERSION}`;
const PAGE = './index.html';

here.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELF).then((shelf) => shelf.addAll([new Request(PAGE, { cache: 'reload' }), ...FILES])));
});
here.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith('files-') && k !== SHELF).map((k) => caches.delete(k)))).then(() => here.clients.claim()));
});
here.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), home = new URL('./', here.location.href);
  if (e.request.method !== 'GET' || url.origin !== home.origin) return;
  const name = `./${url.pathname.slice(home.pathname.length)}`;
  const wanted = name === './' || name === PAGE ? PAGE : FILES.includes(name) ? name : undefined;
  if (wanted) e.respondWith(caches.open(SHELF).then(async (shelf) => (await shelf.match(wanted)) ?? fetch(e.request)));
});
