// The script behind the extension. Chrome stops it whenever it likes and starts it again for the next thing that happens, so nothing is remembered here: it lies in `store`.
import { asked, asking, away, besides, fronts, goBack, going, heard, look, show, store, wake, whenever } from './browser.ts';
import { AWAY } from './count.ts';
import { keeper } from './keep.ts';
import { type Answer, FIVE } from './pull.ts';

/** Where Vidura is. The build writes it; only a test has another. */
declare const __AT__: string;
const k = keeper(store, look, () => Date.now(), () => crypto.randomUUID().slice(0, 8), asking);
whenever(AWAY, (beat) => { void k.now(beat); });
asked(__AT__, k.answer);
const wants = (site: string) => k.pull(async (p) => !!await p.wants(site)); let last: Promise<void> = Promise.resolve();
going(wants); fronts(() => { last = last.then(() => besides(wants)).catch(() => { /* then nothing is asked */ }); });
heard(async (q, tab) => {
  if (q && typeof q === 'object') {
    const a = q as { ask?: string; site?: string; answer?: Answer; tab?: number };
    if (a.ask === 'question') return tab === undefined ? undefined : k.pull((p) => p.question(a.site, tab));
    if (a.ask === 'answered' && a.answer) { const x = a.answer; await k.pull((p) => p.answered(x)); if (x.way === 'open') wake(Date.now() + FIVE); return true; }
    if (a.ask === 'show' && a.tab !== undefined) return show(a.tab); if (a.ask === 'away') { if (a.tab !== undefined) await away(a.tab, tab, wants); else if (tab !== undefined) await goBack(tab, wants); return true; } return undefined;
  }
  if (q === 'pause' || q === 'on') await k.pause(q === 'pause'); else if (q !== 'seen') return undefined; return k.seen(); });
