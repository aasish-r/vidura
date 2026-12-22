import { openEngine } from '/packages/engine/src/client.ts';
window.faults = []; window.workers = 0;
const make = () => { const w = new Worker(location.search.includes('broken') ? 'broken.mjs' : '/packages/engine/src/worker.ts', { type: 'module' }); window.workers++; w.addEventListener('error', (x) => window.faults.push(x.message)); return w; };
const e = openEngine(make, { locale: 'en-IN', zone: 'Asia/Kolkata' });
e.status((s) => { window.now = s; }); window.engine = e;
window.write = (text) => e.run({ do: 'write', text });
/** Every record, counted from the export: what a person would really get back. */
window.rows = async () => { const f = (await e.run({ do: 'export' })).file; return JSON.parse(/id="records">(.*?)<\/script>/s.exec(new TextDecoder().decode(f.bytes))[1]).length; };
const others = {};
window.pool = (m) => new Promise((ok) => { others[m.who] ??= new Worker('pool.mjs', { type: 'module' }); others[m.who].onmessage = (x) => ok(x.data); others[m.who].postMessage(m); });
