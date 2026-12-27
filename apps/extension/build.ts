// The extension as a folder that Chrome loads, and as a zip for whoever gets it by hand.
//   node apps/extension/build.ts
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build as bundle } from 'vite';
import tokens from '../../docs/design/tokens.json' with { type: 'json' };
import { iconPng } from '../web/tools/icon.ts';
import { PUBLIC } from './id.ts';

const here = import.meta.dirname, SIZES = [16, 32, 48, 128];
export const VERSION = '0.2.0', AT = 'https://vidura.day';
/** `at`: the one address whose page may ask. Only a test has another. */
export const manifest = (at = AT) => ({
  manifest_version: 3, name: 'Vidura', version: VERSION, key: PUBLIC, minimum_chrome_version: '144',
  description: 'Counts which site is in front and for how long. Not the page, not its title and not what you type.',
  // webNavigation: to ask before a site opens, during a focus (#191). Chrome shows the same words for it as for tabs.
  // tabs: the address of the tab in front, of which only the name of the site is kept. idle: whether somebody is there. storage: the list, on this computer. alarms: to look every 30 seconds, or sleep would count as time.
  permissions: ['tabs', 'idle', 'storage', 'alarms', 'webNavigation'], incognito: 'not_allowed',
  background: { service_worker: 'back.js' }, action: { default_popup: 'window.html', default_title: 'Vidura: today on this computer' },
  icons: Object.fromEntries(SIZES.map((s) => [s, `icon-${s}.png`])), externally_connectable: { matches: [`${at}/*`] },
  content_security_policy: { extension_pages: "default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'" },
});
const colours = (): string => { const of = (x: Record<string, string>) => `:root { ${Object.entries(x).map(([k, v]) => `--${k}: ${v};`).join(' ')} }`; return `${of(tokens.color.light)}\n@media (prefers-color-scheme: dark) { ${of(tokens.color.dark)} }\n`; };
/** Gives back the folder. */
export async function build(out = join(here, 'dist/vidura'), at = AT): Promise<string> {
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  for (const name of ['back', 'window', 'ask']) await bundle({ configFile: false, logLevel: 'warn', define: { __AT__: JSON.stringify(at) }, build: { outDir: out, emptyOutDir: false, target: 'chrome144', lib: { entry: join(here, `src/${name}.ts`), formats: ['iife'], name: 'vidura', fileName: () => `${name}.js` } } });
  writeFileSync(join(out, 'manifest.json'), `${JSON.stringify(manifest(at), null, 2)}\n`);
  const css = (f: string) => readFileSync(join(here, `src/${f}.css`), 'utf8'); for (const f of ['window', 'ask']) cpSync(join(here, `src/${f}.html`), join(out, `${f}.html`)); writeFileSync(join(out, 'window.css'), colours() + css('window')); writeFileSync(join(out, 'ask.css'), colours() + css('window') + css('ask'));
  for (const [from, to] of [['inter-basic', 'inter'], ['newsreader-italic-basic', 'newsreader']]) cpSync(join(here, `../web/src/fonts/${from}.woff2`), join(out, `${to}.woff2`));
  for (const s of SIZES) writeFileSync(join(out, `icon-${s}.png`), iconPng(s));
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const out = await build(), zip = join(here, `dist/vidura-${VERSION}.zip`); rmSync(zip, { force: true });
  execFileSync('zip', ['-qrX', zip, 'vidura'], { cwd: join(out, '..') }); process.stdout.write(`${zip}\n`);
}
