// Only for measuring (e2e/speed): writes a long, made-up life into this browser's own store, where the app then finds it.
import worker from './long-worker.ts?worker&url';
import { ownScript } from '../trusted.ts';

const w = new Worker(ownScript(worker), { type: 'module' });
w.addEventListener('message', (e: MessageEvent<string>) => { document.title = e.data; });
w.addEventListener('error', () => { document.title = 'failed'; });
// `away`: nobody has opened the app for years, so no old value has left the history yet.
const asked = new URLSearchParams(location.search);
w.postMessage({ records: Number(asked.get('records') ?? 50_000), away: asked.has('away') });
