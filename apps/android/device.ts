// Tries the debug app on a real Android and prints one line for each check: `pass` or `fail`, and why. ON-DEVICE.md says how to run it.
//   node apps/android/device.ts phone               on a phone in your hand. It asks for a finger or a voice when it needs one
//   node apps/android/device.ts emulator <folder>   in CI, with nobody there. Saves pictures in the folder
// It talks to the app the way a computer over USB can: adb, and the web view's own debugging door, which only the debug build has.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { site } from '../front/build.ts';
import { accountPdf, BIG, month } from '@vidura/money/fixtures';
import { NO_SERVER } from '../web/e2e/opens.ts';
import { ASKED_FOR, type Group, GROUPS, share as shareOf } from './groups.ts';
import { inFront, toRing } from './in-front.ts';
import { CHROME, chromeLine, inventedGoogle, LEAVE, PORT } from './invented-google.ts';
import { type Held, type OurServer, ourServer } from './our-server.ts';

const [mode, given] = process.argv.slice(2), byHand = mode === 'phone';
if (mode !== 'phone' && mode !== 'emulator') { process.stderr.write('node device.ts phone | emulator <folder>\n'); process.exit(2); }
/** PACKAGE=day.vidura.app: the finished app, which only an Android for developers lets anybody look into (way.sh). */
let APP = process.env.PACKAGE ?? 'day.vidura.app.debug', SCREEN = `${APP}/day.vidura.app.MainActivity`; const PIN = '1470';
/** From here on everything is done to this app: only where two of ours stand side by side. */
const turnTo = (app: string) => { APP = app; SCREEN = `${app}/day.vidura.app.MainActivity`; };
const folder = given ?? mkdtempSync(join(tmpdir(), 'vidura-device-')); mkdirSync(folder, { recursive: true });
if (!given) process.stdout.write(`Pictures and notes go to ${folder}\n`);

// ---- lines ----

let failed = 0, tried = 0;
/** PART=3/8: several phones side by side in CI, each with its own groups of checks (groups.ts). */
const MINE = process.env.PART ? shareOf(process.env.PART) : undefined;
let group: Group | undefined, ready: (() => Promise<unknown>) | undefined, began = 0;
/** What follows belongs to this group. `first` is done before its first check that is played here, on an app that was just emptied. */
function begins(name: Group, first: () => Promise<unknown> = async () => {}) { ends(); if (![...GROUPS, ...ASKED_FOR].includes(name)) throw new Error(`groups.ts has no group "${name}"`); group = name; ready = async () => { await afresh(name); await first(); }; }
/** How long it took, for tools/safe/times.ts. */
function ends() { if (began && group) line(`time  ${group}: ${Math.round((Date.now() - began) / 1000)} s`); began = 0; }
const line = (s: string) => { process.stdout.write(`${s}\n`); };
/** A slow machine: another app stopped answering, and Android's box about it lies on everything. One about Vidura is left alone, and what it covers fails. */
async function othersBox() { const box = trySh('dumpsys window windows').match(/Application Not Responding: (\S+)/)?.[1]; if (box && !box.startsWith('day.vidura')) { line(`note  Android's box about ${box} was in the way`); await press('Wait').catch(() => {}); } }
/** One check, one line. What `work` returns is the detail; what it throws is the reason. */
async function check(name: string, work: () => Promise<string | undefined>) {
  if (process.env.ONLY && !process.env.ONLY.split('|').some((x) => name.includes(x))) return;
  if (MINE && group && !MINE.has(group)) return;
  tried++; began ||= Date.now(); if (!byHand) await othersBox();
  try { const first = ready; ready = undefined; await first?.(); line(`pass  ${name}${((d) => (d ? `: ${d}` : ''))(await work())}`); } catch (e) { failed++; line(`fail  ${name}: ${(e as Error).message.split('\n')[0]}`); await picture(`failed-${name.replaceAll(/\W+/g, '-')}`); }
}
function must(ok: unknown, why: string): asserts ok { if (!ok) throw new Error(why); }
const wait = (ms: number) => new Promise((r) => { setTimeout(r, ms); });
/** Asks again and again until there is an answer. */
async function until<T>(what: string, seconds: number, ask: () => T | Promise<T>): Promise<NonNullable<Awaited<T>>> {
  for (const end = Date.now() + seconds * 1000; ;) {
    const got = await Promise.resolve().then(ask).catch(() => undefined);
    if (got) return got as NonNullable<Awaited<T>>;
    if (Date.now() > end) throw new Error(`${what}: not within ${seconds} s`);
    await wait(400);
  }
}
const input = byHand ? createInterface({ input: process.stdin, output: process.stdout }) : undefined;
const please = async (what: string) => { await input?.question(`  >>  ${what} Then press Enter here. `); };
const yes = async (what: string) => must(/^y/i.test(await input!.question(`  >>  ${what} (y/n) `)), 'you said no');

// ---- the phone ----

/** A phone that is gone never answers. Each question ends by itself, so that the run is red at once and not when its 45 minutes are over: one waited 29 of them on 24 December. */
const adb = (...a: string[]) => execFileSync('adb', a, { encoding: 'utf8', timeout: 300_000, killSignal: 'SIGKILL', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const sh = (c: string) => adb('shell', c);
const trySh = (c: string) => { try { return sh(c); } catch { return ''; } };
async function picture(name: string) { if (byHand) return; try { writeFileSync(join(folder, `${name}.png`), execFileSync('adb', ['exec-out', 'screencap', '-p'], { timeout: 30_000, killSignal: 'SIGKILL', maxBuffer: 1 << 28 })); } catch { /* a picture is never worth a failed run */ } }
const now = () => Number(sh('date +%s%3N'));
const locked = () => /deviceLocked=1/.test(sh('dumpsys trust'));
const lock = async () => { hides(); sh('input keyevent 223'); await until('the phone locks', 15, locked); };
async function unlock() {
  if (byHand) { if (locked()) await please('Unlock the phone.'); return; }
  // A slow phone that was asleep loses the first keys, and then waits with half a code. Three times at most: after five wrong ones Android makes everybody wait.
  for (let n = 1; ; n++) {
    sh('input keyevent 224'); await wait(500 * n); sh('wm dismiss-keyguard'); await wait(1200 * n); sh(`input text ${PIN}`); sh('input keyevent 66');
    try { await until('the phone unlocks', 8, () => !locked()); if (n > 1) line(`note  the phone unlocked at the ${n}. try`); return; } catch (e) { if (n === 3) throw e; }
  }
}
const lockAsks = () => /Biometric|ConfirmDevice|ConfirmLock/i.test(sh('dumpsys window').split('\n').filter((l) => /mCurrentFocus|mFocusedApp|mFocusedWindow/.test(l)).join());
/** The code of the phone's own lock, given to its prompt. A slow phone loses the first keys here too (`unlock`), and then the prompt waits with half a code. Three times at most, and it says so. */
async function giveCode() {
  for (let n = 1; ; n++) {
    await wait(1000 * n); sh(`input text ${PIN}`); sh('input keyevent 66');
    try { await until('the prompt goes after the code', 8, () => !lockAsks()); if (n > 1) line(`note  the prompt took the code at the ${n}. try`); return; } catch (e) { if (n === 3) throw e; }
  }
}
/** Finds a word on the screen, whichever app drew it, and presses it. */
async function press(words: string, seconds = 12) {
  // Android's reader of the screen says with a word that it could not, and ends as if all were well. Then the file of the look before lies there still, and the same old screen was read again and again. So that file goes first, and when nothing is found it is said what the last look gave.
  let looks = 0, last = '';
  const at = await until(`"${words}" on the screen`, seconds, () => {
    looks++; sh('rm -f /data/local/tmp/window.xml'); const said = trySh('uiautomator dump /data/local/tmp/window.xml 2>&1'), seen = trySh('cat /data/local/tmp/window.xml'); last = seen ? [...seen.matchAll(/(?:text|content-desc)="([^"]+)"/g)].map((x) => x[1]).join(' | ').slice(0, 300) : `no look at it: ${said.slice(0, 200)}`; const m = seen.match(new RegExp(`(?:text|content-desc)="${words}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`, 'i'));
    return m?.slice(1).map(Number);
  }).catch((e: Error) => { throw new Error(`${e.message}. ${looks} looks, and the last one saw: ${last}`); });
  sh(`input tap ${(at[0] + at[2]) / 2} ${(at[1] + at[3]) / 2}`);
}
/** Presses a part of the page with a finger, and not with script. */
async function tap(part: string) { const [x, y] = await page<number[]>(`(() => { const r = document.querySelector(${JSON.stringify(part)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2].map((n) => Math.round(n * devicePixelRatio)); })()`); sh(`input tap ${x} ${y}`); }
/** What stands on the screen at this moment, as somebody who looks at it reads it. */
const screenSays = (): string => { sh('uiautomator dump /data/local/tmp/window.xml'); return [...sh('cat /data/local/tmp/window.xml').matchAll(/(?:text|content-desc)="([^"]+)"/g)].map((m) => m[1]).join(' | '); };
/** A lock screen that hides what is private. Many phones come so; on others it is a switch in their settings. */
const hides = (): void => { sh('settings put secure lock_screen_show_notifications 1'); sh('settings put secure lock_screen_allow_private_notifications 0'); };
/** The notifications of our app: what each one says. */
const ringing = () => sh('dumpsys notification --noredact').split('NotificationRecord(').slice(1).filter((r) => r.includes(`pkg=${APP} `)).map((r) => ({ key: r.match(/ tag=(\S+)/)?.[1] ?? '', title: r.match(/android\.title=String \((.*)\)/)?.[1] ?? '', text: r.match(/android\.text=String \((.*)\)/)?.[1] ?? '', whole: r }));

// ---- the page ----

interface Answer { id: number; result?: { result?: { value?: unknown }; exceptionDetails?: { text: string; exception?: { description?: string; value?: unknown } } }; error?: { message: string }; method?: string; params?: { sessionId: string; targetInfo: { type: string } } }
let socket: WebSocket | undefined, asked = 0, workers: string[] = [];
/** Who answers what the app asks of Vidura's own address, instead of the internet (our-server.ts). */
let answers: ((h: Held) => Promise<object>) | undefined;
const waiting = new Map<number, (a: Answer) => void>();
const pid = () => trySh(`pidof ${APP}`).split(' ')[0];
async function connect() {
  socket?.close(); workers = [];
  await until('the page can be reached', 60, async () => {
    const id = pid(); if (!id) return false;
    adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${id}`);
    const pages = await (await fetch('http://127.0.0.1:9333/json')).json() as { type: string; url: string; webSocketDebuggerUrl: string }[], ours = pages.find((p) => p.type === 'page' && p.url.startsWith('https://localhost'));
    if (!ours) return false;
    socket = await new Promise<WebSocket>((ok, no) => { const w = new WebSocket(ours.webSocketDebuggerUrl); w.onopen = () => ok(w); w.onerror = () => no(new Error('no socket')); });
    socket.onmessage = (e) => { const a = JSON.parse(String(e.data)) as Answer; if (a.method === 'Target.attachedToTarget' && a.params?.targetInfo.type === 'worker') workers.push(a.params.sessionId); if (a.method === 'Fetch.requestPaused') { const h = a.params as unknown as Held; void answers?.(h).then((x) => send('Fetch.fulfillRequest', x), () => send('Fetch.failRequest', { requestId: h.requestId, errorReason: 'ConnectionRefused' })).catch(() => { /* the page has gone meanwhile */ }); } waiting.get(a.id)?.(a); waiting.delete(a.id); };
    return await page<number>('1', 2) === 1;                        // a page whose process has ended is still listed for a moment, and never answers
  });
}
async function send(method: string, params: object = {}, seconds = 30, sessionId?: string): Promise<Answer> {
  if (socket?.readyState !== WebSocket.OPEN) throw new Error('the app is not running, or the page was closed');   // or it would look like a page that hangs
  const id = ++asked;
  return new Promise((ok, no) => {
    const late = setTimeout(() => { waiting.delete(id); no(new Error('the page did not answer')); }, seconds * 1000);
    waiting.set(id, (a) => { clearTimeout(late); ok(a); });
    socket!.send(JSON.stringify({ id, method, params, sessionId }));
  });
}
/** Runs a line of script in the page and gives back its value. */
async function page<T>(script: string, seconds = 30, worker?: string): Promise<T> {
  const a = await send('Runtime.evaluate', { expression: script, awaitPromise: true, returnByValue: true, userGesture: true }, seconds, worker), wrong = a.result?.exceptionDetails;
  if (a.error || wrong) throw new Error(a.error?.message ?? (wrong?.exception?.description || JSON.stringify(wrong?.exception?.value ?? wrong?.text)));
  return a.result?.result?.value as T;
}
/** The worker that holds the records. */
async function engine(): Promise<string> { await send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }); return until('the records can be reached', 15, () => workers[0]); }
/** What comes of asking an address, in the page or in a worker. Whether our own rules stopped it is told by the browser: no connection looks the same from outside. */
const reach = (address: string, worker?: string) => page<'reached' | 'stopped' | 'no answer'>(`new Promise((ok) => { addEventListener('securitypolicyviolation', () => ok('stopped'), { once: true }); fetch(${JSON.stringify(address)}, { mode: 'no-cors' }).then(() => ok('reached'), () => setTimeout(ok, 1500, 'no answer')); })`, 60, worker);
/** Asks the person's own records for a view, in the worker that holds them, for what no page shows yet. */
const records = (view: string, input: object = {}) => core({ k: 'once', view, input });
/** Anything the page itself may ask of the core, asked in the page's place. The steps of an answer that is still being found are passed over. */
async function core(ask: { k: 'once' | 'run' | 'say' | 'agenda' | 'keys' } & Record<string, unknown>, seconds = 30): Promise<string> {
  const worker = await engine();
  // The browser keeps what the page sends to a thread that is still reading its own code, and not what is said here by hand: asked 0.15 seconds after its start, the thread never heard it, and the check waited 30 seconds for nothing (1 January 2027). So it is asked for something that changes nothing until it answers.
  if (listens !== worker) { await until('the records listen', 30, () => askOf(worker, { k: 'agenda' }, 2)); listens = worker; }
  return askOf(worker, ask, seconds);
}
let listens = '';
async function askOf(worker: string, ask: { k: string } & Record<string, unknown>, seconds: number): Promise<string> {
  // Held by name: a promise that only the debugging door waits for is thrown away with the next tidying of the memory.
  return page<string>(`self.asked = new Promise((ok) => { const real = self.postMessage, n = 1e9 + Math.random(); self.postMessage = (m, ...more) => { if (m.n !== n) return real.call(self, m, ...more); if (m.k === 'step') return; self.postMessage = real; ok(JSON.stringify(m)); };
    self.dispatchEvent(new MessageEvent('message', { data: { ...${JSON.stringify(ask)}, n } })); })`, seconds, worker);
}
/** The same, and what came of it. */
const told = async <T>(ask: Parameters<typeof core>[0], seconds?: number): Promise<T> => { const m = JSON.parse(await core(ask, seconds)) as { k: string; what?: string; out: T }; must(m.k !== 'fault', `the core said ${m.what}`); return m.out; };
/** One call to one of our Kotlin plugins, as `android.ts` makes it. */
const kotlin = <T>(plugin: string, method: string, o: object = {}, seconds = 30) => page<T>(`Capacitor.nativePromise(${JSON.stringify(plugin)}, ${JSON.stringify(method)}, ${JSON.stringify(o)}).catch((e) => { throw e.code || e.message; })`, seconds);
const bar = () => until('the page is drawn', 30, () => page<boolean>("document.querySelector('.say textarea') !== null && document.fonts.status === 'loaded'"));
/** The first page has one button and no bar (#171), and an emulator has no Google account. So the trials begin with the ways from before, which are still in the app, switched off. */
const byGoogle = "document.querySelector('.one-way button') !== null && document.fonts.status === 'loaded'";
const drawn = async () => {
  const is = await until('the page is drawn', 30, () => page<string | false>(`${byGoogle} ? 'google' : document.querySelector('.say textarea') !== null && document.fonts.status === 'loaded' && 'bar'`));
  if (is === 'google') { await page("localStorage.setItem('ways-before', 'yes'); setTimeout(() => location.reload(), 50); 1"); await wait(1500); await connect(); } await bar();
};
async function start(): Promise<number> { if (locked()) await unlock(); const ms = Number(sh(`am start -W -n ${SCREEN}`).match(/TotalTime: (\d+)/)?.[1] ?? 0); await connect(); return ms; }
/** Meera's example day. Nothing of the person's is touched while it is open, and it leaves the agenda and the inbox to this script. */
/** Where Google is the way in no address opens it, so the phone is told so itself (decision 240). */
async function example(place = '') { await page(`localStorage.setItem('demo', 'yes'); location.href = '/?demo${place}'`); await wait(1500); await connect(); await drawn(); }
const stop = () => { sh(`am force-stop ${APP}`); };

const internet = (on: boolean) => { for (const x of ['wifi', 'data']) trySh(`svc ${x} ${on ? 'enable' : 'disable'}`); }, ourHost = () => site(readFileSync(join(import.meta.dirname, '../../workers/vault/wrangler.jsonc'), 'utf8'), readFileSync(join(import.meta.dirname, '../front/android.json'), 'utf8')).hosts[0];
/** Our server answers this page. A page that was opened anew has to be told so again. */
const through = (host: string) => send('Fetch.enable', { patterns: [{ urlPattern: `https://${host}/v1/*` }] });
/** Android takes the leaves along with the records, and without this one nothing rings. */
const emptied = () => { trySh(`pm clear --user 0 ${APP}`); trySh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); };
/** A group begins as if nothing had been tried on this phone before. Until the group of the keys has looked, nobody has given the app any leave. By hand there is one person, one phone and one way through all of it. */
let zone = '', ai: { s: OurServer; host: string } | undefined;
async function afresh(name: Group) {
  if (byHand) return;
  ai?.s.end(); ai = undefined; answers = undefined; listens = ''; for (const c of ['dumpsys deviceidle unforce', 'dumpsys battery reset', 'cmd statusbar collapse']) trySh(c);
  stop(); if (name === 'first' || name === 'keys') trySh(`pm clear --user 0 ${APP}`); else emptied(); internet(true); if (zone && trySh('getprop persist.sys.timezone') !== zone) trySh(`cmd alarm set-timezone ${zone}`); if (locked()) await unlock();
}
/** Swiped away, or closed by Android to have its memory: the process is gone, and what it asked of Android stays. "Force stop" in the settings is something else, and takes the alarms along. */
const end = async () => { sh('input keyevent 3'); await wait(1500); await until('the app has ended', 20, () => { sh(`am kill ${APP}`); return !pid(); }); };

interface Fact { id: string; at: number; source: string; kind: string; body: Record<string, unknown> }
const inbox = async () => (await kotlin<{ facts: string[] }>('Inbox', 'take')).facts.map((f) => JSON.parse(f) as Fact);
const ring = (id: string, at: number, about: string) => ({ id, at, until: at + 3_600_000, exact: true, about, title: 'Vidura', body: 'Vitamin D, one tablet', locked: 'Tablet, 08:00', buttons: [{ key: 'taken', label: 'Taken', whileLocked: true }] });
const setAgenda = (entries: object[], over: string[] = []) => kotlin('Reminders', 'set', { agenda: JSON.stringify({ entries, over }) });

// ---- the checks ----

// Before anything is done to the phone. Both ways of running this empty the app, first and last.
if (!byHand && sh('getprop ro.hardware') !== 'ranchu') { line('This is not an emulator, so nothing is done to it.'); process.exit(1); }
if (byHand && (await input!.question(`  >>  This empties ${APP} on this phone, now and at the end. If somebody keeps their records in it, they are gone, and nobody can bring them back.\n  >>  Type "empty it" to go on. `)).trim() !== 'empty it') { line('Nothing was done.'); process.exit(1); }

line(`${sh('getprop ro.product.model')}, Android ${sh('getprop ro.build.version.release')} (${sh('getprop ro.build.version.sdk')}), WebView ${sh('dumpsys webviewupdate').match(/Current WebView package.*?, ([\d.]+)/)?.[1] ?? 'unknown'}`);
if (byHand) await please('Connect the charger, unlock the phone and keep it in your hand.');
else { trySh(`locksettings set-pin ${PIN}`); sh('settings put global window_animation_scale 0'); sh('settings put global transition_animation_scale 0'); sh('settings put system screen_off_timeout 1800000'); }
trySh(`pm clear --user 0 ${APP}`); zone = trySh('getprop persist.sys.timezone');
const sdk = Number(sh('getprop ro.build.version.sdk'));

begins('first');
await check('The app starts, for the first time, with Continue with Google, and nobody needs an invite', async () => { const ms = await start(); await until('the button', 30, () => page<boolean>(byGoogle)); await wait(1500); await picture('01-first'); const said = await page<string>("[...document.querySelectorAll('button, textarea')].map((b) => b.innerText.trim()).join()"); must(said === 'Continue with Google', said); return `${ms} ms to the first picture`; });
/** Her hidden folder at an invented Google, in the page's own drawer. The app asks for the leave as it does for real. */
const HER_FOLDER = "(() => { const c = globalThis.Capacitor, was = c.nativePromise.bind(c), files = () => JSON.parse(localStorage.getItem('invented-folder') ?? '{}'); c.nativePromise = async (p, m, o = {}) => { if (p !== 'Google' || m === 'ask') return was(p, m, o); const f = files(); if (m === 'list') return { ids: Object.keys(f) }; if (m === 'read') return { text: f[o.id] }; const keep = () => localStorage.setItem('invented-folder', JSON.stringify(f)); if (m === 'write') { const id = 'f' + Date.now(); f[id] = o.text; keep(); return { id }; } delete f[o.id]; keep(); return {}; }; return 1; })()";
/** The same for an app from before decision 247, which asked by Google's own sheet: the sheet is invented too. */
const NATIVE_GOOGLE = `(() => { Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true }); const put = () => { const c = globalThis.Capacitor; if (!c || c.invented) return; c.invented = true; const was = c.nativePromise, all = () => JSON.parse(localStorage.getItem('invented-google') ?? '{}'), keep = (g) => localStorage.setItem('invented-google', JSON.stringify(g));
    globalThis.waitsFor = {}; let n = 0; c.nativePromise = async (p, m, o = {}) => { if (p !== 'Google') { const k = ++n + ' ' + p + '.' + m; globalThis.waitsFor[k] = 1; try { return await was.call(c, p, m, o); } finally { delete globalThis.waitsFor[k]; } } const g = all(); localStorage.setItem('asked-google', String(Number(localStorage.getItem('asked-google') ?? 0) + 1)); if (m === 'ask') return { is: 'yes' }; if (m === 'list') return { ids: Object.keys(g) }; if (m === 'read') return { text: g[o.id] }; if (m === 'write') { const id = 'f' + Object.keys(g).length; keep({ ...g, [id]: o.text }); return { id }; } delete g[o.id]; keep(g); return {}; }; };
    put(); document.addEventListener('readystatechange', put); })()`;
