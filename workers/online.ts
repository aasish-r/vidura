// Puts this version online, one part after the other, and stops at the first thing that is not right. Started by the Deploy workflow, or by hand from a
// clean `main` after `npm run build --workspace apps/web && npm run build --workspace apps/front`:
//   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node workers/online.ts [--look | --chains | --day]
//   --look      only what is looked at before. Changes nothing.
//   --offer <folder> <number>:<SHA-256> | none    only the phone app changes: the folder holds the version that is online, built once more with this app or without one (android.yml, `page` and `offer`). With --look, and then without a token, only what is looked at before.
//   --chains    only whether the chains of the version that is online are kept. Needs no token and no build (deploy.yml, `build`).
//   --day       what can change by itself, looked at once a day (look.yml): the token, the secrets, previews, the addresses, the vaults, the line that names the version online. Needs no build, and a token that only reads.
// It knows secrets by name only: Cloudflare never gives back what is in one. docs/going-online.md is the page to it.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { jobs } from '../packages/assistant/src/jobs.ts';
import { encode, decode } from '../packages/sync/src/cbor.ts';

/** Not right, and what to do about it. */
export class Stop extends Error { override name = 'Stop'; todo: string; constructor(what: string, todo: string) { super(what); this.todo = todo; } }
/** What the script reaches the world with. A test hands in its own. */
export interface Hands {
  root: string;
  /** Runs wrangler and gives back what it printed. Throws when it fails. */
  wrangler(args: string[], cwd?: string): string;
  /** Asks Cloudflare's own interface, about our account, or with a stroke before it about anything else. Only ever reads. */
  api(at: string): Promise<{ success?: boolean; result?: unknown; result_info?: { cursor?: string } }>;
  /** Asks the real address. */
  fetch(at: string, init?: RequestInit): Promise<Response>;
  /** A file of an older commit, or undefined. */
  old(commit: string, file: string): string | undefined;
  /** The phone app that main names at this moment, which is not always the main that this was built from. 0 for none. */
  app(): number;
  /** Has main ever named the phone app with this number? */
  named(app: number): boolean;
  say(line: string): void;
  wait(ms: number): Promise<void>;
}
export interface Plan { /** The first seven letters of the commit. */ version: string; commit: string }

const VAULT = 'workers/vault/wrangler.jsonc', RELAY = 'workers/relay/wrangler.jsonc', PROJECT = 'vidura-app', DIST = 'apps/front/dist';
export const BASE = `https://${PROJECT}.pages.dev`;
interface Settings { name: string; vars: Record<string, string>; secrets: { required: string[] }; r2_buckets?: { binding: string; bucket_name: string }[]; limits?: { cpu_ms?: number } }
const read = (h: Hands, file: string): string => readFileSync(path.join(h.root, file), 'utf8');
const settings = (h: Hands, file: string): Settings => JSON.parse(read(h, file).replace(/^\s*\/\/.*$/gm, '')) as Settings;
/** wrangler may print a word of its own before the JSON. An answer that is none is not an empty list. */
export function list(said: string): Record<string, unknown>[] {
  const at = said.search(/^\s*\[/m); let v: unknown;
  try { v = JSON.parse(said.slice(at)); } catch { v = undefined; }
  if (at < 0 || !Array.isArray(v)) throw new Stop('Cloudflare did not give a list.', 'Look whether the token still works and may do what docs/server.md lists. Nothing was changed.');
  return v as Record<string, unknown>[];
}

// --- Before anything is changed ---------------------------------------------------------------------------------------------------------------------

/** `files` and `fileBytes` are what Pages takes: https://developers.cloudflare.com/pages/platform/limits/. `workerBytes` is our own: Cloudflare takes twenty times more, and ours have some hundred KB, so one of this size holds something that nobody meant to build in. */
export const MOST = { workerBytes: 3 * 1024 * 1024, files: 20_000, fileBytes: 25 * 1024 * 1024 };

export function theSite(h: Hands, p: Plan): string {
  const dist = path.join(h.root, DIST), all = existsSync(dist) ? readdirSync(dist, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name)) : [];
  for (const f of ['index.html', '_headers', '_routes.json', '.well-known/webauthn', '.well-known/assetlinks.json', 'assets']) if (!existsSync(path.join(dist, f))) throw new Stop(`The site is not whole: ${f} is missing.`, 'Build the web app and then the front.');
  if (!read(h, `${DIST}/_headers`).includes("require-trusted-types-for 'script'")) throw new Stop('The site has lost its rules (_headers).', 'Build the front again and look at apps/front/policy.ts.');
  if (!all.some((f) => f.endsWith('.js') && readFileSync(f, 'utf8').includes(p.version))) throw new Stop(`The site was not built from ${p.version}.`, 'Build the web app and then the front once more, from this very commit.');
  const big = all.find((f) => statSync(f).size > MOST.fileBytes);
  if (big) throw new Stop(`${path.relative(dist, big)} is larger than the 25 MB that Pages takes.`, 'Make it smaller, or leave it out.');
  if (all.length > MOST.files) throw new Stop(`The site has ${all.length} files, and Pages takes ${MOST.files}.`, 'Look what was built into it.');
  return `the site is whole: ${all.length} files, none above 25 MB`;
}

