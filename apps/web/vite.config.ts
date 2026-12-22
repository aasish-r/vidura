import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { site } from '../front/build.ts';
import { filesIn, pages } from '../front/pages.ts';
import { HEADERS } from '../front/policy.ts';
import { LEFT } from './src/screens/left.ts';
import { css, icon, themeColours, webManifest } from './tools/tokens.ts';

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
        const names = [...Object.keys(bundle).filter((f) => f !== 'sw.js' && !f.endsWith('.html') && !f.startsWith('.vite') && !f.includes('parts')), 'privacy'].sort().map((f) => `./${f}`);   // by the name a site answers to: under its file's name it would be sent on, and a page that was sent on cannot be opened from here
        const page = (name: string) => String((bundle[name] as { source?: unknown } | undefined)?.source);
        const version = createHash('sha256').update(names.join() + page('index.html') + page('privacy.html')).digest('hex').slice(0, 12);
        worker.code = worker.code.replaceAll('__FILES__', JSON.stringify(names)).replaceAll('__VERSION__', JSON.stringify(version));
      },
    },
  };
}

/** Says which pages are left to build, and stops a build that would show a person a page that is not there. */
function left(): Plugin {
  return {
    name: 'vidura-left',
    buildStart() { if (LEFT.length) this.info(`left to build, and not reachable: ${LEFT.join(', ')}`); },
    generateBundle(_, bundle) {
      for (const [name, f] of Object.entries(bundle)) if (f.type === 'chunk' && /(is being built|coming soon|under construction)/i.test(f.code)) this.error(`${name} holds a page that only says it is not built. Leave its name in src/screens/left.ts until it is.`);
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

export default defineConfig(({ mode }) => ({
  root: import.meta.dirname,
  base: './',                                                      // the same files are served on the web and packed in the phone app
  define: { __HOST__: JSON.stringify(site(readFileSync(new URL('../../workers/vault/wrangler.jsonc', import.meta.url), 'utf8'), readFileSync(new URL('../front/android.json', import.meta.url), 'utf8')).hosts[0]) },   // for the phone's shell, whose own address is localhost
  plugins: [tokens(), files(), left(), likePages()], worker: { format: 'es' },
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  preview: { headers: HEADERS },                                   // the pictures are taken under the rules of the real site, so what those refuse is refused here first
  build: {
    target: ['chrome144', 'safari18'],
    manifest: true,
    // The page of parts and the long life to measure with are for us, not for a release.
    rollupOptions: { input: ['index.html', 'privacy.html', 'src/sw.ts', ...(mode === 'pictures' ? ['parts.html', 'long.html'] : [])], output: { entryFileNames: (c) => (c.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js') } },
  },
}));