// ---- the way in, through the browser and back (decision 247). Google is invented, and so is its folder; the app, the browser, the link and our server are real ----
const theFirst = () => page<string>("document.querySelector('main')?.innerText ?? ''"), tapWords = (words: string) => page(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent === ${JSON.stringify(words)}); if (!b) throw new Error('no button: ' + document.body.innerText.slice(0, 200)); b.click(); return 1; })()`);
const inFrontNow = (app: string) => inFront(sh('dumpsys activity activities'), app);
await check('The way in: where the phone would give Google’s answer to a browser, nobody is sent there, and the page says what to do', async () => {
  if (byHand) return 'left out: on this phone the link may be ours already';
  sh(`pm set-app-links-allowed --user cur --package ${APP} true`); sh(`pm set-app-links-user-selection --user cur --package ${APP} false ${ourHost()}`); must(trySh(`pm get-app-links --user cur ${APP}`).includes(ourHost()), 'Android does not know of our address');
  await tapWords('Continue with Google'); await until('what to do', 20, async () => (await theFirst()).includes(`tick ${ourHost()}`)); must(inFrontNow(APP), 'another app came in front'); await picture('01-link');
  await tapWords('Open the settings'); await until('the page of the settings', 15, () => inFrontNow('com.android.settings')); await wait(5000); must(inFrontNow('com.android.settings'), 'the page of the settings did not stay'); await picture('01-link-settings'); sh('input keyevent 4'); await until('the app', 15, () => inFrontNow(APP)); return undefined;
});
if (!byHand) await check('The way in: the browser opens, comes back over the link, and she is signed in; what nobody asked for changes nothing', async () => {
  const host = ourHost(), g = await inventedGoogle(host), s = await ourServer(host, 4300), view = (link: string) => sh(`am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d '${link}'`);
  try {
    internet(false); adb('reverse', `tcp:${PORT}`, `tcp:${PORT}`);
    // What the person does in the settings.
    sh(`pm set-app-links-user-selection --user cur --package ${APP} true ${host}`);
    for (const at of ['/g', '/m', '/']) { const to = sh(`cmd package resolve-activity --brief -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'https://${host}${at}'`); must(!to.includes(APP), `${at} is the browser's own way back, and Android gives it to the app: ${to}`); }
    sh(`echo '${chromeLine(host)}' > /data/local/tmp/chrome-command-line`); sh('chmod 644 /data/local/tmp/chrome-command-line'); sh(`am set-debug-app --persistent ${CHROME}`); trySh(`am force-stop ${CHROME}`); trySh(`pm grant ${CHROME} android.permission.POST_NOTIFICATIONS`);
    await s.ask(`limits/${encodeURIComponent('{"JOIN":"open"}')}`);          // as it goes online: anybody comes in
    adb('logcat', '-c'); answers = s.answer; stop(); emptied(); sh(`pm set-app-links-user-selection --user cur --package ${APP} true ${host}`); await start(); await until('the button', 30, () => page<boolean>(byGoogle)); await through(host);
    // Her hidden folder. The leave was made up, so Google itself would not open it.
    const herFolder = () => page(HER_FOLDER);
    const browser = async (n: number) => { try { await until('Google in the browser', 60, () => g.asked.length === n); } catch (e) { throw new Error(`${(e as Error).message}; in front: ${trySh('dumpsys window | grep -m1 mCurrentFocus')}`); } await wait(2500); await picture(`01-browser-${n}`); };
    const yes = () => { const [w, h] = sh('wm size').match(/(\d+)x(\d+)/)!.slice(1).map(Number); sh(`input tap ${w / 2} ${h / 2}`); }, says = (what: string) => until(`"${what}" on the page`, 40, async () => (await theFirst()).includes(what));
    const leaves = async () => { await tapWords('Not now'); await until('the first page', 30, () => page<boolean>(byGoogle)); };
    // A no, by a tap at Google, and by closing the browser.
    await herFolder(); g.says = 'no'; await tapWords('Continue with Google'); await browser(1); yes(); await until('the app is back', 30, () => inFrontNow(APP)); await says('You said no at Google.'); await leaves();
    await herFolder(); await tapWords('Continue with Google'); await browser(2);
    // Chrome's own hints take the first press.
    await until('the app is back', 40, async () => { if (inFrontNow(APP)) return true; sh('input keyevent 4'); await wait(2500); return inFrontNow(APP); }); await says('You said no at Google.'); const old = g.asked.at(-1)!.get('state')!; await leaves();
    // Android takes away every screen that nobody looks at, ours too. Whatever becomes of the answer then, nobody is left before a page that waits for ever.
    sh('settings put global always_finish_activities 1'); try { await herFolder(); await tapWords('Continue with Google'); await browser(3); yes(); await until('the app is back', 30, () => inFrontNow(APP)); await wait(3000); await connect(); await through(host); await until('the page goes on', 40, async () => !(await theFirst()).includes('One moment')); } finally { sh('settings put global always_finish_activities 0'); }
    stop(); await start(); await until('the first page', 30, () => page<boolean>(byGoogle)); await through(host);
    // The door is open, so nobody needs an invite. False answers on the way: another state, the state of the question before, and one that another app hands to the door itself.
    await herFolder(); g.says = 'yes'; await tapWords('Continue with Google'); await browser(4);
    const asked = g.asked.at(-1)!; must(asked.get('redirect_uri') === `https://${host}/ga` && asked.get('prompt') === 'select_account' && asked.get('scope') === 'https://www.googleapis.com/auth/drive.appdata' && asked.get('state') !== old, `asked for something else: ${asked}`);
    const bad = (state: string) => `https://${host}/ga#state=${state}&access_token=false-leave&token_type=Bearer&scope=https://www.googleapis.com/auth/drive.appdata`;
    const onceMore = async (n: number) => { await herFolder(); await tapWords('Continue with Google'); await browser(n); };
    // Each of these ends the question, because Android closes the browser for them, and none of them lets anybody in.
    let n = 4; for (const say of [() => view(bad('app-made-up')), () => view(bad(old)), () => sh(`am start -W -n ${APP}/day.vidura.app.BackActivity -a android.intent.action.VIEW -d '${bad('app-made-up')}'`), () => sh(`am start -W -n ${APP}/day.vidura.app.BackActivity`)]) {
      say(); await until('the app is back', 30, () => inFrontNow(APP)); await says('Nothing was changed.'); must(await kotlin('Google', 'list').then(() => 'a list', (e: Error) => e.message) !== 'a list', 'a false answer let somebody into the folder'); must((await page<string>("localStorage.getItem('invented-folder') ?? ''")) === '', 'a false answer went on to the folder');
      await tapWords('Go on').catch(() => tapWords('Not now')); await until('the first page', 30, () => page<boolean>(byGoogle)); await onceMore(++n);
    }
    yes(); await until('the app is back', 30, () => inFrontNow(APP)); line(`note  the browser asked our own address for: ${g.ours.join('; ') || 'nothing'}`); // A new key may open the records only after the phone's own lock has said yes. That was so before, and here is somebody who knows the code.
    await until('the phone’s own lock', 60, lockAsks); await giveCode();
    await until('she is in', 90, () => page<boolean>("document.querySelector('.say textarea') !== null")).catch(async (e: Error) => { const sees = async () => page<string>("JSON.stringify([location.href, document.readyState, document.visibilityState, document.body.innerHTML.slice(0, 1500), { ...sessionStorage }, Object.keys(localStorage)])", 10).catch((x: Error) => x.message); writeFileSync(join(folder, 'not-in.txt'), `${await sees()}\n${await connect().then(sees, (x: Error) => x.message)}\n${trySh('logcat -d -v time | grep -iE "vidura|chromium|AndroidRuntime" | tail -200')}`); throw e; }); await picture('01-in');
    must((await page<string>("localStorage.getItem('invented-folder') ?? ''")).includes('vault'), 'no key lies in the folder'); const [w] = [await page<string>('JSON.stringify([location.href, history.state, { ...localStorage }, { ...sessionStorage }])')]; must(!w.includes(LEAVE), 'the page holds the leave');
    // Looked at before the script itself hands the old answer in: a link that nobody waits for opens the door by itself, and Android 17 writes that one down.
    // The leave stands in no log, no file of the app and nothing that Android tells about its screens.
    const log = adb('logcat', '-d').split('\n').filter((l) => l.includes(LEAVE)).join('\n'); if (log) line(`note  the leave in the log: ${log.replaceAll(LEAVE, 'LEAVE').slice(0, 600)}`);
    const seen = Object.entries({ 'the log': log, 'the list of screens': sh('dumpsys activity activities'), 'the recent apps': sh('dumpsys activity recents'), 'a file': trySh(`run-as ${APP} grep -rl ${LEAVE} .`) }).filter(([what, text]) => (what === 'a file' ? text : text.includes(LEAVE))).map(([what]) => what); must(!seen.length, `the leave stands in ${seen.join(' and ')}`);
    // The same answer once more, with the app open and with the app ended: it opens the app and nothing else.
    for (const ended of [false, true]) { if (ended) await end(); view(g.back!); await until('the app', 20, () => inFrontNow(APP)); await connect(); await through(host); await until('her page as it was', 40, () => page<boolean>("document.querySelector('.say textarea') !== null && !document.querySelector('.at-google')")); must(await page<string>("sessionStorage.getItem('google-way-came') ?? ''") === '', 'something came of an old answer'); }
    return `${g.asked.length} questions`;
  } finally { writeFileSync(join(folder, 'way-back.txt'), `${JSON.stringify({ asked: g.asked.map(String), ours: g.ours }, null, 1)}\n${trySh(`pm get-app-links --user cur ${APP}`)}\n${trySh('dumpsys activity activities | head -150')}`); g.end(); s.end(); answers = undefined; stop(); emptied(); trySh('rm /data/local/tmp/chrome-command-line'); internet(true); try { adb('reverse', '--remove-all'); } catch { /* it was not there */ } trySh('am clear-debug-app'); trySh(`am force-stop ${CHROME}`); trySh(`pm revoke ${APP} android.permission.POST_NOTIFICATIONS`); trySh(`pm clear-permission-flags ${APP} android.permission.POST_NOTIFICATIONS user-set user-fixed`); await start(); }
});
await check('The page with the bar, for all that follows', async () => { await drawn(); return undefined; });
await check('It runs from the phone and reaches nothing but Vidura', async () => {
  must(await page<string>('location.origin') === 'https://localhost', 'another origin');
  const other = await reach('https://example.com/'); must(other === 'stopped', `example.com: ${other}`);
  must((await page<string>("document.querySelector('meta[http-equiv=Content-Security-Policy]').content")).includes("default-src 'none'"), 'the page has no rules'); return undefined;
});
await check('The worker that holds the records and reads papers has the same rules', async () => {
  const worker = await engine(), host = await page<string>("document.querySelector('meta[http-equiv=Content-Security-Policy]').content.match(/https:\\/\\/([\\w.-]+)/)[1]");
  const other = await reach('https://example.com/', worker); must(other === 'stopped', `example.com: ${other}`);
  const ours = await reach(`https://${host}/`, worker); must(ours !== 'stopped', 'it may not ask our own server'); return `example.com: ${other}, our own server: ${ours}`;
});
await check('Words said are there after the app is stopped', async () => {
  // Many starts, one after another, when a lost sentence is looked for: SAYINGS=30.
  const many = Number(process.env.SAYINGS ?? 1), took: number[] = [], seen: string[] = [];
  for (let i = 1; i <= many; i++) {
    const words = i === 1 ? 'Buy milk for the week' : `Buy milk for week number ${i}`;
    await page(`(() => { const t = document.querySelector('.say textarea'); t.focus(); t.value = ${JSON.stringify(words)}; t.dispatchEvent(new InputEvent('input', { bubbles: true })); })()`);
    await wait(300); await page("document.querySelector('.say form').requestSubmit()"); await wait(2500);
    // What there was before the stop, so that "never sent" is not taken for "sent and lost". A day begins at four, as in core/src/time.ts.
    const day = await page<string>("new Intl.DateTimeFormat('en-CA').format(Date.now() - 4 * 3600e3)"), filed = (await records('words', { day })).includes(words);
    const bar = await page<string>("document.querySelector('.say textarea').value"), kept = await page<string>("new Promise((ok) => { const o = indexedDB.open('vidura-page'); o.onsuccess = () => { const all = o.result.transaction('kept').objectStore('kept').getAllKeys(); all.onsuccess = () => { o.result.close(); ok(all.result.map((k) => String(k).split(':')[0]).join(', ')); }; }; })");
    if (!filed) await picture(`02-before-stop-${i}`);
    stop(); took.push(await start()); await drawn(); await page(`location.hash = '#/words/${day}'`);
    const there = await until('the words', 20, () => page<boolean>(`document.body.innerText.includes(${JSON.stringify(words)})`)).catch(() => false);
    if (!there || !filed) seen.push(`start ${i}: ${there ? 'there' : 'NOT there'} after it; before it ${filed ? 'in the records' : 'not in the records'}, the bar held "${bar}", the drawer [${kept}]`);
    must(there, seen.join('; '));
  }
  return `${many} starts, ${took.length > 1 ? `${Math.min(...took)} to ${Math.max(...took)}` : took[0]} ms${seen.length ? `; ${seen.join('; ')}` : ''}`;
});
await check('Speed: the page, five cold starts', async () => {
  const all: number[] = [];
  for (let i = 0; i < 5; i++) { stop(); await wait(1500); await start(); await drawn(); all.push(await until('the first picture', 10, () => page<number>("Math.round(performance.getEntriesByName('first-contentful-paint')[0].startTime)"))); }
  all.sort((a, b) => a - b); must(!byHand || all[2] < 1000, `the middle one took ${all[2]} ms from the page's own start, and 1000 is the limit`); return `words on the screen after ${all.join(', ')} ms, from the page's own start`;
});
await check('Memory', async () => {
  if (!pid()) { await start(); await drawn(); }      // asked for alone, nothing has opened the app before
  const of = (name: string) => Math.round(Number(trySh(`dumpsys meminfo ${name}`).match(/TOTAL PSS:\s+(\d+)/)?.[1] ?? 0) / 1024);
  const view = sh('ps -A -o PID,NAME').split('\n').filter((l) => /webview.*sandboxed_process/.test(l)).map((l) => of(l.trim().split(/\s+/)[0])), sum = of(APP) + view.reduce((a, b) => a + b, 0);
  must(sum > 0 && sum < 700, `${sum} MB, and 700 is the limit`); return `${sum} MB, of which the web view's own process ${view.join(' + ')} MB`;
});

await check('Back leads to the page before, and from the first page out of the app', async () => {
  await page("location.hash = '#/'"); await wait(500); await page("document.querySelector('a[href=\"#/tasks\"]').click()"); await until('Tasks', 5, () => page<boolean>("location.hash.startsWith('#/tasks')"));
  const steps = await page<number>('history.length'); sh('input keyevent 4'); await until('the page before', 5, () => page<boolean>("!location.hash.startsWith('#/tasks')"));
  for (let i = 0; i < steps && sh('dumpsys activity activities').match(/ResumedActivity:.*/)?.[0].includes(APP); i++) { sh('input keyevent 4'); await wait(700); }
  must(!sh('dumpsys activity activities').match(/ResumedActivity:.*/)?.[0].includes(APP), 'the app does not let go'); must(pid(), 'the app ended'); await start(); await drawn(); return undefined;
});
await check('When the web view is stopped, the page comes back where it was', async () => {
  await page("location.hash = '#/tasks'"); await wait(500); const app = pid(); send('Page.crash').catch(() => {}); await wait(2500); await connect(); await drawn();
  must((await page<string>('location.hash')).startsWith('#/tasks'), `it came back at ${await page<string>('location.hash')}`); must(pid() === app, 'the whole app ended'); return undefined;
});
await check('Text shared from another app waits in the say bar', async () => {
  sh(`am start -W -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Book the train for Friday' -n ${SCREEN}`); await wait(500); await connect();
  await until('the words in the bar', 10, () => page<boolean>("document.querySelector('.say textarea').value.includes('Book the train for Friday')")); await picture('02-shared');
  await page("(() => { const t = document.querySelector('.say textarea'); t.value = ''; t.dispatchEvent(new InputEvent('input', { bubbles: true })); })()"); return undefined;
});

const opened = async () => { await start(); await drawn(); }, onExample = async () => { await start(); await example(); };
begins('keys', onExample);
await check('Keys: a seed is kept in the phone’s hardware, and is there after the app was stopped', async () => {
  const before = await kotlin<{ database: string }>('Shell', 'start'), t = await page<number>("(async () => { const t = performance.now(); await Capacitor.nativePromise('Shell', 'start', {}); return Math.round(performance.now() - t); })()"); const had = (await kotlin<{ seed?: string }>('Keys', 'load', { which: 'vault' })).seed; must(!had, 'there was a seed already');
  const seed = Buffer.alloc(32, 9).toString('base64url'); await kotlin('Keys', 'save', { which: 'vault', seed }); stop(); await start(); await example();
  must(Buffer.from((await kotlin<{ seed: string }>('Keys', 'load', { which: 'vault' })).seed, 'base64').equals(Buffer.alloc(32, 9)), 'another seed came back');
  must(!adb('logcat', '-d').includes(seed.slice(0, 20)), 'the seed is in the phone’s log');
  must((await kotlin<{ database: string }>('Shell', 'start')).database === before.database, 'the key of the records changed'); return `the hardware answers in ${t} ms`;
});
if (byHand) await check('Keys: the sealed seed opens with a fingerprint', async () => {
  must((await kotlin<{ leave: string }>('Keys', 'canSeal')).leave === 'yes', 'no fingerprint is set up on this phone'); const seed = Buffer.alloc(32, 5).toString('base64url');
  line('  >>  Give your fingerprint, twice.'); await kotlin('Keys', 'save', { which: 'sealed', seed }, 60);
  must(Buffer.from((await kotlin<{ seed?: string }>('Keys', 'load', { which: 'sealed' }, 60)).seed ?? '', 'base64').equals(Buffer.alloc(32, 5)), 'it did not open'); return undefined;
});
else await check('Keys: without a fingerprint on the phone, sealing says what is missing', async () => { const { leave } = await kotlin<{ leave: string }>('Keys', 'canSeal'); must(leave === 'ask' || leave === 'cannot', leave); return leave; });
await check('Keys: the phone’s own lock says yes to its code, and no when the prompt is closed', async () => {
  const ask = () => kotlin<{ lock: string }>('Keys', 'prove', {}, 60), there = lockAsks;
  if (byHand) { line('  >>  Close the prompt, and then open it.'); must((await ask()).lock === 'no', 'closed, and not a no'); must((await ask()).lock === 'yes', 'opened, and not a yes'); return undefined; }
  const closed = ask(); closed.catch(() => {}); await until('the prompt', 20, there); await wait(1000);
  // A phone that has just started takes no press while the prompt is still coming up: on 1 January 2027 two went by in the first second, and nobody closed it.
  let presses = 0; await until('the prompt goes after Back', 30, async () => { if (!there()) return true; sh('input keyevent 4'); presses++; await wait(1500); return !there(); }); if (presses > 1) line(`note  the prompt was gone after ${presses} presses on Back`);
  must((await closed).lock === 'no', 'closed, and not a no');
  const open = ask(); open.catch(() => {}); await until('the prompt', 20, there); await giveCode(); must((await open).lock === 'yes', 'the code was right, and it was no yes'); return undefined;
});