/** Days in which a new token has to be made without a hurry. */
export const SOON = 14;
/** Cloudflare says of the token we ask with whether it is good, and until when. `strict`: soon is too late already. */
export async function theToken(h: Hands, strict = false): Promise<string> {
  type Said = { success?: boolean; result?: { status?: string; expires_on?: string } }; const ask = (at: string) => h.api(at).catch(() => ({ success: false })) as Promise<Said>;
  // A token of the account is known to the account. One that somebody made in their own profile works as well, and only the profile knows it.
  let r = await ask('tokens/verify'); if (!r.success) r = await ask('/user/tokens/verify');
  const again = 'Make a new one (docs/server.md lists what it may do), and put it in the place of the old one on GitHub. The two tokens are best made on one day, with one end.';
  if (!r.success || r.result?.status !== 'active') throw new Stop('The token for Cloudflare is not good any more, or Cloudflare did not say.', again);
  if (!r.result.expires_on) return 'the token is good, and has no end';
  const days = Math.floor((Date.parse(r.result.expires_on) - Date.now()) / 86_400_000);
  if (!(days >= (strict ? SOON : 0))) throw new Stop(`The token for Cloudflare ends in ${days} days.`, again);
  return `the token is good for ${days} more days${days < SOON ? '. Make a new one soon' : ''}`;
}
export function theSecrets(h: Hands): string {
  const missing: string[] = [], notes: string[] = [];
  for (const file of [VAULT, RELAY]) {
    const s = settings(h, file), there = list(h.wrangler(['secret', 'list', '--config', file, '--format', 'json'])).map((x) => x.name);
    missing.push(...s.secrets.required.filter((n) => !there.includes(n)).map((n) => `${n} (${s.name})`));
    if (file === RELAY && !there.includes('MODEL_KEY')) notes.push('MODEL_KEY is not set: everything but the answers of the model works, and the app says so. It can be set at any time, and nothing has to be deployed for it');
  }
  if (missing.length) throw new Stop(`Not set: ${missing.join(', ')}.`, 'docs/server.md, "Secrets", says what each one is. A lost ID_KEY comes from your copy and is never made anew: with another one every vault is out of reach.');
  return ['all secrets are there by name', ...notes].join('. ');
}

/** Every address of the settings but the project's own, which is always there. */
const others = (h: Hands): string[] => { const v = settings(h, VAULT).vars; return [v.APP_HOST, ...v.ALSO_HOSTS.split(' ')].filter((x) => x && `https://${x}` !== BASE); };
const FILE = '/.well-known/webauthn';
/** A new address has to lead to our project before a version is built for it: phones and invites name it from then on. It says what the old one says, whatever that is today. */
export async function theAddresses(h: Hands): Promise<string> {
  const names = others(h), read = async (at: string) => { const r = await h.fetch(`${at}${FILE}`, { redirect: 'manual' }); return r.status === 200 ? r.text() : `status ${r.status}`; };
  if (!names.length) return 'the project has no address but its own';
  const ours = await read(BASE).catch(() => 'no answer'); if (!ours.startsWith('{')) throw new Stop(`${BASE} does not say whose passkeys may be used: ${ours}.`, 'Nothing may stand before it, and nothing may send people on.');
  for (const name of names) { const said = await read(`https://${name}`).catch(() => 'no answer'); if (said !== ours) throw new Stop(`${name} does not lead to our project yet: ${said.startsWith('status') || said === 'no answer' ? said : 'something else answers'}.`, 'Cloudflare, Workers & Pages, vidura-app, Custom domains: it has to say Active. docs/going-online.md, "The day of the move".'); }
  return `${names.join(' and ')} ${names.length === 1 ? 'leads' : 'lead'} to our project, without a redirect`;
}
export function theBucket(h: Hands): string {
  const s = settings(h, VAULT), b = s.r2_buckets?.find((x) => x.binding === 'BUCKET'), how = 'docs/server.md, "Files in a bucket".';
  if (s.vars.FILES !== 'r2' && !b) return 'files lie in the vaults themselves, so no bucket is needed';
  if (!b) throw new Stop('FILES says "r2", and no bucket is bound as BUCKET.', how);
  const said = (...args: string[]) => { try { return h.wrangler(['r2', 'bucket', ...args]); } catch { throw new Stop(`Cloudflare says nothing good about the bucket ${b.bucket_name}.`, `Is it made, and may the token do Workers R2 Storage: Edit? ${how}`); } };
  said('info', b.bucket_name);
  const open = said('dev-url', 'get', b.bucket_name), names = said('domain', 'list', b.bucket_name);
  if (!/disabled/i.test(open)) throw new Stop('The bucket may have a public r2.dev address.', `Take it away: npx wrangler r2 bucket dev-url disable ${b.bucket_name}`);
  if (!/no custom domains/i.test(names)) throw new Stop('The bucket may answer at a public name.', `Look at its settings, "Custom Domains": there has to be none. ${how}`);
  return `the bucket ${b.bucket_name} is there, and nobody outside reaches it`;
}

