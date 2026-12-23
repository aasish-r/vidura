// The signed changes of who may open, as this version makes them in the lives people have. `node packages/sync/tools/chains.ts <the first seven letters of the commit that is online>`, run in that very commit,
// writes them to test/chains/, and the test beside it holds every later version to them: a new device checks each change from the first one on, so a rule that became stricter would shut it out.
// Everything in it is invented, the keys too.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, brotliDecompressSync } from 'node:zlib';
import { type Bytes, PRF_INPUT, type PasskeyAnswer, type Passkeys, type Which, b64, hash, packRing, rand } from '@vidura/crypto';
import { Account, type Seeds } from '../src/account.ts';
import { MemoryServer } from '../src/memory.ts';
import { MemoryStore } from '../src/store.ts';

const DAY = 86_400_000;
/** `paper`: a key that opens it at the end, as somebody types it who has lost everything else. `sealed` is empty where there is no second ring. */
export interface Chain { name: string; vault: { body: string; sig: string }[]; sealed: { body: string; sig: string }[]; /** As a device and the server keep it once it is checked. Only for some, because it is large. */ state?: { vault: string; sealed: string | null }; holds: string[]; paper: string | null }
export interface Kept { version: string; /** Vaults of this version were begun anew, and why. Then it has no chains. */ anew?: string; chains: Chain[] }

class Phone implements Seeds { kept: Partial<Record<Which, Bytes>> = {}; async load(w: Which) { return this.kept[w] ?? null; } async save(w: Which, s: Bytes) { this.kept[w] = s; } async prove() { return 'yes' as const; } }
class Browser implements Seeds { kept: Partial<Record<Which, Bytes>> = {}; async load(w: Which) { return this.kept[w] ?? null; } async save(w: Which, s: Bytes) { this.kept[w] = s; } async drop() { delete this.kept.sealed; } }
class Finger implements Passkeys { secret = rand(32); vault: Bytes | null = null;
  answer(): PasskeyAnswer { const of = (x: Bytes) => hash(new Uint8Array([...this.secret, ...x])); return { credential: rand(16), host: 'app.example', vault: this.vault!, prf: { vault: of(PRF_INPUT.vault), sealed: of(PRF_INPUT.sealed) } }; }
  async create(vault: Bytes) { this.vault = vault; return this.answer(); } async get() { return this.vault ? this.answer() : null; } }

class Life {
  time = Date.UTC(2027, 0, 14, 6); server = new MemoryServer(() => this.time); web: boolean; constructor(web: boolean) { this.web = web; }
  open(web = this.web) { return Account.open({ store: new MemoryStore(), seeds: web ? new Browser() : new Phone(), transport: this.server.transport(), host: 'app.example', now: () => this.time, wait: async () => {} }); }
  async begin() { const a = await this.open(); await a.begin(this.server.invite()); return a; }
  async come(paper: string) { const a = await this.open(); await a.enterWithPaper(paper); return a; }
  /** She says that it is hers, with the number on its screen. */
  async hers(a: Account, b: Account, paper?: string) { await a.refresh(); if (paper) await a.unlock(paper); const id = mine(b); await a.vouch(id, a.holders.find((h) => h.id === id)!.number); }
  async key(a: Account, lock?: string) { if (lock) await a.unlock(lock); const p = await a.newPaper(); if (lock) await a.unlock(lock); await a.wroteDown(); return p; }
  days(n: number) { this.time += n * DAY; }
}
const mine = (a: Account) => a.holders.find((h) => h.me)!.id;

