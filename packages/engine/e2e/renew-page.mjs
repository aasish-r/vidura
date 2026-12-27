const w = new Worker('renew-worker.mjs', { type: 'module' }), asked = [];
w.onmessage = (x) => asked.shift()(x.data); w.onerror = (x) => asked.shift()?.({ err: x.message ?? 'the worker does not load' });
window.ask = (m) => new Promise((ok) => { asked.push(ok); w.postMessage(m); });
// By itself, where nobody drives the browser: on a phone that only opens an address.
const records = Number(new URLSearchParams(location.search).get('records'));
if (records) { const all = [navigator.userAgent, await window.ask({ cmd: 'open' }), await window.ask({ cmd: 'fill', records })]; for (let i = 0; i < 3; i++) all.push(await window.ask({ cmd: 'renew' })); all.push(await window.ask({ cmd: 'open' }).catch(String)); document.getElementById('out').textContent = JSON.stringify(all); await fetch('/result', { method: 'POST', body: JSON.stringify(all) }); }
