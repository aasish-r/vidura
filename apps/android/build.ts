// Puts the web app's build into the Android project: the files as they are, the page with its rules inside it, and the readers as one
// script for work with no screen. This is all that Capacitor's own tool would do for us.
//   npm run build -w @vidura/web && node apps/android/build.ts
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import { page as withIds, privacy, site } from '../front/build.ts';
import { POLICY } from '../front/policy.ts';

/** The rules of the web page, with two changes. The page is served from inside the app, so Vidura's own address has to be named. And
 *  `frame-ancestors` works only in a header; nothing can put a web view's page in a frame. */
export function policy(host: string): string {
  return POLICY.split('; ').filter((p) => !p.startsWith('frame-ancestors')).map((p) => (p === "connect-src 'self'" ? `${p} https://${host} wss://${host}` : p)).join('; ');
}

/** In the shell there is no server to send the rules in a header, so they stand in the page, before anything they are about. */
export function page(html: string, rules: string): string {
  const out = html.replace('<meta charset="utf-8" />', (m) => `${m}\n    <meta http-equiv="Content-Security-Policy" content="${rules}" />`);
  if (out === html) throw new Error('the page has no place for its rules');
  // The files of the web page that the shell does without: its icon is the app's own. The web view already draws the text at the phone's size, so a page that
  // follows that size too, as a browser's page should, would do it twice.
  return out.replace(/\s*<link rel="(manifest|apple-touch-icon)"[^>]*>|\s*<meta name="text-scale"[^>]*>/g, '');
}

/** Shown instead of the app when the phone's web view is too old to hold the records. It uses nothing new and nothing from outside. Capacitor hands the `market:` address to Android. */
const OLD = `<!doctype html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="color-scheme" content="light dark" />
<title>Vidura</title><style>body { margin: 4rem 24px; font: 1.0625rem/1.5 sans-serif } h1 { font-size: 1.5rem } a { display: inline-block; padding: 14px 22px; border-radius: 26px; background: CanvasText; color: Canvas; text-decoration: none }</style></head><body><h1>One update first</h1><p>Vidura needs a newer <b>Android System WebView</b>, version 144 or later. It is free.</p><p><a href="market://details?id=com.google.android.webview">Open the Play Store</a></p><p>Your records are untouched.</p></body></html>
`;

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const here = import.meta.dirname, web = join(here, '../web/dist'), assets = join(here, 'app/src/main/assets'), out = join(assets, 'public');
  if (!existsSync(join(web, 'index.html'))) throw new Error('build the web app first');
  const made = site(readFileSync(join(here, '../../workers/vault/wrangler.jsonc'), 'utf8'), readFileSync(join(here, '../front/android.json'), 'utf8'), readFileSync(join(here, '../front/google.json'), 'utf8')), host = made.hosts[0];
  rmSync(out, { recursive: true, force: true });
  // The service worker keeps a web page working without a connection. In the app every file is on the phone already.
  cpSync(web, out, { recursive: true, filter: (f) => !/[\\/](sw\.js|\.vite|app\.webmanifest|apple-touch-icon\.png)$/.test(f) });
  // Mail is offered once Google knows the app: its name and the real signing key (docs/google.md, step 15).
  const { app } = JSON.parse(readFileSync(join(here, '../front/google.json'), 'utf8')) as { app: boolean }, on = { way: made.way, mail: app ? 'app' : '' };
  for (const f of ['index.html', 'privacy.html']) writeFileSync(join(out, f), page((f === 'index.html' ? (html: string) => withIds(html, on, host) : (html: string) => privacy(html, on))(readFileSync(join(web, f), 'utf8')), policy(host)));
  writeFileSync(join(assets, 'rules.txt'), policy(host));          // for the workers: MainActivity sends it with each script
  writeFileSync(join(out, 'old.html'), OLD);
  await build({ configFile: false, logLevel: 'warn', build: {
    outDir: assets, emptyOutDir: false, target: 'chrome144', lib: { entry: join(here, '../../packages/phone/src/background.ts'), formats: ['iife'], name: 'vidura', fileName: () => 'background.js' },
  } });
  await build({ configFile: false, logLevel: 'warn', build: {
    outDir: assets, emptyOutDir: false, target: 'chrome144', lib: { entry: join(here, 'mail.ts'), formats: ['iife'], name: 'viduraMail', fileName: () => 'mail.js' },
  } });
  await build({ configFile: false, logLevel: 'warn', build: { outDir: assets, emptyOutDir: false, target: 'chrome110', lib: { entry: join(here, '../../packages/engine/src/news-alone.ts'), formats: ['iife'], name: 'vidura', fileName: () => 'news.js' } } });
  await build({ configFile: false, logLevel: 'warn', build: { outDir: assets, emptyOutDir: false, target: 'chrome110', lib: { entry: join(here, '../../packages/engine/src/care-alone.ts'), formats: ['iife'], name: 'vidura', fileName: () => 'care.js' } } });
}