const SIZE = /gzip: ([\d.]+) (KiB|MiB)/;
export function theLimits(h: Hands): string {
  const sizes = [VAULT, RELAY].map((file) => {
    const m = SIZE.exec(h.wrangler(['deploy', '--dry-run', '--config', file])), bytes = m ? Number(m[1]) * (m[2] === 'MiB' ? 1024 * 1024 : 1024) : Number.NaN;
    if (!(bytes <= MOST.workerBytes)) throw new Stop(`${settings(h, file).name} is larger than we let it be, or its size is not known${m ? `: ${m[0]}` : ''}.`, 'We let it have 3 MB, squeezed. Look what was built into it.');
    const s = settings(h, file), ms = s.limits?.cpu_ms;
    // On the paid plan nothing else ends a request that runs in circles before half a minute, and each of them costs.
    if (!ms) throw new Stop(`${s.name} has no limit for processor time.`, `Put "limits": { "cpu_ms": ... } into ${file}. docs/server.md, "Processor time", has the numbers.`);
    return `${s.name} ${Math.round(bytes / 1024)} KB, at most ${ms} ms for a request`;
  });
  return `both Workers are of a good size: ${sizes.join('; ')}`;
}

/** The steps of the tables, as they stand in a commit, without their comments: a reworded comment changes no table. */
export function steps(text: string | undefined): string[] | undefined {
  const all = /export const STEPS\b[^=]*= \[`([\s\S]*?)`\];/.exec(text ?? '')?.[1];
  return all?.split(/`,\s*`/).map((s) => s.replace(/--.*$/gm, '').replace(/\s+/g, ' ').trim());
}
/** Can this version take over the vaults that the other one made? Only if every step that ran there still stands here, unchanged, at its place. */
export const carries = (then: string[] | undefined, now: string[] | undefined): boolean => !!then?.length && !!now && then.length <= now.length && then.every((s, i) => s === now[i]);

/** How many vaults hold anything. Not being able to count is not a none. */
export async function filled(h: Hands): Promise<number> {
  const no = () => new Stop('Cloudflare did not say whether there are vaults with something in them.', 'The token has to be allowed to read Workers Scripts. Until they are counted nothing goes online.');
  const said = async (at: string) => { const r = await h.api(at).catch(() => { throw no(); }); if (!r.success || !Array.isArray(r.result)) throw no(); return r; };
  const space = ((await said('workers/durable_objects/namespaces?per_page=1000')).result as { id: string; script?: string; class?: string }[]).filter((n) => n.script === 'vidura-vault' && n.class === 'Vault');
  if (!space.length) return 0;                    // no vault service there yet
  let n = 0, cursor = '';
  do {
    const r = await said(`workers/durable_objects/namespaces/${space[0].id}/objects?limit=1000${cursor && `&cursor=${encodeURIComponent(cursor)}`}`);
    n += (r.result as { hasStoredData?: boolean }[]).filter((o) => o.hasStoredData !== false).length; cursor = r.result_info?.cursor ?? '';
  } while (cursor);
  return n;
}
/** What the vault that answers now calls itself, '' when it gives no name. Needs no key. */
const ownWord = async (h: Hands): Promise<string> => { const said = (await h.fetch(`${BASE}/v1/pushKey`, { method: 'POST', body: encode({}) as Uint8Array<ArrayBuffer>, headers: { 'content-type': 'application/cbor' } })).headers.get('x-vidura-version') ?? ''; return /^[0-9a-f]{7}$/.test(said) ? said : ''; };
/** The commit whose vault answers now: by its own word, or from before it had one by that of Pages. `named`: it said so itself, so this script put it there. */
export async function running(h: Hands): Promise<{ commit: string; named: boolean }> {
  const said = await ownWord(h).catch(() => { throw new Stop('The address does not answer.', `Look at ${BASE} and at Cloudflare's own page about disturbances.`); });
  return said ? { commit: said, named: true } : { commit: history(h)[0] ?? '', named: false };
}
/** The vaults are people's, and nothing here can delete one: a version goes on with them, or it does not go online. */
export async function theVaults(h: Hands): Promise<string> {
  const file = 'workers/vault/src/tables.ts', { commit, named } = await running(h), was = steps(commit ? h.old(commit, file) : undefined), here = steps(read(h, file));
  if (carries(was, here)) return `the vaults made by ${commit} go on in this version`;
  if (named) throw new Stop(`A step of the tables that ran in ${commit} was changed, so this version shuts everybody out.`, 'Put it back as it was, and add a new step at the end of STEPS in workers/vault/src/tables.ts.');
  const n = await filled(h); if (!n) return `what is online (${commit || 'not known'}) made vaults that this version cannot read, and none has anything in it. An empty one has no tables, so nothing half-old stays`;
  throw new Stop(`${n} vault${n === 1 ? '' : 's'} with something in ${n === 1 ? 'it, which' : 'them, which'} this version cannot read (online: ${commit || 'not known'}).`, 'They are people\'s. This version has to read them, or it does not go online.');
}

