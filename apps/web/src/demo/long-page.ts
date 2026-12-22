// Only for measuring (e2e/speed): writes a long, made-up life into this browser's own store, where the app then finds it.
import worker from './long-worker.ts?worker&url';
import { ownScript } from '../trusted.ts';

const w = new Worker(ownScript(worker), { type: 'module' });
w.addEventListener('message', (e: MessageEvent<string>) => { document.title = e.data; });
w.addEventListener('error', () => { document.title = 'failed'; });
w.postMessage(Number(new URLSearchParams(location.search).get('records') ?? 50_000));
