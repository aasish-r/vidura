// The script behind the extension. Chrome stops it whenever it likes and starts it again for the next thing that happens, so nothing is remembered here: it lies in `store`.
import { asked, heard, look, store, whenever } from './browser.ts';
import { AWAY } from './count.ts';
import { keeper } from './keep.ts';

/** Where Vidura is. The build writes it; only a test has another. */
declare const __AT__: string;
const k = keeper(store, look, () => Date.now(), () => crypto.randomUUID().slice(0, 8));
whenever(AWAY, (beat) => { void k.now(beat); });
asked(__AT__, k.answer);
heard(async (q) => { if (q === 'pause' || q === 'on') await k.pause(q === 'pause'); else if (q !== 'seen') return undefined; return k.seen(); });