/** Who may open a vault is checked from its first change on by every device that comes in. So what the version online writes down has to be kept as a test before another one follows. */
/** `again`: as in `theLine`. After a deployment that stopped half-way our own version answers, and the one before it is asked about. */
export async function theChains(h: Hands, again?: string): Promise<string> {
  const { commit, named } = await running(h);
  return named ? kept(h, commit, again) : 'what is online names no version, so it left no chains to keep';
}
/** The same before anybody is asked for the click, and without a key (deploy.yml, `build`). On 2 January 2027 a release stopped at this only after the click. Without an answer it only says so: `theChains` still looks. */
export async function chainsEarly(h: Hands, again?: string): Promise<string> {
  const there = await ownWord(h).catch(() => '');
  return there ? kept(h, there, again) : 'the live site does not say which version it is, so its chains are looked at later, before anything is changed';
}
function kept(h: Hands, there: string, again?: string): string {
  const commit = there === again ? lineSays(h).slice(0, 7) : there;
  const file = `packages/sync/test/chains/${commit}.br`;
  if (!existsSync(path.join(h.root, file))) throw new Stop(`The chains of ${commit}, which is online, are not kept, so nobody knows whether this version still lets new devices in.`, `In a copy of ${commit}: node packages/sync/tools/chains.ts ${commit}. Put ${file} into this version, and run the tests.`);
  return `what ${commit} wrote down about who may open is among the tests`;
}
const LINE = 'docs/going-online.md';
/** The commit that the line "Online now" names. Two tests let the app of that commit and ours share one life (packages/engine/test/version.ts), so a line that is out of date lets them try an app that nobody has. */
export const lineSays = (h: Hands): string => /^\*\*Online now:\*\* `([0-9a-f]{40})`/m.exec(read(h, LINE))?.[1] ?? '';
/** `again`: a deployment of this version that stopped half-way is started once more. Then our own version answers already, and no line could name it yet. */
export async function theLine(h: Hands, again?: string): Promise<string> {
  const line = lineSays(h), { commit, named } = await running(h), how = `Put the whole commit into the line "Online now" of ${LINE}, on main${commit ? `: git rev-parse ${commit}` : ''}. Two tests try our app against the one it names.`;
  if (named && commit === again) return `${commit} answers already: this version is put there once more`;
  if (!line) throw new Stop(`${LINE} does not say in one line which commit is online.`, how);
  if (!commit) throw new Stop(`Nobody can say which version is online, and ${LINE} names ${line.slice(0, 7)}.`, 'The address does not say it, and Pages does not know it either. Was something put there by hand?');
  if (!line.startsWith(commit)) throw new Stop(`${commit} answers, and ${LINE} names ${line.slice(0, 7)}.`, how);
  return `${LINE} names what is online: ${commit}`;
}

export function noPreview(h: Hands): string {
  const n = list(h.wrangler(['pages', 'deployment', 'list', '--project-name', PROJECT, '--environment', 'preview', '--json'])).length;
  if (n) throw new Stop(`There ${n === 1 ? 'is a preview deployment' : `are ${n} preview deployments`}.`, 'A page there could ask for a real person\'s passkey. Delete it at once (docs/server.md, "Deploying").');
  return 'there is no preview deployment';
}
/** The commits that were online, as Pages knows them, the newest first. Empty for one that it does not know. */
export const history = (h: Hands): string[] => list(h.wrangler(['pages', 'deployment', 'list', '--project-name', PROJECT, '--environment', 'production', '--json'])).map((d) => { const s = String(d.Source ?? ''); return /^[0-9a-f]{7,40}$/.test(s) ? s : ''; });

// --- The phone app that the site offers ----------------------------------------------------------------------------------------------------------------

