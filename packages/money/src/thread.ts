import type { Thread } from './pdf.ts';

interface Types { createPolicy(name: string, rules: { createScriptURL(url: string): string }): { createScriptURL(url: string): string } }
let own: ((url: string) => string) | undefined;
/** The site's policy takes a script's address only from the one policy named `vidura`, and only for our own files. A worker has none until somebody makes it. */
function trusted(address: string): string {
  own ??= (() => {
    const rules = { createScriptURL: (url: string) => { const full = new URL(url, location.href); if (full.origin !== location.origin) throw new TypeError('not one of our files'); return full.href; } };
    const made = (globalThis as { trustedTypes?: Types }).trustedTypes?.createPolicy('vidura', rules) ?? rules; return (url) => made.createScriptURL(url);
  })();
  return own(address);
}
/**
 * A thread for one file, for `readPaper`'s `thread`. Without it a file can only be asked to stop; with it, a file that loops for ever is ended. Call `stop()` when done.
 * `address` comes from the bundler: `import address from '@vidura/money/pdf-thread?worker&url'`. On a page, which has the policy already, give what the page's own
 * `ownScript` returned.
 * An object is such an address already: a browser with trusted types starts a thread from nothing else, and only `ownScript` makes one.
 */
export function pdfThread(address: string | object): Thread {
  const port = new Worker((typeof address === 'string' ? trusted(address) : address) as string, { type: 'module', name: 'paper' }); return { port, stop: () => port.terminate() };
}
