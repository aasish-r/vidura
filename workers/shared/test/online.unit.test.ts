// workers/online.ts, from beginning to end: Cloudflare is played, and the service that it puts online is the real one in Cloudflare's local runtime.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { files, site as page } from '../../../apps/front/build.ts';
import { askRelay, askVault, carries, day, go, type Hands, lineSays, look, type Plan, Stop, steps, theChains } from '../../online.ts';
import { older } from './lives.ts';
import { folder, HERE, KEYS, service, type Service, tidy, tree, type Wish } from './service.ts';

after(tidy);
/** What is online since 21 December 2026: put there by hand, before anybody could come in. Of it only the tables are kept here, because no vault made with them goes on. It names no version, like everything from before this script. */
const BEFORE = '1969c6c', FIRST = readFileSync(path.join(import.meta.dirname, 'older/before-1969c6c.txt'), 'utf8'), OLD = older('1012ca0.json');
const hands = (s: Service): Hands => ({ root: HERE, fetch: (at, init) => fetch(at.replace(/^https:\/\/[^/]+/, s.url), init), wrangler: () => '', api: async () => ({}), old: () => undefined, say: () => {}, wait: async () => {} });
test('the questions after each part: only the new version answers them rightly', { timeout: 120_000 }, async () => {
  const p = { version: 'abcdef1', commit: 'abcdef1' }, asked = async (from: Record<string, string>, version?: string) => { const s = await service(HERE, { disk: folder('disk'), version: from.vault ? version : '', relayVersion: from.relay ? version : '' }); try { return [await askVault(hands(s), p), await askRelay(hands(s), p)]; } finally { await s.stop(); } };
  const older = 'an older version answers, and not abcdef1';
  assert.deepEqual(await asked({}, 'abcdef1'), [older, older]); assert.deepEqual(await asked({ vault: HERE }, 'abcdef1'), [undefined, older], 'the vault is there and the relay is not yet');
  assert.deepEqual(await asked({ vault: HERE, relay: HERE }, 'abcdef1'), [undefined, undefined], 'both, behind the front from before'); assert.deepEqual(await asked({ vault: HERE, relay: HERE }, '1234567'), Array(2).fill('1234567 answers, and not abcdef1'));
});

