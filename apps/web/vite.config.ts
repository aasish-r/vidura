import { standIn } from './e2e/stand-in.ts';
import { ON, STORY } from './src/first-page.ts';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { site } from '../front/build.ts';
import { filesIn, pages } from '../front/pages.ts';
import { HEADERS } from '../front/policy.ts';
import { icon, iconPng } from './tools/icon.ts';
import { type Bundle, kept } from './tools/kept.ts';
import { shipped } from './tools/shipped.ts';
import { short } from './tools/short.ts';
import { papers } from './tools/papers.ts';
import { sqlite } from './tools/sqlite.ts';
import { css, themeColours, webManifest } from './tools/tokens.ts';

/** `import 'virtual:tokens.css'` gives the design's values. They are never copied into a source file. */
function tokens(): Plugin {
  const id = 'virtual:tokens.css', found = `\0${id}`;
  return {
    name: 'vidura-tokens',
    resolveId: (x) => (x === id ? found : undefined),
    load: (x) => (x === found ? css() : undefined),
    // The privacy page has no script that could import them, so its style sheet has a place for them.
    transform: { order: 'pre', handler: (code, x) => (x.split('?')[0].endsWith('/look/privacy.css') ? code.replace('/* tokens */', '').concat(css()) : undefined) },
    transformIndexHtml: () => themeColours().map((t) => ({ tag: 'meta', attrs: { name: 'theme-color', ...t }, injectTo: 'head' as const })),
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'icon.svg', source: icon() });
      this.emitFile({ type: 'asset', fileName: 'apple-touch-icon.png', source: iconPng() });
      this.emitFile({ type: 'asset', fileName: 'app.webmanifest', source: webManifest() });
    },
  };
}

/** Tells the service worker which files the finished build holds. */
function files(): Plugin {
  const id = 'virtual:files', found = `\0${id}`;
  return {
    name: 'vidura-files',
    resolveId: (x) => (x === id ? found : undefined),
    load: (x) => (x === found ? 'export const FILES = __FILES__; export const VERSION = __VERSION__;' : undefined),
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const worker = bundle['sw.js'];
        if (worker?.type !== 'chunk') return;
        // It is no module, so with one import it would not start at all: no closed page would ring, and none would open without a connection.
        if (worker.imports.length || worker.dynamicImports.length) throw new Error(`sw.js imports ${[...worker.imports, ...worker.dynamicImports].join(', ')}. It has to be one file: what it needs may be needed by no page`);
        const { names, version } = kept(bundle as Bundle);
        worker.code = worker.code.replaceAll('__FILES__', JSON.stringify(names)).replaceAll('__VERSION__', JSON.stringify(version));
      },
    },
  };
}

/** The fonts of the first words, asked for with the page. Without this a browser learns of them only when the words are drawn, and lines break anew under the eye. */
function fonts(): Plugin {
  const FIRST = [/(^|\/)inter-basic-[^/]*\.woff2$/, /(^|\/)newsreader-italic-basic-[^/]*\.woff2$/];
  return {
    name: 'vidura-fonts',
    transformIndexHtml: { order: 'post', handler(_, { bundle, filename }) {
      if (!bundle || !/(index|privacy|early)\.html$/.test(filename)) return [];
      return FIRST.map((name) => {
        const file = Object.keys(bundle).find((f) => name.test(f)); if (!file) throw new Error(`no font fits ${name}`);
        return { tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `./${file}`, crossorigin: '' }, injectTo: 'head' as const };
      });
    } },
  };
}

/** What stands beside a link to Vidura that somebody shares. It says what the first page says, so it comes with the first page. */
function shared(): Plugin {
  return { name: 'vidura-shared', transformIndexHtml: { order: 'post', handler(_, { filename }) {
    if (!ON || !/(^|\/)index\.html$/.test(filename)) return []; const title = STORY.line.join(' ');
    return [{ name: 'description', content: `${title} ${STORY.knows}` }, { property: 'og:title', content: title }, { property: 'og:description', content: STORY.knows }, { property: 'og:site_name', content: 'Vidura' }].map((attrs) => ({ tag: 'meta', attrs, injectTo: 'head' as const }));
  } } };
}

