import { createHash } from 'node:crypto';
import { defineConfig, type Plugin } from 'vite';
import { css, icon, themeColours, webManifest } from './tools/tokens.ts';

/** `import 'virtual:tokens.css'` gives the design's values. They are never copied into a source file. */
function tokens(): Plugin {
  const id = 'virtual:tokens.css', found = `\0${id}`;
  return {
    name: 'vidura-tokens',
    resolveId: (x) => (x === id ? found : undefined),
    load: (x) => (x === found ? css() : undefined),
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
        const names = Object.keys(bundle).filter((f) => f !== 'sw.js' && !f.endsWith('.html') && !f.startsWith('.vite') && !f.includes('parts')).sort().map((f) => `./${f}`);
        const version = createHash('sha256').update(names.join() + String((bundle['index.html'] as { source?: unknown } | undefined)?.source)).digest('hex').slice(0, 12);
        worker.code = worker.code.replaceAll('__FILES__', JSON.stringify(names)).replaceAll('__VERSION__', JSON.stringify(version));
      },
    },
  };
}

/** The rules the page lives under once it is served (workers/ sets them for real). The picture tests run under the same ones,
 *  so a script or style that would be refused in the open is refused here first. */
const POLICY = ["default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self'", "font-src 'self'", "img-src 'self' blob:", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'", "base-uri 'none'", "form-action 'none'", "require-trusted-types-for 'script'", 'trusted-types vidura'].join('; ');

export default defineConfig(({ mode }) => ({
  root: import.meta.dirname,
  base: './',                                                      // the same files are served on the web and packed in the phone app
  plugins: [tokens(), files()], worker: { format: 'es' },
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  preview: { headers: { 'content-security-policy': POLICY } },
  build: {
    target: ['chrome144', 'safari18'],
    manifest: true,
    // The page of parts is for us, not for a release.
    rollupOptions: { input: ['index.html', 'src/sw.ts', ...(mode === 'pictures' ? ['parts.html'] : [])], output: { entryFileNames: (c) => (c.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js') } },
  },
}));
