// Puts together what is deployed: the app's own build, or a plain page until there is one, and five files made from settings.
//   node build.ts [folder of the app's build]
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { filesIn, pages } from './pages.ts';
import { AT_CALENDAR, AT_MAIL, AT_WAY, HEADERS } from './policy.ts';

/** `calendar`: the client id from Google's console for reading a calendar in a browser. It is public. Empty is the switch, off: nothing offers it, and /calendar is no address of ours. `calendarFor`: `try` offers it only in a browser that was once opened at /calendar#try, `all` offers it to everybody. */
/** `way`: the same for the way in with a Google account (issue 171), which comes back to /g. `mail`: for reading the mail of banks, which comes back to /m (docs/decisions/170). */
export interface Site { hosts: string[]; calendar: string; calendarFor: 'try' | 'all'; way: string; mail: string; /** `certs`: the certificate of the key that only the owner has. `app`: the newest app that was published, by its number and its SHA-256. Without it the phone app is offered to nobody (docs/decisions/239). */
  android: { package: string; certs: string[]; app?: { number: number; sha256: string } | null } }

/** The certificate of the key that signs test builds. That key is no secret, so whoever has it could make an app that the site vouches for. The same as in apps/android/signed-by.txt. */
export const TEST_CERTIFICATE = '9F:ED:F2:8C:19:A5:97:73:EB:36:2D:17:2B:13:0D:37:FC:17:F1:2D:1A:2E:50:27:F6:F8:2C:31:40:EF:38:4C';
/** Where the app lies, at each address of ours, and where an app looks whether there is a newer one. Neither ever changes: apps that people have ask for them. */
export const APP_AT = '/vidura.apk', NEWEST_AT = '/phone-app.json';

/** The address is set in one place, workers/vault/wrangler.jsonc, because the vault must agree with the page about it. */
export function site(vaultSettings: string, android: string, google = '{ "calendar": "", "for": "try", "way": "" }'): Site {
  const vars = (JSON.parse(vaultSettings.replace(/^\s*\/\/.*$/gm, '')) as { vars: { APP_HOST: string; ALSO_HOSTS: string } }).vars, { calendar = '', way = '', mail = '', for: calendarFor } = JSON.parse(google) as { calendar?: string; way?: string; mail?: string; for: Site['calendarFor'] };
  const s: Site = { hosts: [vars.APP_HOST, ...vars.ALSO_HOSTS.split(' ').filter(Boolean)], calendar, calendarFor, way, mail, android: JSON.parse(android) };
  for (const c of [s.calendar, s.way, s.mail]) if (c && !/^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(c)) throw new Error('not a client id of Google’s');
  if (s.calendarFor !== 'try' && s.calendarFor !== 'all') throw new Error('for whom is the calendar? "try" or "all"');
  for (const h of s.hosts) if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h)) throw new Error(`not a host name: "${h}"`);
  for (const c of s.android.certs) if (!/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(c)) throw new Error('a certificate is 32 pairs like AB:CD, in capitals');
  if (s.android.certs.includes(TEST_CERTIFICATE)) throw new Error('this is the certificate of the test key, which is no secret. The site names only the app that the owner has signed');
  const { app } = s.android; if (app) {
    if (!Number.isSafeInteger(app.number) || app.number < 1 || !/^[0-9a-f]{64}$/.test(app.sha256)) throw new Error('an app is named by its number and its SHA-256, 64 small letters and digits');
    if (!s.android.certs.length) throw new Error('an app is offered only when its certificate is named too');
  }
  return s;
}

/** Addresses of their own that open the app. An invite is /i#CODE, a new device is /link#SECRET, and a group is /with#LINK. */
export const PLACES = ['/i', '/link', '/with'];

