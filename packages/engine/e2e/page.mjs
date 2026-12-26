import { openEngine } from '/packages/engine/src/client.ts';
window.faults = []; window.workers = 0; const asked = new URLSearchParams(location.search).get('patience');
const make = () => { const w = new Worker(location.search.includes('broken') ? 'broken.mjs' : window.takeable ? 'away-worker.mjs' : '/packages/engine/src/worker.ts', { type: 'module' }); window.workers++; w.addEventListener('error', (x) => window.faults.push(x.message)); return w; };
const e = openEngine(make, { locale: 'en-IN', zone: 'Asia/Kolkata', ...(asked ? { patience: +asked } : {}) }, undefined, { async letGo() { window.wiping = true; }, gone(line) { window.ended = line; }, back() { window.wiping = false; } });
e.status((s) => { window.now = s; }); window.engine = e;
window.write = (text) => e.run({ do: 'write', text });
/** Every record, counted from the export: what a person would really get back. */
window.rows = async () => { const f = (await e.run({ do: 'export', as: 'data' })).file; return JSON.parse(new TextDecoder().decode(f.bytes)).records.filter((r) => !r.id.startsWith('took:')).length; };          // a file with everything leaves a line of its own
window.away = (yes) => new Promise((ok) => { const c = new BroadcastChannel('files'); c.onmessage = () => { c.close(); ok(); }; c.postMessage(yes); });
const others = {};
window.pool = (m) => new Promise((ok) => { others[m.who] ??= new Worker('pool.mjs', { type: 'module' }); others[m.who].onmessage = (x) => ok(x.data); others[m.who].postMessage(m); });
