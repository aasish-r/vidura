// An invented Google and an invented vidura.day for the browser of an emulator, on this computer: the page that asks for an account, and the way back from it. The app is the one that people get, and asks for Google's own address.
// The phone's Chrome is told where these two addresses lie, in the file of settings that it reads when it is the app being debugged. Nothing of that is in Vidura.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const LEAVE = 'invented-leave-of-meera', CHROME = 'com.android.chrome', PORT = 4443;
export interface InventedGoogle { /** What the app asked for, the newest last. */ asked: URLSearchParams[]; /** Where the last yes led. */ back?: string; /** What the browser asked of our own address: it should ask for nothing. */ ours: string[]; says: 'yes' | 'no'; end(): void }
export async function inventedGoogle(host: string): Promise<InventedGoogle> {
  const folder = mkdtempSync(join(tmpdir(), 'invented-google-')), key = join(folder, 'key.pem'), cert = join(folder, 'cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=invented', '-addext', `subjectAltName=DNS:accounts.google.com,DNS:${host}`, '-keyout', key, '-out', cert], { stdio: 'ignore' });
  const g: InventedGoogle = { asked: [], ours: [], says: 'yes', end: () => { s.closeAllConnections(); s.close(); } };
  const s = createServer({ key: readFileSync(key), cert: readFileSync(cert) }, (q, r) => {
    const u = new URL(q.url!, `https://${q.headers.host}`), page = (body: string) => { r.writeHead(200, { 'content-type': 'text/html' }).end(`<!doctype html><meta name="viewport" content="width=device-width"><title>Invented</title><style>button { position: fixed; inset: 0; width: 100%; font-size: 2rem }</style>${body}`); };
    // A browser asks for more than the page: an icon, or the start of the site beforehand.
    if (u.hostname === 'accounts.google.com' ? u.pathname !== '/o/oauth2/v2/auth' : u.pathname === '/favicon.ico') { r.writeHead(404).end(); return; }
    if (u.hostname !== 'accounts.google.com') { g.ours.push(`${u.pathname} ${q.headers['sec-fetch-mode'] ?? ''} ${q.headers['sec-purpose'] ?? ''} ${new Date().toISOString().slice(11, 23)}`); page('<h1>The browser</h1>'); return; }
    if (q.method === 'GET') { g.asked.push(u.searchParams); page('<form method="post"><button>Meera</button></form>'); return; }
    // As Google does it: a redirect, after the tap.
    const p = u.searchParams, state = p.get('state')!, said: Record<string, string> = g.says === 'yes' ? { state, access_token: LEAVE, token_type: 'Bearer', expires_in: '3599', scope: p.get('scope')! } : { state, error: 'access_denied' };
    g.back = `${p.get('redirect_uri')}#${new URLSearchParams(said)}`; r.writeHead(302, { location: g.back }).end();
  });
  await new Promise<void>((ok, no) => { s.on('error', no); s.listen(PORT, '0.0.0.0', ok); }); return g;
}
/** The phone has no internet meanwhile, or the app would speak to the real server: this port of the phone itself leads to this computer (`adb reverse`). */
export const chromeLine = (host: string) => `_ --disable-fre --no-first-run --no-default-browser-check --ignore-certificate-errors --host-resolver-rules="MAP accounts.google.com 127.0.0.1:${PORT},MAP ${host} 127.0.0.1:${PORT}"`;
