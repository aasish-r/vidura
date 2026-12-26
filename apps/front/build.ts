// Puts together what is deployed: the app's own build, or a plain page until there is one, and five files made from settings.
//   node build.ts [folder of the app's build]
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { filesIn, pages } from './pages.ts';
import { AT_GOOGLE, HEADERS } from './policy.ts';

/** `teams`: Apple's ten letters for whoever signs the iPhone app. Its name is the same as on Android.
 *  `calendar`: the client id from Google's console for reading a calendar in a browser. It is public. Empty is the switch, off: nothing offers it, and /g is no address of ours. */
export interface Site { hosts: string[]; calendar: string; android: { package: string; certs: string[]; teams?: string[] } }

/** The address is set in one place, workers/vault/wrangler.jsonc, because the vault must agree with the page about it. */
export function site(vaultSettings: string, android: string, google = '{ "calendar": "" }'): Site {
  const vars = (JSON.parse(vaultSettings.replace(/^\s*\/\/.*$/gm, '')) as { vars: { APP_HOST: string; ALSO_HOSTS: string } }).vars;
  const s: Site = { hosts: [vars.APP_HOST, ...vars.ALSO_HOSTS.split(' ').filter(Boolean)], calendar: (JSON.parse(google) as { calendar: string }).calendar, android: JSON.parse(android) };
  if (s.calendar && !/^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(s.calendar)) throw new Error('not a client id of Google’s');
  for (const h of s.hosts) if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h)) throw new Error(`not a host name: "${h}"`);
  for (const c of s.android.certs) if (!/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(c)) throw new Error('a certificate is 32 pairs like AB:CD, in capitals');
  for (const t of s.android.teams ?? []) if (!/^[A-Z0-9]{10}$/.test(t)) throw new Error('a team of Apple\'s is ten letters and figures, in capitals');
  return s;
}

/** Addresses of their own that open the app. An invite is /i#CODE and a new device is /link#SECRET. */
export const PLACES = ['/i', '/link'];

/** The page learns the client id from its own head, so that one setting switches the button and the address /g on together. `host`: the one address Google comes back to. */
export function page(html: string, calendar: string, host: string): string {
  const empty = '<meta name="google-calendar" content="" />'; if (html.split(empty).length !== 2) throw new Error('the page has no place for the client id');
  return calendar ? html.replace(empty, () => `<meta name="google-calendar" content="${calendar}" data-at="https://${host}" />`) : html;
}

/** The page about privacy says what is read at Google where that can happen, and nothing of it where it cannot. */
export function privacy(html: string, calendar: string): string {
  const part = /[ \t]*<section data-when="google-calendar" hidden>\n([\s\S]*?)[ \t]*<\/section>\n/; if (!part.test(html)) throw new Error('the page about privacy has no part about Google');
  return html.replace(part, (_, inside: string) => (calendar ? inside : ''));
}

export function files(s: Site): Record<string, string> {
  const rule = (path: string, headers: Record<string, string>) => `${path}\n${Object.entries(headers).map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n`;
  return {
    // Which pages may use a passkey that belongs to this address. After a move the new address is in it too.
    '.well-known/webauthn': JSON.stringify({ origins: s.hosts.map((h) => `https://${h}`) }),
    // Which phone app may. Android reads it when the app is installed.
    '.well-known/assetlinks.json': JSON.stringify(s.android.certs.length ? [{
      relation: ['delegate_permission/common.get_login_creds', 'delegate_permission/common.handle_all_urls'],
      target: { namespace: 'android_app', package_name: s.android.package, sha256_cert_fingerprints: s.android.certs },
    }] : []),
    // Which iPhone app may, and which addresses open it. Apple reads it when the app is installed. Without a team there is no such app, and no file.
    ...(s.android.teams?.length ? { '.well-known/apple-app-site-association': JSON.stringify(((ids) => ({ webcredentials: { apps: ids }, applinks: { details: [{ appIDs: ids, components: PLACES.map((p) => ({ '/': p })) }] } }))(s.android.teams.map((t) => `${t}.${s.android.package}`))) } : {}),
    _headers: [rule('/*', HEADERS), rule('/.well-known/*', { 'Content-Type': 'application/json' }), rule('/assets/*', { 'Cache-Control': 'public, max-age=31536000, immutable' }),
      // Pages joins a header that two rules give, and a browser then keeps to both. So the first is taken off here (`!`). If that ever fails the stricter one stands, and no calendar is read.
      ...(s.calendar ? [`/g\n  ! Content-Security-Policy\n  Content-Security-Policy: ${AT_GOOGLE}\n  Cache-Control: no-store\n`] : [])].join('\n'),
    // They have paths of their own so that the phone app can answer to them. What follows the # never reaches a server.
    _redirects: [...PLACES, ...(s.calendar ? ['/g'] : [])].map((p) => `${p} / 200\n`).join(''),
    // Only these addresses run code and count as requests. Files are free.
    '_routes.json': JSON.stringify({ version: 1, include: ['/v1/*'], exclude: [] }),
  };
}

/** The names the service worker asks for and this site would not answer with a file. It takes all of its files or none, so one of them would
 *  mean that nobody's Vidura opens without a connection, and nobody would be told. A name that is sent on is no answer: it cannot be opened from there. */
export function unanswered(worker: string, has: (file: string) => boolean): string[] {
  const list = /\[(?:"\.\/[^"]*",?)+\]/g, names = (worker.match(list) ?? []).map((x) => JSON.parse(x) as string[]).find((x) => x.includes('./privacy'));
  if (!names) throw new Error('the list of files was not found in sw.js, so nobody can say whether the app opens without a connection');
  return ['./', ...names].filter((n) => !pages(n.slice(1), has).file);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const here = import.meta.dirname, out = join(here, 'dist'), app = process.argv[2] ?? join(here, '../web/dist');
  rmSync(out, { recursive: true, force: true });
  cpSync(join(here, 'public'), out, { recursive: true });
  const built = existsSync(join(app, 'index.html'));
  if (built) cpSync(app, out, { recursive: true });
  const read = (name: string) => readFileSync(join(here, name), 'utf8'), settings = site(read('../../workers/vault/wrangler.jsonc'), read('android.json'), read('google.json')), made = files(settings);
  if (built) writeFileSync(join(out, 'index.html'), page(readFileSync(join(out, 'index.html'), 'utf8'), settings.calendar, settings.hosts[0]));
  if (built) writeFileSync(join(out, 'privacy.html'), privacy(readFileSync(join(out, 'privacy.html'), 'utf8'), settings.calendar));
  mkdirSync(join(out, '.well-known'), { recursive: true });
  for (const [name, text] of Object.entries(made)) writeFileSync(join(out, name), text);
  if (built) { const gone = unanswered(readFileSync(join(out, 'sw.js'), 'utf8'), filesIn(out)); if (gone.length) throw new Error(`the service worker asks for what this site does not answer: ${gone.join(' ')}`); }
  process.stdout.write(`${built ? 'the app' : 'the plain page, because there is no app build yet'} -> ${out}\n`);
}
