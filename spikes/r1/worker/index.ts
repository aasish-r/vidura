import { DurableObject } from 'cloudflare:workers';
interface Env { SPACE: DurableObjectNamespace<Space> }

// Schema steps live in code and run once per object, inside the constructor. user_version is not available, so the step is a row.
const STEPS = [
  `CREATE TABLE log   (seq INTEGER PRIMARY KEY, dev INTEGER NOT NULL, n INTEGER NOT NULL, box BLOB NOT NULL) STRICT`,
  `CREATE TABLE device(dev INTEGER PRIMARY KEY, last_n INTEGER NOT NULL, last_sum BLOB, seen INTEGER) STRICT`,
  `CREATE TABLE snap  (id INTEGER PRIMARY KEY, upto INTEGER NOT NULL, parts INTEGER NOT NULL, live INTEGER NOT NULL) STRICT`,
  `CREATE TABLE part  (id INTEGER PRIMARY KEY, box BLOB NOT NULL) STRICT`, // id = snap * 1000 + i: no second index to pay for
  // only for comparison: the lead's first idea, one row per record version
  `CREATE TABLE rec(rid BLOB PRIMARY KEY, seq INTEGER NOT NULL, box BLOB NOT NULL) STRICT, WITHOUT ROWID; CREATE INDEX rec_seq ON rec(seq)`,
];
export class Space extends DurableObject<Env> {
  sql = this.ctx.storage.sql;
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      const at = (ctx.storage.kv.get('step') as number) ?? 0;
      if (at < STEPS.length) ctx.storage.transactionSync(() => { for (const s of STEPS.slice(at)) this.sql.exec(s); ctx.storage.kv.put('step', STEPS.length); });
    });
  }
  private wrote = 0; private read = 0;
  private q(s: string, ...b: any[]) { const c = this.sql.exec(s, ...b), rows = c.toArray(); this.wrote += c.rowsWritten; this.read += c.rowsRead; return rows as any[]; }
  private cost() { const r = { rowsWritten: this.wrote, rowsRead: this.read, bytes: this.sql.databaseSize }; this.wrote = this.read = 0; return r; }

  push(dev: number, items: { n: number; box: ArrayBuffer }[]) {
    return this.ctx.storage.transactionSync(() => {
      const last = this.q('SELECT last_n FROM device WHERE dev=?', dev)[0]?.last_n ?? 0;
      let seq = this.q('SELECT max(seq) s FROM log')[0].s ?? this.q('SELECT upto FROM snap WHERE live=1')[0]?.upto ?? 0;
      const fresh = items.filter(i => i.n > last);
      for (const i of fresh) this.q('INSERT INTO log VALUES(?,?,?,?)', ++seq, dev, i.n, i.box);
      if (fresh.length) this.q('INSERT INTO device(dev,last_n) VALUES(?,?) ON CONFLICT(dev) DO UPDATE SET last_n=excluded.last_n', dev, fresh.at(-1)!.n);
      for (const w of this.ctx.getWebSockets()) w.send(JSON.stringify({ head: seq }));
      return { seq, ...this.cost() };
    });
  }
  pull(after: number) { const r = this.q('SELECT seq,dev,n,box FROM log WHERE seq>? ORDER BY seq LIMIT 500', after); return { n: r.length, ...this.cost() }; }
  fold(parts: number, size: number) {
    return this.ctx.storage.transactionSync(() => {
      const upto = this.q('SELECT max(seq) s FROM log')[0].s, id = this.q('INSERT INTO snap(upto,parts,live) VALUES(?,?,0) RETURNING id', upto, parts)[0].id;
      for (let i = 0; i < parts; i++) this.q('INSERT INTO part VALUES(?,?)', id * 1000 + i, new Uint8Array(size).buffer);
      this.q('DELETE FROM part WHERE id<?', id * 1000); this.q('DELETE FROM snap WHERE id<>?', id); this.q('UPDATE snap SET live=1 WHERE id=?', id);
      this.q('DELETE FROM log WHERE seq<=?', upto);
      return { upto, ...this.cost() };
    });
  }
  perRecord(from: number, n: number) {
    return this.ctx.storage.transactionSync(() => {
      for (let i = 0; i < n; i++) { const id = new Uint8Array(16); new DataView(id.buffer).setUint32(0, from + i); this.q('INSERT INTO rec VALUES(?,?,?) ON CONFLICT(rid) DO UPDATE SET seq=excluded.seq, box=excluded.box', id.buffer, Date.now() * 1000 + i, new Uint8Array(512).buffer); }
      return this.cost();
    });
  }
  async fetch() { const p = new WebSocketPair(); this.ctx.acceptWebSocket(p[1]); this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'p')); return new Response(null, { status: 101, webSocket: p[0] }); }
  webSocketMessage(ws: WebSocket, m: string | ArrayBuffer) { const [dev, n] = JSON.parse(m as string); ws.send(JSON.stringify({ ack: n, ...this.push(dev, [{ n, box: new Uint8Array(540).buffer }]) })); }
  webSocketClose(ws: WebSocket) { ws.close(); }
}

const b64u = (b: ArrayBuffer | string) => btoa(typeof b === 'string' ? b : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export default {
  async fetch(req: Request, env: Env) {
    const u = new URL(req.url), s = env.SPACE.getByName('meera'), num = (k: string) => Number(u.searchParams.get(k));
    if (req.headers.get('upgrade') === 'websocket') return s.fetch(req);
    if (u.pathname === '/push') return Response.json(await s.push(num('dev'), Array.from({ length: num('count') || 1 }, (_, i) => ({ n: num('n') + i, box: new Uint8Array(num('size') || 540).buffer }))));
    if (u.pathname === '/pull') return Response.json(await s.pull(num('after')));
    if (u.pathname === '/fold') return Response.json(await s.fold(num('parts'), num('size')));
    if (u.pathname === '/perrecord') return Response.json(await s.perRecord(num('from'), num('n')));
    if (u.pathname === '/vapid') { // sign `n` web-push authorisations
      const k = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair; let j = '';
      for (let i = 0; i < num('n'); i++) { const t = `${b64u('{"typ":"JWT","alg":"ES256"}')}.${b64u(JSON.stringify({ aud: 'https://push.example', exp: 1, i }))}`; j = `${t}.${b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.privateKey, new TextEncoder().encode(t)))}`; }
      return Response.json({ sample: j.length });
    }
    if (u.pathname === '/boom') { console.error(new Error('test failure')); return new Response('x', { status: 500 }); }
    return new Response('ok');
  },
};