/** Each ends with somebody who may still open it, and gives back a key on paper that does. */
const LIVES: Record<string, (l: Life) => Promise<[Account, string | null]>> = {
  'one device': async (l) => [await l.begin(), null],
  'a key on paper that nobody confirmed': async (l) => { const a = await l.begin(); await a.newPaper(); return [a, null]; },
  'the key is confirmed, then a second device comes in': async (l) => { const a = await l.begin(), p = await l.key(a); await l.come(p); await a.refresh(); return [a, p]; },
  'a second device comes in, then the key is confirmed': async (l) => { const a = await l.begin(), p = await a.newPaper(), b = await l.come(p); await l.hers(a, b); await a.wroteDown(); return [a, p]; },
  'a second device comes in, and it and the key are shut out': async (l) => { const a = await l.begin(), p = await a.newPaper(), b = await l.come(p); await a.refresh(); await a.remove([mine(b)]); return [a, await l.key(a)]; },
  'a second device is shut out, and the key stays': async (l) => { const a = await l.begin(), p = await l.key(a), b = await l.come(p); await a.refresh(); await a.unlock(p); await a.remove([mine(b)]); return [a, p]; },
  'the key on paper is changed for a new one': async (l) => { const a = await l.begin(), p = await l.key(a); return [a, await l.key(a, p)]; },
  'a lost phone is replaced': async (l) => { const a = await l.begin(), p = await l.key(a); l.days(3); const b = await l.come(p); await b.unlock(p); await b.remove([mine(a)]); return [b, await l.key(b, p)]; },
  'a passkey, a sealed value, and the passkey goes': async (l) => {
    const a = await l.begin(), p = await l.key(a); await a.unlock(p); await a.addPasskey(new Finger()); await a.unlock(p); await a.sealed(true); await l.come(p); await a.refresh(); await a.unlock(p); await a.remove([a.holders.find((h) => h.kind === 'passkey')!.id]); return [a, p]; },
  'a new key is asked for and stopped, asked for again, waited for and made': async (l) => {
    const a = await l.begin(), p = await l.key(a); void p; await a.askPaper(); await a.stopPaper(); await a.askPaper(); l.days(3.5); const q = await a.newPaper(); await a.wroteDown(); return [a, q]; },
};
const STATED = new Set(['a key on paper that nobody confirmed', 'a lost phone is replaced']);
export async function chains(): Promise<Chain[]> {
  const out: Chain[] = [];
  for (const web of [true, false]) for (const [name, live] of Object.entries(LIVES)) {
    const l = new Life(web), [a, paper] = await live(l), { vault, sealed } = [...l.server.spaces.values()][0].rings, rows = (r: { changes: { body: Bytes; sig: Bytes }[] }) => r.changes.map((c) => ({ body: b64(c.body), sig: b64(c.sig) }));
    out.push({ name: `${web ? 'browser' : 'phone'}: ${name}`, vault: rows(vault), sealed: rows(sealed), ...(web && STATED.has(name) ? { state: { vault: b64(packRing(vault.ring!)), sealed: sealed.ring && b64(packRing(sealed.ring)) } } : {}), holds: a.holders.map((h) => h.kind + (h.unsure ? '?' : '')).sort(), paper });
  }
  return out;
}
export const DIR = new URL('../test/chains/', import.meta.url), pack = (k: Kept): Uint8Array => brotliCompressSync(JSON.stringify(k)), open = (file: string): Kept => JSON.parse(brotliDecompressSync(readFileSync(new URL(file, DIR))).toString()) as Kept;
if (import.meta.main) {
  const version = process.argv[2] ?? ''; if (!/^[0-9a-f]{7}$/.test(version)) { console.log('Which version is online? Its first seven letters.'); process.exit(1); }
  // --anew "why": every vault made with it is begun anew, so there is nothing that a later version has to go on with. Only before anybody but us has one.
  const at = process.argv.indexOf('--anew'), why = at < 0 ? undefined : process.argv[at + 1]?.trim(); if (at >= 0 && !why) { console.log('--anew wants to know why.'); process.exit(1); }
  const kept: Kept = why ? { version, anew: why, chains: [] } : { version, chains: await chains() }; mkdirSync(DIR, { recursive: true }); writeFileSync(new URL(`${version}.br`, DIR), pack(kept)); console.log(`${kept.chains.length} chains of ${version}`);
}
