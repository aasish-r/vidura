// Medicines are open only for whom the server says (packages/engine/src/opens.ts). These pages have no server, so here a device plays that it never had one, and then they are open.
import type { Page } from './errors.ts';

/** In the page, before anything of the app runs. The records' thread is told of no way to a vault. */
export const NO_SERVER = `{ const W = globalThis.Worker; globalThis.Worker = class extends W { postMessage(m, ...more) { if (m && m.k === 'open' && m.with) { const { joins, ...rest } = m.with; super.postMessage({ ...m, with: rest }, ...more); } else super.postMessage(m, ...more); } }; }`;
export const medicinesOpen = (page: Page): Promise<unknown> => page.addInitScript(NO_SERVER);
