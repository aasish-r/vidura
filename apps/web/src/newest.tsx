// The newest version arrives by itself (docs/decisions/251). Whoever opens Vidura, or comes back to a window that stood open, gets it without closing
// anything. This window is loaded anew only when nobody can lose anything by it; otherwise one line says that a newer one is here, with one tap.
import { effect, signal, useSignal } from '@preact/signals';
import { COPY } from './copy.ts';
import { emptied, tookBack, underWay } from './engine.ts';
import { now } from './google-way.ts';
import { askingInvite } from './invited.ts';
import { demoAt, settled } from './keep.ts';
import { came, reading } from './mail-said.ts';
import { letIn, type Workers } from './newer.ts';
import { front, loadNewest, newerLine } from './offline.ts';
import { Button } from './parts/words.tsx';
import { over, place } from './router.ts';
import type { PlaceName } from './routes.ts';
import { draft, hearing } from './say/draft.ts';
import { beginning } from './say/first.ts';
import { handed } from './say/hand.ts';
import { answers } from './say/say.ts';
import { isIn } from './signed-in.ts';

const W = { here: 'A newer Vidura is here.', open: 'Open it', unsaved: 'What you have typed on this page is not saved yet. Save it or leave it first.' } as const;
/** Pages that show records and nothing else, so they are the same after a load. Not among them: what is shown once, such as a key on paper, and whatever lets somebody in. A new page is not among them until somebody writes it here. */
const SAME_AGAIN = new Set<PlaceName>(['today', 'day', 'week', 'night', 'words', 'said', 'turn', 'tasks', 'task', 'track', 'goal', 'line', 'entries', 'haveOwe', 'health', 'medicines', 'notes', 'note', 'bell', 'you', 'known', 'card', 'fact', 'used', 'reads', 'leaves', 'groups', 'group']);
/** Something that was opened on the page and would be shut by a load: a form, a question, a part folded out, or a line with its Undo. */
const OPEN = 'form, dialog, .forget, .may-go, .gone, .undone, .refused, details[open], [aria-expanded="true"]';
/** After this long with the page in front somebody is reading it, and it does not change under their eyes. */
const JUST = 20_000;
/** Coming back twice within this asks the site once. */
const BETWEEN = 60_000;
const FOR = 'newer-for';

const main = () => document.querySelector('main');
/** Words in a field of the page that lie nowhere else yet. The say bar and what is being rewritten are kept from the first letter on. */
const unsaved = () => [...main()?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('textarea, input:not([type=search], [type=radio], [type=checkbox], [type=hidden], [type=file])') ?? []].some((f) => f.value !== f.defaultValue);
/** A page where the line may stand. Nowhere else is anybody told, and nothing is loaded. */
const may = () => {
  const at = place.value, t = at.to === 'turn' ? answers.value.get(at.id) : undefined;
  return SAME_AGAIN.has(at.to) && !(t && (t.state !== 'done' || t.apart)) && isIn() && !now.value && !askingInvite.value && !beginning.value && emptied.value === undefined
    && !reading.value && !handed.value.some((h) => !h.done);       // a mail or a file is being read
};
/** Nothing half typed, nothing spoken, nothing open, nothing being read, everything written. */
const quiet = () => may() && !draft.value && !hearing.value && !over.value && !underWay.value && !tookBack.value && !came.value && !handed.value.length && !main()?.querySelector(OPEN) && !document.querySelector('dialog[open]');

/** The version that is here and is not this window's. */
const newer = signal<string | undefined>(undefined);

const before = () => { try { return sessionStorage.getItem(FOR); } catch { return null; } };
/** Once for each version: a load that did not bring it is not tried again and again. Where that cannot be written down it is not loaded by itself at all. */
const first = (version: string) => { try { if (before() === version) return false; sessionStorage.setItem(FOR, version); return before() === version; } catch { return false; } };

/** Just opened or come back to, and not touched since. */
const just = () => front.came !== undefined && performance.now() - front.came < JUST && !document.hidden;

/** Is a window with these files of the version that answers now? `version` names that one. undefined: nothing is kept here, or it is too old to say. */
async function asked(workers: Workers | undefined, files: string[], patience = 5000): Promise<{ version: string; same: boolean } | undefined> {
  const to = (await workers?.getRegistration().catch(() => undefined))?.active; if (!to) return undefined;
  const { port1, port2 } = new MessageChannel();
  try {
    return await new Promise((yes) => { const t = setTimeout(yes, patience, undefined); port1.onmessage = (e: MessageEvent<{ version: string; same: boolean }>) => { clearTimeout(t); yes(e.data); }; to.postMessage({ files }, [port2]); });
  } finally { port1.close(); }
}

let loading = false;
async function decide() {
  const version = newer.value;
  if (!version || loading || !just() || !quiet()) return;
  await settled();                                                 // the drawer
  if (!just() || !quiet() || !first(version)) return;
  loading = true; location.reload();
}

/** By their own tap, also with half a sentence in the bar: that comes back. Words in a field of the page would not, so then it says so. */
function Line() {
  const said = useSignal(''), load = async () => {
    if (unsaved()) { said.value = W.unsaved; return; }
    said.value = COPY.newer.getting; if (!await loadNewest()) said.value = COPY.newer.away;
  };
  return <section class="newer-here" aria-label={W.here}><p role="status">{said.value || W.here}</p><Button look="text" small onClick={() => void load()}>{W.open}</Button></section>;
}

/** The files with changing names that this page was loaded with. */
const mine = () => [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src], link[rel=stylesheet]')].map((x) => new URL('src' in x ? x.src : x.href).pathname).flatMap((p) => { const at = p.indexOf('/assets/'); return at < 0 ? [] : [`.${p.slice(at)}`]; });

/** From the moment when the files are kept, for as long as this window is open. */
export function follow(workers: ServiceWorkerContainer): void {
  const files = mine(); if (demoAt !== null || !files.length) return;   // the example life is gone with its window
  let last = -BETWEEN, busy = false;
  const look = async (again = false) => {
    if (busy || (!again && performance.now() - last < BETWEEN)) { void decide(); return; }
    busy = true; last = performance.now();
    try {
      // First whatever the site has. A page that came straight from the site may be newer than what is kept, and is not taken back to that.
      if (await letIn(workers) === 'away') return;
      const k = await asked(workers, files); newer.value = k && !k.same ? k.version : undefined;
    } finally { busy = false; }
    await decide();
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void look(); });
  workers.addEventListener('controllerchange', () => void look(true));
  // It waits for a moment in which the page can still come quietly, and says so only when that has passed.
  const late = signal(0); setInterval(() => { if (newer.value) { late.value++; void decide(); } }, 1000);
  effect(() => { void late.value; newerLine.value = newer.value && !loading && may() && !(just() && quiet() && before() !== newer.value) ? Line : undefined; });
  void look(true);
}
