// Which of the finished build's files a browser keeps for when there is no connection, and the name of that version.
import { createHash } from 'node:crypto';

export type Bundle = Record<string, { source?: string | Uint8Array }>;
/** Left out: what is for us only, and the example life, which nobody needs in a tunnel. The files it shares with the app stay in. */
const OURS = /^\.vite|^assets\/(parts|long|example)[-.]/;

/** The page itself is not in `names`: the worker asks for it under the site's own address. */
export function kept(bundle: Bundle): { names: string[]; version: string } {
  const files = Object.keys(bundle).filter((f) => f !== 'sw.js' && !f.endsWith('.html') && !OURS.test(f));
  const names = [...files, 'privacy'].sort().map((f) => `./${f}`);   // by the name a site answers to: under its file's name it would be sent on, and a page that was sent on cannot be opened from here
  // A name in assets/ says what is in the file. The others keep their names when they change, so what is in them counts too.
  const hash = createHash('sha256').update(names.join());
  for (const f of ['index.html', 'privacy.html', ...files.filter((x) => !x.startsWith('assets/')).sort()]) hash.update(`\n${f}\n`).update(bundle[f]?.source ?? '');
  return { names, version: hash.digest('hex').slice(0, 12) };
}
