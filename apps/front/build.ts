// Puts together what is deployed: the app's own build, or a plain page until there is one, and five files made from settings.
//   node build.ts [folder of the app's build]
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { filesIn, pages } from './pages.ts';
import { AT_GOOGLE, AT_MAIL, HEADERS } from './policy.ts';

/** `calendar`, `mail`: the client ids from Google's console for reading a calendar, or the mail of banks, in a browser. They are public. Empty is the switch, off: nothing offers it, and /calendar or /m is no address of ours.
 *  `calendarFor`: `try` offers it only in a browser that was once opened at /calendar#try, `all` offers it to everybody. */
export interface Site { hosts: string[]; calendar: string; calendarFor: 'try' | 'all'; mail: string; android: { package: string; certs: string[] } }

/** The address is set in one place, workers/vault/wrangler.jsonc, because the vault must agree with the page about it. */
export function site(vaultSettings: string, android: string, google = '{ "calendar": "", "for": "try" }'): Site {
  const vars = (JSON.parse(vaultSettings.replace(/^\s*\/\/.*$/gm, '')) as { vars: { APP_HOST: string; ALSO_HOSTS: string } }).vars, ids = JSON.parse(google) as { calendar?: string; for: Site['calendarFor']; mail?: string };
  const s: Site = { hosts: [vars.APP_HOST, ...vars.ALSO_HOSTS.split(' ').filter(Boolean)], calendar: ids.calendar ?? '', calendarFor: ids.for, mail: ids.mail ?? '', android: JSON.parse(android) };
  for (const id of [s.calendar, s.mail]) if (id && !/^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(id)) throw new Error('not a client id of Google’s');
  if (s.calendarFor !== 'try' && s.calendarFor !== 'all') throw new Error('for whom is the calendar? "try" or "all"');
  for (const h of s.hosts) if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h)) throw new Error(`not a host name: "${h}"`);
  for (const c of s.android.certs) if (!/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(c)) throw new Error('a certificate is 32 pairs like AB:CD, in capitals');
  return s;
}

/** Addresses of their own that open the app. An invite is /i#CODE and a new device is /link#SECRET. */
export const PLACES = ['/i', '/link'];

/** The page learns the client ids from its own head, so that one setting switches the button and the address /calendar or /m on together. `host`: the one address Google comes back to. The same page
 *  is served at the old address too, and there it only leads here. */
export function page(html: string, ids: Pick<Site, 'calendar' | 'mail'> & Partial<Pick<Site, 'calendarFor'>>, host: string): string {
  return WHAT.reduce((all, what) => {
    const empty = `<meta name="google-${what}" content="" />`, whom = what === 'calendar' ? ` data-for="${ids.calendarFor ?? 'try'}"` : ''; if (all.split(empty).length !== 2) throw new Error('the page has no place for the client id');
    return ids[what] ? all.replace(empty, () => `<meta name="google-${what}" content="${ids[what]}" data-at="https://${host}"${whom} />`) : all;
  }, html);
}
const WHAT = ['calendar', 'mail'] as const;

/** The page about privacy says what is read at Google where that can happen, and nothing of it where it cannot. */
export function privacy(html: string, ids: Pick<Site, 'calendar' | 'mail'>): string {
  return WHAT.reduce((all, what) => {
    const part = new RegExp(`[ \\t]*<section data-when="google-${what}" hidden>\\n([\\s\\S]*?)[ \\t]*</section>\\n`); if (!part.test(all)) throw new Error('the page about privacy has no part about Google');
    return all.replace(part, (_, inside: string) => (ids[what] ? inside : ''));
  }, html);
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
    _headers: [rule('/*', HEADERS), rule('/.well-known/*', { 'Content-Type': 'application/json' }), rule('/assets/*', { 'Cache-Control': 'public, max-age=31536000, immutable' }),
      // Pages joins a header that two rules give, and a browser then keeps to both. So the first is taken off here (`!`). If that ever fails the stricter one stands, and nothing is read at Google.
      ...([['/calendar', s.calendar, AT_GOOGLE], ['/m', s.mail, AT_MAIL]] as const).filter(([, id]) => id).map(([at, , rules]) => `${at}\n  ! Content-Security-Policy\n  Content-Security-Policy: ${rules}\n  Cache-Control: no-store\n`)].join('\n'),
    // They have paths of their own so that the phone app can answer to them. What follows the # never reaches a server.
    _redirects: [...PLACES, ...(s.calendar ? ['/calendar'] : []), ...(s.mail ? ['/m'] : [])].map((p) => `${p} / 200\n`).join(''),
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
  if (built) writeFileSync(join(out, 'index.html'), page(readFileSync(join(out, 'index.html'), 'utf8'), settings, settings.hosts[0]));
  if (built) writeFileSync(join(out, 'privacy.html'), privacy(readFileSync(join(out, 'privacy.html'), 'utf8'), settings));
  mkdirSync(join(out, '.well-known'), { recursive: true });
  for (const [name, text] of Object.entries(made)) writeFileSync(join(out, name), text);
  if (built) { const gone = unanswered(readFileSync(join(out, 'sw.js'), 'utf8'), filesIn(out)); if (gone.length) throw new Error(`the service worker asks for what this site does not answer: ${gone.join(' ')}`); }
  process.stdout.write(`${built ? 'the app' : 'the plain page, because there is no app build yet'} -> ${out}\n`);
}
