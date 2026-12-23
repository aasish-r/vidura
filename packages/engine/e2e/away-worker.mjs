// The engine's own thread, over files that can be taken away and given back, as a browser may do with a page that is open. The check says when, on a channel of its own.
const files = FileSystemSyncAccessHandle.prototype; let away = false;
for (const name of ['read', 'write', 'truncate', 'flush', 'getSize']) { const real = files[name]; files[name] = function (...a) { if (away) throw new DOMException('taken away', 'InvalidStateError'); return real.apply(this, a); }; }
const from = navigator.storage.constructor.prototype, dir = from.getDirectory; from.getDirectory = function () { return away ? Promise.reject(new DOMException('taken away', 'NotFoundError')) : dir.call(this); };
const make = FileSystemFileHandle.prototype, access = make.createSyncAccessHandle; make.createSyncAccessHandle = function (...a) { return away ? Promise.reject(new DOMException('taken away', 'NotFoundError')) : access.apply(this, a); };
const c = new BroadcastChannel('files'); c.onmessage = ({ data }) => { away = data; c.postMessage('heard'); };
// What the page says before the engine's code is here is kept for it.
const early = [], keep = (e) => { early.push(e.data); }; addEventListener('message', keep);
await import('/packages/engine/src/worker.ts'); removeEventListener('message', keep); for (const data of early) dispatchEvent(new MessageEvent('message', { data }));
