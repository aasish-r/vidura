// A site of its own for one test. It answers as Cloudflare Pages does, and a new version can come out while a browser has the old one open.
import { readdirSync, readFileSync } from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { filesIn, pages } from '../../front/pages.ts';
import { HEADERS } from '../../front/policy.ts';

const TYPES: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', wasm: 'application/wasm', webmanifest: 'application/manifest+json' };
/** The files whose names change with what is in them. */
export const assets = (folder: string) => readdirSync(path.join(folder, 'assets')).map((f) => `/assets/${f}`);

/** `put`: from now on this folder is what the site holds, and the old one's files are gone, as after a deployment.
 *  `/fresh` is the page as somebody gets it who goes round the service worker, for example by a forced reload.
 *  `refuseOld`: the vault behind it takes no words from an app of today. `hold`: files that are not sent before the test says so. `breaks`: files that the site cannot give, until `mend`. `asked`: every address it was asked for.
 *  `before`: a line that stands in front of these files until `mend`, for a browser that must not keep them. */
export async function site(folder: string) {
  let now = folder, tooOld = false, broken: RegExp | undefined, held: { which: RegExp; until: Promise<void> } | undefined, front: { which: RegExp; line: string } | undefined; const asked: string[] = [];
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost'); asked.push(url.pathname); if (held?.which.test(url.pathname)) await held.until;
    if (broken?.test(url.pathname)) { res.writeHead(500, HEADERS).end(); return; }
    if (url.pathname.startsWith('/v1/')) { res.writeHead(tooOld ? 410 : 503).end(); return; }
    const { file, to } = pages(url.pathname === '/fresh' ? '/' : url.pathname, filesIn(now));
    if (to) { res.writeHead(308, { location: to + url.search }).end(); return; }
    if (file && front?.which.test(file)) { res.writeHead(200, { ...HEADERS, 'content-type': 'text/javascript', 'cache-control': 'no-store' }).end(front.line + readFileSync(path.join(now, file), 'utf8')); return; }
    if (!file) { res.writeHead(404, HEADERS).end('nothing here'); return; }
    res.writeHead(200, { ...HEADERS, 'content-type': TYPES[file.split('.').pop()!] ?? 'application/octet-stream', 'cache-control': file.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate' }).end(readFileSync(path.join(now, file)));
  });
  await new Promise<void>((yes) => { server.listen(0, 'localhost', yes); });
  return { at: `http://localhost:${(server.address() as AddressInfo).port}`, put(next: string) { now = next; }, refuseOld() { tooOld = true; }, asked, breaks(which: RegExp) { broken = which; }, mend() { broken = undefined; front = undefined; }, before(which: RegExp, line: string) { front = { which, line }; },
    hold(which: RegExp) { let go = () => {}; held = { which, until: new Promise((yes) => { go = yes; }) }; return go; },
    async close() { server.closeAllConnections(); await new Promise((yes) => { server.close(yes); }); } };
}
