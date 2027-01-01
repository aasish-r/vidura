// For a phone in a trial that has no server: it plays that it never had one. Then help with choices is open, which otherwise only a server says (packages/engine/src/opens.ts).

/** In the page, before anything of the app runs. The records' thread is told of no way to a vault. */
export const NO_SERVER = `{ const W = globalThis.Worker; globalThis.Worker = class extends W { postMessage(m, ...more) { if (m && m.k === 'open' && m.with) { const { joins, ...rest } = m.with; super.postMessage({ ...m, with: rest }, ...more); } else super.postMessage(m, ...more); } }; }`;
