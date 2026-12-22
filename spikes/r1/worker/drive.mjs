// Start `npx wrangler dev --port 8787` first. Prints what each operation costs in billable rows.
const B = 'http://localhost:8787', get = async p => (await fetch(B + p)).json(), show = (n, r) => console.log(n.padEnd(46), JSON.stringify(r));
for (let i = 0; i < 60; i++) try { await fetch(B); break; } catch { await new Promise(r => setTimeout(r, 1000)); }
show('first push of a device', await get('/push?dev=1&n=1'));
show('second push', await get('/push?dev=1&n=2'));
show('same push again (lost reply)', await get('/push?dev=1&n=2'));
show('import 50,000 records, 100 boxes of 32 KB', await get('/push?dev=1&n=3&count=100&size=32000'));
show('pull everything', await get('/pull?after=0'));
show('pull nothing new', await get('/pull?after=102'));
show('fold into 6 parts of 1 MB', await get('/fold?parts=6&size=1000000'));
show('push after folding (numbers go on)', await get('/push?dev=1&n=103'));
show('per record: 500 new', await get('/perrecord?from=0&n=500'));
show('per record: the same 500 changed', await get('/perrecord?from=0&n=500'));
const ws = new WebSocket('ws://localhost:8787'); await new Promise(r => (ws.onopen = r));
const got = []; ws.onmessage = e => got.push(e.data); ws.send('p'); await new Promise(r => setTimeout(r, 200));
ws.send(JSON.stringify([2, 1])); await new Promise(r => setTimeout(r, 500)); show('over a WebSocket', got);
console.log('waiting 15 s so the object can hibernate'); await new Promise(r => setTimeout(r, 15000)); got.length = 0;
ws.send(JSON.stringify([2, 2])); await new Promise(r => setTimeout(r, 1000)); show('after 15 s of silence', got); ws.close();
let a = performance.now(); await get('/vapid?n=1'); const one = performance.now() - a; a = performance.now(); await get('/vapid?n=501'); console.log('one push authorisation (ES256):', ((performance.now() - a - one) / 500).toFixed(3), 'ms');
