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

/** The rules the page lives under once it is served (workers/ sets them for real). The picture tests run under the same ones,
 *  so a script or style that would be refused in the open is refused here first. */
const POLICY = ["default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self'", "font-src 'self'", "img-src 'self' blob:", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'", "base-uri 'none'", "form-action 'none'", "require-trusted-types-for 'script'", 'trusted-types vidura'].join('; ');

export default defineConfig(({ mode }) => ({
  root: import.meta.dirname,
  base: './',                                                      // the same files are served on the web and packed in the phone app
  plugins: [tokens()],
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  preview: { headers: { 'content-security-policy': POLICY } },
  build: {
    target: ['chrome144', 'safari18'],
    manifest: true,
    // The page of parts is for us, not for a release.
    rollupOptions: { input: mode === 'pictures' ? ['index.html', 'parts.html'] : ['index.html'] },
  },
}));