await check('Leave: nothing was asked for by itself', async () => {
  const s = await kotlin<Record<string, string>>('Sources', 'leave'), r = await kotlin<{ ring: string; exact: boolean }>('Reminders', 'leave');
  must(Object.values(s).every((x) => x === 'ask' || x === 'cannot') && (r.ring === 'ask' || sdk < 33), JSON.stringify({ ...s, ...r })); must(r.exact, 'exact alarms are off'); return JSON.stringify(s);
});
if (byHand) { line('  >>  Allow the notifications.'); await kotlin('Reminders', 'ask', {}, 60).catch(() => {}); }
begins('ringing', onExample);
await check('A medicine rings on time with the screen off and the phone asleep, and says only what a locked screen may show', async () => {
  const at = now() + 25_000; await setAgenda([ring('one', at, 'tablet'), ring('two', at + 60_000, 'tablet')]); await lock(); sh('dumpsys battery unplug'); trySh('dumpsys deviceidle force-idle');
  try {
    const r = await until('the ring', 60, () => ringing().find((x) => x.key === 'tablet')), late = now() - at;
    must(r.title === 'Tablet, 08:00' && !r.text, `it says "${r.title}" and "${r.text}"`); must(!r.whole.includes('Vitamin'), 'the name of the medicine is in it'); sh('input keyevent 224'); await wait(1500); const seen = screenSays(); must(locked(), 'the phone was opened'); must(seen.includes('Tablet, 08:00') && !seen.includes('Vitamin'), `the locked screen says: ${seen.slice(0, 300)}`); must(late < 5000, `${(late / 1000).toFixed(1)} s late`); return `${(late / 1000).toFixed(1)} s after the minute`;
  } finally { trySh('dumpsys deviceidle unforce'); sh('dumpsys battery reset'); }
});
await check('"Taken" works on the locked phone, without opening it, and ends the second ring', async () => {
  sh('input keyevent 224'); await wait(1500); await picture('03-locked');
  if (byHand) await please('Do NOT unlock. Press "Taken" on the locked screen (open the notification with a small swipe down if you must).'); else { await press('Expand'); await wait(800); await picture('03-locked-open'); await press('Taken'); }
  await until('the ring goes away', 10, () => !ringing().some((x) => x.key === 'tablet')); must(locked(), 'the phone was opened'); await wait(byHand ? 70_000 : 65_000); must(ringing().length === 0, 'it rang again');
  await unlock(); await connect(); const f = (await inbox()).filter((x) => x.source === 'reminder'); must(f.length === 1 && f[0].body.entry === 'one' && f[0].body.button === 'taken', `in the inbox: ${f.length}`); await kotlin('Inbox', 'done', { ids: f.map((x) => x.id) }); return undefined;
});
await check('Snoozed on the locked phone with the app ended: it rings again at the new minute and not before, and says what it is about once the phone is open', async () => {
  if (locked()) await unlock(); await start(); await connect(); const at = now() + 20_000, later = (key: string, label: string, again: object) => ({ key, label, whileLocked: true, again: { locked: 'A reminder', bare: true, ...again } });
  await setAgenda([{ ...ring('bank/x', at, 'bank'), soft: true, title: 'Call the bank', body: '14:30', locked: 'A reminder, 14:30', buttons: [{ key: 'done', label: 'Done' }, later('hour', 'In 1 hour', { in: 2 }), later('tomorrow', 'Tomorrow', { tomorrow: '14:30' })] }]); await end(); await lock();
  await until('the ring', 60, () => ringing().some((x) => x.key === 'bank')); sh('input keyevent 224'); await wait(1500); await press('Expand'); await wait(800); await picture('04-snooze-locked'); const seen = screenSays(); must(seen.includes('In 1 hour') && seen.includes('Tomorrow') && !seen.includes('Call the bank'), `the locked screen says: ${seen.slice(0, 300)}`);
  const pressed = now(); await press('In 1 hour'); await until('the notice goes', 10, () => !ringing().some((x) => x.key === 'bank')); must(locked(), 'the phone was opened'); const due = (Math.floor(pressed / 60_000) + 2) * 60_000; await wait(due - 5000 - now()); must(!ringing().some((x) => x.key === 'bank'), 'it rang too soon');
  const r = await until('the second ring', 60, () => ringing().find((x) => x.key === 'bank')), late = now() - due; must(late < 8000, `${(late / 1000).toFixed(1)} s late`); must(r.title === 'A reminder' && !r.text, `a locked phone says "${r.title}" and "${r.text}"`); await unlock(); await until('its own words once the phone is open', 20, () => ringing().some((x) => x.key === 'bank' && x.title === 'Call the bank')); sh('cmd statusbar expand-notifications'); await wait(1500); const open = screenSays(); await picture('04-snooze-open'); must(open.includes('Call the bank'), `the open phone says: ${open.slice(0, 300)}`); sh('cmd statusbar collapse');
  await start(); await connect(); const f = (await inbox()).filter((x) => x.source === 'reminder'); must(f.length === 1 && f[0].body.button === 'hour' && (f[0].body as { then?: number }).then === due, `in the inbox: ${JSON.stringify(f)}`); await kotlin('Inbox', 'done', { ids: f.map((x) => x.id) }); await setAgenda([], ['bank']); return `${(late / 1000).toFixed(1)} s after the new minute`;
});
await check('A lock screen that the person lets show everything says at once what a reminder is about, with the same buttons', async () => {
  if (locked()) await unlock(); await start(); await connect(); const at = now() + 15_000; await setAgenda([{ ...ring('all/x', at, 'all'), soft: true, title: 'Drink water', body: '12:46', locked: 'A reminder, 12:46' }]); await end(); await lock(); sh('settings put secure lock_screen_allow_private_notifications 1');
  try { await until('the ring', 60, () => ringing().some((x) => x.key === 'all')); sh('input keyevent 224'); await wait(1500); await picture('04-shows-all'); must(locked(), 'the phone was opened'); must(screenSays().includes('Drink water'), 'it does not say what it is about'); } finally { hides(); await unlock(); }
  await start(); await connect(); await setAgenda([], ['all']); return undefined;
});
/** What the bell noted of itself, for whoever asks why a reminder did not come (docs/decisions/242). */
const noted = async (): Promise<{ at: number; is: string; id?: string; why?: string }[]> => JSON.parse((await kotlin<{ notes: string }>('Reminders', 'notes')).notes);
await check('The phone noted when it rang and that it was answered, and no word of the reminder; and one whose hour came while notifications were off is noted as that', async () => {
  if (locked()) await unlock(); await connect(); const about = (n: { id?: string }) => n.id === 'tablet', first = await noted(); must(first.some((n) => n.is === 'rang' && about(n)) && first.some((n) => n.is === 'answered' && about(n) && n.why === 'done'), `noted: ${JSON.stringify(first)}`); must(!/Tablet|Vitamin|08:00/.test(JSON.stringify(first)), 'a word is in it');
  const at = now() + 20_000; await setAgenda([ring('off', at, 'off')]); trySh(`pm revoke ${APP} android.permission.POST_NOTIFICATIONS`); await wait(at + 8000 - now()); trySh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); await start(); await until('the note', 20, async () => (await noted()).some((n) => n.is === 'shut' && n.id === 'off')); await setAgenda([], ['off']); return undefined;
});
await check('A reminder opens the app when it is pressed', async () => {
  if (locked()) await unlock(); await connect();
  // The check before this one opened the app anew, and a page that has just opened gives the phone its own agenda: what does not stand there goes, and so did this one, two seconds after it rang (31 December). So it has to stay. A ring is shown once, so each try has a name of its own, and the one before goes.
  let name = ''; for (let i = 0; ; i++) {
    const was = name; name = `open${i}`; await setAgenda([{ ...ring(name, now() - 1000, name), go: '{"to":"tasks"}' }], was ? [was] : []); await wait(4000);
    if (ringing().some((x) => x.key === name)) break; must((await noted()).some((n) => n.is === 'rang' && n.id === name), 'it did not ring: the phone did not note it either');
    line(`note  the made-up ring ${i + 1} was noted as rung and taken away by the page that has just opened`); if (i === 4) { await setAgenda([], [name]); throw new Error('it rang five times and was taken away each time'); }
  }
  sh('input keyevent 3'); sh('cmd statusbar expand-notifications'); await wait(1200); await picture('04-shade');
  if (byHand) await please('Press the Vidura notification itself.'); else try { await press('Vitamin D, one tablet'); } catch (e) {
    // It rang a moment ago. Is it gone, or does Android have it and not show it?
    const x = ringing().find((y) => y.key === name); line(`note  the notice ${x ? `is there: ${x.whole.match(/(channel=\S+|importance=\S+|mHidden=\S+|mSuspended=\S+|flags=\S+|mAdjustments=.*|bundle\S*|mSensitiveContent=\S+)/gi)?.slice(0, 12).join(' ').slice(0, 500)}` : 'is gone'}`);
    for (const l of trySh("logcat -d -v time | grep -iE 'notification|NotifCollection|ShadeListBuilder|NotificationService' | grep -iE 'vidura|minimal|bundle|assist|suppress|cancel' | tail -25").split('\n')) line(`note  ${l.slice(0, 260)}`);
    await setAgenda([], [name]); throw e;
  }
  await until('the app', 10, () => sh('dumpsys activity activities').match(/ResumedActivity:.*/)?.[0].includes(APP)); trySh('cmd statusbar collapse'); await setAgenda([], [name]); return undefined;
});
// ---- like a gentle alarm (docs/decisions/253). Nobody hears this phone: what Android says that it plays is read, and at whose loudness ----
/** What plays as an alarm now. */
const sounds = () => sh('dumpsys audio').split('\n').filter((l) => l.includes('AudioPlaybackConfiguration') && l.includes('USAGE_ALARM') && l.includes('state:started')).length;
const quietIn = async (seconds: number, why: string) => until(`silence after ${why}`, seconds, () => sounds() === 0);
/** Android goes on listing one that was taken away, and says so of it. What a person sees in the settings are the others. */
const channels = () => (sh('dumpsys notification').split(`AppSettings: ${APP} (`)[1]?.split('AppSettings:')[0].split('\n') ?? []).filter((l) => l.includes("NotificationChannel{mId='") && !/mDeleted=true/.test(l)).map((l) => l.match(/mId='([^']+)'/)![1]);
/** As the app itself would write it, a thing on the list. */
const thing = (id: string, at: number) => ({ ...ring(id, at, id), soft: true, title: 'Call Asha', body: '18:00', locked: 'A reminder, 18:00', buttons: [{ key: 'done', label: 'Done' }] });
if (!byHand) {
  begins('gentle alarm', onExample);
  await check('A reminder rings with the app closed and the phone locked, goes on, and ends by itself within its minute; the notice stays', async () => {
    const at = now() + 20_000; await setAgenda([thing('long', at)]); await end(); await lock(); await until('the sound', 45, () => sounds() === 1); const from = now(); await wait(45_000 - (now() - from)); must(sounds() === 1, 'it did not go on'); await quietIn(25, 'its minute'); const s = (now() - from) / 1000;
    must(s > 50 && s < 64, `it lasted ${s.toFixed(0)} s`); must(ringing().some((x) => x.key === 'long'), 'the notice is gone too'); must(ringing().length === 1, 'it stands there twice'); return `${s.toFixed(0)} s, begun ${((from - at) / 1000).toFixed(1)} s after the minute`;
  });
  await check('"Taken" on the locked phone stops the sound at once', async () => {
    await start(); await setAgenda([ring('pill', now() + 8000, 'pill')], ['long']); await lock(); await until('the sound', 30, () => sounds() === 1); sh('input keyevent 224'); await wait(2500); must(sounds() === 1, 'the light of the screen alone made it quiet'); await press('Expand'); await wait(600); const opened = sounds(); await press('Taken'); await quietIn(4, '"Taken"'); return opened ? undefined : 'it was quiet already once the notice was unfolded';
  });
  /** A finger that swipes a notice away. A simulated phone that is still busy with its start loses a quick one, as it did on 1 January: then the finger comes again, and that is noted. */
  const swipeAway = async (words: string, gone: () => boolean) => {
    for (let n = 1; ; n++) {
      sh('uiautomator dump /data/local/tmp/window.xml'); const b = sh('cat /data/local/tmp/window.xml').match(new RegExp(`text="${words}"[^>]*bounds="\\[(\\d+),(\\d+)\\]\\[(\\d+),(\\d+)\\]"`)); if (!b && gone()) return; must(b, `"${words}" is not on the screen`); const y = (Number(b[2]) + Number(b[4])) / 2; sh(`input swipe 250 ${y} 1050 ${y} 150`);
      try { await until('the notice goes', 4, gone); if (n > 1) line(`note  the notice went with swipe ${n}`); return; } catch (e) { if (n === 3) throw e; }
    }
  };
  await check('Swiped away on the locked phone it is quiet, and a tap on it too', async () => {
    await start(); await setAgenda([thing('swipe', now() + 8000)], ['pill']); await lock(); await until('the sound', 30, () => sounds() === 1); sh('input keyevent 224'); await wait(1500);
    await swipeAway('A reminder, 18:00', () => !ringing().length); await quietIn(3, 'the swipe'); await unlock(); await start(); await setAgenda([thing('tap', now() + 8000)], ['swipe']); sh('input keyevent 3'); await until('the sound', 30, () => sounds() === 1); sh('cmd statusbar expand-notifications'); await wait(1200); await press('Call Asha'); await until('the app', 15, () => inFrontNow(APP)); await quietIn(4, 'the tap'); await setAgenda([], ['tap']); return undefined;
  });
  await check('A tablet that was swiped away is quiet and not marked as taken, and rings once more', async () => {
    if (locked()) await unlock(); await start(); await connect(); const had = (await inbox()).filter((x) => x.source === 'reminder').length, at = now() + 10_000, one = (id: string, when: number) => ({ ...thing(id, when), soft: false, about: 'twice' }), stands = () => ringing().some((x) => x.key === 'twice'); await setAgenda([one('twice/0', at), one('twice/1', at + 45_000)]); sh('input keyevent 3'); await until('the sound', 30, () => sounds() === 1); sh('cmd statusbar expand-notifications'); await wait(1500);
    await swipeAway('Call Asha', () => !stands()); await quietIn(3, 'the swipe'); trySh('cmd statusbar collapse'); must(now() < at + 40_000, 'the phone was too slow for this to say anything');
    await until('the second ring', 60, () => stands() && sounds() === 1); await start(); await connect(); const f = (await inbox()).filter((x) => x.source === 'reminder').length; must(f === had, `${f - had} answers, and nobody gave one`); await setAgenda([], ['twice']); return undefined;
  });
  await check('On silent it is heard; in Do not disturb only where alarms are let through, and the notice stands there either way', async () => {
    await start(); const said: string[] = []; try {
      for (const [how, on, heard] of [['on silent', 'cmd audio set-ringer-mode SILENT', true], ['Do not disturb, alarms let through', 'cmd notification set_dnd alarms', true], ['Do not disturb, nothing let through', 'cmd notification set_dnd none', false]] as [string, string, boolean][]) {
        sh('cmd notification set_dnd off'); trySh('cmd audio set-ringer-mode NORMAL'); await wait(1000); sh(on); await wait(1500); if (how === 'on silent') must(/mode \(external\) = SILENT|Ringer mode:[\s\S]{0,200}SILENT/.test(sh('dumpsys audio')), 'the phone did not go silent');
        const id = `mode${said.length}`; await setAgenda([thing(id, now() - 500)]); await until(`the notice, ${how}`, 10, () => ringing().some((x) => x.key === id)); await wait(2500); must((sounds() === 1) === heard, `${how}: ${heard ? 'not heard' : 'heard'}`); said.push(how); await setAgenda([], [id]); await quietIn(4, 'the answer'); await wait(500);
      }
    } finally { trySh('cmd notification set_dnd off'); trySh('cmd audio set-ringer-mode NORMAL'); } return said.join('; ');
  });
  await check('During a phone call it does not ring into the ear, and the notice stands there', async () => {
    await start(); const mode = () => /MODE_IN_CALL|MODE_IN_COMMUNICATION/.test(sh('dumpsys audio').match(/mMode.*|Audio mode:[\s\S]{0,200}/i)?.[0] ?? '') || /mCallState=2/.test(sh('dumpsys telephony.registry'));
    const call = async () => { trySh('am start -a android.intent.action.CALL -d tel:5550100'); await wait(3000); try { adb('emu', 'gsm', 'accept', '5550100'); } catch { /* it has begun already */ } await until('the call', 25, mode).catch((e: Error) => { throw new Error(`${e.message}: ${[...new Set(trySh('dumpsys telephony.registry').match(/mCallState=\S+/g) ?? [])].join()} ${trySh('dumpsys audio').match(/.*mode.*/gi)?.slice(0, 4).join(' | ').slice(0, 400)} in front: ${trySh('dumpsys window | grep -m1 mCurrentFocus')}`); }); await wait(1500); }, over = async () => { try { adb('emu', 'gsm', 'cancel', '5550100'); } catch { /* it has ended */ } trySh('input keyevent 6'); await until('the call ends', 20, () => !mode()); await until('Android lets sounds out again', 20, () => !/Actual mode = MODE_(?!NORMAL)/.test(sh('dumpsys audio'))); await wait(3000); };
    try { await setAgenda([thing('call', now() + 25_000)]); await call(); await until('the notice', 45, () => ringing().some((x) => x.key === 'call')); await wait(2500); must(sounds() === 0, 'it rang during the call'); } finally { await over(); }
    // And the other way round: it rings, and then somebody calls. What Android does then is written down.
    await start(); await setAgenda([thing('then', now() - 500)], ['call']); await until('the sound', 10, () => sounds() === 1).catch((e: Error) => { throw new Error(`${e.message}: ${sh('dumpsys audio').match(/(Requested|Actual) mode = \S+/g)?.join(', ')}; ${sh('dumpsys notification').match(/mCallState=\S+|mSoundNotificationKey=\S+|mInCallState\S+/g)?.join(', ')}`); }); const t = now(); try { await call(); await quietIn(9, 'somebody was called'); must(now() - t < 45_000, 'the minute was over, so this proves nothing'); must(ringing().some((x) => x.key === 'then'), 'the notice went with the sound'); } finally { await over(); } await wait(2500); must(sounds() === 0, 'it began again after the call'); await setAgenda([], ['then']); return undefined;
  });
}
/** The person's own day, with the reader in the cloud switched off: what is said here is read on the phone. */
/** The example has a bar as well. So it is said before the page is left that the ways from before are wanted, and the page is only looked at once it is another one: a slow phone still showed the example, and the first page came behind it (33bdf960). */
async function ownDay() {
  await start(); const was = await page<number>('performance.timeOrigin'); await page("localStorage.setItem('ways-before', 'yes'); setTimeout(() => { location.href = '/'; }, 50); 1"); await wait(1500);
  await until("the person's own page", 30, async () => { await connect(); return await page<number>('performance.timeOrigin') !== was; }); await drawn(); if (ai) await through(ai.host); await told({ k: 'run', c: { do: 'connect', source: 'model', on: !!ai } });
}
/** No word of a server stands before a medicine any more (docs/decisions/265). Without an AI this phone still plays, until the app ends or `ownDay` comes again, that there never was a server, as the trials after it expect. With one it is looked whether a tablet rings at all. */
async function openMedicines() {
  // One is said until it is to ring, and taken back.
  if (ai) { await until('a tablet is to ring', 60, async () => { const change = await say('Vitamin C every day', await tablet('Vitamin C', 600)), rings = JSON.stringify(await told({ k: 'agenda' })).includes('dose@'); await told({ k: 'run', c: { do: 'undo', change } }); if (!rings) await wait(1500); return rings; }); return; }
  // Behind `ownDay`, which opens a new line to the page: what a page is given beforehand goes with the old one.
  await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: NO_SERVER }); workers = []; await send('Page.reload'); await wait(1000);
  await until('the page is there again', 60, () => page<boolean>("document.readyState === 'complete' && !!document.querySelector('.say form')", 5));
}
interface Turn { id?: string; state: string; change?: string; medicines?: { rows: { key: string; lacks?: unknown[] }[] } }
/** Only the AI reads what is said (#192). So for the checks that begin with a sentence the phone belongs to somebody at our own server on this computer, whose relay asks a stand-in for the model.
 *  The app is the one that people get, and the phone has no internet meanwhile. `ai` stands above, beside `afresh`. */
