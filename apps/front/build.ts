// Puts together what is deployed: the app's own build, or a plain page until there is one, and five files made from settings.
//   node build.ts [folder of the app's build]
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { AT_GOOGLE, HEADERS } from './policy.ts';

/** `google`: the client id from Google's console, or nothing, and then there is no way in by a Google account. */
export interface Site { hosts: string[]; google: string; android: { package: string; certs: string[] } }

/** The address is set in one place, workers/vault/wrangler.jsonc, because the vault must agree with the page about it. */
export function site(vaultSettings: string, android: string): Site {
  const vars = (JSON.parse(vaultSettings.replace(/^\s*\/\/.*$/gm, '')) as { vars: { APP_HOST: string; ALSO_HOSTS: string; GOOGLE_CLIENT?: string } }).vars;
  const s: Site = { hosts: [vars.APP_HOST, ...vars.ALSO_HOSTS.split(' ').filter(Boolean)], google: vars.GOOGLE_CLIENT ?? '', android: JSON.parse(android) };
  if (s.google && !/^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(s.google)) throw new Error('not a client id of Google’s');
  for (const h of s.hosts) if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h)) throw new Error(`not a host name: "${h}"`);
  for (const c of s.android.certs) if (!/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(c)) throw new Error('a certificate is 32 pairs like AB:CD, in capitals');
  return s;
}

/** Addresses of their own that open the app. An invite is /i#CODE and a new device is /link#SECRET. */
export const PLACES = ['/i', '/link'];

/** The page learns the client id from its own head, so that one setting switches it on for the page, the server and the address /g together. */
export function page(html: string, google: string): string {
  const empty = '<meta name="google-client" content="" />'; if (html.split(empty).length !== 2) throw new Error('the page has no place for the client id');
  return html.replace(empty, () => `<meta name="google-client" content="${google}" />`);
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
      // Pages joins a header that two rules give, and a browser then keeps to both. So the first is taken off here (`!`). If that ever fails the stricter one stands, and no half of a key is fetched.
      ...(s.google ? [rule('/g', { '! Content-Security-Policy': '', 'Content-Security-Policy': AT_GOOGLE }).replace('! Content-Security-Policy: ', '! Content-Security-Policy')] : [])].join('\n'),
    // They have paths of their own so that the phone app can answer to them. What follows the # never reaches a server.
    _redirects: [...PLACES, ...(s.google ? ['/g'] : [])].map((p) => `${p} / 200\n`).join(''),
    // Only these addresses run code and count as requests. Files are free.
    '_routes.json': JSON.stringify({ version: 1, include: ['/v1/*'], exclude: [] }),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const here = import.meta.dirname, out = join(here, 'dist'), app = process.argv[2] ?? join(here, '../web/dist');
  rmSync(out, { recursive: true, force: true });
  cpSync(join(here, 'public'), out, { recursive: true });
  const built = existsSync(join(app, 'index.html'));
  if (built) cpSync(app, out, { recursive: true });
  const settings = site(readFileSync(join(here, '../../workers/vault/wrangler.jsonc'), 'utf8'), readFileSync(join(here, 'android.json'), 'utf8')), made = files(settings);
  if (built) writeFileSync(join(out, 'index.html'), page(readFileSync(join(out, 'index.html'), 'utf8'), settings.google));
  mkdirSync(join(out, '.well-known'), { recursive: true });
  for (const [name, text] of Object.entries(made)) writeFileSync(join(out, name), text);
  process.stdout.write(`${built ? 'the app' : 'the plain page, because there is no app build yet'} -> ${out}\n`);
}