/** The page learns the client ids from its own head, so that one setting switches a button and its address on together. `host`: the one address Google comes back to. The same page is served at the old address too, and there it only leads here. */
export function page(html: string, on: Partial<Pick<Site, 'calendar' | 'calendarFor' | 'way' | 'mail'>>, host: string): string {
  for (const [name, id, more] of [['google-calendar', on.calendar, ` data-for="${on.calendarFor ?? 'try'}"`], ['google-way', on.way, ''], ['google-mail', on.mail, '']] as const) {
    const empty = `<meta name="${name}" content="" />`; if (html.split(empty).length !== 2) throw new Error('the page has no place for the client id');
    if (id) html = html.replace(empty, () => `<meta name="${name}" content="${id}" data-at="https://${host}"${more} />`);
  } return html;
}
/** The page learns from its own head that there is an app for a phone, and which one is the newest. Without a number it offers nothing. */
export function offering(html: string, app: Site['android']['app']): string {
  const empty = '<meta name="phone-app" content="" />'; if (html.split(empty).length !== 2) throw new Error('the page has no place for the phone app');
  return app ? html.replace(empty, () => `<meta name="phone-app" content="${app.number}" />`) : html;
}
/** The app itself, held against what the settings say. A site that is built without the file offers nothing. `whole`: it is the one that goes online, and then a missing file stops it. */
export function theApp(app: Site['android']['app'], file: string, whole: boolean): Site['android']['app'] {
  if (!app) return null;
  if (!existsSync(file)) { if (whole) throw new Error(`the settings offer the app ${app.number}, and it is not here: apps/front/fetch-app.sh`); return null; }
  if (createHash('sha256').update(readFileSync(file)).digest('hex') !== app.sha256) throw new Error(`${file} is not the app that the settings name`);
  return app;
}
/** The page about privacy says what is read at Google where that can happen, and nothing of it where it cannot. */
export function privacy(html: string, on: { calendar?: string; way?: string; mail?: string }): string {
  for (const [name, id] of [['google-calendar', on.calendar], ['google-way', on.way], ['google-mail', on.mail]] as const) {
    const part = new RegExp(`[ \\t]*<section data-when="${name}" hidden>\\n([\\s\\S]*?)[ \\t]*</section>\\n`); if (!part.test(html)) throw new Error('the page about privacy has no part about Google');
    html = html.replace(part, (_, inside: string) => (id ? inside : ''));
  }
  // What is said of the ways in from before is true only without this one.
  const old = /([ \t]*<(?:p|li)) data-unless="google-way"(>.*\n)/g; if ([...html.matchAll(old)].length !== 3) throw new Error('the page about privacy has lost what it says of the ways in from before');
  return html.replace(old, (_, before: string, after: string) => (on.way ? '' : before + after));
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
    // The number of the newest app, and nothing else. The phone app's own page asks for it, which is another origin.
    [NEWEST_AT.slice(1)]: JSON.stringify({ number: s.android.app?.number ?? 0 }),
    _headers: [rule('/*', HEADERS), rule('/.well-known/*', { 'Content-Type': 'application/json' }), rule(NEWEST_AT, { 'Access-Control-Allow-Origin': 'https://localhost', 'Cache-Control': 'no-cache' }),
      ...(s.android.app ? [rule(APP_AT, { 'Content-Type': 'application/vnd.android.package-archive', 'Content-Disposition': 'attachment; filename="vidura.apk"', 'Cache-Control': 'no-cache' })] : []), rule('/assets/*', { 'Cache-Control': 'public, max-age=31536000, immutable' }),
      // Google's answer for the phone's app, if the phone opens it in a browser all the same: the page there may do nothing that it may not do elsewhere, and nobody keeps a copy of it.
      ...(s.way ? ['/ga\n  Cache-Control: no-store\n'] : []),
      // Pages joins a header that two rules give, and a browser then keeps to both. So the first is taken off here (`!`). If that ever fails the stricter one stands, and nothing is read at Google.
      ...([[s.calendar, '/calendar', AT_CALENDAR], [s.way, '/g', AT_WAY], [s.mail, '/m', AT_MAIL]] as const).flatMap(([on, at, policy]) => (on ? [`${at}\n  ! Content-Security-Policy\n  Content-Security-Policy: ${policy}\n  Cache-Control: no-store\n`] : []))].join('\n'),
    // They have paths of their own so that the phone app can answer to them. What follows the # never reaches a server.
    _redirects: [...PLACES, ...(s.calendar ? ['/calendar'] : []), ...(s.way ? ['/g', '/ga'] : []), ...(s.mail ? ['/m'] : [])].map((p) => `${p} / 200\n`).join(''),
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
  const read = (name: string) => readFileSync(join(here, name), 'utf8'), settings = site(read('../../workers/vault/wrangler.jsonc'), read('android.json'), read('google.json')), apk = join(here, 'app', APP_AT);
  const named = settings.android.app; settings.android.app = built ? theApp(named, apk, process.env.WHOLE === 'yes') : null; const made = files(settings);
  if (settings.android.app) cpSync(apk, join(out, APP_AT)); else if (named) process.stdout.write('the phone app is not here, so this site does not offer it\n');
  if (built) writeFileSync(join(out, 'index.html'), offering(page(readFileSync(join(out, 'index.html'), 'utf8'), settings, settings.hosts[0]), settings.android.app));
  if (built) writeFileSync(join(out, 'privacy.html'), privacy(readFileSync(join(out, 'privacy.html'), 'utf8'), settings));
  mkdirSync(join(out, '.well-known'), { recursive: true });
  for (const [name, text] of Object.entries(made)) writeFileSync(join(out, name), text);
  if (built) { const gone = unanswered(readFileSync(join(out, 'sw.js'), 'utf8'), filesIn(out)); if (gone.length) throw new Error(`the service worker asks for what this site does not answer: ${gone.join(' ')}`); }
  process.stdout.write(`${built ? 'the app' : 'the plain page, because there is no app build yet'} -> ${out}\n`);
}