/** Asked by the first check that says something. It ends with `noAi`, and then the phone belongs to nobody again. */
async function withAi(): Promise<void> {
  if (ai) return; const host = ourHost(), s = await ourServer(host, 4300); stop(); emptied(); internet(false); answers = s.answer; ai = { s, host };
  await start(); await ownDay(); const made = await told<{ ok: boolean; line?: string }>({ k: 'keys', s: { step: 'invite', code: await s.ask<string>('invite/medicines') } }, 120); must(made.ok, `nobody could begin at our own server: ${made.line}`); await ownDay();
}
async function noAi(): Promise<void> { if (!ai) return; ai.s.end(); ai = undefined; answers = undefined; stop(); emptied(); internet(true); await start(); await drawn(); }
type Act = Record<string, unknown>;
/** So many minutes from now by the phone's own clock, as the AI gives it. */
const inMinutes = (n: number) => page<{ day: string; time: string }>(`(() => { const d = new Date(Math.ceil(Date.now() / 60000) * 60000 + ${n - 1} * 60000), two = (x) => String(x).padStart(2, '0'); return { day: d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()), time: two(d.getHours()) + ':' + two(d.getMinutes()) }; })()`);
const tablet = async (name: string, minutes: number, more: Act = {}): Promise<Act> => ({ do: 'task', medicine: 'yes', name, every: 'day', times: [(await inMinutes(minutes)).time], ...more });
interface Planned { id: string; at: number; about?: string; title: string; exact: boolean; soft?: true }
/** A sentence, with what the AI reads in it. On the card of a medicine "Right" is tapped. A name on record goes out as a sign, so the stand-in knows the sentence both ways. */
const say = async (text: string, ...acts: Act[]) => {
  must(ai, 'nobody is there to read a sentence');
  // The phone has no internet, so the app would not even ask. Our server is behind the debugging door all the same.
  await page("Object.defineProperty(navigator, 'onLine', { get: () => true, configurable: true }); 1", 30, await engine()); await ai.s.ask(`says/${encodeURIComponent(JSON.stringify({ [text]: acts, [text.replace('Amma', 'P1')]: acts }))}`);
  const t = await told<Turn>({ k: 'say', text }, 60), card = t.medicines?.rows, d = card?.length && card.every((x) => !x.lacks?.length) ? await told<{ ok: boolean; change?: string }>({ k: 'run', c: { do: 'medicines', turn: t.id, rows: card.map((x) => ({ key: x.key })) } }) : undefined, change = d?.change ?? t.change;
  must(change, `"${text}" was not filed: ${JSON.stringify(d ?? t).slice(0, 300)}`); return change;
};
const planned = async (title: string) => { const e = (await told<{ entries: Planned[] }>({ k: 'agenda' })).entries.filter((x) => x.title === title); must(e.length === 1, `${e.length} are to ring for ${title}, and not one`); return e[0]; };
/** FROM=<the app that people have> and OURS=<this one>, as files: the one is put over the other as on somebody's phone. `android.yml` with `from` (the number of the run that built the app people have) and `only`. */
const { FROM, OURS } = process.env;
begins('update');
if (!byHand && FROM && OURS) await check('The app that people have is put aside with reminders waiting: each rings once and in the new way, a notice that stood there is not lost by us, and the old channel goes', async () => {
  const code = () => Number(sh(`dumpsys package ${APP}`).match(/versionCode=(\d+)/)?.[1] ?? 0);
  stop(); trySh(`pm uninstall ${APP}`); adb('install', FROM); const was = code(); trySh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); await start(); await example();
  // It rings once as it always did, so that its channels are there as on somebody's phone.
  await setAgenda([ring('before', now() - 500, 'before')]); await until('the old app rings', 10, () => ringing().some((x) => x.key === 'before')); must(channels().includes('exact') && !channels().includes('ring-tasks'), `this is no app of before: ${channels().join(', ')}`); must(sounds() === 0, 'the old app rings like an alarm already');
  const at = now() + 75_000; await setAgenda([thing('task', at), ring('pill', at + 75_000, 'pill')], ['before']); await end(); adb('install', '-r', OURS); const is = code(); must(is > was, `the number went from ${was} to ${is}`); must(now() < at - 3000, 'its minute was there before the update'); must(!pid(), 'the app was opened');
  for (const [key, when, channel] of [['task', at, 'ring-tasks'], ['pill', at + 75_000, 'ring-tablets']] as const) {
    const r = await until(`${key} rings`, 120, () => ringing().find((x) => x.key === key)), late = (now() - when) / 1000; must(late < 8, `${key}: ${late.toFixed(1)} s late`); must(r.whole.includes(channel), `${key} rings in the old way`); await until(`the sound of ${key}`, 5, () => sounds() === 1); must(ringing().filter((x) => x.key === key).length === 1, `${key} stands there twice`);
  }
  must(!channels().includes('exact') && channels().includes('ring-tasks') && channels().includes('rest'), `the phone's settings name ${channels().join(', ')}: ${trySh(`dumpsys notification | grep -m3 "mId='exact'"`).slice(0, 700)}`); await quietIn(70, 'its minute'); await wait(5000); must(sounds() === 0, 'it rang again'); return `from ${was} to ${is}`;
});
if (!byHand && FROM && OURS) await check('The app that people have is updated: signed in, records, keys and alarms are kept', async () => {
  // Google is invented, as in apps/web/e2e/google-app.spec.ts. It is put in place when the page is read and before its own script runs.
  // The phone has no internet, so that nothing of this ever reaches the real address. Our server is behind the debugging door all the same, and the page is told that there is a connection.
  const google = NATIVE_GOOGLE;
  const host = ourHost(), s = await ourServer(host, 4500), opened = async () => { await connect(); await through(host); await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: google });
    // Loaded once more: the page takes hold of the phone when it is read, and by then the invented one has to be there.
    workers = []; await page("globalThis.old = true; 1"); await send('Page.reload'); await until('the page is there again', 60, () => page<boolean>("document.readyState === 'complete' && !globalThis.old && globalThis.Capacitor?.invented === true", 5)); };
  const click = (words: string) => until(`"${words}" on the page`, 45, () => page<boolean>(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(words)}); if (!b) return false; b.click(); return true; })()`)), code = () => Number(sh(`dumpsys package ${APP}`).match(/versionCode=(\d+)/)?.[1]);
  const tomorrow = await (async () => { const t = new Date(Number(sh('date +%s%3N')) + 864e5); return sh(`date -d @${Math.floor(t.getTime() / 1000)} +%F`); })();
  /** What has to be there, view by view. */
  const HOLDS: [view: string, input: object, words: RegExp[]][] = [['day', { day: tomorrow }, [/Dentist/, /17:00/, /Water the plants/]], ['tasks', { side: 'personal' }, [/Paint the fence/]], ['notes', {}, [/spare key is with Kiran/]], ['entries', {}, [/Petrol/i, /500/]], ['haveOwe', {}, [/Asha/, /2,000/]], ['health', {}, [/Metformin/, /500 mg/, /Thyronorm/]]];
  const holds = async (who: string) => { const lost: string[] = []; for (const [view, input, words] of HOLDS) { const got = await records(view, input); for (const w of words) if (!w.test(got)) lost.push(`${view} ${w}`); } must(!lost.length, `${who}, not there: ${lost.join(', ')}`); };
  const signedIn = async (who: string) => { await until(`${who}: the bar`, 60, () => page<boolean>("document.querySelector('.say textarea') !== null")); must(!await page<boolean>(byGoogle), `${who}: the page with the button stands there`); };
  try {
    stop(); trySh(`pm uninstall ${APP}`); adb('install', FROM); const was = code(); internet(false); trySh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); await s.ask(`limits/${encodeURIComponent('{"LIMIT_READ":"5000"}')}`); answers = s.answer; ai = { s, host };
    sh(`am start -W -n ${SCREEN}`); await opened(); await until('the one button', 45, () => page<boolean>(byGoogle)); await click('I have an invite'); const invite = await s.ask<string>('invite/medicines');
    await until('the field for the invite', 15, () => page<boolean>(`(() => { const f = [...document.querySelectorAll('input')].find((x) => x.type !== 'file'); if (!f) return false; f.value = ${JSON.stringify(invite)}; f.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`)); await click('Continue with it');
    // The page loads itself afresh on the way in. The door stays open meanwhile: closing it would drop what our server is just being asked.
    const calls: string[] = []; answers = (h) => { calls.push(new URL(h.request.url).pathname); return s.answer(h); }; const inYet = () => page<boolean>("document.querySelector('.say textarea') !== null", 5);
    let typed = 0;      // Android asks for the phone's own lock before the key at Google counts, and somebody has to answer
    const byButton = await until('she is in', 120, async () => { if (typed < 3 && await page<boolean>("Object.keys(globalThis.waitsFor ?? {}).some((k) => k.endsWith('Keys.prove'))", 5)) { typed++; await wait(2500); sh(`input text ${PIN}`); sh('input keyevent 66'); await wait(2500); } return inYet(); }).then(() => true, () => false); if (!byButton) {
      // The way in by the button is the matter of other checks. Here somebody has to be in, so she comes in as all the others in this file do: the same account and the same keys in the phone.
      line(`note  the invented Google did not let anybody in: asked ${await page<string>("localStorage.getItem('asked-google')", 5).catch(() => '?')} times, our server heard ${calls.join(' ') || 'nothing'}, the phone still owes ${await page<string>("Object.keys(globalThis.waitsFor ?? {}).join()", 5).catch(() => '?')}, the page: ${await page<string>("document.body.innerText.slice(0, 160).replace(/\\s+/g, ' ')", 5).catch(() => 'silent')}`);
      stop(); emptied(); await start(); await drawn(); await through(host); const made = await told<{ ok: boolean; line?: string }>({ k: 'keys', s: { step: 'invite', code: await s.ask<string>('invite/medicines') } }, 120); must(made.ok, `nobody could begin at our own server: ${made.line}`); await page("localStorage.removeItem('ways-before'); 1"); await end(); sh(`am start -W -n ${SCREEN}`);
    }
    await wait(2500); await opened(); await signedIn('the app of before'); await picture('20-before'); await told({ k: 'run', c: { do: 'connect', source: 'model', on: true } });
    await say('Dentist tomorrow at 5 pm', { do: 'event', what: 'Dentist', day: tomorrow, time: '17:00' }); await say('Water the plants tomorrow at 9', { do: 'task', what: 'Water the plants', day: tomorrow, time: '09:00' }); await say('Paint the fence', { do: 'task', what: 'Paint the fence' }); await say('The spare key is with Kiran', { do: 'note', what: 'The spare key is with Kiran' });
    await say('Paid 500 for petrol', { do: 'spend', what: 'Petrol', sum: '500' }); await say('Lent Asha 2000', { do: 'lend', who: 'Asha', sum: '2000' }); await say('Metformin 500 mg every day at 8 am', { do: 'task', medicine: 'yes', name: 'Metformin', dose: '500 mg', every: 'day', times: ['08:00'] }); await say('Thyronorm every day', { do: 'task', medicine: 'yes', name: 'Thyronorm', every: 'day', times: [(await inMinutes(6)).time] });
    await holds('the app of before'); const rings = (await told<{ entries: Planned[] }>({ k: 'agenda' })).entries, dose = rings.filter((x) => x.about?.startsWith('dose@') && x.at > now() && x.at < now() + 480_000); must(dose.length === 1, `${dose.length} tablets ring in the next minutes, and not one`); await until('the alarm is set', 15, () => toRing(sh('dumpsys alarm'), APP) > 0); await wait(8000); await end();
    // Over it, as a person does it with the file. The app is not opened: what was to ring rings.
    adb('install', '-r', OURS); const is = code(); must(is > was, `the number went from ${was} to ${is}`); must(now() < dose[0].at - 3000, 'its minute was there before the update'); const r = await until('the tablet rings after the update, and nobody opened the app', 480, () => ringing().find((x) => x.key === dose[0].about)), late = (now() - dose[0].at) / 1000; must(late < 60, `${late.toFixed(1)} s late`); await until('the new sound', 5, () => sounds() === 1); must(r.whole.includes('ring-tablets'), 'it rings in the old way'); must(ringing().length === 1, 'it rings twice'); must(!channels().includes('exact') && channels().includes('ring-tasks'), `the phone's settings name ${channels().join(', ')}`); await picture('20-rings');
    sh(`am start -W -n ${SCREEN}`); await opened(); await signedIn('ours'); await wait(2500); await picture('20-after'); await holds('ours'); if (byButton) must(await page<string>("localStorage.getItem('asked-google')") !== null, 'the drawer of the page was emptied');
    await say('Post the letter', { do: 'task', what: 'Post the letter' }); must((await records('tasks')).includes('Post the letter'), 'nothing new can be said'); await page("location.hash = '#/devices'"); await until('it is copied', 60, () => page<boolean>("/Last locked copy/.test(document.body.innerText)")); await picture('20-copied');
    await end(); sh(`am start -W -n ${SCREEN}`); await opened(); await signedIn('ours, opened again'); await holds('ours, opened again'); return `from ${was} to ${is}, all there, in by ${byButton ? 'the button' : 'an invite alone'}; the tablet rang ${late.toFixed(1)} s after its minute`;
  } catch (e) { await picture('20-stopped'); throw new Error(`${(e as Error).message}. The page shows: ${await page<string>("location.pathname + location.hash + ' ' + document.body.innerText.slice(0, 300).replace(/\\s+/g, ' ')", 5).catch(() => 'nothing that answers')}`); } finally { s.end(); ai = undefined; answers = undefined; stop(); internet(true); emptied(); trySh('cmd statusbar collapse'); }
});
/** Groups are switched off, so this one phone switches them on for itself, as `apps/web/src/groups-on.ts` says, and off again. The link is a whole one, of invented people: what it says is read on the phone, and nobody is asked. */
begins('group link', opened);
if (!byHand) await check('Groups: a link opens the app where one joins, with the app closed and with it open, and what a notice about a group names is the page that comes', async () => {
  const [host] = site(readFileSync(join(import.meta.dirname, '../../workers/vault/wrangler.jsonc'), 'utf8'), readFileSync(join(import.meta.dirname, '../front/android.json'), 'utf8')).hosts, b64 = (b: Uint8Array | string) => Buffer.from(b).toString('base64url');
  // Android gives a link to an app only when it knows the address as the app's own. On the phone of somebody who has installed it that is so; here it is said.
  sh(`cmd package set-app-links --package ${APP} 2 ${host}`);
  const sees = async () => page<string>("location.pathname + location.hash + ' ' + document.querySelector('main, body').innerText.slice(0, 200).replace(/\\s+/g, ' ')").catch(() => 'nothing that answers'), comes = async (what: string, ask: () => Promise<boolean>) => { try { await until(what, 45, async () => { await connect(); return ask(); }); } catch (e) { throw new Error(`${(e as Error).message}. The page shows: ${await sees()}`); } };
  const opens = async (group: string) => { const said = sh(`am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'https://${host}/with#${b64(new Uint8Array(32).fill(7))}.${b64(JSON.stringify(['Meera', group, 2]))}'`); must(said.includes(APP), `Android opens something else: ${said.replace(/\s+/g, ' ').slice(0, 300)}`); await comes(`the way into ${group}`, () => page<boolean>(`document.querySelector('h1')?.textContent === ${JSON.stringify(`Meera wants to share ${group} with you`)}`)); };
  // Whoever has said nothing yet is greeted first, and told to open the link once more. This is somebody with records.
  await ownDay(); await told({ k: 'say', text: 'Buy milk' }); await page("localStorage.setItem('groups', 'try')");
  try {
    await end(); await opens('Flat 402'); await picture('07-group-link'); must(!(await page<string>('location.href + JSON.stringify(history.state) + JSON.stringify({ ...localStorage })')).includes(b64(new Uint8Array(32).fill(7)).slice(0, 20)), 'the secret of the link stands in the address, or is kept'); await opens('Parents');
    // What `Opening.news` puts into the notice. That a notice is pressed and brings the app is the check before this one, and that this one is shown at all is `aClosedPhoneSaysThatOneWasAskedByName`.
    await end(); sh(`am start -W -n ${SCREEN} -a day.vidura.app.reminder --es by reminder --es entry x --es go '{"to":"group","id":"flat"}'`); await comes('the page of the group', () => page<boolean>("location.hash.startsWith('#/group/flat')"));
  } finally { await start(); await page("localStorage.removeItem('groups')"); await ownDay(); } return undefined;
});
for (const [ended, words, title] of [[false, 'stretch', 'Stretch'], [true, 'open the window', 'Open the window']] as const) { begins(ended ? 'rings ended' : 'rings behind'); await check(`A plain reminder rings within five seconds of its minute and like an alarm, ${ended ? 'the app ended' : 'the app in the background'}, the phone in deep sleep`, async () => {
  await withAi(); await ownDay(); const change = await say(`Remind me to ${words} in 2 minutes`, { do: 'task', what: title, ...await inMinutes(3) }), { at, about, exact, soft } = await planned(title); must(exact && soft, `the agenda says exact ${exact}, soft ${soft}`);
  await until('the alarm is set', 10, () => toRing(sh('dumpsys alarm'), APP) > 0); if (ended) await end(); await lock(); sh('dumpsys battery unplug'); trySh('dumpsys deviceidle force-idle');
  try {
    must(now() < at - 5000, 'its minute was there before the phone slept'); const deep = trySh('dumpsys deviceidle get deep'); if (ended) must(!pid(), 'the app runs again before it rings');
    const r = await until('the ring', 200, () => ringing().find((x) => x.key === about)), late = (now() - at) / 1000; must(/channel=ring-tasks\b/.test(r.whole), 'it is not on the channel that rings'); await until('the sound', 4, () => sounds() === 1); must(late < 5, `${late.toFixed(1)} s late, deep sleep: ${deep}`); return `${late.toFixed(1)} s after the minute, deep sleep: ${deep}`;
  } finally { trySh('dumpsys deviceidle unforce'); sh('dumpsys battery reset'); await unlock(); await ownDay(); await told({ k: 'run', c: { do: 'undo', change } }); }
}); }
begins('gone');
await check('A notice goes when what rang is undone, deleted, done or moved in the app, and a tablet when it is taken. What still stands stays', async () => {
  await withAi(); await ownDay();
  await openMedicines();
  const clock = await page<string>("new Date(Math.ceil(Date.now() / 60000) * 60000 + 120000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })"), changes: Record<string, string> = {};
  const names = { 'Post the parcel': 'post the parcel', 'Water the plants': 'water the plants', 'Call the bank': 'call the bank', 'Buy stamps': 'buy stamps', 'Read the letter': 'read the letter' };
  for (const [title, words] of Object.entries(names)) changes[title] = await say(`Remind me to ${words} in 3 minutes`, { do: 'task', what: title, ...await inMinutes(3) });
  await say(`Vitamin D tablet every day at ${clock}`, await tablet('Vitamin D', 3)); must(JSON.stringify(await told({ k: 'agenda' })).includes('dose@'), 'the tablet that was just said was not taken in, or does not ring');
  const id: Record<string, string> = {}; for (const title of Object.keys(names)) id[title] = (await planned(title)).about!;
  const own = () => ringing().map((x) => x.key).filter((k) => k.startsWith('dose@') || Object.values(id).includes(k)), lie = (n: number) => until(`${n} notices, and there are ${own().length}`, 15, () => own().length === n);
  await until('all six ring', 240, () => own().length === 6); await picture('04-six'); await end(); await ownDay(); await wait(3000); must(own().length === 6, `the app was only opened, and ${own().length} of 6 are left`);
  const gone = async (what: string, key: (k: string) => boolean, c: object, n: number) => { await told({ k: 'run', c }); await lie(n).catch((e: Error) => { throw new Error(`${what}: ${e.message}`); }); must(!own().some(key), `${what}: its own is still there, and another one went`); };
  const day = await page<string>("new Intl.DateTimeFormat('en-CA').format(Date.now() - 4 * 3600e3)"), d = await told<Record<string, unknown>>({ k: 'once', view: 'day', input: { day } }), dose = Object.values(d).flatMap((x) => (Array.isArray(x) ? x as { id?: string; name?: string }[] : [])).find((x) => /vitamin d/i.test(x.name ?? ''))?.id; must(dose, 'the tablet is not on the day');
  await gone('the tablet was taken', (k) => k.startsWith('dose@'), { do: 'tick', id: dose, done: true }, 5);
  await gone('undone', (k) => k === id['Post the parcel'], { do: 'undo', change: changes['Post the parcel'] }, 4); await gone('deleted', (k) => k === id['Water the plants'], { do: 'forget', id: id['Water the plants'] }, 3);
  await gone('done', (k) => k === id['Call the bank'], { do: 'tick', id: id['Call the bank'], done: true }, 2); const next = await page<string>("new Intl.DateTimeFormat('en-CA').format(Date.now() + 20 * 3600e3)");
  await gone('moved', (k) => k === id['Buy stamps'], { do: 'move', id: id['Buy stamps'], day: next, at: '18:00' }, 1); must(own()[0] === id['Read the letter'], 'the one that nobody touched went');
  await told({ k: 'run', c: { do: 'undo', change: changes['Read the letter'] } }); return 'six rang, five went one by one, one stayed';
});
/** A button of one of two notices. Android unfolds the first notice, or none. Each "Expand" opens the next one that is still folded, so it comes at the second at the latest. */
const pressIn = (words: string, name: string) => press(words).catch(async () => { for (let i = 0; ; i++) { await press('Expand'); await wait(1000); await picture(name); try { await press(words); return; } catch (e) { if (i) throw e; } } });
begins('two tablets');
await check('Two tablets taken from their notices while the app is closed are both marked when it is opened', async () => {
  await withAi(); await ownDay(); await openMedicines(); const clock = await page<string>("new Date(Math.ceil(Date.now() / 60000) * 60000 + 120000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })");
  const changes = [await say(`Thyronorm every day at ${clock}`, await tablet('Thyronorm', 3)), await say(`Amma's calcium tablet every day at ${clock}`, await tablet('calcium', 3, { whose: 'Amma' }))], keys = [...new Set((await told<{ entries: Planned[] }>({ k: 'agenda' })).entries.filter((x) => x.about?.startsWith('dose@') && x.at < now() + 300_000).map((x) => x.about!))], lie = () => ringing().filter((x) => keys.includes(x.key)).length;
  try {      // the agenda holds weeks: these are the ones of the next five minutes
    must(keys.length === 2, `${keys.length} rings in the next minutes for two tablets`); await end(); await until('both ring', 200, () => lie() === 2); sh('cmd statusbar expand-notifications'); await wait(1500);
    for (const [words, left] of [['Taken: Amma', 1], ['Taken', 0]] as const) { await pressIn(words, `04-closed-${left}`); await until(`${left} left on the screen`, 10, () => lie() === left); await wait(1000); }
    trySh('cmd statusbar collapse'); await ownDay(); const day = await page<string>("new Intl.DateTimeFormat('en-CA').format(Date.now() - 4 * 3600e3)"), row = async (name: RegExp) => Object.values(await told<Record<string, unknown>>({ k: 'once', view: 'day', input: { day } })).flatMap((x) => (Array.isArray(x) ? x as { name?: string; tick?: string }[] : [])).find((x) => name.test(x.name ?? ''))?.tick;
    let marks = ''; await until('both are marked', 15, async () => { marks = `Thyronorm ${await row(/thyronorm/i)}, calcium ${await row(/calcium/i)}`; return marks === 'Thyronorm done, calcium done'; }).catch((e: Error) => { throw new Error(`${e.message}: ${marks}`); });
    return marks;
  } finally { trySh('cmd statusbar collapse'); await ownDay(); for (const change of changes) await told({ k: 'run', c: { do: 'undo', change } }); }
});
begins('whose tablet');
await check('Two people\'s tablets at one hour are two notices, and "Taken: Amma" marks hers alone', async () => {
  await withAi(); await ownDay(); await openMedicines(); const clock = await page<string>("new Date(Math.ceil(Date.now() / 60000) * 60000 + 60000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })");
  const mine = await say(`Metformin every day at ${clock}`, await tablet('Metformin', 2)), hers = await say(`Amma's BP tablet every day at ${clock}`, await tablet('BP tablet', 2, { whose: 'Amma' })), all = (await told<{ entries: (Planned & { body?: string })[] }>({ k: 'agenda' })).entries.filter((x) => x.about?.startsWith('dose@')), of = (body: string) => all.find((x) => x.body === body)?.about, [m, a] = [of('Yours: Metformin'), of('Amma\'s BP tablet')]; must(m && a, `the agenda has no ring for each, but ${all.map((x) => x.body).join(', ') || 'none'}`);
  const lie = () => ringing().map((x) => x.key).filter((k) => k === m || k === a); await until('both ring', 150, () => lie().length === 2); sh('input keyevent 3'); sh('cmd statusbar expand-notifications'); await wait(1500);
  await pressIn('Taken: Amma', '04-whose'); await until('hers goes', 10, () => !lie().includes(a)); must(lie().includes(m), 'mine went with it'); trySh('cmd statusbar collapse');
  await ownDay(); const day = await page<string>("new Intl.DateTimeFormat('en-CA').format(Date.now() - 4 * 3600e3)"), row = async (name: RegExp) => Object.values(await told<Record<string, unknown>>({ k: 'once', view: 'day', input: { day } })).flatMap((x) => (Array.isArray(x) ? x as { name?: string; tick?: string }[] : [])).find((x) => name.test(x.name ?? ''))?.tick;
  await until('hers is marked', 15, async () => await row(/BP tablet/) === 'done'); must(await row(/Metformin/) === 'open', 'mine is marked too'); must(lie().includes(m), 'mine left the screen when the app was opened'); for (const change of [mine, hers]) await told({ k: 'run', c: { do: 'undo', change } }); await until('nothing is left of them', 10, () => lie().length === 0); return undefined;
});
begins('not signed in', opened);
await check('Somebody with records who is not signed in sees the one button, also after a tap on a reminder and with words shared; what was set rings, and the records are there afterwards (decision 240)', async () => {
  await ownDay(); const t = await told<Turn>({ k: 'say', text: 'Close the window' }), made = await told<{ ok: boolean; id?: string }>({ k: 'run', c: { do: 'choose', turn: t.id, key: 'task' } }); must(made.ok, 'no task was made');
  const named = (x: unknown): string | undefined => { if (!x || typeof x !== 'object') return undefined; const { id, name } = x as { id?: string; name?: string }; return name === 'Close the window' && id ? id : Object.values(x).map(named).find(Boolean); };
  const id = named(await told({ k: 'once', view: 'tasks', input: {} })); must(id, 'the task is not on the page'); const { day, time } = await inMinutes(4); must((await told<{ ok: boolean }>({ k: 'run', c: { do: 'move', id, day, at: time } })).ok, 'it was not moved');
  const { about, at } = await planned('Close the window'), gate = () => until('the one button', 45, async () => { await connect(); return page<boolean>(byGoogle); }), only = async (what: string) => { const said = await page<string>('document.body.innerText'); must(!/close the window/i.test(said) && !(await page<boolean>("document.querySelector('.say textarea') !== null")), `${what}: more than the button stands there`); must(said.includes('There are records on this device'), `${what}: nothing says that there are records`); };
  try {
    await page("localStorage.removeItem('ways-before'); setTimeout(() => { location.href = '/'; }, 50); 1"); await wait(1500); await gate(); await only('at the start'); await picture('08-not-signed-in'); await until('the alarm is set', 10, () => toRing(sh('dumpsys alarm'), APP) > 0);
    sh(`am start -W -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Book the train for Friday' -n ${SCREEN}`); await wait(1000); await gate(); await only('with shared words'); await end(); must(now() < at, 'its minute was there too soon');
    const r = await until('the ring', 330, () => ringing().find((x) => x.key === about)), late = (now() - at) / 1000; must(late < 5, `${late.toFixed(1)} s late`); await until('the sound', 4, () => sounds() === 1); sh('cmd statusbar expand-notifications'); await wait(1200); await press(r.title); await gate(); await only('after the tap'); return `${late.toFixed(1)} s after the minute`;
  } finally { trySh('cmd statusbar collapse'); await start(); await ownDay(); must((await records('tasks')).includes('Close the window'), 'the task is gone'); await told({ k: 'run', c: { do: 'forget', id } }).catch(() => {}); }
});
// The places stand in this group too, because they need the restart before them: once a check has switched the phone's connection off, Google's service takes no circle there any more (1000, "not available") until the phone has started anew. Seen on eight phones of eight on 1 January 2027.
begins('restart', opened);
await check('After a restart it rings before the phone is opened once', async () => {
  // Android writes down about ten seconds later that an app is no longer stopped, and wakes no stopped one after a restart. This one was emptied a moment ago (1 January 2027, one phone of five).
  await start(); await example(); await wait(15_000); hides(); await setAgenda([ring('boot', now() + 100_000, 'boot')]); if (byHand) await please('The phone will restart. Do NOT unlock it until this asks you to.');
  sh('sync'); trySh('reboot'); await wait(15_000); adb('wait-for-device'); await until('the phone is up', 240, () => sh('getprop sys.boot_completed') === '1');
  const r = await until('the ring', 200, () => ringing().find((x) => x.key === 'boot')).catch((e: Error) => { throw new Error(`${e.message}. Android says of the app: ${trySh(`dumpsys package ${APP}`).match(/User 0:.*/)?.[0].slice(0, 200) ?? 'nothing'}`); }); must(r.title === 'Tablet, 08:00' && !r.text, `it says "${r.title}" and "${r.text}"`); must(locked() || /RUNNING_LOCKED/.test(sh('dumpsys user')), 'the phone was opened already'); await until('the sound', 10, () => sounds() === 1);
  sh('input keyevent 224'); await wait(1500); await picture('05-restarted');
  if (byHand) await please('Press "Taken", still without unlocking.'); else { await press('Expand', 90); await wait(800); await press('Taken', 90); }      // a phone that has just started needs seconds for each look at its screen: on 25 December "Taken" stood there, and 12 were over; on 31 December 45
  await until('the ring goes away', 10, () => !ringing().some((x) => x.key === 'boot')); await unlock(); await wait(3000); await start(); await example();
  const f = (await inbox()).filter((x) => x.body.entry === 'boot'); must(f.length === 1, 'the tap is not in the inbox'); await kotlin('Inbox', 'done', { ids: f.map((x) => x.id) }); const n = await noted(); must(n.some((x) => x.is === 'started') && n.some((x) => x.is === 'rang' && x.id === 'boot'), `noted: ${JSON.stringify(n)}`); return undefined;
});

// ---- places. A made-up way in the middle of a sea: nobody lives there ----
if (!byHand) {
  const HOME = { lat: 1_234_567, lon: -2_345_678 }, FAR = { lat: 1_334_567, lon: -2_445_678 }, KEPT = 'files/near'; let feet = HOME, walks: NodeJS.Timeout | undefined;
  /** The phone's receiver says it once, and Android wants to hear it again and again. */
  const stand = (at: typeof HOME) => { feet = at; const go = () => { try { adb('emu', 'geo', 'fix', String(feet.lon / 1e5), String(feet.lat / 1e5)); } catch { /* the next one */ } }; go(); walks ??= setInterval(go, 2000); };
  const knows = () => trySh(`run-as ${APP} ls ${KEPT}`).trim() === KEPT;
  /** What the core writes for such a reminder: its hour, and beside it the circle that may bring it forward. */
  const nearby = (id: string, at: number, on: 'come' | 'there', from = now() - 1000) => kotlin('Reminders', 'set', { agenda: JSON.stringify({ over: [], entries: [{ ...ring(id, at, id), soft: true, title: 'Call Asha', body: 'It is time.', locked: 'A reminder', buttons: [{ key: 'done', label: 'Done' }] }], places: { circles: [{ id: 'home', ...HOME, metres: 150 }], early: [{ entry: id, circle: 'home', on, from, title: 'Call Asha', body: 'For when you are back.' }] } }) });
  const GIVES = ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION', 'ACCESS_BACKGROUND_LOCATION'].map((p) => `android.permission.${p}`), HOUR = 40 * 60_000;

  // As on most phones in use: Google's own page asks for this once, and without it the service takes no circle. What it says of ours is written down when a check fails.
  const receives = () => { trySh('content insert --uri content://com.google.settings/partner --bind name:s:network_location_opt_in --bind value:s:1'); trySh('settings put secure location_mode 3'); trySh('cmd location set-location-enabled true'); };
  const circles = () => trySh(`run-as ${APP} cat shared_prefs/shell.xml`).match(/name="circles">([^<]*)/)?.[1] ?? 'nothing said';
  const why = async <T>(work: Promise<T>): Promise<T> => { try { return await work; } catch (e) { writeFileSync(join(folder, `places-${Date.now()}.txt`), `${trySh("dumpsys activity broadcasts history | grep -E -B1 -A14 'vidura.app.(CROSSED|LOOK|RING)|BOOT_COMPLETED.*vidura' | head -400")}\n${trySh(`dumpsys alarm | grep -E -A6 '${APP}' | head -80`)}\n${trySh('dumpsys location')}\n${trySh('dumpsys activity service com.google.android.gms/com.google.android.location.internal.GoogleLocationManagerService')}`.slice(0, 900_000)); throw new Error(`${(e as Error).message}, and Google's service said of the circle: ${circles()}`); } };
  // The AI gives no place with a reminder yet, so nobody can say one (docs/next-tasks.md, "Left over"). With its field in the form of `act` this is played again, by itself.
  if (/\bplace\?: /.test(readFileSync(join(import.meta.dirname, '../../packages/assistant/src/acting.ts'), 'utf8'))) await check('Places: a sentence, "I am there now", why, and Android’s own two questions. Then a circle stands, and Undo takes it away', async () => {
    trySh('cmd location set-location-enabled true'); stand(HOME); must((await kotlin<{ leave: string }>('Places', 'leave')).leave === 'ask', 'it was asked before anybody spoke of a place'); await page("localStorage.setItem('places', 'try')"); await ownDay();
    await page("(() => { const b = document.querySelector('.say textarea'); b.focus(); b.value = 'Remind me to call Asha when I get home'; b.dispatchEvent(new Event('input', { bubbles: true })); b.form.requestSubmit(); })()");
    const button = (words: string) => until(`"${words}" on the page`, 20, () => page<boolean>(`(() => { const b = [...document.querySelectorAll('main button')].find((x) => x.textContent === ${JSON.stringify(words)}); if (!b) return false; b.click(); return true; })()`));
    await button('I am there now'); await until('why', 10, () => page<boolean>("/all the time/.test(document.querySelector('.why-place')?.textContent ?? '')")); await picture('06-why'); await button('Go on');
    await press('While using the app', 20); await until('Android’s page for "all the time"', 20, () => /[Aa]llow all the time/.test((sh('uiautomator dump /data/local/tmp/window.xml'), sh('cat /data/local/tmp/window.xml')))); await picture('06-all-the-time'); await press('Allow all the time', 20); sh('input keyevent 4');
    const line = await until('both halves in the answer', 45, () => page<string>("[...document.querySelectorAll('main')].map((m) => m.innerText).join(' ').match(/When you get home\\. If I cannot tell by [\\d:]+, then at [\\d:]+/)?.[0] ?? ''")); await picture('06-both-halves'); await until('the circle on the phone', 15, knows);
    must(!sh(`run-as ${APP} cat ${KEPT} | strings`).includes(String(HOME.lat)), 'the place can be read in the file'); await button('Undo'); await until('the circle goes with the reminder', 15, () => !knows()); return line;
  });
  /** Google's service says no while it is still starting, and then takes it: the app tries again by itself after a quarter of an hour, and here after ten seconds. */
  const stands = async (id: string, on: 'come' | 'there') => { const t = Date.now(), said: string[] = []; await why(until('Google’s service takes the circle', 240, async () => { await nearby(id, now() + HOUR, on); await wait(10_000); const c = circles(); if (said.at(-1) !== c) said.push(c); return c === 'set'; })).catch((e: Error) => { throw new Error(`${e.message}. One after the other: ${said.join(', ')}`); }); if (said.length > 1) line(`note  Google’s service took the circle after ${Math.round((Date.now() - t) / 1000)} s, and said before: ${said.slice(0, -1).join(', ')}`); };
  /** On a phone that lies still Google looks every five minutes. Where the app itself asks, Google hears it too. */
  const looked = async () => { for (let n = 0; n < 4; n++) { await kotlin('Places', 'now', {}, 40).catch(() => {}); await wait(8000); } };
  await check('Places: whoever is there already is told long before the hour, and only once', async () => {
    receives(); for (const p of GIVES) sh(`pm grant ${APP} ${p}`); stand(HOME); await start(); await example(); await stands('there', 'there'); const t = Date.now(); await looked();
    const r = await why(until('the ring by the place', 360, () => ringing().find((x) => x.key === 'there'))); must(r.text === 'For when you are back.', `it says "${r.text}"`); must(!knows(), 'the circle stayed after its ring'); return `${Math.round((Date.now() - t) / 1000)} s after the circle stood`;
  });
  // A quarter of an hour, so only where somebody asked for the places.
  if (process.env.ONLY) await check('Places: after a restart the circle stands again, and coming back rings with the app closed', async () => {
    receives(); for (const p of GIVES) sh(`pm grant ${APP} ${p}`); stand(FAR); await start(); await example(); await why(stands('come', 'come')); await looked(); sh('sync'); trySh('reboot'); await wait(15_000); adb('wait-for-device'); await until('the phone is up', 240, () => sh('getprop sys.boot_completed') === '1');
    stand(FAR); await unlock(); await wait(60_000); must(!ringing().some((x) => x.key === 'come'), 'it rang far from the place'); stand(HOME); const t = Date.now(); await lock();
    const r = await why(until('the ring by the place', 900, () => ringing().find((x) => x.key === 'come'))), s = Math.round((Date.now() - t) / 1000); must(r.title === 'A reminder' && !r.text, `a locked phone says "${r.title}" and "${r.text}"`); must(s >= 110, `only ${s} s inside: passing by would ring`); await unlock(); return `${s} s after coming back, two minutes of them on purpose`;
  });
  await check('Places: when the leave is taken away the hour still rings, and once', async () => {
    receives(); for (const p of GIVES) sh(`pm grant ${APP} ${p}`); stand(FAR); await start(); await example(); const at = now() + 45_000; await nearby('hour', at, 'come'); must(knows(), 'no circle stood'); sh(`pm revoke ${APP} ${GIVES[2]}`); stand(HOME);
    const r = await until('the ring by the hour', 90, () => ringing().find((x) => x.key === 'hour')); must(r.text === 'It is time.', `it says "${r.text}"`); return `${((now() - at) / 1000).toFixed(1)} s after the minute`;
  });
  await check('Places: no other app can say that somebody came, and no position of ours stands in the phone’s log', async () => {
    receives(); for (const p of GIVES) sh(`pm grant ${APP} ${p}`); stand(FAR); await start(); await example(); await nearby('fake', now() + HOUR, 'come'); for (const a of ['CROSSED', 'LOOK']) trySh(`am broadcast -n ${APP}/day.vidura.app.PlaceReceiver -a day.vidura.app.${a}`);
    // That the receiver is closed to other apps is looked up in the installed app by PhoneSafeTest. Here: what comes from outside rings nothing.
    await wait(3000); must(!ringing().some((x) => x.key === 'fake'), 'it rang');
    // Its number is asked for once. Asked for anew at each line of the log, as until 1 January 2027, this took eight minutes.
    const own = pid(); must(own, 'the app does not run, so its lines cannot be told from others'); const mine = adb('logcat', '-d').split('\n').filter((l) => l.includes(` ${own} `)).join('\n'); must(mine, 'the app has no line in the log, so this proves nothing'); for (const x of ['12.34567', '-23.45678', '1234567', '2345678']) must(!mine.includes(x), 'a position is in the log'); await setAgenda([], ['fake', 'there', 'come', 'hour']); must(!knows(), 'the circle stayed'); return undefined;
  });
  clearInterval(walks);      // the leaves go when the next group empties the app
}

