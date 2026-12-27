// Which of the finished build's files a browser keeps for when there is no connection, and the name of that version.
import { createHash } from 'node:crypto';

export type Bundle = Record<string, { source?: string | Uint8Array; code?: string; isEntry?: boolean }>;
/** Left out: what is for us only, and the example life, which nobody needs in a tunnel. The files it shares with the app stay in. */
const OURS = /^\.vite|^assets\/(parts|long|example)[-.]/;

/** What only those bring along, such as a second copy of the rules for the example life. A file names the others it fetches, so: every script that one of ours names, and that nothing of the app names. */
function theirs(bundle: Bundle): Set<string> {
  const js = Object.keys(bundle).filter((f) => f.endsWith('.js')), names = (f: string) => { const t = String(bundle[f].code ?? (typeof bundle[f].source === 'string' ? bundle[f].source : new TextDecoder().decode(bundle[f].source))); return js.filter((x) => x !== f && t.includes(x.split('/').pop()!)); };
  const reach = (from: string[], past: (f: string) => boolean) => { const got = new Set<string>(), go = (f: string) => { if (got.has(f) || past(f)) return; got.add(f); for (const x of names(f)) go(x); }; for (const f of from) go(f); return got; };
  const app = reach(js.filter((f) => bundle[f].isEntry), (f) => OURS.test(f)); return new Set([...reach(js.filter((f) => OURS.test(f)), () => false)].filter((f) => !app.has(f)));
}

/** The page itself is not in `names`: the worker asks for it under the site's own address. */
export function kept(bundle: Bundle): { names: string[]; version: string } {
  const away = theirs(bundle), files = Object.keys(bundle).filter((f) => !away.has(f) && f !== 'sw.js' && !f.endsWith('.html') && !OURS.test(f));
  const names = [...files, 'privacy', 'early'].sort().map((f) => `./${f}`);   // by the name a site answers to: under its file's name it would be sent on, and a page that was sent on cannot be opened from here
  // A name in assets/ says what is in the file. The others keep their names when they change, so what is in them counts too.
  const hash = createHash('sha256').update(names.join());
  for (const f of ['index.html', 'privacy.html', 'early.html', ...files.filter((x) => !x.startsWith('assets/')).sort()]) hash.update(`\n${f}\n`).update(bundle[f]?.source ?? '');
  return { names, version: hash.digest('hex').slice(0, 12) };
}
