// The reader of papers with our own limits in it (packages/money/tools/pdf-limits.ts). A build in which they are not there exactly once stops.
import { isWorker, limited } from '../../../packages/money/tools/pdf-limits.ts';
import type { Plugin } from 'vite';

export function papers(): Plugin {
  let met = false, asked = false;
  return { name: 'vidura-papers', transform: { order: 'pre', handler(code, id) { if (id.split('?')[0].endsWith('/money/src/pdf-thread.ts')) asked = true; if (!isWorker(id)) return undefined; met = true; return { code: limited(code), map: null }; } }, buildEnd(e) { if (!e && asked && !met) this.error('The reader of papers would ship without its limits (tools/papers.ts)'); } };
}