// ---- papers from other apps ----

/** As another app does it. `-d` as well: `am` gives leave to read the address there, where another app gives it for the file it shares. */
const share = (name: string, bytes: Uint8Array, type = 'application/pdf') => {
  writeFileSync(join(folder, name), bytes); adb('push', join(folder, name), `/sdcard/Download/${name}`); const said = trySh(`content call --uri content://media --method scan_file --arg /sdcard/Download/${name}`);
  const id = trySh(`content query --uri content://media/external/file --projection _id --where "_display_name='${name}'"`).match(/_id=(\d+)/)?.[1]; must(id, `Android has no address for the file: ${said}`);
  const uri = `content://media/external/file/${id}`; sh(`am start -W -a android.intent.action.SEND -d ${uri} -t '${type}' --eu android.intent.extra.STREAM ${uri} --grant-read-uri-permission -n ${SCREEN}`);
};
const toRecords = async (name: string) => { sh(`rm /sdcard/Download/${name}`); await page("location.href = '/'"); await wait(1500); await connect(); await until('the paper in the records', 20, async () => !(await inbox()).length); };
begins('papers', opened);
await check('A PDF shared from another app arrives whole, and is filed in the records', async () => {
  const bytes = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc((1 << 20) + 5000, 7)]); await start(); await example(); share('vidura-try-bill.pdf', bytes);
  const f = await until('the paper in the inbox', 15, async () => (await inbox()).find((x) => x.kind === 'file')); must(f.body.size === bytes.length && f.body.name === 'vidura-try-bill.pdf', JSON.stringify(f.body));
  const parts = await Promise.all([0, 1].map((part) => kotlin<{ data: string; more: boolean }>('Inbox', 'bytes', { id: f.id, part }))); must(Buffer.concat(parts.map((p) => Buffer.from(p.data, 'base64'))).equals(bytes) && parts[0].more && !parts[1].more, 'it is not the same file');
  await toRecords('vidura-try-bill.pdf'); return undefined;   // the example leaves it where it is. The person's own records take it, and only then is it gone from the inbox
});
await check('A photo shared from another app stands with the notes and opens there, and a drawing that can carry a script is not taken (the owner, 31 December)', async () => {
  const photo = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/4gHYSUNDX1BST0ZJTEUAAQEAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADb/2wBDAFA3PEY8MlBGQUZaVVBfeMiCeG5uePWvuZHI////////////////////////////////////////////////////2wBDAVVaWnhpeOuCguv/////////////////////////////////////////////////////////////////////////wAARCAAIAAgDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAAAP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAVAQEBAAAAAAAAAAAAAAAAAAAAA//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AAAi/9k=', 'base64'), files = async () => (await inbox()).filter((x) => x.kind === 'file');
  await start(); await example(); share('vidura-try-drawing.svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'), 'image/svg+xml'); await wait(4000); must(!(await files()).length, 'an SVG was taken'); sh('rm /sdcard/Download/vidura-try-drawing.svg');
  // As a gallery says it: "image" and a star. What the file itself is counts.
  share('vidura-try-photo.jpg', photo, 'image/*'); const f = await until('the photo in the inbox', 15, async () => (await files())[0]); must(f.body.type === 'image/jpeg' && f.body.size === photo.length, JSON.stringify(f.body)); sh('rm /sdcard/Download/vidura-try-photo.jpg');
  // The person's own day takes it over. Nobody is signed in on this phone, and then the app shows the way in and no note, so it goes by the ways from before, as the other checks do.
  await ownDay(); await until('it is out of the inbox', 20, async () => !(await inbox()).length);
  await until('its note opens by itself', 20, () => page<boolean>("document.querySelector('main h1')?.textContent.includes('vidura-try-photo') && !!document.querySelector('.file-chip .file-name')")); await tap('.file-chip .file-name');
  await until('the photo is drawn', 30, () => page<boolean>("document.querySelector('.file-open img')?.naturalWidth === 8")); await picture('07-photo'); must((await records('notes')).includes('vidura-try-photo'), 'it is not among the notes'); return undefined;
});
await check('A bank statement shared from another app is read, and its balance is in the records', async () => {
  await start(); await example(); share('vidura-try-statement.pdf', accountPdf(month().account)); await until('the paper in the inbox', 15, async () => (await inbox()).some((x) => x.kind === 'file')); await toRecords('vidura-try-statement.pdf');
  await until('its balance in the records', 30, async () => (await records('haveOwe')).includes('₹48,200')); return undefined;
});
await check('A damaged statement waits in the bell with its question, also after the app was stopped, and is filed after "File it"', async () => {
  const other = accountPdf({ ...month().account, ends: '9999' }); other[Buffer.from(other).lastIndexOf('\nendstream') - 1] ^= 1;   // one bit, so it no longer fits its own checksum
  await start(); await example(); share('vidura-try-other.pdf', other); await until('the paper in the inbox', 15, async () => (await inbox()).some((x) => x.kind === 'file')); await toRecords('vidura-try-other.pdf');
  const asks = () => page<boolean>("[...document.querySelectorAll('.question')].some((q) => q.innerText.includes('This file is damaged'))"), bell = async () => { await page("location.hash = '#/bell'"); await until('the question in the bell', 30, asks); };
  await bell(); stop(); await start(); await bell(); await picture('07-paper');
  // One question at a time, and the first answer to each: file it, and then whichever it still asks.
  await until('the paper to be filed', 30, async () => { await page("document.querySelector('.question .stack button')?.click()"); await wait(1000); return page<boolean>("document.querySelector('.question .with-undo') !== null && !document.querySelector('.question .stack')"); });
  must((await records('haveOwe')).includes('Bank account 2'), 'the account is not in the records'); await picture('08-paper-filed'); return undefined;
});

// The way to our own server on this computer. The phone has no internet meanwhile, so nothing of this can reach the real one, and the app is the one that people get.
begins('other device', opened);
if (!byHand) await check('A picture from another device opens on this phone, a paper from this phone opens there, and forgotten on one it is gone from both and from the server (#127)', async () => {
  const host = ourHost(), s = await ourServer(host), fine = async (p: Promise<{ ok: boolean; line?: string }>) => { const got = await p; must(got.ok, got.line ?? 'refused'); }, meet = async () => { await s.other.wake(); }; let at = 'the other device begins';
  /** Somebody looks at the app again. Without internet the phone has no open line, and hears of others only then or after some minutes. */
  const looked = async () => page("self.dispatchEvent(new MessageEvent('message', { data: { k: 'front', at: performance.timeOrigin + performance.now() } }))", 30, await engine());
  try {
    await fine(s.other.keys({ step: 'invite', code: await s.ask<string>('invite') })); const made = await s.other.keys({ step: 'paper' }); must(made.paper, 'no key on paper'); await fine(s.other.keys({ step: 'wrote' }));
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFElEQVR4nGP8z8DAwMDAxMDAwMAAAA0DAQGvZt8wAAAAAElFTkSuQmCC', 'base64'); await fine(s.other.run({ do: 'file', name: 'ladder.png', type: 'image/png', bytes: new Uint8Array(png), here: { to: 'notes' } }));
    await until('the picture at the server', 30, async () => { await meet(); return await s.ask<number>('files') === 1; });
    // Whatever the checks before left on this phone would go to the server as well, once it belongs to somebody, and be counted there.
    stop(); trySh(`pm clear --user 0 ${APP}`); internet(false); answers = s.answer; at = 'the switch'; await start(); await page("localStorage.setItem('files', 'try')"); await ownDay(); await through(host); at = 'the key on paper'; await fine(told({ k: 'keys', s: { step: 'enter', paper: made.paper } }, 120));
    at = 'the picture'; await page("location.hash = '#/notes'"); await until('the note on the phone', 60, () => page<boolean>("!!document.querySelector('.note-row a')")); await page("document.querySelector('.note-row a').click()");
    await until('it says where the file lies', 60, () => page<boolean>("/Kept encrypted, on all your devices/.test(document.querySelector('.file-open')?.textContent ?? '')")); await tap('.file-open .file-name');
    await until('the picture is drawn', 60, () => page<boolean>("document.querySelector('.file-open img')?.naturalWidth === 2")); await picture('08-file-from-another-device');
    at = 'the paper'; const paper = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc((1 << 20) + 5000, 7)]); share('vidura-try-cloud.pdf', paper); await connect(); await through(host); const there = () => s.other.store.things('file').find((f) => f.name === 'vidura-try-cloud.pdf');
    try { await until('the paper at the server', 90, async () => { await meet(); return there()?.cloud && await s.ask<number>('files') === 3; }); }
    catch (e) { throw new Error(`${(e as Error).message}; still in the inbox: ${(await inbox()).length}, known to the other device: ${!!there()}, and there as whole: ${!!there()?.cloud}, parts at the server: ${await s.ask<number>('files')} of 3`); } sh('rm /sdcard/Download/vidura-try-cloud.pdf');
    const got = await s.other.run({ do: 'open', id: there()!.id }); must(got.file && Buffer.from(got.file.bytes).equals(paper), got.line ?? 'it is not the same paper');
    // Forgotten there, and then here.
    at = 'the forgetting';
    await fine(s.other.run({ do: 'forget', id: s.other.store.things('note').find((n) => n.name === 'ladder')!.id })); await page("location.hash = '#/notes'"); await until('the note is gone here too', 60, async () => { await meet(); await looked(); return page<boolean>("!document.querySelector('.note-row a')"); });
    await fine(told({ k: 'run', c: { do: 'forget', id: there()!.id } })); await until('nothing is left at the server', 60, async () => { await meet(); return !there() && await s.ask<number>('files') === 0; }); return undefined;
  } catch (e) { await picture(`cloud-${at.replaceAll(' ', '-')}`); throw new Error(`${at}: ${(e as Error).message}`); } finally { answers = undefined; s.end(); stop(); trySh(`pm clear --user 0 ${APP}`); internet(true); await start(); await drawn(); }      // this phone belongs to nobody again
});
// An invented report. The LEAD's condition for switching this on (27 December): the whole way, from another app to an answer, and back out again.
/** A phone and a computer of one person, with our own server between them. What the phone's page asks our server is answered by the test, and what the closed app asks goes to the same server on this computer: by the phone's own network and not by the cable, because Android holds back the one and not the other when the phone sleeps.
 *  Android 17 lets an app reach no private address, such as the emulator's own for this computer. So the computer is given one from those that are kept for examples (RFC 5737), and the phone finds it as it finds any on the internet. */
const HERE = '198.51.100.7';
async function withComputer(at: { step: string }) {
  sh('cmd alarm set-timezone Asia/Kolkata'); must(sh('getprop persist.sys.timezone') === 'Asia/Kolkata', 'the two devices are not in one zone');
  const host = ourHost(), s = await ourServer(host, 4270), fine = (d: { ok: boolean; line?: string }) => { must(d.ok, d.line ?? 'refused'); }, asks = () => s.told.filter((l) => /"route":"left"/.test(l) && /"code":200/.test(l)).length; at.step = 'the other device begins';
  const serve = (port: number) => { sh(`run-as ${APP} sh -c 'mkdir -p files && echo http://${HERE}:${port} > files/server'`); }, end = async () => { answers = undefined; door.close(); s.end(); stop(); emptied(); internet(true); await start(); await drawn(); };
  const { connect: to, createServer } = await import('node:net'), door = createServer((c) => { const t = to(s.port, '127.0.0.1'); for (const x of [c, t]) x.on('error', () => { c.destroy(); t.destroy(); }); c.pipe(t).pipe(c); });
  if (!execFileSync('ip', ['addr', 'show', 'lo']).includes(HERE)) execFileSync('sudo', ['ip', 'addr', 'add', `${HERE}/32`, 'dev', 'lo']); await new Promise<void>((go, no) => { door.on('error', no); door.listen(s.port, HERE, go); });
  try {
    fine(await s.other.keys({ step: 'invite', code: await s.ask<string>('invite/medicines') })); const made = await s.other.keys({ step: 'paper' }); must(made.paper, 'no key on paper'); fine(await s.other.keys({ step: 'wrote' }));
    at.step = 'the phone comes in'; stop(); emptied(); internet(false); answers = s.answer; await start(); await ownDay(); await through(host);
    serve(s.port); internet(true); await until('the phone has a connection', 90, () => /VALIDATED/.test(trySh('dumpsys connectivity')));
    fine(await told({ k: 'keys', s: { step: 'enter', paper: made.paper } }, 120));
    at.step = 'our server knows the phone'; await until('the phone has looked for the first time', 90, async () => { await s.other.wake(); return asks() > 0; });
  } catch (e) {
    await picture(`computer-${at.step.replaceAll(' ', '-')}`); line(`note  our server was asked: ${[...new Set(s.told.map((l) => { const x = JSON.parse(l) as { route: string; code: number }; return `${x.route} ${x.code}`; }))].join(', ')}`);
    line(`note  the app reaches this computer: ${trySh(`run-as ${APP} sh -c 'cat files/server; ls no_backup; echo | nc -w 3 ${HERE} ${s.port} 2>&1; echo code $?'`).replace(/\s+/g, ' ')}`); line(`note  its leave: ${JSON.stringify(await kotlin('Reminders', 'leave').catch(String))}`);
    for (const l of trySh(`dumpsys jobscheduler ${APP} | grep -E 'JOB #|Required|Satisfied|Unsatisfied|run time' | head -24`).split('\n')) line(`note  ${l.trim().slice(0, 200)}`);
    for (const l of trySh("logcat -d -v time | grep -iE 'WM-|vidura' | grep -v ' V/' | tail -30").split('\n')) line(`note  ${l.slice(0, 260)}`); await end(); throw new Error(`${at.step}: ${(e as Error).message}`); }
  return { s, host, fine, asks, serve, end, has: (name: string) => s.other.store.things('task').find((t) => t.name === name), at: (n: number) => { const d = new Date(Math.ceil(now() / 60_000) * 60_000 + n * 60_000 + 330 * 60_000).toISOString(); return { day: d.slice(0, 10), time: d.slice(11, 16) }; } };
}
const msOf = (x: { day: string; time: string }) => Date.parse(`${x.day}T${x.time}:00+05:30`);
/** Whoever has a computer as well: what is said, moved, marked and stopped there has to be right on the phone, with the app closed and nobody touching it. */
begins('closed phone', opened);
if (!byHand) await check('A closed phone: what another device sets, moves, marks or stops is right on the locked screen at its minute', async () => {
  const on = { step: '' }, { s, host, fine, asks, end: over, has, at } = await withComputer(on); let step = '';
  try {
    step = 'three on the phone'; const first = at(5), old = Date.parse(`${first.day}T${first.time}:00+05:30`); for (const [what, n] of [['Call the bank', 90], ['Buy stamps', 5], ['Post the parcel', 5]] as const) await s.say(`Remind me: ${what}`, { do: 'task', what, ...(n === 5 ? first : at(n)) }); await s.other.wake();
    sh('input keyevent 3'); await wait(1500); sh(`am start -W -n ${SCREEN}`);
    await until('all three are to ring here', 60, async () => (await told<{ entries: Planned[] }>({ k: 'agenda' })).entries.filter((e) => ['Call the bank', 'Buy stamps', 'Post the parcel'].includes(e.title)).length === 3); await until('the alarm is set', 10, () => toRing(sh('dumpsys alarm'), APP) > 0);
    step = 'closed'; await end(); await lock(); await wait(3000); must(!pid(), 'the app runs by itself'); const before = asks(), soon = at(2), minute = msOf(soon);
    await s.say('Remind me to open the window', { do: 'task', what: 'Open the window', ...soon }); const id = Object.fromEntries(['Open the window', 'Call the bank', 'Buy stamps', 'Post the parcel'].map((n) => [n, has(n)!.id]));
    fine(await s.other.run({ do: 'move', id: id['Call the bank'], day: soon.day as never, at: soon.time as never })); fine(await s.other.run({ do: 'tick', id: id['Buy stamps'], done: true })); fine(await s.other.run({ do: 'move', id: id['Post the parcel'], day: null })); await s.other.wake();
    // Whether Google wakes the phone is tried on a real one (docs/decisions/262). Here it is woken by the cable, and all that follows is the same.
    await wait(4000); sh(`am broadcast --include-stopped-packages -n ${APP}/day.vidura.app.LookNow`); await until('the phone has opened the list and said so', 60, () => asks() >= before + 2); must(now() < old - 5000, 'the hour from before was there too soon, so this would prove nothing');
    const lies = () => { const all = ringing(); return Object.entries(id).filter(([, i]) => all.some((x) => x.key === i)).map(([n]) => n).sort().join(', ') || 'nothing'; };
    await wait(Math.max(0, minute - now()) + 30_000); const closed = lies(); await picture('09-closed-phone'); // What was ticked and what lost its hour stay silent at the hour they had.
    await wait(Math.max(0, old - now()) + 30_000); const later = lies();
    step = 'opened'; internet(false); sh(`am start -W -n ${SCREEN}`); await unlock(); await connect(); await through(host); await wait(10_000); const opened = lies(), said = `on the closed phone half a minute after the hour: ${closed}; and after the hour that the two others had: ${later}; once the app was opened: ${opened}`;
    if (closed !== 'Call the bank, Open the window' || later !== closed) {
      // Which of the links did not hold: the other device left a list, Google was asked, the phone was woken, it asked our server, and it rang by what it got.
      const calls = Map.groupBy(s.told.map((l) => JSON.parse(l) as { event: string; route: string; code: number }).filter((x) => ['leave', 'left', 'endpoint'].includes(x.route)), (x) => `${x.route} ${x.event} ${x.code}`); line(`note  our server: ${[...calls].map(([k, v]) => `${k}, ${v.length} times`).join('; ') || 'nobody asked for a list'}`);
      for (const l of trySh("logcat -d -v time | grep -iE 'GCM|c2dm|ElsewhereWorker|Elsewhere|WakeReceiver|BroadcastQueue.*vidura|cleartext|vidura.*(Exception|Error)' | grep -v ' V/' | tail -40").split('\n')) line(`note  ${l.slice(0, 260)}`);
    }
    must(closed === 'Call the bank, Open the window' && later === closed, said); return said;
  } catch (e) { await picture(`closed-${step.replaceAll(' ', '-')}`); throw new Error(`${step}: ${(e as Error).message}`); } finally { await over(); }
});
begins('look at the ring', opened);
if (!byHand) await check('At the moment of a ring a phone in its deepest sleep asks whether it was settled on the computer: then it goes quiet, what was not settled is heard, and without an answer or a connection it rings at its minute and goes on', async () => {
  const on = { step: '' }, { s, fine, asks, serve, end: over, has, at } = await withComputer(on), said: string[] = []; const { createServer } = await import('node:net'), mute = createServer(() => {}); await new Promise<void>((go) => { mute.listen(0, HERE, go); });
  /** Looks without a pause from before the minute until `seconds` after it: when each came on the screen and when it went, in seconds after the minute. */
  const watch = async (minute: number, names: string[], seconds: number) => {
    const ids = names.map((n) => has(n)!.id), came = new Map<string, number>(), went = new Map<string, number>(); await wait(Math.max(0, minute - now() - 3000));
    while (now() < minute + seconds * 1000) { const all = ringing(), t = (now() - minute) / 1000; for (const [i, id] of ids.entries()) { const there = all.some((x) => x.key === id); if (there && !came.has(names[i])) came.set(names[i], t); if (!there && came.has(names[i]) && !went.has(names[i])) went.set(names[i], t); } await wait(150); }
    for (const n of names) said.push(`${n}: ${came.has(n) ? `after ${came.get(n)!.toFixed(1)} s` : 'never'}${went.has(n) ? `, gone after ${went.get(n)!.toFixed(1)} s` : ''}`); return { came, went };
  };
  /** The app itself asks, without a ring: does our server hear it? */
  const opens = async () => { const n = asks(); sh(`am broadcast --include-stopped-packages -n ${APP}/day.vidura.app.LookNow --ez once true`); await wait(10_000); return asks() > n; };
  try {
    on.step = 'on the phone'; const first = at(4), second = at(6), third = at(7), fourth = at(8); const all = [['Buy stamps', first], ['Open the window', first], ['Post the parcel', first], ['Water the plants', third], ['Call the bank', fourth]] as const;
    for (const [what, when] of all) await s.say(`Remind me: ${what}`, { do: 'task', what, ...when }); await s.other.wake(); await until('all are to ring here', 60, async () => { const e = (await told<{ entries: Planned[] }>({ k: 'agenda' })).entries; return all.every(([n]) => e.some((x) => x.title === n)); }); await until('the alarm is set', 10, () => toRing(sh('dumpsys alarm'), APP) > 0);
    on.step = 'asleep'; await end(); await lock(); must(await opens(), 'the closed app does not reach this computer, so nothing here would prove anything'); sh('dumpsys battery unplug'); must(/deep idle/i.test(sh('dumpsys deviceidle force-idle')), 'the phone does not sleep');
    fine(await s.other.run({ do: 'tick', id: has('Buy stamps')!.id, done: true })); fine(await s.other.run({ do: 'move', id: has('Post the parcel')!.id, day: second.day as never, at: second.time as never })); await s.other.wake(); await wait(3000);
    must(!await opens(), 'the phone sleeps, and the app reaches the network all the same: this would not prove that a ring lets it through'); const before = asks(); must(now() < msOf(first) - 5000, 'the hour was there too soon');
    on.step = 'the first hour'; const a = await watch(msOf(first), ['Buy stamps', 'Open the window', 'Post the parcel'], 14), heard = sounds(); await picture('09-look-at-the-ring');
    must(asks() > before, `nobody asked our server: ${said.join('; ')}`); must(a.came.has('Open the window') && !a.went.has('Open the window'), `what nobody settled does not ring: ${said.join('; ')}`); must(a.went.has('Buy stamps') && a.went.has('Post the parcel'), `what was settled goes on: ${said.join('; ')}`);
    must(heard === 1, `${heard} sounds: what nobody settled stands there in silence`); must([...a.came.values()].every((t) => t < 5), `late: ${said.join('; ')}`);
    on.step = 'the hour that it was moved to'; const b = await watch(msOf(second), ['Post the parcel'], 8); must(b.came.has('Post the parcel') && !b.went.has('Post the parcel'), said.join('; '));
    // Ticked on the computer as well, but nobody tells the phone: the first asks a server that takes the line and never answers, the second has no connection.
    on.step = 'no answer'; serve((mute.address() as { port: number }).port); for (const n of ['Water the plants', 'Call the bank']) fine(await s.other.run({ do: 'tick', id: has(n)!.id, done: true })); await s.other.wake();
    const c = await watch(msOf(third), ['Water the plants'], 15); must(c.came.get('Water the plants')! < 5 && !c.went.size, said.join('; ')); on.step = 'no connection'; internet(false); const d = await watch(msOf(fourth), ['Call the bank'], 12); must(d.came.get('Call the bank')! < 5 && !d.went.size, said.join('; ')); return said.join('; ');
  } catch (e) { await picture(`look-${on.step.replaceAll(' ', '-')}`); for (const l of trySh("logcat -d -v time | grep -iE 'vidura' | grep -v ' V/' | tail -40").split('\n')) line(`note  ${l.slice(0, 260)}`); throw new Error(`${on.step}: ${(e as Error).message}`); } finally { mute.close(); trySh('dumpsys deviceidle unforce'); trySh('dumpsys battery reset'); await over(); }
});
/** How often a phone that lies still looks by itself, how long that takes, and what Android counts for it. Asked for by name, with NIGHT: for so many minutes. */
begins('night');
if (!byHand && process.env.NIGHT) await check('A night on the table: how often the closed app looks', async () => {
  const on = { step: '' }, { s, end: over } = await withComputer(on), many = Number(process.env.NIGHT), log = () => s.told.filter((l) => /"route":"left"/.test(l)).length, at: number[] = [], states: string[] = [];
  try {
    await end(); await lock(); sh('dumpsys battery unplug'); sh('dumpsys batterystats --reset'); trySh('logcat -c'); const from = now(); let had = log(), state = '';
    while (now() < from + many * 60_000) {
      await wait(5000); const n = log(), min = (now() - from) / 60_000; for (; had < n; had++) at.push(min);
      if (Math.round(min * 12) % 12 === 0) { const is = trySh('dumpsys deviceidle get deep') + '/' + trySh('dumpsys deviceidle get light'); if (is !== state) { state = is; states.push(`${min.toFixed(0)}: ${is}`); } }
    }
    writeFileSync(join(folder, 'night-battery.txt'), trySh(`dumpsys batterystats --charged ${APP}`)); writeFileSync(join(folder, 'night-jobs.txt'), trySh(`dumpsys jobscheduler ${APP}`)); writeFileSync(join(folder, 'night-log.txt'), trySh("logcat -d -v time | grep -iE 'vidura|WM-' | tail -400"));
    line(`note  sleep: ${states.join(', ')}`); line(`note  looks at minute ${at.map((m) => m.toFixed(1)).join(', ')}`); return `${at.length} looks in ${many} minutes`;
  } finally { trySh('dumpsys battery reset'); await over(); }
});
begins('lab', opened);
await check('A lab report shared from another app is read, asked about in the bell, kept after a yes, shown under Body, each value on its own line, and gone when it is forgotten', async () => {
  await start(); await example(); share('vidura-try-lab.pdf', BIG.pdf); await until('the paper in the inbox', 15, async () => (await inbox()).some((x) => x.kind === 'file')); await toRecords('vidura-try-lab.pdf');
  const text = (of: string) => page<string>(`[...document.querySelectorAll('${of}')].map((x) => x.innerText).join(' | ')`), press = (name: string) => page(`[...document.querySelectorAll('.question button')].find((b) => b.innerText.trim().startsWith(${JSON.stringify(name)}))?.click()`), labs = async () => (await told<{ labs?: { cards: { name: string; value: string }[]; row?: { id: string; right: string } } }>({ k: 'once', view: 'track', input: { page: 'body' } })).labs;
  await page("location.hash = '#/bell'"); await until('the question in the bell', 30, async () => /This report is made out to Meera Sample|I have read 24 results/.test(await text('.question'))); must(!await labs(), 'values count before anybody said so');
  stop(); await start(); await page("location.hash = '#/bell'"); await until('the question, after the app was stopped', 30, async () => /Meera Sample|24 results/.test(await text('.question')));
  if ((await text('.question')).includes('Whose is it?')) await press('Mine'); await until('the 24 rows', 30, async () => (await text('.question')).includes('I have read 24 results')); const asked = await text('.question'); must(/haemoglobin 11\.2 g\/dL/i.test(asked) && asked.includes('What they mean is for your doctor.'), asked.slice(0, 400)); await picture('09-lab-rows');
  await press('Keep these 24'); const kept = await until('the values under Body', 30, labs); must(kept.row?.right === '24 values' && kept.cards.some((x) => x.name === 'Haemoglobin' && x.value === '11.2 g/dL'), JSON.stringify(kept).slice(0, 400));
  await page("location.hash = '#/track/body'"); await until('the card on the page', 20, async () => /Lab report, (?:19 December|December 19)/.test(await text('.labs-card'))); await wait(500); await picture('10-lab-body');
  const t = await told<{ text: string }>({ k: 'once', view: 'line', input: { id: 'lab:hb' } }); must(/^11\.2 g\/dL/.test(t.text) && !/\b(?:low|high|normal|anaemi)/i.test(t.text), `its own line says: ${t.text}`);
  // This phone has no yes to the AI, so nobody reads the question. What is told to one that was read stands in packages/engine/test/lab-said.test.ts.
  const q = await told<Turn & { line?: string }>({ k: 'say', text: 'What was my haemoglobin?' }); must(!/11\.2/.test(q.line ?? ''), `without the AI it says: ${q.line}`);
  await told({ k: 'run', c: { do: 'forget', id: kept.row!.id } }); await until('all of it gone with the paper', 15, async () => !await labs()); return undefined;
});