/** The page as it is built, as small as it can be: one script that names its commit, and the files that apps/front makes. */
function site(root: string, version: string): void {
  const dist = path.join(root, 'apps/front/dist'); mkdirSync(path.join(dist, '.well-known'), { recursive: true }); mkdirSync(path.join(dist, 'assets'), { recursive: true });
  writeFileSync(path.join(dist, 'index.html'), '<!doctype html><script type="module" src="./assets/index.js"></script>'); writeFileSync(path.join(dist, 'assets/index.js'), `const made = "${version}";`);
  for (const [f, text] of Object.entries(files(page(readFileSync(path.join(root, 'workers/vault/wrangler.jsonc'), 'utf8'), readFileSync(path.join(root, 'apps/front/android.json'), 'utf8'))))) writeFileSync(path.join(dist, f), text);
}
/** Cloudflare as the script sees it, with the real service behind the address: what is put online there answers from then on. */
class Cloud implements Hands {
  root = tree('here'); version = 'abcdef1'; plan: Plan = { version: this.version, commit: this.version.padEnd(40, '0') }; disk = folder('disk'); said: string[] = []; did: string[] = [];
  secrets: Record<string, string[]> = { vault: ['ID_KEY', 'TICKET_KEY', 'OWNER_KEY', 'VAPID'], relay: ['TICKET_KEY'] }; previews: object[] = []; source = BEFORE; earlier: string[] = []; token: object = { status: 'active', expires_on: new Date(Date.now() + 90.5 * 86_400_000).toISOString() }; filled = 0; counts = true; size = 'Total Upload: 103 KiB / gzip: 30.19 KiB'; bucket = 'Public access via the r2.dev URL is disabled'; domains = 'There are no custom domains connected to this bucket.'; made = true; model?: Wish['model'];
  /** A part that fails when it is put online, or that comes online broken. */
  breaks?: 'vault' | 'relay' | 'front'; bad?: 'vault' | 'relay' | 'front';
  now = { vault: HERE, relay: HERE, front: HERE }; names: Record<string, string> = {}; #up?: Promise<Service>;
  constructor() { site(this.root, this.version); this.line(BEFORE); }
  /** What docs/going-online.md says is online. */
  line(commit: string): void { mkdirSync(path.join(this.root, 'docs'), { recursive: true }); writeFileSync(path.join(this.root, 'docs/going-online.md'), `# Going online\n\n**Online now:** \`${commit.padEnd(40, '0')}\` (a day).\n`); }
  up(): Promise<Service> { const { names } = this; this.#up ??= service(HERE, { disk: this.disk, from: this.now, version: names.vault ?? '', relayVersion: names.relay ?? '', ...(names.front ? { dist: path.join(this.root, 'apps/front/dist') } : {}), ...(this.model ? { model: this.model } : {}), ...(this.hosts ? { vars: this.hosts } : {}) }); return this.#up; }
  async down(): Promise<void> { const s = this.#up; this.#up = undefined; await (await s)?.stop(); }
  #next: Promise<void> = Promise.resolve();
  #put(part: 'vault' | 'relay' | 'front', version: string): void { if (this.breaks === part) throw new Error('wrangler said no'); this.#next = this.down().then(() => { this.now = { ...this.now, [part]: this.root }; this.names = { ...this.names, [part]: this.bad === part ? '7654321' : version }; }); }
  wrangler(args: string[]): string {
    const all = args.join(' '), which = /workers\/(vault|relay)/.exec(all)?.[1] as 'vault' | 'relay';
    if (all.startsWith('secret list')) return `a word of its own\n${JSON.stringify(this.secrets[which].map((name) => ({ name, type: 'secret_text' })))}`;
    if (all.startsWith('deploy --dry-run')) return this.size;
    if (all.startsWith('pages deployment list')) return JSON.stringify(all.includes('preview') ? this.previews : [this.source, ...this.earlier].map((Source, i) => ({ Id: `${i}`, Source })));
    if (all.startsWith('r2 bucket')) { if (!this.made) throw new Error('The specified bucket does not exist.'); return all.includes('dev-url') ? this.bucket : all.includes('domain') ? this.domains : 'name: vidura-files'; }
    this.did.push(all); if (all.includes('/anew/')) { this.filled = 0; return ''; }
    if (all.startsWith('pages deploy')) this.#put('front', this.version); else if (all.startsWith('deploy --config')) this.#put(which, /VERSION:(\w+)/.exec(all)![1]); else throw new Error(`nobody taught me ${all}`);
    return '';
  }
  async api(at: string): ReturnType<Hands['api']> { if (at.endsWith('tokens/verify')) return at === this.knows ? { success: true, result: this.token } : { success: false }; if (!this.counts) return { success: false }; return { success: true, result: at.includes('/objects') ? Array.from({ length: 3 }, (_, i) => ({ id: `${i}`, hasStoredData: i < this.filled })) : [{ id: 'n', script: 'vidura-vault', class: 'Vault' }, { id: 'd', script: 'vidura-vault', class: 'Door' }] }; }
  /** Who knows the token: the account, or the profile of whoever made it. */
  knows = 'tokens/verify';
  /** Other addresses than the settings', for the vault. */
  hosts?: Record<string, string>;
  /** What stands at an address instead of our project. */
  instead?: (at: string) => Response | undefined;
  async fetch(at: string, init?: RequestInit): Promise<Response> { const other = this.instead?.(at); if (other) return other; await this.#next; const { url } = await this.up(); return fetch(at.replace(/^https:\/\/[^/]+/, url), init); }
  old(commit: string, file: string): string | undefined { return file !== 'workers/vault/src/tables.ts' ? undefined : commit === BEFORE ? FIRST : commit === '1012ca0' ? OLD.steps : undefined; }
  say(line: string): void { this.said.push(line); }
  async wait(): Promise<void> { await new Promise((r) => { setImmediate(r); }); }
}
const run = async (c: Cloud): Promise<string> => { try { await go(c, c.plan); return 'all is online'; } catch (e) { if (e instanceof Stop) return `${e.message} ${e.todo}`; throw e; } finally { await c.down(); } };

test('the script puts the vault, the relay and the page online in this order, and each answers before the next one goes', { timeout: 120_000 }, async () => {
  const c = new Cloud(); assert.equal(await run(c), 'all is online'); assert.deepEqual(c.did.map((d) => d.replace(/ --(var|branch).*/, '')), ['deploy --config workers/vault/wrangler.jsonc', 'deploy --config workers/relay/wrangler.jsonc', 'pages deploy']);
  assert.deepEqual(c.said.filter((x) => /answers, and rightly/.test(x)).length, 3); assert.ok(c.said.some((x) => /MODEL_KEY is not set/.test(x)));
  // And the walk through the service as a made-up person, which comes next in the workflow. Nobody has set a key for the model yet, and later somebody does.
  const dist = path.join(c.root, 'apps/front/dist'), walk = async (built = dist, ...more: string[]) => walkWith({}, built, ...more), walkWith = async (keys: Record<string, string>, built = dist, ...more: string[]) => { const { url } = await c.up(), p = spawn('node', ['workers/live.ts', url.replace('127.0.0.1', 'localhost'), built, ...more], { cwd: HERE, env: { ...process.env, OWNER_KEY: '', ...keys } }); let out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { out += d; }); const code = await new Promise((r) => { p.on('close', r); }); await c.down(); return [code, out] as const; };
  const [code, out] = await walk(dist, '--no-model'); assert.equal(code, 0, out); assert.match(out, /the app: came in\. NOT asked for/);
  const [unread, why] = await walk(); assert.equal(unread, 1); assert.match(why, /only the model can read was not read\. The person sees: ".+"\. The relay: resting/); assert.match(out, /relay: resting/); assert.match(out, /front: \d+ files, byte for byte as they were built/);
  // One byte more on the way to a page or to a script is enough.
  for (const [f, says] of [['index.html', /localhost:\d+\/ is not the file we built/], ['assets/index.js', /\/assets\/index\.js is not the file we built/]] as const) { const other = folder('built'); cpSync(dist, other, { recursive: true }); writeFileSync(path.join(other, f), `${readFileSync(path.join(other, f), 'utf8')} `); const [red, why] = await walk(other); assert.equal(red, 1); assert.match(why, says); }
  assert.match(out, /reminders: the place of a browser is taken/); assert.match(out, /and forgotten/);
  const ACT = { do: 'task', medicine: 'no', what: 'Renew the passport' };
  c.model = (asked) => ({ id: 'msg_test', type: 'message', role: 'assistant', model: asked.model, stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }, content: [{ type: 'text', text: JSON.stringify(JSON.stringify(asked).includes('that tap') ? { words: ['tap'] } : { acts: [ACT], sure: true }) }] });
  const [again, more] = await walk(); assert.equal(again, 0, more); assert.match(more, /relay: answered/); assert.match(more, /a sentence was read that only the model can read/);
  // The door is closed for new people: what needs nobody was looked at, and it is not green. With the owner's key it goes the whole way, by invites.
  c.hosts = { JOIN: 'invite' }; const [closed, said] = await walk(); assert.equal(closed, 3, said); assert.match(said, /byte for byte as they were built[\s\S]*NOT LOOKED AT: a person/); assert.doesNotMatch(said, /the app: came in/); const [byKey, all] = await walkWith({ OWNER_KEY: KEYS.OWNER_KEY }); assert.equal(byKey, 0, all); assert.match(all, /a sentence was read that only the model can read/);
  // As it was on 23 December: the page stands at an address that the vault does not know.
  c.hosts = { APP_HOST: 'elsewhere.example', ALSO_HOSTS: '' }; const [out2, shut] = await walk(); assert.equal(out2, 1); assert.match(shut, /session: proof|cannot come in/);
});
test('it stops at the first part that is not right, touches none of those that come after, and says what to do', { timeout: 120_000 }, async () => {
  for (const [how, part, done, says] of [['breaks', 'vault', 1, 'could not be put online'], ['bad', 'vault', 1, 'the vault is online and does not answer rightly: 7654321 answers, and not abcdef1'], ['breaks', 'relay', 2, 'New already: the vault'], ['bad', 'relay', 2, 'the relay is online and does not answer rightly'], ['breaks', 'front', 3, 'New already: the vault and the relay']] as const) {
    const c = new Cloud(); c[how] = part; const said = await run(c); assert.equal(c.did.length, done, `${how} ${part}: ${said}`); assert.ok(said.includes(says), said);
  }
});
test('the page is asked for at both addresses: what is put into it on the way to one of them ends it', { timeout: 120_000 }, async () => {
  const c = new Cloud(); let on = false; c.instead = (at) => { on ||= c.did.some((d) => d.startsWith('pages deploy')); return on && at === 'https://vidura.day/' ? new Response('<!doctype html><script src="https://static.cloudflareinsights.com/beacon.min.js"></script>') : undefined; };
  assert.match(await run(c), /the front is online and does not answer rightly: https:\/\/vidura\.day: another page than the one that was built/);
});
test('before anything is changed: whatever is not right ends it, and nothing was touched', { timeout: 120_000 }, async () => {
  const settings = (c: Cloud, change: (t: string) => string) => { const f = path.join(c.root, 'workers/vault/wrangler.jsonc'); writeFileSync(f, change(readFileSync(f, 'utf8'))); }, unbound = (t: string) => { const without = t.replace(/^\s*"r2_buckets": .*\n/m, ''); assert.notEqual(without, t, 'the settings bind no bucket any more'); return without; };
  const wrong: [string, (c: Cloud) => void, RegExp][] = [
    ['a secret is missing', (c) => { c.secrets.vault.pop(); }, /Not set: VAPID \(vidura-vault\)/], ['the relay has no key for tickets', (c) => { c.secrets.relay = []; }, /Not set: TICKET_KEY \(vidura-relay\)/],
    ['a page that was built before', (c) => { writeFileSync(path.join(c.root, 'apps/front/dist/assets/index.js'), 'const made = "1111111";'); }, /not built from abcdef1/], ['a page without its rules', (c) => { writeFileSync(path.join(c.root, 'apps/front/dist/_headers'), '/*\n'); }, /lost its rules/],
    ['no page', (c) => { rmSync(path.join(c.root, 'apps/front/dist'), { recursive: true }); }, /index\.html is missing/], ['a file that Pages does not take', (c) => { writeFileSync(path.join(c.root, 'apps/front/dist/assets/big.wasm'), Buffer.alloc(26 * 1024 * 1024)); }, /larger than the 25 MB/],
    ['a Worker that is too large', (c) => { c.size = 'Total Upload: 9 MiB / gzip: 3.1 MiB'; }, /larger than we let it be/], ['a Worker that may run in circles', (c) => { settings(c, (t) => t.replace(/^\s*"limits": .*\n/m, '')); }, /vidura-vault has no limit for processor time/], ['a size that nobody knows', (c) => { c.size = 'done'; }, /its size is not known/],
    ['files in a bucket, and none is bound', (c) => { settings(c, unbound); }, /no bucket is bound/], ['a bucket that nobody has made', (c) => { c.made = false; }, /nothing good about the bucket vidura-files/],
    ['a bucket with a public address', (c) => { c.bucket = 'Public access is enabled at https://x.r2.dev'; }, /public r2\.dev address/], ['a bucket with a domain', (c) => { c.domains = 'domain: files.example.com\nenabled: Yes'; }, /may answer at a public name/],
    ['a new address that leads nowhere', (c) => { c.instead = (at) => { if (at.startsWith('https://vidura.day')) throw new TypeError('fetch failed'); return undefined; }; }, /vidura\.day does not lead to our project yet: no answer.*it has to say Active/], ['a new address with something else behind it', (c) => { c.instead = (at) => (at.startsWith('https://vidura.day') ? new Response('{"origins":[]}') : undefined); }, /vidura\.day does not lead to our project yet: something else/],
    ['the old address sends people on', (c) => { c.instead = (at) => (at.startsWith('https://vidura-app.pages.dev/.well') ? new Response(null, { status: 301, headers: { location: 'https://vidura.day/' } }) : undefined); }, /does not say whose passkeys may be used: status 301.*nothing may send people on/],
    ['a preview', (c) => { c.previews = [{ Id: 'x' }]; }, /is a preview deployment/], ['vaults that would be shut out', (c) => { c.filled = 2; }, /2 vaults with something in them.*start again with --anew 2/], ['vaults that nobody can count', (c) => { c.counts = false; }, /did not say whether there are vaults/],
    ['the wrong number', (c) => { c.filled = 2; c.plan.anew = 1; }, /There are 2 with something in them, and not 1/], ['starting anew, and nobody knows what is online', (c) => { c.source = ''; c.plan.anew = 0; }, /not known which version is online/],
  ];
  for (const [what, spoil, says] of wrong) { const c = new Cloud(); spoil(c); const said = await run(c); assert.match(said, says, what); assert.deepEqual(c.did, [], what); }
  const good = new Cloud(); assert.equal(await look(good, good.plan), false); await good.down(); assert.ok(good.said.some((x) => /the bucket vidura-files is there/.test(x)));
});
test('once a day: what can change by itself is looked at without a build, and a token is told of two weeks before it ends', { timeout: 120_000 }, async () => {
  const at = async (spoil: (c: Cloud) => void, how: (h: Hands, p: Plan) => Promise<unknown> = day) => { const c = new Cloud(); rmSync(path.join(c.root, 'apps/front/dist'), { recursive: true }); if (how !== day) site(c.root, c.version); spoil(c); try { await how(c, c.plan); return c.said.join('\n'); } catch (e) { if (e instanceof Stop) return `STOPPED ${e.message}`; throw e; } finally { await c.down(); assert.deepEqual(c.did, []); } };
  const ends = (days: number) => (c: Cloud) => { c.token = { status: 'active', expires_on: new Date(Date.now() + (days + 0.5) * 86_400_000).toISOString() }; };
  assert.match(await at(() => {}), /good for 90 more days[\s\S]*secrets are there[\s\S]*no preview[\s\S]*none has anything in it/); assert.match(await at((c) => { c.token = { status: 'active' }; }), /has no end/);
  assert.match(await at(ends(14)), /good for 14 more days/); assert.match(await at(ends(13)), /STOPPED .*ends in 13 days/); assert.match(await at(ends(13), look), /good for 13 more days\. Make a new one soon/); assert.match(await at((c) => { c.token = { status: 'expired' }; }, look), /STOPPED .*not good any more/);
  const own = (then: (c: Cloud) => void = () => {}) => (c: Cloud) => { c.knows = '/user/tokens/verify'; then(c); };
  assert.match(await at(own(), look), /good for 90 more days/, 'a token of a profile'); assert.match(await at(own(ends(13))), /STOPPED .*ends in 13 days/); assert.match(await at(own((c) => { c.token = { status: 'disabled' }; }), look), /STOPPED .*not good any more/); assert.match(await at((c) => { c.knows = ''; }, look), /STOPPED .*not good any more/, 'nobody knows it');
  assert.doesNotMatch(await at((c) => { c.made = false; }), /bucket|STOPPED/, 'the token that only reads has no right to the bucket, so the daily look asks nothing about it'); assert.match(await at((c) => { c.made = false; }, look), /STOPPED .*bucket/);
  for (const [spoil, says] of [[(c: Cloud) => { c.secrets.relay = []; }, /STOPPED Not set/], [(c: Cloud) => { c.previews = [{}]; }, /STOPPED .*preview/], [(c: Cloud) => { c.filled = 1; }, /STOPPED 1 vault/]] as const) assert.match(await at(spoil), says);
});
test('the line that names what is online is held against what answers, once a day and before a deployment', { timeout: 120_000 }, async () => {
  const at = async (spoil: (c: Cloud) => void, how: (h: Hands, p: Plan) => Promise<unknown>) => { const c = new Cloud(); c.names = { vault: '28761d1', relay: '28761d1' }; c.old = () => OLD.steps; c.line('28761d1'); spoil(c); try { await how(c, c.plan); return c.said.at(-1); } catch (e) { if (e instanceof Stop) return `STOPPED ${e.message} ${e.todo}`; throw e; } finally { await c.down(); assert.deepEqual(c.did, []); } };
  for (const how of [day, look]) {
    assert.match((await at(() => {}, how))!, /names what is online: 28761d1/);
    assert.match((await at((c) => { c.line('b28c0db'); }, how))!, /STOPPED 28761d1 answers, and docs\/going-online\.md names b28c0db\. .*git rev-parse 28761d1/, 'as it was on 25 December');
    assert.match((await at((c) => { writeFileSync(path.join(c.root, 'docs/going-online.md'), '**Online now:** `28761d1`\n'); }, how))!, /STOPPED .*does not say in one line/, 'half a commit is none');
    // Put there by hand, without its version: then Pages is asked.
    assert.match((await at((c) => { c.names = {}; c.source = 'b28c0db'; }, how))!, /STOPPED b28c0db answers, and .* names 28761d1/); assert.match((await at((c) => { c.names = {}; c.source = ''; }, how))!, /STOPPED Nobody can say which version is online/);
  }
  // Stopped after the vault, and started once more: our own version answers there, and the line still names the one before. Once a day the same is red, until somebody changes the line.
  const half = (c: Cloud) => { c.names = { vault: c.version, relay: '28761d1' }; }; assert.match((await at(half, look))!, /abcdef1 answers already/); assert.match((await at(half, day))!, /STOPPED abcdef1 answers, and .* names 28761d1/);
  // Read as the two tests read it. By its place, because its types belong to the page and not to a Worker.
  const { online } = await import(path.join(HERE, 'packages/engine/test/version.ts')) as { online(): string };
  const c = new Cloud(); writeFileSync(path.join(c.root, 'docs/going-online.md'), readFileSync(path.join(HERE, 'docs/going-online.md'))); assert.equal(lineSays(c), online());
});
test('started once more after it stopped half-way: the chains of what was online before are asked for, and not our own', { timeout: 120_000 }, async () => {
  const c = new Cloud(); c.names = { vault: c.version, relay: '28761d1' }; c.old = () => OLD.steps; c.line('28761d1');
  try { assert.match(await theChains(c, c.version), /what 28761d1 wrote down/); await assert.rejects(theChains(c), /chains of abcdef1, which is online, are not kept/); c.line('b28c0db'); await assert.rejects(theChains(c, c.version), /chains of b28c0db/); } finally { await c.down(); }
});
test('starting anew: only with the number that was counted, and never again once this version is online', { timeout: 120_000 }, async () => {
  const c = new Cloud(); c.filled = 2; c.plan.anew = 2; assert.equal(await run(c), 'all is online'); assert.match(c.did[0], /workers\/vault\/anew\/wrangler\.jsonc/); assert.equal(c.did.length, 4);
  // After the opening somebody went back to the old version, so that one answers and says no name.
  const back = new Cloud(); back.filled = 2; back.plan.anew = 2; back.earlier = ['1012ca0']; assert.match(await run(back), /people's, and they go on/); assert.deepEqual(back.did, []);
  // The next deployment. The vault says itself which version it is, whatever Pages thinks.
  c.did = []; c.filled = 2; assert.match(await run(c), /not known which version|people's, and they go on/); assert.deepEqual(c.did, []);
  // A later version, over one that the script put there and that knows its own name.
  const at = path.join(c.root, 'workers/vault/src/tables.ts'), text = readFileSync(at, 'utf8'); c.old = () => text; c.plan.anew = 2; assert.match(await run(c), /people's, and they go on/); c.plan.anew = undefined;
  // Before the next one follows, what this one wrote down about who may open has to be among the tests.
  const { version } = c.plan; c.plan.version = 'bcdef12'; site(c.root, 'bcdef12'); assert.match(await run(c), new RegExp(`The chains of ${c.version}, which is online, are not kept`)); assert.deepEqual(c.did, []); c.plan.version = version; site(c.root, version);
  // The same version once more is asked for the one before it, which the line still names.
  const before = lineSays(c).slice(0, 7); assert.match(await run(c), new RegExp(`The chains of ${before}, which is online, are not kept`)); assert.deepEqual(c.did, []); const chains = path.join(c.root, 'packages/sync/test/chains'); mkdirSync(chains, { recursive: true }); writeFileSync(path.join(chains, `${before}.br`), ''); assert.equal(await run(c), 'all is online');
  c.did = []; writeFileSync(at, text.replace('CREATE TABLE remind (id INTEGER', 'CREATE TABLE remind (nr INTEGER')); assert.match(await run(c), /was changed, so this version shuts everybody out/); assert.deepEqual(c.did, []);
});
test('a comment in the tables may be mended, a step may be added, and nothing else', () => {
  const a = steps('export const STEPS = [`\n  CREATE TABLE a (x);  -- one\n`, `\n  CREATE TABLE b (y);\n`];')!; assert.deepEqual(a, ['CREATE TABLE a (x);', 'CREATE TABLE b (y);']);
  assert.equal(carries(a.slice(0, 1), a), true); assert.equal(carries(a, a.slice(0, 1)), false); assert.equal(carries(['CREATE TABLE a (z);'], a), false); assert.equal(carries([], a), false); assert.equal(carries(undefined, a), false); assert.equal(steps('something else'), undefined);
  const here = steps(readFileSync(path.join(HERE, 'workers/vault/src/tables.ts'), 'utf8')); assert.equal(carries(steps(FIRST), here), false, 'nothing made before the opening goes on'); assert.equal(carries(steps(OLD.steps), here), true);
  assert.equal(steps(readFileSync(path.join(HERE, 'workers/vault/src/tables.ts'), 'utf8'))!.length, 4);
});