const APK = 'vidura.apk', NUMBER = 'phone-app.json';
export type App = { number: number; sha256: string } | null;
const sum = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const numberIn = (text: string): number => { let n: unknown; try { n = (JSON.parse(text) as { number?: unknown }).number; } catch { n = undefined; } return Number.isSafeInteger(n) && (n as number) >= 0 ? n as number : Number.NaN; };
/** The number of the app that an address offers, 0 for none. Not knowing is not none. */
async function offered(h: Hands, at = BASE): Promise<number> {
  const r = await h.fetch(`${at}/${NUMBER}`).catch(() => undefined), n = r?.status === 404 ? 0 : r?.status === 200 ? numberIn(await r.text()) : Number.NaN;
  if (Number.isNaN(n)) throw new Stop(`${at} does not say which phone app it offers.`, 'Look at it in a browser. Nothing more was changed.');
  return n;
}
/** What main says about the phone app. It is fetched anew into a place of its own, because a run keeps the main that it began with. Its whole history: without that git passes over a side of a merge that ends up the same. */
export const inMain = (git: (...a: string[]) => string): Pick<Hands, 'app' | 'named'> => {
  const NOW = 'refs/now/main', FILE = 'apps/front/android.json', fetched = () => git('fetch', '--quiet', '--no-tags', 'origin', `+refs/heads/main:${NOW}`);
  return {
    app: () => { fetched(); return (JSON.parse(git('show', `${NOW}:${FILE}`)) as { app: App }).app?.number ?? 0; },
    named: (n) => { fetched(); return git('log', '--full-history', '--format=%h', '-G', `"number": ?${n}([^0-9]|$)`, NOW, '--', FILE) !== ''; },
  };
};
/** A deployment never takes away an app that was just offered and that main does not know of yet. One that main has named before and names no more was taken away on purpose, and a website that went back to an older version stops nothing. */
export async function theOffer(h: Hands): Promise<string> {
  const on = await offered(h), here = numberIn(read(h, `${DIST}/${NUMBER}`));
  const now = h.app(); if (now !== here) throw new Stop(`main names the phone app ${now || 'none'} by now, and this version would offer ${here || 'none'}.`, 'It was offered or taken away since this was built. Start Deploy again from the newest main.');
  if (!(here >= on) && !h.named(on)) throw new Stop(`The phone app ${on} is offered, and this version would offer ${here || 'none'}.`, 'The run of Android that offered it has not finished its last job, "Written down". Start that job again, and then Deploy the newest main.');
  return here ? `the site offers the phone app ${here}` : 'the site offers no phone app';
}
/** Files of the site that no address gives as they are, or that are the app's own. `.vite` is the build's own list, which no page asks for. */
const APART = (f: string) => ['_headers', '_redirects', '_routes.json', '404.html', NUMBER, APK].includes(f) || f.startsWith('.vite/');
/** Its rules cannot be fetched. They are made from the settings alone, without a package, so they are made here once more. */
async function otherRules(h: Hands, app: App): Promise<string[]> {
  const front = await import(pathToFileURL(path.join(h.root, 'apps/front/build.ts')).href) as typeof import('../apps/front/build.ts');
  const named = { ...JSON.parse(read(h, 'apps/front/android.json')) as object, app }, made = front.files(front.site(read(h, VAULT), JSON.stringify(named), read(h, 'apps/front/google.json')));
  made['404.html'] = read(h, 'apps/front/public/404.html');
  return Object.entries(made).filter(([f, text]) => !existsSync(path.join(h.root, DIST, f)) || read(h, `${DIST}/${f}`) !== text).map(([f]) => f);
}
/** The website is the one that is online, to the byte, but for the line about the app. */
async function onlyTheApp(h: Hands, app: App): Promise<string> {
  const dist = path.join(h.root, DIST), files = readdirSync(dist, { recursive: true }).map((f) => String(f).replaceAll(path.sep, '/')).filter((f) => statSync(path.join(dist, f)).isFile() && !APART(f));
  const plain = (f: string, b: Uint8Array) => (f === 'index.html' ? new TextEncoder().encode(new TextDecoder().decode(b).replace(/<meta name="phone-app" content="\d*" \/>/, '')) : b), other = await otherRules(h, app);
  for (let i = 0; i < files.length; i += 12) await Promise.all(files.slice(i, i + 12).map(async (f) => {
    const r = await h.fetch(`${BASE}/${f === 'index.html' ? '' : f.replace(/\.html$/, '')}`, { headers: AS_A_BROWSER }), there = new Uint8Array(await r.arrayBuffer());
    if (r.status !== 200 || !same(plain(f, there), plain(f, new Uint8Array(readFileSync(path.join(dist, f)))))) other.push(f);
  }));
  if (other.length) throw new Stop(`More than the app would change: ${other.sort().slice(0, 5).join(', ')}${other.length > 5 ? ` and ${other.length - 5} more` : ''}.`, 'The website that is online is not the one that its servers name: somebody took it back, or something is added on the way. Nothing was changed. A Deploy of the newest main puts both right, and the app with it, as main names it.');
  return `the website stays as it is: ${files.length} files, the same to the byte, and its rules. Not compared: .vite, a list of the build that no page asks for`;
}
/** What is looked at before an app is offered or taken away: once before anybody is asked, and once more after the yes. It needs no token. */
export async function lookOffer(h: Hands, p: Plan, app: App): Promise<void> {
  h.say(`  ${theSite(h, p)}`);
  const apk = path.join(h.root, DIST, APK), here = numberIn(read(h, `${DIST}/${NUMBER}`));
  if (here !== (app?.number ?? 0) || (app ? !existsSync(apk) || sum(readFileSync(apk)) !== app.sha256 : existsSync(apk))) throw new Stop('The app in this site is not the one that was signed and tried.', 'Somebody or something has changed it since. Nothing was changed. Tell the lead.');
  const { commit, named } = await running(h);
  if (!named || commit !== p.version) throw new Stop(`The website is at ${commit || 'another version'} now, and this was made for ${p.version}.`, 'Start the job "What people will get" of this run again. It takes the version that is online now, and you are asked once more.');
  const on = await offered(h), now = h.app();
  if (!app && now) throw new Stop(`main names the phone app ${now} again.`, 'It was written there since this run began. Start a new run that takes it away.');
  if (app && now !== app.number && h.named(app.number)) throw new Stop(`The app ${app.number} was taken away.`, 'It is never offered again. Sign a new one.');
  if (app && on > app.number) throw new Stop(`The app ${on} is offered already, and ${app.number} is older.`, 'Android puts no lower number over a higher one. Sign a new app.');
  // Put there already, by this very run before it stopped half-way.
  if (app && on === app.number && sum(new Uint8Array(await (await h.fetch(`${BASE}/${APK}`)).arrayBuffer())) !== app.sha256) throw new Stop(`Another app with the number ${on} is offered already.`, 'Sign a new app.');
  h.say(`  ${await onlyTheApp(h, app)}`);
}
const askOffer = (app: App): Question => async (h, p) => {
  const no = await askFront(h, p); if (no) return no;
  const addresses = [BASE, ...others(h).map((x) => `https://${x}`)];
  for (const at of addresses) {
    const on = await offered(h, at); if (on !== (app?.number ?? 0)) return `${at} offers ${on || 'no app'}`;
    const r = await h.fetch(`${at}/${APK}`); if (app ? r.status !== 200 || sum(new Uint8Array(await r.arrayBuffer())) !== app.sha256 : r.status !== 404) return `${at}/${APK} is not what it should be`;
  }
  return undefined;
};
/** Only the page is put online, as it is there already, with this app or with none. The vault and the relay are not touched. */
export async function offer(h: Hands, p: Plan, app: App): Promise<void> {
  h.say(`${app ? `The phone app 0.1.${app.number} is offered` : 'The phone app is taken away'}. The website stays at ${p.version}`);
  h.say(`  ${await theToken(h)}`); h.say(`  ${noPreview(h)}`); h.say(`  ${await theAddresses(h)}`);
  await lookOffer(h, p, app);
  const back = 'To take it away again: docs/phone-app.md, "Back".';
  try { FRONT.put(h, p); } catch { throw new Stop('The page could not be put online.', 'What wrangler said stands above. What was there is still there. Start this job again.'); }
  try { await until(h, p, askOffer(app)); } catch (e) { throw new Stop(`The page is online and does not answer rightly: ${(e as Error).message}.`, `GitHub and main know nothing of it yet. Start this job again. ${back}`); }
  h.say(app ? `Everybody can get 0.1.${app.number} at https://vidura.day/${APK} now, at both addresses the same file. ${back}` : 'Nobody is offered the app now. Whoever has it keeps it.');
}

