// Needs `wrangler dev` in ../worker (port 8787) and `wrangler pages dev` here (port 8788).
const get = async p => { const r = await fetch('http://localhost:8788' + p); return [r.status, (await r.text()).slice(0, 80)]; };
for (let i = 0; i < 60; i++) try { await fetch('http://localhost:8788'); break; } catch { await new Promise(r => setTimeout(r, 1000)); }
console.log('front static', await get('/')); console.log('front api', await get('/v1/hello'));
const ws = new WebSocket('ws://localhost:8788/v1/socket'), got = [];
const opened = await new Promise(r => { ws.onopen = () => r('open'); ws.onerror = e => r('error ' + (e.message ?? '')); setTimeout(r, 10000, 'timeout'); });
ws.onmessage = e => got.push(e.data); if (opened === 'open') { ws.send(JSON.stringify([7, 1])); await new Promise(r => setTimeout(r, 1000)); }
console.log('front WebSocket', opened, got); ws.close();
process.exit(opened === 'open' && got.length ? 0 : 1);
