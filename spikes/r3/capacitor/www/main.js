'use strict';
const B = window.VBench, out = document.getElementById('out'), scroll = document.getElementById('scroll');
const say = (tag, o) => { const s = tag + ' ' + JSON.stringify(o); console.log(s); out.textContent += s + '\n'; };
const N = (m, a) => window.Capacitor.nativePromise('VaultDb', m, a || {});

// Engine A: SQLCipher in Kotlin, reached over the Capacitor bridge.
const native = {
  exec: (sql) => N('exec', { sql }),
  all: async (sql) => (await N('query', { sql })).rows,
  insertMany: async (sql, rows) => { for (let i = 0; i < rows.length; i += 2500) await N('insertMany', { sql, rows: rows.slice(i, i + 2500) }); },
};
// Engine B: SQLite3MultipleCiphers in WASM on OPFS, in a worker. The engine a web app would use.
function wasmEngine() {
  const w = new Worker('db-worker.js'), wait = new Map(); let id = 0;
  w.onmessage = (e) => { const x = wait.get(e.data.id); wait.delete(e.data.id); e.data.err ? x[1](new Error(e.data.err)) : x[0](e.data.ok); };
  w.onerror = (e) => { for (const x of wait.values()) x[1](new Error('worker: ' + e.message)); };
  const call = (m, a) => new Promise((r, j) => { wait.set(++id, [r, j]); w.postMessage({ id, m, a }); });
  return { call, open: () => call('open'), exec: (s) => call('exec', s), all: (s) => call('all', s), insertMany: (s, r) => call('insertMany', [s, r]) };
}
function render(rows) {
  const f = document.createDocumentFragment();
  for (const r of rows) {
    const d = document.createElement('div'); d.className = 'row';
    const t = document.createElement('time'); t.textContent = new Date(r.at).toISOString().slice(11, 16);
    const b = document.createElement('span'); b.textContent = r.body;
    const m = document.createElement('i'); m.textContent = r.minor ? (r.minor / 100).toFixed(2) : '';
    d.append(t, b, m); f.append(d);
  }
  scroll.replaceChildren(f);
}
const frame = () => new Promise((r) => requestAnimationFrame(r));
async function scrollTest() {
  const ts = []; let last = await frame(); const end = last + 5000; scroll.scrollTop = 0;
  while (last < end) { scroll.scrollTop += 24; const t = await frame(); ts.push(t - last); last = t; }
  const mid = B.p(ts, 0.5);
  return { frames: ts.length, p50: mid, p95: B.p(ts, 0.95), p99: B.p(ts, 0.99), late: ts.filter((x) => x > mid * 1.5).length };
}
// Which start is this? The test passes a word with the launch; a person's launch passes none.
(async () => {
  try {
    const mode = (await N('mode')).mode;
    if (mode === 'look') { // text size and keyboard, for the person's own settings
      render(Array.from({ length: 40 }, (_, i) => ({ at: B.T0 + i * 6e5, body: 'Review: Q4 plan', minor: 9000 })));
      const box = document.querySelector('#say input'), v = window.visualViewport; await frame();
      const size = () => ({ inner: innerHeight, visual: Math.round(v.height), barBottom: Math.round(document.getElementById('say').getBoundingClientRect().bottom) });
      const text = document.querySelector('.row span').getClientRects(), shut = size();
      const c = document.createElement('span'); c.textContent = 'Review: Q4 plan'; scroll.append(c);
      say('LOOK', { ...(await N('look')), css16pxWidth: Math.round(c.getBoundingClientRect().width), rowHeight: Math.round(document.querySelector('.row').getBoundingClientRect().height), lines: text.length, shut });
      box.focus(); await N('keyboard'); await new Promise((r) => setTimeout(r, 2000)); say('KEYBOARD', size());
      say('LAUNCH_DONE', {}); return;
    }
    if (mode === 'wasm' || mode === 'torn' || mode === 'check') {
      const w = wasmEngine();
      if (mode === 'wasm') {
        const [c, day] = await Promise.all([w.all(B.Q.count()), w.all(B.Q.day(B.LAST_DAY))]);
        render(day); await frame(); await frame();
        say('FIRST_DAY', { engine: 'wasm', records: c[0].n, sinceProcessStartMs: (await N('uptime')).ms });
      } else if (mode === 'torn') {
        await w.open(); const x = await w.call('begin'); const y = await w.call('rollback'); say('ROLLBACK', { ...x, ...y });
        say('TORN', await w.call('begin')); // left open on purpose; the test now kills the app
      } else say('CHECK', await w.call('check'));
      say('LAUNCH_DONE', {}); return;
    }
    const o = await N('open');
    for (const q of B.SCHEMA) if (!o.existed) await native.exec(q);
    const n = (await native.all(B.Q.count()))[0].n;
    render(await native.all(B.Q.day(B.LAST_DAY)));
    await frame(); await frame();
    say('FIRST_DAY', { engine: 'native', records: n, sinceProcessStartMs: (await N('uptime')).ms });
    if (n > 0) { say('INBOX', await N('inbox')); say('LAUNCH_DONE', {}); return; }
    say('ENV', { ua: navigator.userAgent, security: o.security, cipher: o.cipher, sqlite: o.sqlite });
    const rt = []; for (let i = 0; i < 200; i++) { const a = performance.now(); await N('uptime'); rt.push(performance.now() - a); }
    say('BRIDGE', { roundTripP50: B.p(rt, 0.5), p95: B.p(rt, 0.95) });
    say('RESULT', await B.run(native, 'sqlcipher-over-bridge'));
    const w = wasmEngine(); say('WASM', await w.open()); await w.call('fresh'); say('RESULT', await B.run(w, 'sqlite3mc-wasm-opfs-encrypted'));
    // Why does search differ? Same question, same plan? Then give both the same page cache and ask again.
    const why = async (db, name) => {
      const plan = (await db.all('EXPLAIN QUERY PLAN ' + B.Q.search('kharch'))).map((x) => x.detail);
      const go = async () => { const ts = []; for (let i = 0; i < 30; i++) { const a = performance.now(); await db.all(B.Q.search(['kharch', 'budget', 'Asha'][i % 3])); ts.push(performance.now() - a); } return B.p(ts, 0.5); };
      const was = Object.values((await db.all('PRAGMA cache_size'))[0])[0], before = await go();
      await db.all('PRAGMA cache_size=-2000'); const small = await go();
      await db.all('PRAGMA cache_size=-32000'); const large = await go();
      say('WHY', { engine: name, plan, defaultCache: was, matches: (await db.all(`SELECT count(*) AS n FROM rec_fts WHERE rec_fts MATCH '"kharch"'`))[0].n, before, cache2MB: small, cache32MB: large });
    };
    await why(native, 'native'); await why(w, 'wasm');
    render(await native.all('SELECT id, kind, at, minor, body FROM rec ORDER BY at DESC LIMIT 1500'));
    await frame(); say('SCROLL', await scrollTest());
  } catch (e) { say('FAILED', { error: String((e && e.message) || e) }); say('LAUNCH_DONE', {}); }
  say('BENCH_DONE', {});
})();