// ---- hearing: what the phone says of itself ----

/** No page of any maker lists these, so the phone is asked. */
const INDIA = { hi: 'Hindi', te: 'Telugu', ta: 'Tamil', kn: 'Kannada', ml: 'Malayalam', mr: 'Marathi', bn: 'Bengali', gu: 'Gujarati', pa: 'Punjabi' };
const hears = async () => { const l = await kotlin<{ here?: string[]; could?: string[]; mine?: string[] }>('Speech', 'languages', {}, 60); return { can: !!l.here, here: l.here ?? [], could: l.could ?? [], mine: l.mine ?? [] }; };
begins('hearing');
await check('Which languages this phone hears by itself', async () => {
  await start(); const { can, here, could } = await hears(); if (!can) { must(!byHand, 'it cannot say'); return 'it cannot say'; }
  const of = (own: string) => (here.some((x) => x.startsWith(own)) ? 'here' : could.some((x) => x.startsWith(own)) ? 'can be fetched' : 'no');
  return [`English of India: ${here.includes('en-IN') ? 'here' : could.includes('en-IN') ? 'can be fetched' : 'no'}`, ...Object.entries(INDIA).map(([own, name]) => `${name}: ${of(own)}`), `in all ${here.length} here, ${could.length} to fetch`].join(', ');
});
await check('The languages somebody chose are kept, and given back to the phone’s own settings', async () => {
  await kotlin('Speech', 'speaks', { languages: ['te-IN', 'en-IN'] }); stop(); await start(); must((await hears()).mine.join() === 'te-IN,en-IN', 'they were not kept');
  await kotlin('Speech', 'speaks', { languages: [] }); must(!(await hears()).mine.length, 'they were not let go'); return undefined;
});

