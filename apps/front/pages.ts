// How Cloudflare Pages answers for the files we deploy, for the servers of our own tests. A test server that is kinder than the real one hides
// faults: a page that was sent on, for one, cannot be opened by a service worker. Seen on the live site on 22 December 2026.
import { statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { PLACES } from './build.ts';

/** `file`: answer with that file. `to`: 308, the page's name without its ending. Neither: 404. `has` is asked for names like `/privacy.html`. */
export function pages(path: string, has: (file: string) => boolean): { file?: string; to?: string } {
  if (PLACES.includes(path) || path === '/m') return { file: '/index.html' };
  if (path.endsWith('/')) return has(`${path}index.html`) ? { file: `${path}index.html` } : {};
  if (/\/index(\.html)?$/.test(path)) { const to = path.replace(/index(\.html)?$/, ''); if (has(`${to}index.html`)) return { to }; }
  if (path.endsWith('.html')) return has(path) ? { to: path.slice(0, -5) } : {};
  return has(path) ? { file: path } : has(`${path}.html`) ? { file: `${path}.html` } : {};
}

/** Which names a folder holds. Nothing outside it is ever found. */
export const filesIn = (folder: string) => (name: string): boolean => { const at = join(folder, name); return at.startsWith(folder + sep) && !!statSync(at, { throwIfNoEntry: false })?.isFile(); };