// --- After each part: a question to the real address that only the new version answers rightly ------------------------------------------------------------

const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);
/** Undefined when all is right, or what is not. */
export type Question = (h: Hands, p: Plan) => Promise<string | undefined>;
const says = (r: Response, p: Plan): string | undefined => { const v = r.headers.get('x-vidura-version'); return v === p.version ? undefined : `${v ?? 'an older version'} answers, and not ${p.version}`; };
const post = (h: Hands, call: string, body: BodyInit, type = 'application/cbor') => h.fetch(`${BASE}/v1/${call}`, { method: 'POST', body, headers: { 'content-type': type } });
const cbor = async (h: Hands, call: string, v: unknown) => { const r = await post(h, call, encode(v) as Uint8Array<ArrayBuffer>); return { r, v: r.status === 200 ? decode(new Uint8Array(await r.arrayBuffer())) as Record<string, unknown> : undefined }; };

/** The gate answers, its key for reminders can be read, the door has its tables, and a made-up vault is turned away by our own signature (so ID_KEY can be used). */
export const askVault: Question = async (h, p) => {
  const key = await cbor(h, 'pushKey', {}); const no = says(key.r, p); if (no) return no;
  if (!(key.v?.key instanceof Uint8Array) || key.v.key.length !== 65) return 'VAPID cannot be used: it gives no key for reminders';
  if ((await cbor(h, 'find', { name: crypto.getRandomValues(new Uint8Array(16)) })).v?.no !== 'unknown') return 'the door does not answer a question about a name that nobody has';
  if ((await cbor(h, 'challenge', { vault: crypto.getRandomValues(new Uint8Array(32)) })).v?.no !== 'unknown') return 'a made-up vault is not turned away. Look at ID_KEY';
  return undefined;
};
/** The relay answers through the front, knows the job as this version writes it, and takes no ticket that is not ours. */
export const askRelay: Question = async (h, p) => {
  const r = await post(h, 'ask', JSON.stringify({ job: 'careful', version: jobs.careful.version, input: { choice: 'that tap' }, ticket: 'made-up' }), 'application/json'), no = says(r, p); if (no) return no;
  const said = await r.json().catch(() => ({})) as { no?: string };
  return said.no === 'ticket' ? undefined : `a made-up ticket was answered with "${said.no ?? r.status}"`;
};
/** The very page that was built, with its rules, and the function behind it. */
export const askFront: Question = async (h, p) => {
  for (const at of [BASE, ...others(h).map((x) => `https://${x}`)]) { const no = await askPage(h, at); if (no) return at === BASE ? no : `${at}: ${no}`; }
  return (await askVault(h, p)) ?? askRelay(h, p);
};
/** What is written into a page on the way may be written for browsers only, so the page is asked for as a browser does it. */
export const AS_A_BROWSER = { accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36' };
async function askPage(h: Hands, at: string): Promise<string | undefined> {
  const r = await h.fetch(`${at}/`, { headers: AS_A_BROWSER }), page = new Uint8Array(await r.arrayBuffer());
  if (!same(page, new Uint8Array(readFileSync(path.join(h.root, DIST, 'index.html'))))) return 'another page than the one that was built stands there';
  if (!(r.headers.get('content-security-policy') ?? '').includes("require-trusted-types-for 'script'")) return 'the page came without its rules';
  const script = /\bsrc="(?:\.?\/)?(assets\/[^"]+\.js)"/.exec(new TextDecoder().decode(page))?.[1];
  if (script) { const s = await h.fetch(`${at}/${script}`); if (s.status !== 200 || !/javascript/.test(s.headers.get('content-type') ?? '')) return 'the page is there and its script is not'; }
  for (const f of ['webauthn', 'assetlinks.json']) { const w = await h.fetch(`${at}/.well-known/${f}`, { redirect: 'manual' }); if (w.status !== 200 || !/^application\/json/.test(w.headers.get('content-type') ?? '')) return `/.well-known/${f} is not right, and passkeys need it`;
    if (f === 'webauthn' && await w.text() !== readFileSync(path.join(h.root, DIST, '.well-known/webauthn'), 'utf8')) return '/.well-known/webauthn does not name the addresses of this version'; }
  return undefined;
}
/** Cloudflare needs a moment until the new version answers everywhere. Three right answers running, within two minutes. */
export async function until(h: Hands, p: Plan, ask: Question): Promise<void> {
  let why: string | undefined = '', right = 0;
  for (let i = 0; i < 40; i++) {
    why = await ask(h, p).catch((e: unknown) => `no answer (${e instanceof Error ? e.name : 'error'})`);
    right = why ? 0 : right + 1; if (right === 3) return;
    await h.wait(3000);
  }
  throw new Error(why ?? 'it answers rightly only now and then');
}