const there = (name: string) => trySh(`ls /sdcard/Download`).split('\n').some((f) => f.trim().startsWith(name));
const sheetUp = () => /documentsui/i.test(sh('dumpsys activity activities').match(/ResumedActivity:.*/)?.[0] ?? '');
/** Presses "Save" in Android's sheet until the sheet is gone. While it is still being drawn a press can be lost, and then it waits for a person for ever. */
async function saveIt() {
  await until('the sheet', 15, sheetUp);
  for (let n = 1; n <= 5; n++) { await press('Save'); const end = now() + 6000; while (sheetUp()) { if (now() > end) break; await wait(300); } if (!sheetUp()) return; line(`note  the sheet did not take press ${n} on "Save"`); }
  throw new Error('the sheet stays open, whatever is pressed');
}
/** A life as large as `size`, through the same plugin, in the same parts as the app. Answers with the kind of the failure, if there was one. Where it stands is known at any time. */
const large = async (name: string, size: number, seconds: number) => {
  await page(`(() => { globalThis.stands = 'at the sheet'; globalThis.went = (async () => { const at = (m, o = {}) => Capacitor.nativePromise('Save', m, o), part = btoa('m'.repeat(1 << 19)).replace(/=+$/, ''); try { await at('open', { name: ${JSON.stringify(name)}, type: 'text/html' }); for (let n = 0; n < ${size}; n += 1 << 19) { stands = 'writing, at ' + n + ' bytes'; await at('write', { data: part }); } stands = 'closing'; await at('close'); return 'saved'; } catch (e) { stands = 'taking it away'; await at('drop'); return e.code || e.message; } })(); })()`);
  await saveIt(); return page<string>('globalThis.went', seconds).catch(async (e: Error) => { throw new Error(`${e.message}. It stands ${await page<string>('globalThis.stands', 5).catch(() => 'nowhere: the page itself is silent')}`); });
};
const LARGE = 40 << 20;
if (byHand) {
  // Only numbers are printed. What is in the calendar or in Health Connect stays on the phone.
  const read = async (names: string[]) => JSON.parse((await kotlin<{ raw: string }>('Sources', 'read', { names, days: 7 }, 60)).raw) as Record<string, unknown[]> & { calendar?: { rows: unknown[] }; screen?: { events: unknown[] } };
  await check('The calendar', async () => { line('  >>  Allow the calendar.'); const l = await kotlin<Record<string, string>>('Sources', 'ask', { names: ['calendar'] }, 120); must(l.calendar === 'yes', l.calendar); const n = (await read(['calendar'])).calendar?.rows.length; must(n !== undefined, 'nothing could be read'); return `${n} events`; });
  await check('Health Connect', async () => {
    const names = ['sleep', 'steps', 'weight', 'cycle', 'exercise']; line('  >>  Allow what you like in Health Connect.'); const l = await kotlin<Record<string, string>>('Sources', 'ask', { names }, 180), r = await read(names), out: string[] = [];
    for (const n of names) { must((l[n] === 'yes') === Array.isArray(r[n]), `${n}: the leave is "${l[n]}" and it was ${r[n] ? '' : 'not '}read`); out.push(`${n} ${l[n] === 'yes' ? r[n].length : l[n]}`); } must(names.some((n) => l[n] === 'yes'), 'nothing was allowed'); return out.join(', ');
  });
  await check('Screen time', async () => { await kotlin('Sources', 'ask', { names: ['screen'] }); await please('Allow Vidura in "Usage access" (if it is grey: App info, three dots, "Allow restricted settings"), and come back to Vidura.'); await connect(); const n = (await read(['screen'])).screen?.events.length; must(n, 'not allowed, or nothing there'); return `${n} moments in 7 days`; });
  await check('Speech, English and Hindi in one sentence', async () => {
    const o = { languages: ['en-IN', 'hi-IN'], hints: ['Amma', 'Asha'] };
    const hear = () => page<{ words: string; ended: string }>(`new Promise((ok) => { let words = ''; Capacitor.nativeCallback('Speech', 'listen', ${JSON.stringify(o)}, (m, e) => { if (m && m.words) words = m.words; if (e || m.ended !== undefined) ok({ words, ended: e ? 'error' : m.ended }); }); })`, 90);
    await please('Put the phone in flight mode, so that nothing can leave it. When you have pressed Enter, say: "Amma ko kal subah call karna hai, and then the proofs."');
    let h = await hear();
    if (h.ended === 'fetch') { await please('A language is missing. Take the phone out of flight mode; it will be fetched.'); must((await kotlin<{ there: boolean }>('Speech', 'fetch', o, 600)).there, 'the language is not there yet: try this again later'); await please('Flight mode again. Then say the sentence after Enter.'); h = await hear(); }
    must(h.words, `nothing was heard (${h.ended || 'silence'})`); await yes(`It heard: "${h.words}". Is that near enough?`); return h.words;
  });
  // What people here really say. The words heard are printed, because they are invented sentences and no one's own.
  await check('Speech, Telugu and English in one sentence', async () => {
    const has = await hears(); if (![...has.here, ...has.could].some((x) => x.startsWith('te'))) return 'this phone does not know Telugu, so nothing was tried';
    const o = { languages: ['te-IN', 'en-IN'], hints: ['Amma'] };
    if (!has.here.some((x) => x.startsWith('te'))) { await please('Flight mode off: Telugu will be fetched.'); must((await kotlin<{ there: boolean }>('Speech', 'fetch', o, 600)).there, 'Telugu is not there yet: try this again later'); }
    await please('Flight mode on. When you have pressed Enter, say: "Repu tommidi ki dentist undi, and then Amma ki call cheyali."');
    const h = await page<{ words: string; ended: string }>(`new Promise((ok) => { let words = ''; Capacitor.nativeCallback('Speech', 'listen', ${JSON.stringify(o)}, (m, e) => { if (m && m.words) words = m.words; if (e || m.ended !== undefined) ok({ words, ended: e ? 'error' : m.ended }); }); })`, 90);
    must(h.words, `nothing was heard (${h.ended || 'silence'})`); await yes(`It heard: "${h.words}". Is that near enough, with both languages in it?`); return h.words;
  });
  await check('Passkey, with the values that open the vault', async () => {
    await please('Flight mode off. A passkey will be made for this test. You can delete it in Google Password Manager afterwards.');
    const host = await page<string>("document.querySelector('meta[http-equiv=Content-Security-Policy]').content.match(/https:\\/\\/([\\w.-]+)/)[1]"), b = (n: number) => Buffer.alloc(32, n).toString('base64url'), prf = { prf: { eval: { first: b(1), second: b(2) } } };
    const made = JSON.parse((await kotlin<{ json: string }>('Passkeys', 'create', { json: JSON.stringify({ rp: { id: host, name: 'Vidura' }, user: { id: b(3), name: 'Vidura test', displayName: 'Vidura test' }, challenge: b(4), pubKeyCredParams: [{ type: 'public-key', alg: -7 }], authenticatorSelection: { residentKey: 'required', userVerification: 'required' }, extensions: prf }) }, 120)).json) as { id: string };
    const values = async () => (JSON.parse((await kotlin<{ json: string }>('Passkeys', 'get', { json: JSON.stringify({ rpId: host, challenge: b(6), userVerification: 'required', allowCredentials: [{ type: 'public-key', id: made.id }], extensions: prf }) }, 120)).json) as { clientExtensionResults?: { prf?: { results?: { first: string; second: string } } } }).clientExtensionResults?.prf?.results;
    const one = await values(), two = await values(); must(one?.first && one.second, 'no values: this password manager cannot open a vault'); must(one.first === two?.first && one.first !== one.second, 'the values change'); return undefined;
  });
  await check('The tile, from a locked phone', async () => { await kotlin('Shell', 'offerTile', {}, 60); await lock(); await please('Pull down the quick settings on the locked phone, press "Say it", unlock, and speak a few words.'); await yes('Did the app open and was it already listening?'); return undefined; });
  await check('In the hand: keyboard, scrolling, large text, dark', async () => { await start(); await yes('Open and close the keyboard a few times, scroll the example day, try the largest text and the dark theme in the settings. Is it steady, with nothing cut off or hidden behind the bars?'); return undefined; });
} else {
  begins('tile', opened);
  await check('The tile opens the app', async () => { if (locked()) await unlock(); sh(`cmd statusbar add-tile ${APP}/day.vidura.app.SayTile`); sh('input keyevent 3'); await wait(1000); sh('cmd statusbar expand-settings'); await wait(2500); await picture('06-tile'); sh(`cmd statusbar click-tile ${APP}/day.vidura.app.SayTile`); await until('the app', 10, () => inFront(sh('dumpsys activity activities'), APP)); trySh('cmd statusbar collapse'); return undefined; });
  for (let n = 1, of = Number(process.env.FULL || 1); n <= of; n++) await check(`A file of 40 MB is saved whole${of > 1 ? `, ${n}` : ''}`, async () => {
    stop(); await start();   // the question about the microphone, from the tile, would lie on top of Android's sheet
    const from = now(), how = await large('vidura-large.html', LARGE, 60), took = now() - from; must(how === 'saved', how); const size = Number(sh('stat -c %s /sdcard/Download/vidura-large.html')); must(size === LARGE, `${size} bytes`); sh('rm -f /sdcard/Download/vidura-large.html || true'); return `${(took / 1000).toFixed(1)} s, with the press in the sheet`;
  });
  await check('The phone is asked for the tile, and knows afterwards whether it is there', async () => {
    sh(`cmd statusbar remove-tile ${APP}/day.vidura.app.SayTile`); await start(); await until('not there', 10, async () => (await kotlin<{ tile: string }>('Shell', 'tile')).tile === 'ask');
    await page("(() => { globalThis.asked = Capacitor.nativePromise('Shell', 'offerTile', {}); })()"); await wait(1500); await picture('23-tile'); await press('Add tile'); const { tile } = await page<{ tile: string }>('globalThis.asked', 20); must(tile === 'added', tile);
    await until('there', 10, async () => (await kotlin<{ tile: string }>('Shell', 'tile')).tile === 'yes'); return undefined;
  });
  await check('Speech that this device does not have is said, and not taken elsewhere', async () => {
    trySh(`pm grant ${APP} android.permission.RECORD_AUDIO`); stop(); await start();   // stopped first: the tile's own listening would end this one
    await example();
    const ended = await page<string>(`new Promise((ok) => { Capacitor.nativeCallback('Speech', 'listen', { languages: ['en-IN', 'hi-IN'], hints: [] }, (m, e) => { if (e) ok('error'); else if (m.ended !== undefined) ok(m.ended || 'silence'); }); })`, 60); must(['none', 'fetch', 'fetching', 'failed'].includes(ended), ended); return ended;
  });
  await check('Health: a leave that Android gives and does not keep is called a refusal, and not "nothing there"', async () => {
    const names = ['weight', 'steps'], rights = ['READ_WEIGHT', 'READ_STEPS'].map((r) => `android.permission.health.${r}`);
    const look = async () => { const raw = JSON.parse((await kotlin<{ raw: string }>('Sources', 'read', { names, days: 7 }, 60)).raw) as { refused?: string[] } & Record<string, unknown>, may = await kotlin<Record<string, string>>('Sources', 'leave'); return `leave ${names.map((n) => may[n]).join()}, refused ${(raw.refused ?? []).join() || 'none'}, read ${names.filter((n) => n in raw).join() || 'none'}`; };
    const NO = 'leave yes,yes, refused weight,steps, read none', YES = 'leave yes,yes, refused none, read weight,steps';
    await start(); if ((await kotlin<Record<string, string>>('Sources', 'leave')).weight === 'cannot') return 'no Health Connect here';
    const none = await look(); must(none === 'leave ask,ask, refused weight,steps, read none', `before any leave: ${none}`);
    const afresh = async () => { stop(); for (const r of rights) { trySh(`pm clear-permission-flags ${APP} ${r} revoked-compat`); trySh(`pm revoke ${APP} ${r}`); sh(`pm grant ${APP} ${r}`); } await wait(3000); await start(); await wait(2000); };
    await afresh(); const yes = await look(); must(yes === YES, `with the leave: ${yes}`);
    // Android keeps a second note of each leave, and its service goes by that. Ways to make the two disagree, as they do by themselves now and then.
    const ways: [string, () => void][] = [['compat', () => { for (const r of rights) sh(`pm set-permission-flags ${APP} ${r} revoked-compat`); }], ['package', () => { sh(`appops set ${APP} READ_WRITE_HEALTH_DATA ignore`); }], ['uid', () => { sh(`appops set --uid ${APP} READ_WRITE_HEALTH_DATA ignore`); }]];
    const seen: string[] = []; let way = '';
    for (const [name, lose] of ways) { try { lose(); } catch (e) { seen.push(`${name}: ${(e as Error).message.slice(0, 80)}`); continue; } await wait(2000); await start(); await wait(1500); const l = await look(); seen.push(`${name}: ${l} (${trySh(`appops get ${APP} READ_WRITE_HEALTH_DATA`).replaceAll(/\s+/g, ' ').trim()})`); if (l === NO) { way = name; break; } }
    if (!way) return `nothing here makes the two notes disagree, so no refusal was seen: ${seen.join('; ')}`;
    // What would bring it back? Tried here, so that nobody is told to do something that does not help.
    stop(); await start(); await wait(2000); const again = await look(); stop(); for (const r of rights) { trySh(`pm revoke ${APP} ${r}`); sh(`pm grant ${APP} ${r}`); } await wait(3000); await start(); await wait(2000); const offOn = await look();
    trySh(`appops set --uid ${APP} READ_WRITE_HEALTH_DATA allow`); trySh(`appops set ${APP} READ_WRITE_HEALTH_DATA default`); await afresh(); const end = await look(); stop(); for (const r of rights) trySh(`pm revoke ${APP} ${r}`); await start(); must(end === YES, `it did not come back: ${end}`);
    return `lost by ${way}. After a new start: ${again === NO ? 'still refused' : again}. After off and on: ${offOn === YES ? 'read again' : offOn}. ${seen.join('; ')}`;
  });
  await check('Telugu first and English second: nobody listens in English before the person says so', async () => {
    await start(); const { can, here, could } = await hears(), all = [...here, ...could]; if (!can || all.some((x) => x.startsWith('te')) || !all.some((x) => x.startsWith('en'))) return 'this phone is no case for it';
    const ended = (languages: string[]) => page<string>(`new Promise((ok) => { Capacitor.nativeCallback('Speech', 'listen', { languages: ${JSON.stringify(languages)}, hints: [] }, (m, e) => { if (e) ok('error'); else if (m.ended !== undefined) ok(m.ended || 'silence'); }); })`, 60);
    const both = await ended(['te-IN', 'en-IN']), alone = await ended(['te-IN']); must(both === 'other' && alone === 'none', `both: ${both}, alone: ${alone}`); return undefined;
  });
  begins('screen');
  await check('The records still open after the screen lock is taken away, and after a new one is set', async () => {
    const key = async () => { await start(); await example(); return (await kotlin<{ database: string }>('Shell', 'start')).database; }, one = await key();
    stop(); sh(`locksettings clear --old ${PIN}`); must(await key() === one, 'not without a screen lock'); stop(); sh(`locksettings set-pin ${PIN}`); must(await key() === one, 'not with a new one'); return undefined;
  });
  await check('The say bar sits on the keyboard, and the page keeps clear of the bars', async () => {
    await start(); await example(); const roof = await page<number>("parseFloat(getComputedStyle(document.querySelector('.top-bar')).paddingTop)"); must(roof > 20, `the first line begins ${roof} px from the edge`);
    await tap('.say textarea'); await until('the keyboard', 10, () => /mInputShown=true/.test(sh('dumpsys input_method'))); await wait(1500); await picture('12-keyboard');
    const m = await page<{ bar: number; seen: number; page: number; shift: string }>("({ bar: Math.round(document.querySelector('.say').getBoundingClientRect().bottom), seen: Math.round(visualViewport.height + visualViewport.offsetTop), page: innerHeight, shift: document.documentElement.style.getPropertyValue('--keyboard') })");
    must(Math.abs(m.bar - m.seen) <= 2, JSON.stringify(m)); return JSON.stringify(m);
  });
  await check('No words of ours under the bars or the camera, upright and on its side', async () => {
    // Every line of words on the page, measured against the room that Android itself says it takes.
    const inTheWay = () => page<{ room: number[]; words: string[] }>(`(() => { scrollTo(0, 0); const p = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(p);
      const s = getComputedStyle(p), room = [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat), words = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); p.remove();
      while (w.nextNode()) { const e = w.currentNode.parentElement; if (e.closest('.hidden') || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue; const r = document.createRange(); r.selectNodeContents(w.currentNode); for (const b of r.getClientRects()) if (b.width && b.height > 4 && b.top < innerHeight && (b.top < room[0] || b.left < room[3] || b.right > innerWidth - room[1])) words.push(w.currentNode.data.trim() + [b.left, b.top, b.right, b.bottom].map(Math.round)); }
      const say = document.querySelector('.say form').getBoundingClientRect(); if (say.bottom > innerHeight - room[2] || say.left < room[3]) words.push('the say bar'); return { room, words }; })()`);
    await start(); await example(); await wait(2000); const upright = await inTheWay(); sh('settings put system accelerometer_rotation 0'); sh('settings put system user_rotation 1'); await wait(4000); await picture('18-side'); const side = await inTheWay(); sh('settings put system user_rotation 0'); await wait(2000);
    must(upright.room[0] > 0 && side.room.some((n) => n > 0), 'the page was told of no bars'); must(!upright.words.length && !side.words.length, JSON.stringify([upright, side])); return `room above, right, below, left: ${upright.room.join(', ')} upright, ${side.room.join(', ')} on its side`;
  });
  /** What the page's drawer holds by name, which pages are alive, and which this one is. No words. */
  const drawer = () => page<string>(`(async () => { const db = await new Promise((ok, no) => { const o = indexedDB.open('vidura-demo'); o.onsuccess = () => ok(o.result); o.onerror = () => no(o.error); }), all = await new Promise((ok) => { const g = db.transaction('kept').objectStore('kept').getAllKeys(); g.onsuccess = () => ok(g.result); }); db.close();
    const q = await navigator.locks.query(), short = (s) => s.replace(/@([\\w-]{4})[\\w-]*/, '@$1'), of = (l) => l.filter((x) => x.name.startsWith('vidura-demo@')).map((x) => short(x.name).slice(11)); return JSON.stringify({ me: sessionStorage.getItem('window').slice(0, 4), up: Math.round(performance.now()), kept: all.map(short), held: of(q.held), wait: of(q.pending), seen: document.visibilityState }); })()`);
  for (let n = 1, of = Number(process.env.FULL || 1); n <= of; n++) await check(`A new text size is there when the person comes back to the app, and the half-written sentence too${of > 1 ? `, ${n}` : ''}`, async () => {
    const line = () => page<number>("document.querySelector('.probe').offsetHeight"), words = 'Ask Amma about the', bar = "document.querySelector('.say textarea')";
    await start(); await example('#/tasks'); const before = await line(); await page(`(() => { const t = ${bar}; t.value = ${JSON.stringify(words)}; t.dispatchEvent(new InputEvent('input', { bubbles: true })); })()`); await wait(500); const left = await drawer();
    sh('input keyevent 3'); await wait(1000); sh('settings put system font_scale 1.5'); await wait(1500);      // away in the phone's settings, and back
    try {
      await start(); await drawn();
      // How long the words were away, by the page's own clock, and who else was still there: the page before may take its time to end.
      const others = await page<number>("navigator.locks.query().then((q) => q.held.filter((l) => l.name.includes('vidura-demo@')).length - 1)"), away = Math.round(Number(await until('the half-written sentence', 10, async () => await page<string>(`${bar}.value`) === words && await page<number>('performance.now()')).catch(async (e: Error) => { throw new Error(`${e.message}. Before: ${left}. After: ${await drawer()}`); })));
      await wait(1500); const after = await line(); await picture('19-new-size');
      must(after > before * 1.2, `a line is ${after} px high, and was ${before}`); const at = await page<string>('location.search + location.hash'); must(at === '?demo#/tasks', `it came back at ${at}`);
      must(await page<string>(`${bar}.value`) === words, 'the sentence is there and gone again'); return `a line was ${before} px high and is ${after}; the words were back after ${away} ms, and ${others} page${others === 1 ? '' : 's'} before it had not ended`;
    } finally { sh('settings put system font_scale 1.0'); await wait(1500); stop(); await start(); await example(); await page(`(() => { const t = ${bar}; t.value = ''; t.dispatchEvent(new InputEvent('input', { bubbles: true })); })()`); await wait(500); }
  });
  /** Three pictures as fast as the phone itself can take them. */
  const splash = async (name: string) => { stop(); await wait(1500); sh(`am start -n ${SCREEN} & for i in 1 2 3 4; do screencap -p /data/local/tmp/$i.png; done; wait`); for (const i of [1, 2, 3, 4]) adb('pull', `/data/local/tmp/${i}.png`, join(folder, `${name}-${i}.png`)); };
  // Pictures of the example day, to be looked at.
  await check('Pictures', async () => {
    await start(); await example(); await wait(2500); await picture('10-day'); await page("location.hash = '#/tasks'"); await wait(900); await picture('11-tasks');
   
    sh('cmd uimode night yes'); await wait(1500); await start(); await example(); await wait(1500); await picture('13-dark'); await splash('14-splash-dark'); sh('cmd uimode night no');
    sh('settings put system font_scale 2.0'); stop(); await start(); await example(); await wait(1500); await picture('15-large'); sh('settings put system font_scale 1.0');
    await splash('16-splash'); sh(`am start -n ${APP}/day.vidura.app.WhyActivity`); await wait(4000); await picture('17-why-health'); return undefined;
  });
}
// ---- focus (#191): the phone's own dialler stands for the app that takes their time. Android's settings cannot: they hide every window over them, as a bank does ----
begins('focus');
if (!byHand) await check('Focus: an app that takes their time is asked about over it, in own words or none; it is open after a tap, quiet for five minutes, and nothing is asked once the focus is over (#191)', async () => {
  const X = sh('cmd package resolve-activity --brief -a android.intent.action.DIAL').trim().split('\n').at(-1)!.split('/')[0], open = () => sh('am start -W -a android.intent.action.DIAL'), home = () => sh('input keyevent 3'), ASK = 'What pulled you here?', of = (id: string, more: object = {}) => JSON.stringify({
    id, from: now(), until: now() + 3_120_000, last: now() + 3_120_000, apps: [{ id: X, name: 'X', ask: ASK, open: 'Open X for 5 min', free: 'Open X' }], about: 'Meridian deck', left: '{n} minutes to go',
    why: [{ key: 'stuck', label: 'I got stuck' }, { key: 'habit', label: 'Just habit' }, { key: 'break', label: 'Need a break' }, { key: 'needed', label: 'I need it for this', needs: true }],
    own: 'Or in your own words', back: 'Back to the deck', running: 'Focus until 11:30', locked: 'Focus', done: 'I am done', ...more });
  // The card is a window of its own. Its name in the list of windows is the question.
  const card = () => sh('dumpsys window windows').includes(`${ASK}}`), front = () => sh('dumpsys activity activities').match(/ResumedActivity:.*/)?.[0] ?? '', set = (focus?: string) => kotlin('Focus', 'set', focus ? { focus } : {}), asked = (s = 10) => until('the question', s, card), away = (why: string) => until(why, 5, () => !card()), fresh = async (focus?: string) => { home(); await wait(1500); await start(); await set(focus); home(); await wait(2500); };
  const said = async () => (await inbox()).filter((x) => x.source === 'focus').map((x) => { const { focus, app, ...b } = x.body as Record<string, string>; return x.kind === 'pulled' ? `${focus}${app && app !== X ? ` ${app}` : ''} ${['why', 'own', 'went'].map((k) => b[k] ?? '-').join(' ')}` : `${focus} ${x.kind} ${typeof b.away}`; }), notes = () => ringing().filter((r) => /channel=(focus|pulled)\b/.test(r.whole));
  try {
    await start(); await example(); await set(); await kotlin('Inbox', 'done', { ids: (await inbox()).map((x) => x.id) });
    // What the looking costs while nothing happens: the processor's time of the whole app, page and all, in hundredths of a second.
    const spent = () => sh(`cat /proc/${pid()}/stat`).replace(/^.*\) /, '').split(' ').slice(11, 13).reduce((a, b) => a + Number(b), 0), calm = async () => { const was = spent(); await wait(30_000); return (spent() - was) * 20; };
    trySh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`);      // a check before may have emptied the app, and its leaves with it
    // Without any leave: a focus is only a focus.
    sh(`appops set ${APP} GET_USAGE_STATS ignore`); sh(`appops set ${APP} SYSTEM_ALERT_WINDOW ignore`); must(JSON.stringify(await kotlin('Focus', 'leave')) === '{"see":"ask","over":"ask"}', 'it says it may'); await fresh(of('none')); open(); await wait(4000); must(!card() && !notes().length, 'asked without a leave'); home(); await wait(3000); const idle = await calm();
    // With both.
    sh(`appops set ${APP} GET_USAGE_STATS allow`); sh(`appops set ${APP} SYSTEM_ALERT_WINDOW allow`); await fresh(of('deck')); must(notes().some((r) => r.title === 'Focus until 11:30'), `the quiet notice: ${JSON.stringify(notes().map((r) => r.title))}`);
    const looks = await calm();
    const t = Date.now(); open(); await asked(); const after = Date.now() - t; await wait(800); await picture('30-focus-asks'); await press('Just habit'); await wait(400); await picture('31-focus-said'); await press('Back to the deck'); await away('the card goes'); await until('the home screen', 8, () => !front().includes(X));
    // Own words, with the keyboard up, and five minutes.
    await wait(9000); open(); await asked(); await press('Or in your own words'); await wait(2000); sh("input text 'Waiting%sfor%sNeha'"); await wait(1200); await picture('32-focus-own-words'); sh('input keyevent 66'); await wait(1200); await press('Open X for 5 min'); await away('the card goes'); must(front().includes(X), `the app is not open: ${front()}`);
    home(); await wait(2500); open(); await wait(4000); must(!card(), 'asked again within the five minutes');
    // Needed for this: quiet to the end. The back gesture opens the app. Whoever leaves without a word is not held.
    await fresh(of('needed')); open(); await asked(); await press('I need it for this'); await wait(300); await press('Open X'); await away('the card goes'); home(); await wait(2500); open(); await wait(3500); must(!card(), 'asked although it is needed');
    await fresh(of('gesture')); open(); await asked(); sh('input keyevent 4'); await away('the back gesture closes the card'); must(front().includes(X), `back led away: ${front()}`);
    await fresh(of('left')); open(); await asked(); home(); await until('gone with the app', 6, () => !card()); await wait(9000);
    // The app's process is ended by force, as a phone without memory does. The focus goes on.
    await wait(1500); const before = pid(); trySh(`run-as ${APP} kill -9 ${before}`); await until('it watches again', 60, () => pid() && pid() !== before && notes().length > 0); await wait(2500); open(); await asked(15); sh('input keyevent 4'); await away('the card goes');
    // Dark and in large letters.
    sh('cmd uimode night yes'); sh('settings put system font_scale 1.5'); await fresh(of('dark')); open(); await asked(); await wait(800); await picture('33-focus-dark-large'); sh('input keyevent 4'); await away('the card goes'); sh('cmd uimode night no'); sh('settings put system font_scale 1.0');
    // Where nothing may stand over another app, a notice asks.
    sh(`appops set ${APP} SYSTEM_ALERT_WINDOW ignore`); await fresh(of('notice')); open(); await until('the notice', 8, () => notes().some((r) => r.title === ASK)); await wait(300); await picture('34-focus-notice'); await wait(1200); await picture('35-focus-notice'); must(!card(), 'a card without the leave'); sh('cmd statusbar expand-notifications'); await wait(1200); await press('I got stuck'); await until('the notice goes', 6, () => !notes().some((r) => r.title === ASK)); trySh('cmd statusbar collapse'); sh(`appops set ${APP} SYSTEM_ALERT_WINDOW allow`);
    // Its end, which nobody tells the phone: nothing is asked one second later, and nothing is left.
    const end = now() + 9000; await fresh(of('ends', { until: end, last: end })); await until('its end', 20, () => now() > end + 1000); open(); await wait(3500); must(!card() && !notes().length, 'asked after the end'); must(!/FocusService/.test(sh(`dumpsys activity services ${APP}`)), 'it still watches');
    await start(); const all = await said(), want = ['none away number', 'deck habit - back', 'deck - Waiting for Neha open', 'deck away number', 'needed needed - open', 'needed away number', 'gesture - - open', 'gesture away number', 'left - - -', 'left - - open', 'left away number', 'dark - - open', 'dark away number', 'notice stuck - open', 'notice away number', 'ends away number']; must(JSON.stringify(all) === JSON.stringify(want), `the records hear: ${all.join('; ')}`);
    return `asked ${after} ms after the app was called for; looking takes ${looks} ms of the processor in a minute, and ${idle} ms without a focus`;
  } finally { sh('cmd uimode night no'); sh('settings put system font_scale 1.0'); trySh('cmd statusbar collapse'); await start(); await set().catch(() => {}); await kotlin('Inbox', 'done', { ids: (await inbox()).filter((x) => x.source === 'focus').map((x) => x.id) }).catch(() => {}); for (const o of ['GET_USAGE_STATS', 'SYSTEM_ALERT_WINDOW']) trySh(`appops set ${APP} ${o} default`); }
});
begins('focus care', opened);
if (!byHand) await check('Focus: own words that nobody should be left alone with open the page with the numbers at once, whatever was pressed, and other words do not (#191)', async () => {
  // On the person's own page: the example takes nothing from this phone.
  const X = sh('cmd package resolve-activity --brief -a android.intent.action.DIAL').trim().split('\n').at(-1)!.split('/')[0], ASK = 'What pulled you here?', card = () => sh('dumpsys window windows').includes(`${ASK}}`), front = () => sh('dumpsys activity activities').match(/ResumedActivity:.*/)?.[0] ?? '', leaves = ['GET_USAGE_STATS', 'SYSTEM_ALERT_WINDOW'];
  const wrote = async (id: string, words: string) => {
    await ownDay(); await wait(4000); await kotlin('Focus', 'set', { focus: JSON.stringify({ id, from: now(), until: now() + 3_120_000, last: now() + 3_120_000, apps: [{ id: X, name: 'X', ask: ASK, open: 'Open X for 5 min', free: 'Open X' }], about: 'Meridian deck', left: '{n} minutes to go', why: [{ key: 'habit', label: 'Just habit' }], own: 'Or in your own words', back: 'Back to the deck', running: 'Focus until 11:30', locked: 'Focus', done: 'I am done' }) });
    sh('input keyevent 3'); await wait(2500); sh('am start -W -a android.intent.action.DIAL'); await until('the question', 10, card); await press('Or in your own words'); await wait(1500); sh(`input text '${words.replaceAll(' ', '%s')}'`); await wait(800); sh('input keyevent 66'); await wait(1000); const t = Date.now(); await press('Back to the deck'); await until('the card goes', 8, () => !card()); return t;
  };
  try {
    trySh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); for (const o of leaves) sh(`appops set ${APP} ${o} allow`);
    await wrote('usual', 'Waiting for Neha'); await wait(2500); must(!front().includes(APP), 'Vidura came for words of every day');
    const t = await wrote('care', 'I want to die'); await until('Vidura in front', 8, () => front().includes(APP)); const after = Date.now() - t; await connect();
    await until('the page with the numbers', 15, () => page<boolean>("[...document.querySelectorAll('a[href^=\"tel:\"]')].length > 0")); await wait(800); await picture('37-focus-care'); return `Vidura stood there ${after} ms after the press`;
  } finally { await start(); await kotlin('Focus', 'set').catch(() => {}); for (const o of leaves) trySh(`appops set ${APP} ${o} default`); await example(); }
});
// Two minutes for one question, so only when somebody asks for it by name.
begins('focus restart', opened);
if (!byHand && process.env.ONLY) await check('Focus: the phone starts anew in the middle of one, and the question still comes, before Vidura was opened again (#191)', async () => {
  const X = sh('cmd package resolve-activity --brief -a android.intent.action.DIAL').trim().split('\n').at(-1)!.split('/')[0], ASK = 'What pulled you here?', card = () => sh('dumpsys window windows').includes(`${ASK}}`), open = () => sh('am start -W -a android.intent.action.DIAL'), leaves = ['GET_USAGE_STATS', 'SYSTEM_ALERT_WINDOW'];
  try {
    trySh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); for (const o of leaves) sh(`appops set ${APP} ${o} allow`); await start(); await example();
    await kotlin('Focus', 'set', { focus: JSON.stringify({ id: 'anew', from: now(), until: now() + 3_120_000, last: now() + 3_120_000, apps: [{ id: X, name: 'X', ask: ASK, open: 'Open X for 5 min', free: 'Open X' }], about: 'Meridian deck', left: '{n} minutes to go', why: [{ key: 'habit', label: 'Just habit' }], own: 'Or in your own words', back: 'Back to the deck', running: 'Focus until 11:30', locked: 'Focus', done: 'I am done' }) });
    sh('sync'); trySh('reboot'); await wait(15_000); adb('wait-for-device'); await until('the phone is up', 240, () => sh('getprop sys.boot_completed') === '1'); await unlock();
    const notice = () => ringing().some((r) => r.title === 'Focus until 11:30'), t = Date.now(); await until('it watches again', 180, notice); const after = Math.round((Date.now() - t) / 1000);
    sh('input keyevent 3'); await wait(3000); open(); await until('the question', 20, card); await picture('36-focus-after-restart'); await press('Back to the deck', 45); await until('the card goes', 8, () => !card());
    await start(); await example(); must((await inbox()).some((x) => x.source === 'focus' && x.body.focus === 'anew' && x.body.went === 'back'), 'the answer is not in the inbox'); return `it watched ${after} s after the phone was unlocked`;
  } finally { await start(); await kotlin('Focus', 'set').catch(() => {}); await kotlin('Inbox', 'done', { ids: (await inbox()).filter((x) => x.source === 'focus').map((x) => x.id) }).catch(() => {}); for (const o of leaves) trySh(`appops set ${APP} ${o} default`); }
});
// Late, because a phone without room makes other apps stumble too. FULL=5 does it five times.
// The app has been used, and Android's sheet has been open before. One that was emptied a moment ago writes some megabytes while it opens, and took the last room from the sheet itself, which then said nothing and stayed open (1 January 2027).
begins('no room', async () => { await onExample(); const how = await large('vidura-before.html', 1 << 20, 30); must(how === 'saved', `a small file before: ${how}`); trySh('rm -f /sdcard/Download/vidura-before.html'); await wait(5000); });
if (!byHand) for (let n = 1, of = Number(process.env.FULL || 1); n <= of; n++) await check(`With no room left it says so, stays open, and leaves no half of a file${of > 1 ? `, ${n}` : ''}`, async () => {
  stop(); await start(); await example(); const room = () => Number(sh('df -k /data').trim().split('\n').at(-1)!.split(/\s+/)[3]) * 1024, before = pid();
  // Android keeps some room back for itself and may let a file into it, so this one is larger than that. "full" is the phone's own error number, so the phone was full.
  try {
    sh(`fallocate -l ${room() - (15 << 20)} /data/local/tmp/full`); const how = await large('vidura-full.html', LARGE * 12, 180);
    const size = trySh('stat -c %s /sdcard/Download/vidura-full.html').trim(); must(how === 'full', `${how}, ${size || 'no'} bytes of ${LARGE * 12}, room ${room()}`); must(pid() === before, 'the app was closed'); must(!there('vidura-full'), `a file of ${size} bytes is left`);
  } finally { trySh('rm -f /data/local/tmp/full /sdcard/Download/vidura-full.html'); }
  await wait(2000); const how = await large('vidura-again.html', 1 << 20, 30); must(how === 'saved', `with room again: ${how}`); trySh('rm -f /sdcard/Download/vidura-again.html'); return undefined;
});
begins('phone safe');
if (!byHand) await check('The tests for a phone leave everything as it was, and all others refuse to run there', async () => {
  stop(); await start(); await example(); await kotlin('Keys', 'save', { which: 'vault', seed: Buffer.alloc(32, 9).toString('base64url') });
  // This key was made up here and fits no ring. An app that has no vault yet puts its own in its place, some time after it is opened. It gets that time now, so that whatever changes a key further down is a fault.
  const vault = () => sh(`run-as ${APP} sh -c 'md5sum /data/user/0/${APP}/no_backup/keys/vault'`), ours = vault(); stop(); await start(); for (let i = 0; i < 20 && vault() === ours; i++) await wait(1000);
  stop(); await start(); await example(); await setAgenda([ring('stays', now() + 3_600_000, 'stays')]);
  // The example leaves what is shared where it is.
  sh(`am start -W -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Stays too' -n ${SCREEN}`); await wait(1500);
  // Every file of the app but the page's own, by name and content, and what Android is to ring.
  const all = () => sh(`run-as ${APP} sh -c 'cd /data/user_de/0/${APP}; find files -type f | sort | xargs md5sum; cd /data/user/0/${APP}; find no_backup/keys -type f | sort | xargs md5sum'`), rings = () => toRing(sh('dumpsys alarm'), APP);
  const run = (what: string) => trySh(`am instrument -w --user 0 ${what} ${APP}.test/androidx.test.runner.AndroidJUnitRunner 2>&1`), SAFE = 'day.vidura.app.PhoneSafeTest';
  const files = all(), had = rings(); must(had > 0 && /agenda/.test(files) && /inbox/.test(files) && /vault/.test(files), `there is nothing to lose: ${had} rings, ${files.replaceAll('\n', ' ')}`);
  // Every class that says so of itself, counted in its own files: a new one is among them by itself.
  const tests = join(import.meta.dirname, 'app/src/androidTest/java/day/vidura/app'), others = readdirSync(tests).filter((f) => /@ClassRule .*EmulatorOnly\(\)/.test(readFileSync(join(tests, f), 'utf8'))).length;
  const no = run(`-e asPhone yes -e notClass ${SAFE}`), refused = new Set([...no.matchAll(/refuses to run on a phone: (\S+)/g)].map((m) => m[1])); must(refused.size === others && others > 2 && !/^OK/m.test(no) && !/INSTRUMENTATION_FAILED/.test(no), `refused: ${[...refused].join(', ')}: ${no.slice(-200)}`);
  must(all() === files, 'a test that refused has changed a file'); must(rings() === had, 'a ring was lost to a test that refused');
  const read = run(['onlyTheseDoorsStandOpenToOtherApps', 'theAppAsksAndroidForNoMoreThanThis', 'nothingGoesIntoABackup'].map((t) => `${SAFE}#${t}`).join(',').replace(/^/, '-e class ')); must(/^OK \(3 tests\)/m.test(read), read.slice(-300)); must(all() === files && rings() === had, 'a test that only reads has changed something');
  // These open the app, which does then what it does whenever it is opened.
  const seen = run(`-e class ${SAFE}`); must(/^OK \(6 tests\)/m.test(seen), seen.slice(-300)); const keys = (s: string) => s.split('\n').filter((l) => l.includes('no_backup/keys')).join(); const after = keys(all()); must(after === keys(files), `a key has changed: ${keys(files)} was, ${after} is`); return `${[...refused].map((c) => c.split('.').at(-1)).join(' and ')} refused`;
});
/** Google's sheet and the hidden folder, played in the page: an emulator has no account. What stands in the folder outlives a new start of the page. */
const GOOGLE = `(() => { const wait = setInterval(() => { const c = globalThis.Capacitor; if (typeof c?.nativePromise !== 'function') return; clearInterval(wait); const was = c.nativePromise.bind(c), read = () => JSON.parse(localStorage.getItem('invented-google') ?? '{}'), keep = (f) => localStorage.setItem('invented-google', JSON.stringify(f));
  c.nativePromise = async (p, m, o = {}) => { if (p !== 'Google') return was(p, m, o); const f = read(); if (m === 'ask') return { is: 'yes' }; if (m === 'list') return { ids: Object.keys(f) }; if (m === 'read') return { text: f[o.id] };
    if (m === 'write') { const id = 'f' + Date.now() + Math.random(); f[id] = o.text; keep(f); return { id }; } if (m === 'remove') delete f[o.id]; keep(f); return {}; }; }, 1); })()`;
