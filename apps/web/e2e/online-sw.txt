// Keeps the app's own files on the device, so that it opens with no connection. Files only: never a record, never an answer
// from the server. A new version waits until the old one's windows are closed, so no window ever mixes the two. It comes in earlier
// only when a window asks for it (newer.ts), because the old version can no longer open the records or reach the vault.
import { FILES, VERSION } from 'virtual:files';
import { noteRang } from './noted.ts';

const here = self as unknown as ServiceWorkerGlobalScope;
const SHELF = `files-${VERSION}`;
/** The app's page, by the one name a site answers to. Under any other name it would be sent on, and a page that was sent on cannot be opened from here. */
const PAGE = './';
/** Addresses that open the same page: an invite, and the link for a second device. */
const SAME = ['./i', './link', './with'];
/** Where Google comes back with a leave behind the `#`, which this file may see in the address it is asked for. It does nothing there: no answer, nothing kept, and the site itself gives the page, with the policy that belongs to it. */
const NEVER = ['./calendar', './g', './ga'];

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
// An hour of theirs. The text came locked, and the browser has opened it: here it is only shown. Something is shown whatever came, or the browser takes its leave back.
interface Ring { notification?: { title?: string; lang?: string; tag?: string; navigate?: string; data?: { until?: unknown; late?: { after?: number; words?: string } } } }
here.addEventListener('push', (e) => {
  let n: NonNullable<Ring['notification']> = {}; try { n = (e.data?.json() as Ring | undefined)?.notification ?? {}; } catch { /* it is shown without words */ }
  // A tablet rings twice, half an hour apart, and the second takes the place of the first. Without `renotify` it would do so without a sound. One that comes long after its hour says so: it may be marked on another device by now.
  const { after, words } = n.data?.late ?? {}, late = typeof after === 'number' && Date.now() > after && words ? { body: words } : {};
  e.waitUntil((async () => {
    // An open page rings by itself when this is long in coming (open-rings.ts). Then it stands there already, and is not heard twice.
    const until = n.data?.until, stands = !!n.tag && until !== undefined && (await here.registration.getNotifications({ tag: n.tag }).catch(() => [])).some((x) => (x.data as { until?: unknown } | null)?.until === until);
    for (const w of await here.clients.matchAll({ includeUncontrolled: true, type: 'window' })) w.postMessage({ rang: [n.tag, until] });
    await here.registration.showNotification(n.title || 'Vidura', { ...(n.lang ? { lang: n.lang } : {}), ...(n.tag ? { tag: n.tag, renotify: !stands } : {}), ...late, icon: './apple-touch-icon.png', data: { navigate: n.navigate, until } });
    if (n.tag) await noteRang(n.tag);
  })());
});
// A tap leads to what rang: in the window that is open, or in a new one. Nowhere but into the app.
here.addEventListener('notificationclick', (e) => {
  e.notification.close(); const home = new URL('./', here.location.href), to = (e.notification.data as { navigate?: unknown } | null)?.navigate, url = typeof to === 'string' && URL.canParse(to) && to.startsWith(home.href) ? to : home.href;
  e.waitUntil((async () => {
    const [w] = await here.clients.matchAll({ type: 'window' }); if (!w) { await here.clients.openWindow(url); return; }
    const go = /#ring=(.*)$/.exec(url)?.[1]; if (go) w.postMessage({ ring: decodeURIComponent(go) }); await w.focus().catch(() => {});
  })());
});
here.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), home = new URL('./', here.location.href);
  if (e.request.method !== 'GET' || url.origin !== home.origin) return;
  const asked = `./${url.pathname.slice(home.pathname.length)}`.replace(/^\.\/index\.html$|\.html$/, (x) => (x === '.html' ? '' : PAGE)), name = SAME.includes(asked) ? PAGE : asked;
  if (NEVER.includes(asked.replace(/\/$/, ''))) return;
  if (name === PAGE || FILES.includes(name)) e.respondWith(caches.open(SHELF).then(async (shelf) => (await shelf.match(name)) ?? fetch(e.request)));
  // The name of a file in here says what is in it, so another version's can be handed out as well.
  else if (name.startsWith('./assets/')) e.respondWith(caches.match(name).then((r) => r ?? fetch(e.request)));
});
