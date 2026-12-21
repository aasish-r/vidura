import type { Thread } from './pdf.ts';

/**
 * A thread of its own for one file, for `readPaper`'s `thread`. Without it a file can only be asked to stop; with it, a file that loops for ever is ended.
 * It has to be made where workers can be made: a page or a dedicated worker, not a shared one. The bundler must see `new Worker(new URL(...))` whole, so it stays on one line.
 */
export function pdfThread(): Thread {
  const port = new Worker(new URL('./pdf-thread.ts', import.meta.url), { type: 'module' }); return { port, stop: () => port.terminate() };
}