/** The engine's thread is started by a small file that comes before the page's own script (src/early.ts). */
function early(): Plugin {
  return {
    name: 'vidura-early',
    transformIndexHtml: { order: 'post', handler(_, { bundle, filename }) {
      if (!bundle || !/(^|\/)index\.html$/.test(filename)) return [];
      const file = Object.values(bundle).find((f) => f.type === 'chunk' && !!f.facadeModuleId?.endsWith('/src/early.ts')); if (!file) throw new Error('no file starts the engine');
      return [{ tag: 'script', attrs: { type: 'module', crossorigin: '', src: `./${file.fileName}` }, injectTo: 'head-prepend' as const }];
    } },
  };
}

/** Stops a build that would show a person a page that is not there. */
function onlyBuilt(): Plugin {
  return {
    name: 'vidura-only-built',
    generateBundle(_, bundle) {
      for (const [name, f] of Object.entries(bundle)) if (f.type === 'chunk' && /(is being built|coming soon|under construction)/i.test(f.code)) this.error(`${name} holds a page that only says it is not built.`);
    },
  };
}

/** The preview answers as the real site does: one address for a page, and every other name of it is sent on. */
function likePages(): Plugin {
  return {
    name: 'vidura-like-pages',
    configurePreviewServer(server) {
      const has = filesIn(path.resolve(server.config.root, server.config.build.outDir));
      server.middlewares.use((req, res, next) => {
        const at = new URL(req.url ?? '/', 'http://localhost'), { file, to } = pages(at.pathname, has);
        if (to) { res.writeHead(308, { location: to + at.search }).end(); return; }
        if (!file) { res.writeHead(404, HEADERS).end('nothing here'); return; }
        req.url = file + at.search; next();
      });
    },
  };
}

/** Which version this is. Where there is no repository, the build says it does not know. */
function made(): string {
  try { return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: import.meta.dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().slice(0, 7); } catch { return (process.env.GITHUB_SHA ?? 'unknown').slice(0, 7); }
}

/** What a thread needs at its start goes into one file. Left to itself the bundler makes some twenty-five of it, and a browser pays for each one: to ask for it, to read it, to tie it to the others. Measured, a fifth of the engine's start.
 *  The example's thread is cut otherwise, so it brings its own copy of the engine. No device keeps that one: see tools/kept.ts. */
const OPENING = { groups: [{ name: 'opening', tags: ['$initial' as const], test: (id: string) => !/\/(?:worker|example|long-worker)\.ts$/.test(id) }] };

export default defineConfig(({ mode }) => {
  const packages = shipped(mode === 'production');
  return {
  root: import.meta.dirname,
  base: './',                                                      // the same files are served on the web and packed in the phone app
  // Links into a group that wait for a day (packages/sync/src/day-link.ts) are on; DAY_LINK=off builds a page with links of ten minutes, and one job of web.yml asks for it.
  // The second: reminders at their own minute (TO_THE_MINUTE in packages/sync/src/to-the-minute.ts), for a test alone: only the walk `open` in web.yml turns it off.
  define: { 'globalThis.TO_THE_MINUTE': process.env.TO_THE_MINUTE === 'off' ? 'false' : 'undefined', 'globalThis.DAY_LINK': process.env.DAY_LINK === 'off' ? 'false' : 'undefined', __MADE__: JSON.stringify(made()), __HOSTS__: JSON.stringify(site(readFileSync(new URL('../../workers/vault/wrangler.jsonc', import.meta.url), 'utf8'), readFileSync(new URL('../front/android.json', import.meta.url), 'utf8')).hosts) },   // the first for the phone's shell, whose own address is localhost, and all of them because a passkey may have been made at another
  plugins: [tokens(), fonts(), early(), shared(), files(), onlyBuilt(), likePages(), packages.page, ...(mode === 'pictures' ? [standIn()] : [])], worker: { format: 'es', rolldownOptions: { output: { codeSplitting: OPENING } }, plugins: () => [sqlite(), papers(), packages.worker(), ...(mode === 'pictures' ? [standIn()] : []), ...(process.env.PLAIN ? [] : [short()])] },
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  preview: { headers: HEADERS },                                   // the pictures are taken under the rules of the real site, so what those refuse is refused here first
  build: {
    target: ['chrome144', 'safari18'],
    manifest: true,
    // The page of parts and the long life to measure with are for us, not for a release.
    rollupOptions: { input: ['index.html', 'privacy.html', 'early.html', 'src/sw.ts', 'src/early.ts', ...(mode === 'pictures' ? ['parts.html', 'long.html'] : [])], output: { entryFileNames: (c) => (c.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js') } },
  },
  };
});