// --- The order --------------------------------------------------------------------------------------------------------------------------------------------

interface Part { name: string; put(h: Hands, p: Plan): void; ask: Question; back: string }
const FRONT: Part = { name: 'the front', put: (h, p) => { h.wrangler(['pages', 'deploy', '--branch', 'main', '--commit-hash', p.commit], 'apps/front'); }, ask: askFront, back: 'Cloudflare, Workers & Pages, vidura-app, Deployments, the one before, "Rollback to this deployment"' };
const PARTS: Part[] = [
  { name: 'the vault', put: (h, p) => { h.wrangler(['deploy', '--config', VAULT, '--var', `VERSION:${p.version}`]); }, ask: askVault, back: `npx wrangler rollback --config ${VAULT}` },
  { name: 'the relay', put: (h, p) => { h.wrangler(['deploy', '--config', RELAY, '--var', `VERSION:${p.version}`]); }, ask: askRelay, back: `npx wrangler rollback --config ${RELAY}` },
  FRONT,
];
/** What can go wrong while nobody does anything. A red run is a mail, long before the day it is needed. */
export async function day(h: Hands, p: Plan): Promise<void> {
  h.say(`Once a day, nothing is changed (${p.version})`);
  h.say(`  ${await theToken(h, true)}`); for (const one of [theSecrets, noPreview]) h.say(`  ${one(h)}`);
  h.say(`  ${await theAddresses(h)}`);
  h.say(`  ${await theVaults(h)}`);
  h.say(`  ${await theLine(h)}`);
}
/** Everything that is looked at before. The first that is not right ends it, and nothing has been changed. */
export async function look(h: Hands, p: Plan): Promise<void> {
  h.say(`Before anything is changed (${p.version})`);
  h.say(`  ${await theToken(h)}`);
  for (const one of [theSite, theSecrets, theBucket, theLimits, noPreview]) h.say(`  ${one(h, p)}`);
  h.say(`  ${await theAddresses(h)}`);
  h.say(`  ${await theVaults(h)}`); h.say(`  ${await theChains(h, p.version)}`);
  h.say(`  ${await theOffer(h)}`);
  h.say(`  ${await theLine(h, p.version)}`);
}
/** The Workers first: the page may need a call that only the new vault knows. An old page still works with a new vault. */
export async function go(h: Hands, p: Plan): Promise<void> {
  await look(h, p);
  const done: string[] = [];
  for (const part of PARTS) {
    const so = done.length ? `New already: ${done.join(' and ')}. They work with the older parts` : 'Nothing else was changed';
    // An app may have been offered while the servers went first.
    if (part === FRONT) await theOffer(h);
    h.say(`${part.name}: going online`);
    try { part.put(h, p); } catch { throw new Stop(`${part.name} could not be put online.`, `What wrangler said stands above. ${so}, so nothing has to be taken back in a hurry. Mend it and start again: what is there already is only put there once more.`); }
    try { await until(h, p, part.ask); } catch (e) {
      throw new Stop(`${part.name} is online and does not answer rightly: ${(e as Error).message}.`, `Back: ${part.back}. ${so}. Read "A bad version is out" in docs/when-it-goes-wrong.md first: it says when there is no way back.`);
    }
    done.push(part.name); h.say(`${part.name}: ${p.version} answers, and rightly`);
  }
  h.say('All three are online. Next: the live check, which walks through it as a made-up person.');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const here = path.resolve(import.meta.dirname, '..'), { values } = parseArgs({ options: { look: { type: 'boolean' }, chains: { type: 'boolean' }, day: { type: 'boolean' }, offer: { type: 'string' } }, allowPositionals: true }), root = values.offer ? path.resolve(values.offer) : here, git = (...a: string[]) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const say = (line: string) => { process.stdout.write(`${line}\n`); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n\n`); };
  const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token } = process.env, wrangler = path.join(here, 'node_modules/.bin/wrangler');
  try {
    if (!values.chains && !(values.offer && values.look) && (!account || !token)) throw new Stop('CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN is not here.', 'Use the Deploy workflow, which has them.');
    if (!values.offer && git('status', '--porcelain')) throw new Stop('Something here is in no commit.', 'Only what is on main goes online.');
    const commit = git('rev-parse', 'HEAD');
    if (!values.offer && !values.chains && git('rev-parse', 'origin/main') !== commit) throw new Stop('This is not the newest main.', 'Merge first. Only main goes online.');
    const h: Hands = {
      root, say, wait: (ms) => new Promise((r) => { setTimeout(r, ms); }),
      wrangler: (args, cwd = '.') => execFileSync(wrangler, args, { cwd: path.join(root, cwd), encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, WRANGLER_HIDE_BANNER: 'true', WRANGLER_SEND_METRICS: 'false' } }),
      api: async (at) => (await fetch(`https://api.cloudflare.com/client/v4${at.startsWith('/') ? at : `/accounts/${account}/${at}`}`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30_000) })).json() as ReturnType<Hands['api']>,
      fetch: (at, init) => fetch(at, { ...init, signal: AbortSignal.timeout(at.endsWith(`/${APK}`) ? 120_000 : 15_000), cache: 'no-store' }),
      ...inMain(git),
      old: (c, file) => { try { return git('show', `${c}:${file}`); } catch { return undefined; } },
    };
    const plan = { version: commit.slice(0, 7), commit };
    if (values.chains) say(await chainsEarly(h, plan.version));
    else if (values.offer) {
      const said = process.argv.at(-1) ?? '', m = /^([1-9]\d*):([0-9a-f]{64})$/.exec(said); if (!m && said !== 'none') throw new Stop('Which app? Its number and its SHA-256, or none.', 'docs/phone-app.md');
      await (values.look ? lookOffer : offer)(h, plan, m ? { number: Number(m[1]), sha256: m[2] } : null);
    } else await (values.day ? day : values.look ? look : go)(h, plan);
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    say(`STOPPED. ${e.message}\n${e.todo}`); process.exitCode = 1;
  }
}