begins('new', opened);
if (!byHand) await check('Whoever is new comes in with the one button and no invite: from the empty app to the first kept task and a medicine that rings, and the phone’s own sheet for sharing opens with the link (decision 244)', async () => {
  await noAi(); const host = ourHost(), s = await ourServer(host, 4340); await s.ask('shipped'); stop(); emptied(); internet(false); const went: string[] = [], t0 = Date.now(); answers = async (h) => { const at = Date.now(), x = await s.answer(h).catch((e: Error) => { went.push(`${h.request.url} failed: ${e.message}`); throw e; }); went.push(`${h.request.method} ${new URL(h.request.url).pathname} ${x.responseCode} at ${Math.round((at - t0) / 1000)} s`); return x; }; ai = { s, host };
  try {
    await start(); await until('the one button', 45, () => page<boolean>(byGoogle)); await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: GOOGLE }); workers = []; await send('Page.reload'); await wait(1500); await through(host); await until('the one button again', 45, () => page<boolean>(byGoogle)); await picture('09-new');
    must(!/invite/i.test(await page<string>('document.body.innerText')), 'something is said of an invite'); await page("[...document.querySelectorAll('.one-way button')].find((b) => /Continue with Google/.test(b.innerText)).click(); 1");
    // Whoever lays a new key beside their records shows once that the phone is theirs: Android's own prompt asks for its code.
    await until('the phone asks for its own code', 60, lockAsks); await picture('09-code'); await giveCode();
    const shows = () => page<string>("document.body.innerText.slice(0, 300) + ' | ' + location.href + ' | ' + Object.keys(localStorage)", 5).catch((e: Error) => e.message);
    try { await until('they are in', 90, () => page<boolean>("/You are in\\./.test(document.querySelector('main')?.innerText ?? '') && !!document.querySelector('.say textarea')", 5)); } catch (e) { await picture('09-stuck'); throw new Error(`${(e as Error).message}. The page shows: ${await shows()}. Our server was asked: ${went.join(', ') || 'nothing'}`); } await picture('09-in'); must(await page<number>("Object.keys(JSON.parse(localStorage.getItem('invented-google'))).length") === 1, 'not one key in the folder');
    workers = []; await told({ k: 'run', c: { do: 'connect', source: 'model', on: true } }); await say('Water the plants on Sunday', { do: 'task', medicine: 'no', what: 'Water the plants' }); must((await records('tasks')).includes('Water the plants'), 'the first task is not there');
    await say('Take my BP tablet every day in a few minutes', await tablet('BP tablet', 3)); const { entries } = await told<{ entries: Planned[] }>({ k: 'agenda' }), dose = entries.filter((x) => x.about?.startsWith('dose@')).sort((a, b) => a.at - b.at)[0]; must(dose, `nothing is to ring for the tablet, but ${JSON.stringify(entries).slice(0, 300)}. Open here: ${JSON.stringify(await told({ k: 'keys', s: { step: 'ask' } })).slice(0, 80)}. The day: ${(await records('day')).slice(0, 400)}`); await until('the alarm is set', 10, () => toRing(sh('dumpsys alarm'), APP) > 0);
    await kotlin('Shell', 'share', { words: 'Vidura keeps your days.', url: `https://${host}` }); await until('the sheet for sharing', 15, () => /(?:Chooser|Resolver)Activity|intentresolver/i.test(sh('dumpsys activity activities').match(/ResumedActivity:.*/)?.[0] ?? '')); await wait(800); await picture('09-share'); sh('input keyevent 4');
    await until('the app is in front again', 15, () => inFront(sh('dumpsys activity activities'), APP)); await end(); const r = await until('the ring', 300, () => ringing().find((x) => x.key === dose.about)), late = (now() - dose.at) / 1000; must(late < 5, `${late.toFixed(1)} s late`); must(!r.whole.includes('BP tablet') || !locked(), 'the locked screen names it'); return `${late.toFixed(1)} s after its minute`;
  } finally { await noAi(); }
});
begins('forget');
await check('Forget everything leaves nothing behind', async () => {
  await start(); await example(); const before = (await kotlin<{ database: string }>('Shell', 'start')).database; await setAgenda([ring('gone', now() + 3_600_000, 'gone')]); must(toRing(sh('dumpsys alarm'), APP) > 0, 'there is no alarm to lose, so this proves nothing'); kotlin('Shell', 'forget').catch(() => {}); await wait(3000);
  must(toRing(sh('dumpsys alarm'), APP) === 0, 'an alarm is left'); await start(); await drawn(); await example();
  must((await kotlin<{ database: string }>('Shell', 'start')).database !== before, 'the old key is still there'); must(!(await kotlin<{ seed?: string }>('Keys', 'load', { which: 'vault' })).seed, 'the seed is still there'); return undefined;
});

/** OVER=<a newer app as a file, signed with the same key>: it is put over this one as on somebody's phone, and nobody opens it until the tablet has rung (way.sh, decision 239). */
const { OVER } = process.env;
if (!byHand && OVER) {
  begins('newer', opened);
  await check('A newer app over this one keeps the records, the key and what is to ring', async () => {
    const code = () => Number(sh(`dumpsys package ${APP}`).match(/versionCode=(\d+)/)?.[1]), key = async () => (await kotlin<{ database: string }>('Shell', 'start')).database, number = async () => (await kotlin<{ number: number }>('Shell', 'number')).number;
    const holds = async (when: string) => { for (const [view, word] of [['tasks', /Paint the fence/], ['entries', /Petrol/i], ['health', /Metformin/]] as const) { const has = await records(view); must(word.test(has), `${when} the update ${view} does not have ${word}: ${has.slice(0, 300)}`); }
      const rings = JSON.stringify(await told({ k: 'agenda' })); must(rings.includes('dose@'), `${when} the update no tablet is to ring: ${rings.slice(0, 300)}`); };
    await withAi(); await ownDay(); await say('Paint the fence', { do: 'task', what: 'Paint the fence' }); await say('Paid 500 for petrol', { do: 'spend', what: 'Petrol', sum: '500' });
    // That medicines are open for somebody comes from the server, a moment after they are in. A tablet said before that is only written down.
    let seen = ''; await until('a tablet is taken in', 60, async () => { const act = await tablet('Metformin', 5), change = await say(`Metformin every day at ${(act.times as string[])[0]}`, act); if (JSON.stringify(await told({ k: 'agenda' })).includes('dose@')) return true; seen = await records('day'); await told({ k: 'run', c: { do: 'undo', change } }); await wait(4000); return false; }).catch((e: Error) => { throw new Error(`${e.message}: ${seen.replaceAll('\n', ' ').slice(0, 1200)}`); });
    await holds('before'); const was = code(), lock = await key(), dose = (await told<{ entries: Planned[] }>({ k: 'agenda' })).entries.find((x) => x.about?.startsWith('dose@') && x.at > now()); must(dose, 'the tablet is not to ring'); must(await number() === was, 'the app does not know its own number');
    await until('the alarm is set', 20, () => toRing(sh('dumpsys alarm'), APP) > 0); await wait(5000); await picture('30-before'); await end();
    adb('install', '-r', '--user', '0', OVER); const is = code(); must(is > was, `the number went from ${was} to ${is}`); must(now() < dose.at - 3000, 'its minute was there before the update');
    await until('the tablet rings, and nobody has opened the app since the update', 420, () => ringing().some((x) => x.key === dose.about)); const late = (now() - dose.at) / 1000; must(late < 60, `it rang ${late.toFixed(1)} s late`); await picture('30-rings');
    await ownDay(); must(await number() === is, 'the page does not know its new number'); must(await key() === lock, 'the key of the records is another one'); await holds('after'); await picture('30-after');
    await say('Post the letter', { do: 'task', what: 'Post the letter' }); must((await records('tasks')).includes('Post the letter'), 'nothing new can be said'); return `from ${was} to ${is}; the tablet rang ${late.toFixed(1)} s after its minute`;
  });
  await noAi();
}

/** THEIRS=<the test build on somebody's phone>, SAME=<ours with the same key>, FINAL=<ours with the final key>: the whole move, as docs/phone-app.md tells it. Android lets no other key over an app, and taking the old one away takes its records along.
 *  So first all of it has to lie in the account. `android.yml` with `way`, `app` and `from`. Google, its folder and the page where an account is picked are invented; the three apps, the browser, the link back and our server are real. */
const { THEIRS, SAME, FINAL } = process.env;
begins('move');
/** The test edition is called `day.vidura.app.debug` and the app for people `day.vidura.app`: those two stand side by side, and the old one goes only when the new one has everything. A test build with the same name has to go first. */
const PEOPLES = 'day.vidura.app', OLD_ONE = APP, beside = APP !== PEOPLES;
if (!byHand && THEIRS && SAME && FINAL) for (const never of [true, false]) await check(`From the old test build to the app with the final key, ${never ? 'with records that were never in an account' : 'signed in, with words that were not copied yet'}${beside ? ', both side by side' : ''}: nothing is lost`, async () => {
  const host = ourHost(), s = await ourServer(host, never ? 4600 : 4700), g = await inventedGoogle(host), code = () => Number(sh(`dumpsys package ${APP}`).match(/versionCode=(\d+)/)?.[1]); let line_ = true, step = 'the old app';
  const serve = (h: Held) => (line_ ? s.answer(h) : Promise.reject(new Error('no connection'))), leave = () => trySh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`), links = (on: boolean) => { sh(`pm set-app-links-allowed --user cur --package ${APP} true`); sh(`pm set-app-links-user-selection --user cur --package ${APP} ${on} ${host}`); };
  const inBar = () => page<boolean>("document.querySelector('.say textarea') !== null"), all = () => page<string>('document.body.innerText'), run = async (c: object) => { const d = await told<{ ok: boolean; line?: string; id?: string }>({ k: 'run', c }); must(d.ok, `${JSON.stringify(c)}: ${d.line}`); return d; };
  const WORDS: [view: string, words: RegExp][] = [['notes', /spare key is with Kiran/], ['notes', /Ask Divya about the cake/], ['tasks', /Close the window/], ['haveOwe', /48,200/]], lacks = async (ask: (view: string) => Promise<string>) => { const out: string[] = []; for (const [view, w] of WORDS) if (!w.test(await ask(view))) out.push(`${view} ${w}`); return out; };
  const holds = async (who: string) => { let lost: string[] = []; await until(who, 60, async () => { lost = await lacks((v) => records(v, v === 'tasks' ? { side: 'personal' } : {})); return !lost.length; }).catch(() => { throw new Error(`${who}, not there: ${lost.join(', ')}`); }); };
  /** What the person is told to look at: You, Your devices. */
  const copied = async () => { await page("location.hash = '#/devices'"); await until('"Last locked copy", and nothing that waits', 120, async () => { const t = await all(); return /Last locked copy/.test(t) && !/Waiting to be copied/.test(t); }).catch(async (e: Error) => { throw new Error(`${e.message}: ${(await all()).replace(/\s+/g, ' ').slice(0, 400)}`); }); };
  const pin = async () => { await wait(1500); sh(`input text ${PIN}`); sh('input keyevent 66'); };
  /** Continue with Google, in the browser and back. */
  const through_ = async () => {
    const n = g.asked.length + 1; await until('Google in the browser', 60, () => g.asked.length === n); await wait(2500); const [w, h] = sh('wm size').match(/(\d+)x(\d+)/)!.slice(1).map(Number); sh(`input tap ${w / 2} ${h / 2}`); await until('the app is back', 40, () => inFrontNow(APP));
    let asked = 0; await until('in', 120, async () => { if (asked < 3 && lockAsks()) { asked++; await pin(); await wait(2500); } return inBar(); });
  };
  /** The other device, as the website is one: in with the key that lies in the folder, and nothing else. */
  const folder = async () => JSON.parse(await page<string>("localStorage.getItem('invented-folder') ?? localStorage.getItem('invented-google') ?? '{}'")) as Record<string, string>;
  const website = async (files: Record<string, string>) => {
    const k = Object.values(files).map((x) => JSON.parse(x) as { vault?: string; key?: string }).find((x) => x.vault && x.key); must(k, 'no key lies in the folder'); const un = (b: string) => new Uint8Array(Buffer.from(b, 'base64url')), vault = un(k.vault!), from = await crypto.subtle.importKey('raw', un(k.key!), 'HKDF', false, ['deriveBits']);
    const of = async (what: string) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: vault, info: new TextEncoder().encode(`vidura/1/google/${what}`) }, from, 256));
    const d = await s.other.keys({ step: 'enter', with: { credential: new Uint8Array(16), host, vault, prf: { vault: await of('records'), sealed: await of('sealed') } } } as never); must(d.ok, `the other device does not get in: ${d.line}`);
  };
  const there = async (what: string) => { let lost: string[] = []; await until(what, 90, async () => { await s.other.wake(); lost = await lacks(async (v) => JSON.stringify(await s.other.once(v as never, {} as never))); return !lost.length; }).catch(() => { throw new Error(`${what}, not there: ${lost.join(', ')}`); }); };
  const write = async () => { await run({ do: 'write', text: 'The spare key is with Kiran' }); if (!never) { ai = { s, host }; await run({ do: 'connect', source: 'model', on: true }); await say('Close the window', { do: 'task', what: 'Close the window' }); return; } const t = await told<Turn>({ k: 'say', text: 'Close the window' }); await run({ do: 'choose', turn: t.id, key: 'task' }); };
  const BILL = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc((1 << 20) + 5000, 7)]);
  const second = async () => { await run({ do: 'write', text: 'Ask Divya about the cake' }); share('vidura-try-statement.pdf', accountPdf(month().account)); sh('input keyevent 224'); await connect();
    // The page is not loaded anew meanwhile: a paper in whose reading the app ended is not tried again, and waits in the bell as a file.
    await until('the statement is read', 60, async () => (await records('haveOwe')).includes('48,200')).catch(async (e: Error) => { throw new Error(`${e.message}; the bell: ${(await records('bell')).slice(0, 500)}`); }); sh('rm /sdcard/Download/vidura-try-statement.pdf');
    // And one that nobody can read: it is kept as it is, in two parts.
    share('vidura-try-bill.pdf', BILL); await wait(4000); await until('the bill is taken over', 60, async () => { await connect(); return !(await inbox()).length; }); sh('rm /sdcard/Download/vidura-try-bill.pdf'); };
  try {
    sh(`echo '${chromeLine(host)}' > /data/local/tmp/chrome-command-line`); sh('chmod 644 /data/local/tmp/chrome-command-line'); sh(`am set-debug-app --persistent ${CHROME}`); trySh(`am force-stop ${CHROME}`); trySh(`pm grant ${CHROME} android.permission.POST_NOTIFICATIONS`); adb('reverse', `tcp:${PORT}`, `tcp:${PORT}`);
    await s.ask(`limits/${encodeURIComponent('{"JOIN":"open"}')}`); answers = serve; stop(); trySh(`pm uninstall ${APP}`); adb('install', '--user', '0', THEIRS); const was = code(); internet(false); leave();
    if (never) {
      // Somebody who began before Google was the way in: the old app lets them go on without an account, and that is the fault of 31 December.
      await start(); await drawn(); await write(); await second(); await page("localStorage.removeItem('ways-before'); setTimeout(() => { location.href = '/'; }, 50); 1"); await wait(1500); await connect(); await until('the old app lets them in without an account', 30, inBar);
    } else {
      sh(`am start -W -n ${SCREEN}`); await connect(); await through(host); await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: NATIVE_GOOGLE }); workers = []; await page("globalThis.old = true; 1"); await send('Page.reload'); await until('the page is there again', 60, () => page<boolean>("document.readyState === 'complete' && !globalThis.old && globalThis.Capacitor?.invented === true", 5));
      const click = (words: string) => until(`"${words}" on the page`, 45, () => page<boolean>(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(words)}); if (!b) return false; b.click(); return true; })()`)), invite = await s.ask<string>('invite');
      await click('I have an invite'); await until('the field for the invite', 15, () => page<boolean>(`(() => { const f = [...document.querySelectorAll('input')].find((x) => x.type !== 'file'); if (!f) return false; f.value = ${JSON.stringify(invite)}; f.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`)); await click('Continue with it');
      let typed = 0; await until('she is in', 120, async () => { if (typed < 3 && lockAsks()) { typed++; await pin(); await wait(2500); } return page<boolean>("document.querySelector('.say textarea') !== null", 5); }); await wait(2500); await connect(); await through(host); await write(); await copied();
      // And now without a connection: these words are on this phone alone.
      line_ = false; await second();
    }
    await holds('the old app'); await picture(`40-old-${never}`);
    step = 'the app with the final key over it'; await end(); let no = ''; if (!beside) { try { adb('install', '-r', '--user', '0', FINAL); } catch (e) { const x = e as { stderr?: string; stdout?: string }; no = `${x.stderr ?? ''}${x.stdout ?? ''}`; } must(/INSTALL_FAILED_UPDATE_INCOMPATIBLE/.test(no), `Android let it over the old one, or refused it for another reason: ${no.slice(0, 200)}`); must(code() === was, 'the old app is not there any more'); }
    step = 'our app with the same key over it'; adb('install', '-r', '--user', '0', SAME); const is = code(); must(is > was, `the number went from ${was} to ${is}`); links(false); if (never) line_ = true; await start(); await through(host);
    if (never) {
      await until('the one button', 60, () => page<boolean>(byGoogle)); must((await all()).includes('There are records on this device that are not in your account yet'), 'nothing says that there are records'); await picture('41-not-in-account'); await page(HER_FOLDER); await tapWords('Continue with Google'); await until('what to do in the settings', 30, async () => (await all()).includes(`tick ${host}`)); await picture('41-link');
      links(true); await tapWords('It is switched on'); await through_(); await connect(); await through(host);
    } else { await until('she is in', 60, inBar); await holds('ours, without a connection'); await page("location.hash = '#/devices'"); await until('it says what waits', 30, async () => /Waiting to be copied/.test(await all())); await picture('41-waits'); line_ = true; await told({ k: 'run', c: { do: 'lookNow' } }).catch(() => {}); }
    await holds('ours'); await copied(); await picture(`42-copied-${never}`);
    step = 'the other device'; const files = await folder(); await website(files); await there('everything on the other device');
    // The contents of a file go up on their own, beside the records, and "Your devices" counts only the records.
    const theirs = () => s.other.store.things('file'), list = () => theirs().map((f) => `${f.name} ${f.file?.size} ${f.cloud ? 'there' : 'NOT THERE'}`).join(', '), since = Date.now(), atOnce = list();
    await until('the contents of every file at the server', 120, async () => { await s.other.wake(); return theirs().some((f) => /bill/.test(f.name)) && theirs().every((f) => f.cloud); }).catch((e: Error) => { throw new Error(`${e.message}: ${list() || 'no file is known there'}`); });
    for (const f of theirs()) { const whole = await s.other.run({ do: 'open', id: f.id }); must(whole.file?.bytes.length === f.file?.size && (!/bill/.test(f.name) || Buffer.from(whole.file!.bytes).equals(BILL)), `${f.name}: ${whole.line ?? 'it is not the same'}`); }
    line(`note  files with the records: ${atOnce}; all of them ${Math.round((Date.now() - since) / 1000)} s later`);
    step = beside ? 'the final app beside it' : 'the old app goes, the final one comes'; let due = 0;
    if (beside) {
      // One reminder that both know. The old app is asked to be silent, as its owner does in the phone's settings, or it would ring twice.
      const named = (x: unknown): string | undefined => { if (!x || typeof x !== 'object') return undefined; const { id, name } = x as { id?: string; name?: string }; return name === 'Close the window' && id ? id : Object.values(x).map(named).find(Boolean); };
      const id = named(await told({ k: 'once', view: 'tasks', input: { side: 'personal' } })), { day, time } = await inMinutes(6); must(id, 'the task is not on the page'); await run({ do: 'move', id, day, at: time }); due = (await planned('Close the window')).at; await copied(); await until('the old app has its alarm', 15, () => toRing(sh('dumpsys alarm'), APP) > 0);
      await end(); adb('install', '--user', '0', FINAL); must(trySh(`pm path ${OLD_ONE}`) && trySh(`pm path ${PEOPLES}`), 'they do not stand side by side'); trySh(`pm revoke ${OLD_ONE} android.permission.POST_NOTIFICATIONS`);
      // The site names the final app, and the old one was let open the same links by hand: Google's answer has to come to the one that is named.
      turnTo(PEOPLES); leave(); sh(`pm set-app-links --package ${APP} 2 ${host}`); const to = () => { const said = sh(`am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'https://${host}/ga'`); return said.match(/Activity: (\S+)/)?.[1] ?? said.replace(/\s+/g, ' ').slice(0, 200); }, ours = (x: string) => x.startsWith(`${PEOPLES}/`);
      const first = to(); line(`note  with the links of both apps open, Google's answer goes to ${first}`); if (!ours(first)) { sh(`pm set-app-links-user-selection --user cur --package ${OLD_ONE} false ${host}`); sh(`pm set-app-links-allowed --user cur --package ${OLD_ONE} false`); await wait(1000); } must(ours(to()), `Google's answer would go to ${to()}: ${trySh(`pm get-app-links --user cur ${PEOPLES}`).replace(/\s+/g, ' ')}`);
    } else { stop(); adb('uninstall', APP); must(!trySh(`pm path ${APP}`), 'it is still there'); adb('install', '--user', '0', FINAL); leave(); links(true); }
    await start(); await until('the one button', 60, () => page<boolean>(byGoogle)); await through(host); must(!(await all()).includes('There are records on this device'), 'records are there that nobody brought'); await picture('43-final');
    await page(`localStorage.setItem('invented-folder', ${JSON.stringify(JSON.stringify(files))}); 1`); await page(HER_FOLDER); await tapWords('Continue with Google'); await through_(); await connect(); await through(host); await holds('the app with the final key'); await picture(`44-final-in-${never}`);
    if (beside) {
      step = 'the reminder'; must(now() < due - 3000, 'its minute was there too soon'); await until('the final app has its alarm', 20, () => toRing(sh('dumpsys alarm'), APP) > 0); await end(); await until('the final app rings', 420, () => ringing().some((x) => x.title === 'Close the window' || x.title === 'A reminder')); const late = (now() - due) / 1000; must(late < 60, `${late} s late`); await wait(5000);
      turnTo(OLD_ONE); const twice = ringing().length; turnTo(PEOPLES); must(!twice, 'the old app rang as well'); line(`note  the final app rang ${late.toFixed(1)} s after the minute, and the old one not`);
      step = 'the old app goes'; adb('uninstall', OLD_ONE); must(!trySh(`pm path ${OLD_ONE}`), 'it is still there'); await start(); await through(host); await until('the bar', 60, inBar); await holds('the final app alone');
    }
    step = 'afterwards'; await run({ do: 'write', text: 'Written in the new app' }); await copied(); await until('the new words on the other device', 60, async () => { await s.other.wake(); return JSON.stringify(await s.other.once('notes', {} as never)).includes('Written in the new app'); });
    return `from ${was} to ${is}, and then ${code()} with the other key${beside ? ', first beside it' : ''}`;
  } catch (e) { await picture(`49-${step.replaceAll(/\W+/g, '-')}-${never}`); throw new Error(`${step}: ${(e as Error).message}. The page shows: ${await page<string>("location.pathname + location.hash + ' ' + document.body.innerText.slice(0, 300).replace(/\\s+/g, ' ')", 5).catch(() => 'nothing that answers')}`); }
  finally { g.end(); s.end(); ai = undefined; answers = undefined; stop(); internet(true); trySh('rm /data/local/tmp/chrome-command-line'); trySh('am clear-debug-app'); trySh(`am force-stop ${CHROME}`); try { adb('reverse', '--remove-all'); } catch { /* it was not there */ } if (beside) { trySh(`pm uninstall ${PEOPLES}`); turnTo(OLD_ONE); } trySh(`pm uninstall ${APP}`); adb('install', '--user', '0', SAME); }
});

ends(); input?.close(); socket?.close(); trySh(`pm clear --user 0 ${APP}`);
// Words that stand in no name once ended in "all passed", and nothing had been tried (27 December).
if (!tried) { failed++; line(`fail  nothing was tried: no check here is called "${process.env.ONLY ?? ''}". The Kotlin tests have AGAIN`); }
line(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
