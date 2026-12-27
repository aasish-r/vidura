// Is what is online there? Both addresses give the page with its rules, every file that the page names comes, and the way to the model answers.
//   node workers/there.ts      once a day by itself (there.yml). It needs no token, sends nothing about anybody and changes nothing.
// What it does not see: the vaults, the secrets and the limits. For these a token is needed: workers/online.ts --day, and usage.yml.
import { AS_A_BROWSER } from './online.ts';

export const ADDRESSES = ['https://vidura.day', 'https://vidura-app.pages.dev'];
type Get = (at: string, init?: RequestInit) => Promise<Response>;
/** What is wrong at one address, in words. Empty when all is well. */
async function wrongAt(at: string, get: Get): Promise<string[]> {
  const bad: string[] = [], page = await get(`${at}/`, { headers: AS_A_BROWSER }), html = await page.text();
  if (page.status !== 200) return [`${at} answers ${page.status}`];
  if (!(page.headers.get('content-security-policy') ?? '').includes("default-src 'none'")) bad.push(`${at}: the page came without its rules`);
  const files = [...new Set([...html.matchAll(/\b(?:src|href)="(?:\.?\/)?(assets\/[^"?#]+\.(js|css))"/g)].map((m) => `${m[1]}|${m[2]}`))];
  if (!files.some((f) => f.endsWith('|js'))) bad.push(`${at}: the page names no script of ours`);
  // An address that does not know a file may give the page in its place, with 200. So its kind is looked at as well.
  bad.push(...(await Promise.all(files.map(async (f) => { const [name, kind] = f.split('|'), r = await get(`${at}/${name}`); await r.arrayBuffer(); return r.status !== 200 || !(r.headers.get('content-type') ?? '').includes(kind === 'js' ? 'javascript' : 'css') ? `${at}/${name} answers ${r.status}, ${r.headers.get('content-type') ?? 'no type'}` : ''; }))).filter(Boolean));
  // Nothing is in this question, so it is turned away before anybody asks for a ticket, and no model hears of it. That it is turned away by our own word shows that the relay stands.
  const ask = await get(`${at}/v1/ask`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }), said = await ask.text();
  if (ask.status !== 200 || !/^\{"no":"input"\}$/.test(said.trim())) bad.push(`${at}/v1/ask answers ${ask.status}, and not that nothing was asked`);
  return bad;
}
/** Looks at every address, and once more a while later at one where something was wrong: a line that broke for a moment is no mail to anybody. */
export async function there(get: Get, wait: (ms: number) => Promise<void>, addresses = ADDRESSES): Promise<string[]> {
  const look = (at: string) => wrongAt(at, get).catch((e: unknown) => [`${at} does not answer: ${(e as Error).message}`]);
  return (await Promise.all(addresses.map(async (at) => { if (!(await look(at)).length) return []; await wait(60_000); return look(at); }))).flat();
}
if (import.meta.main) {
  const bad = await there((at, init) => fetch(at, { ...init, redirect: 'manual', signal: AbortSignal.timeout(30_000) }), (ms) => new Promise((done) => { setTimeout(done, ms); }));
  console.log(bad.length ? bad.join('\n') : `${ADDRESSES.join(' and ')}: the page, its files and the way to the model are there`); process.exit(bad.length ? 1 : 0);
}
