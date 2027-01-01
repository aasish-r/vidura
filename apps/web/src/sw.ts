// Keeps the app's own files on the device, so that it opens with no connection. Files only: never a record, never an answer
// from the server. A new version comes in as soon as all its files are here, also while windows are open (docs/decisions/251): on a phone
// hardly anybody closes one. From then on every load of the page is the new version. A window that is open stays what it is until it is
// loaded, and goes on with its own files, so none mixes the two. This file never loads a window by itself: it cannot see what somebody does in it.
import { FILES, VERSION } from 'virtual:files';
import { notePress, noteRang } from './noted.ts';

const here = self as unknown as ServiceWorkerGlobalScope;
const SHELF = `files-${VERSION}`;
/** The app's page, by the one name a site answers to. Under any other name it would be sent on, and a page that was sent on cannot be opened from here. */
const PAGE = './';
/** Addresses that open the same page: an invite, and the link for a second device. */
const SAME = ['./i', './link', './with'];
/** Where Google comes back with a leave behind the `#`, which this file may see in the address it is asked for. It does nothing there: no answer, nothing kept, and the site itself gives the page, with the policy that belongs to it. */
const NEVER = ['./calendar', './g', './ga'];

/** Files of versions before this one go when no window can need them any more: `most` windows are open, and those are of this version. */
async function tidy(most: number) {
  const old = (await caches.keys()).filter((k) => k.startsWith('files-') && k !== SHELF);
  if ((await here.clients.matchAll({ includeUncontrolled: true, type: 'window' })).length > most) return;
  // A version that is being fetched this moment fills a shelf of its own, and that is no old one.
  if (here.registration.installing || here.registration.waiting) return;
  await Promise.all(old.map((k) => caches.delete(k)));
}
here.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELF).then((shelf) => shelf.addAll([new Request(PAGE, { cache: 'reload' }), ...FILES])).then(() => here.skipWaiting()));
});
here.addEventListener('message', (e) => {
  // The word of the versions up to 1 January 2027, whose files waited until somebody said it.
  if (e.data === 'come in') { void here.skipWaiting(); return; }
  // A window names the files it was loaded with, and hears whether they are this version's. Nobody else can tell: an older window does not know what came after it.
  const files = (e.data as { files?: unknown } | null)?.files; if (!Array.isArray(files) || !e.ports[0]) return;
  const same = files.every((f) => FILES.includes(f as string)); e.ports[0].postMessage({ version: VERSION, same });
  if (same) e.waitUntil(tidy(1));
});
here.addEventListener('activate', (e) => { e.waitUntil(tidy(0).then(() => here.clients.claim())); });
// An hour of theirs. The text came locked, and the browser has opened it: here it is only shown. Something is shown whatever came, or the browser takes its leave back.
interface Ring { notification?: { title?: string; body?: string; lang?: string; tag?: string; navigate?: string; data?: { until?: unknown; quiet?: unknown; entry?: unknown; buttons?: unknown; late?: { after?: number; words?: string } } } }
const tell = async (what: object) => { for (const w of await here.clients.matchAll({ includeUncontrolled: true, type: 'window' })) w.postMessage(what); };
here.addEventListener('push', (e) => {
  let n: NonNullable<Ring['notification']> = {}; try { n = (e.data?.json() as Ring | undefined)?.notification ?? {}; } catch { /* it is shown without words */ }
  // A tablet rings twice, half an hour apart, and the second takes the place of the first. Without `renotify` it would do so without a sound. One that comes long after its hour says so: it may be marked on another device by now.
  const { after, words } = n.data?.late ?? {}, late = typeof after === 'number' && Date.now() > after && words, body = [n.body, late && words].filter(Boolean).join('\n');
  e.waitUntil((async () => {
    // An open page rings by itself when this is long in coming (open-rings.ts). Then it stands there already, and is not heard twice.
    const until = n.data?.until, entry = n.data?.entry, actions = (Array.isArray(n.data?.buttons) ? n.data.buttons as { key?: unknown; label?: unknown }[] : []).flatMap((b) => (typeof b?.key === 'string' && typeof b.label === 'string' ? [{ action: b.key, title: b.label }] : [])), stands = !!n.tag && until !== undefined && (await here.registration.getNotifications({ tag: n.tag }).catch(() => [])).some((x) => (x.data as { until?: unknown } | null)?.until === until);
    // A reminder stands until somebody answers it, where the browser can do that, and an open page plays the tone beside it (docs/decisions/253). A note does neither.
    const loud = !!n.tag && n.data?.quiet !== true; await tell({ rang: [n.tag, until, loud && !stands] });
    await here.registration.showNotification(n.title || 'Vidura', { ...(n.lang ? { lang: n.lang } : {}), ...(n.tag ? { tag: n.tag, renotify: !stands } : {}), ...(loud ? { requireInteraction: true } : {}), ...(body ? { body } : {}), ...(actions.length ? { actions } : {}), icon: './apple-touch-icon.png', data: { navigate: n.navigate, until, entry } } as NotificationOptions);
    if (n.tag) await noteRang(n.tag);
  })());
});
// Taken away by hand, so somebody has heard it: the tone stops.
here.addEventListener('notificationclose', (e) => { e.waitUntil(tell({ gone: e.notification.tag })); });
// A tap leads to what rang: in the window that is open, or in a new one. Nowhere but into the app.
here.addEventListener('notificationclick', (e) => {
  const home = new URL('./', here.location.href), to = (e.notification.data as { navigate?: unknown } | null)?.navigate, url = typeof to === 'string' && URL.canParse(to) && to.startsWith(home.href) ? to : home.href;
  e.waitUntil((async () => {
    // "Done" and "In 1 hour": a closed page has no records and sets no ring. So the press is put away first, locked and with its minute, and then a page is opened, which files it. What cannot be put away was not pressed: the page shows the thing, and there it can be done.
    const entry = (e.notification.data as { entry?: unknown } | null)?.entry, kept = !!e.action && typeof entry === 'string' && await notePress({ entry, about: e.notification.tag, button: e.action }); e.notification.close();
    await tell({ gone: e.notification.tag }); const [w] = await here.clients.matchAll({ type: 'window' }); if (w && kept) { w.postMessage({ pressed: true }); } if (!w) { await here.clients.openWindow(url); return; }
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
