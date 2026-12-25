// The first minute in the app, ended by the system at any moment, also while it writes. Then it is opened again, and what the person had seen or said has to be so.
// `node cuts.mjs <how many> [seed] [only at this step: half]` on an emulator with the debug app. It empties the app before each round, so it runs nowhere else (device.ts looks after a real phone).
import { execFileSync, spawn } from 'node:child_process';

const APP = 'day.vidura.app.debug', SCREEN = `${APP}/day.vidura.app.MainActivity`, many = Number(process.argv[2] ?? 20), seed0 = Number(process.argv[3] ?? Date.now() % 1_000_000), only = process.argv[4] ?? '';
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] }).trim(), sh = (c) => adb('shell', c), trySh = (c) => { try { return sh(c); } catch { return ''; } };
if (!/^(1|ranchu|goldfish)$/m.test(`${trySh('getprop ro.kernel.qemu')}\n${trySh('getprop ro.boot.hardware')}`)) { process.stdout.write('This is not an emulator. Nothing was touched.\n'); process.exit(2); }
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), pid = () => trySh(`pidof ${APP}`).split(' ')[0];
const dice = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
async function until(what, seconds, ask) { const end = Date.now() + seconds * 1000; let last; for (;;) { try { const x = await ask(); if (x) return x; } catch (e) { last = e.message; } if (Date.now() > end) throw new Error(`${what} did not come${last ? ` (${last})` : ''}`); await wait(60); } }

let socket, asked = 0; const waiting = new Map();
/** The page inside the app. */
const page = (script, ms = 8000) => new Promise((ok, no) => {
  if (socket?.readyState !== WebSocket.OPEN) { no(new Error('no page')); return; } const id = ++asked, late = setTimeout(() => { waiting.delete(id); no(new Error('the page did not answer')); }, ms);
  waiting.set(id, (a) => { clearTimeout(late); const wrong = a.error ?? a.result?.exceptionDetails; if (wrong) no(new Error(wrong.message ?? wrong.exception?.description ?? wrong.text)); else ok(a.result?.result?.value); });
  socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: script, awaitPromise: true, returnByValue: true, userGesture: true } }));
});
async function open() {
  socket?.close(); socket = undefined; sh(`am start -W -n ${SCREEN}`);
  await until('the page inside the app', 40, async () => {
    const id = pid(); if (!id) return false; adb('forward', 'tcp:9334', `localabstract:webview_devtools_remote_${id}`);
    const ours = (await (await fetch('http://127.0.0.1:9334/json')).json()).find((p) => p.type === 'page' && p.url.startsWith('https://localhost')); if (!ours) return false;
    const w = await new Promise((ok, no) => { const x = new WebSocket(ours.webSocketDebuggerUrl); x.onopen = () => ok(x); x.onerror = () => no(new Error('no socket')); }); w.onmessage = (e) => { const a = JSON.parse(String(e.data)); waiting.get(a.id)?.(a); waiting.delete(a.id); }; socket = w; return await page('1', 1500) === 1;
  });
}
const text = () => page("document.querySelector('#app')?.innerText ?? ''"), has = (w, not = false) => until(`${not ? 'the end of ' : ''}"${w}"`, 12, async () => (await text()).includes(w) !== not);
/** A button by its words, or the first of several. Pressed by script, so that the cut can follow within thousandths of a second. */
const press = (...names) => page(`(() => { const b = [...document.querySelectorAll('button')].find((x) => ${JSON.stringify(names)}.some((n) => x.textContent.trim() === n || (n.startsWith('^') && new RegExp(n).test(x.textContent.trim())))); if (!b) throw new Error('no such button'); b.click(); return true; })()`);
const write = (words) => `const b = document.querySelector('.say textarea'); b.focus(); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(b, ${words}); b.dispatchEvent(new InputEvent('input', { bubbles: true }));`;
const say = (words) => page(`(async () => { ${write(JSON.stringify(words))} await new Promise((r) => setTimeout(r, 30)); b.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true })); return true; })()`);
const A = 'Remind me to water the plants on Friday', R = 'Remind me to feed the cat every day at 7 pm', C = 'Remind me to call Asha', D = 'Ask Amma about the', E = 'Remind me to oil the door', HOUR = 'When shall I remind you?';
const STEPS = [
  ['madam', () => press('Madam'), () => has('Madam, then.')], ['say A', () => say(A), () => has(HOUR)], ['hour A', () => press('^\\d\\d:\\d\\d$', '^.* at \\d\\d:\\d\\d$'), () => has(HOUR, true)],
  ['say R', () => say(R), () => until('the answer about the cat', 12, async () => /feed(ing)? the cat/i.test((await text()).replace(R, '')))], ['say C', () => say(C), () => has(HOUR)], ['hour C', () => press('No reminder'), () => has(HOUR, true)],
  ['half', () => page(`(async () => { for (let i = 1; i <= ${D.length}; i++) { ${write(`${JSON.stringify(D)}.slice(0, i)`)} await new Promise((r) => setTimeout(r, 25)); } return true; })()`), () => wait(900)],
];
const alarms = () => (trySh('dumpsys alarm').match(new RegExp(`Alarm\\{[^}]*${APP.replaceAll('.', '\\.')}\\}`, 'g')) ?? []).length, times = (all, w) => all.split(w).length - 1;
const CUTS = {
  kill: (id, ms) => `sleep ${ms / 1000}; run-as ${APP} kill -9 ${id}`, stop: (_, ms) => `sleep ${ms / 1000}; am force-stop ${APP}`,
  // The ordinary way: the person goes to the phone's start page, and the system wants the memory back.
  system: (id, ms) => `sleep ${ms / 1000}; input keyevent 3; for i in 1 2 3 4 5 6 7 8; do am kill ${APP}; sleep 0.4; [ -d /proc/${id} ] || exit 0; done; run-as ${APP} kill -9 ${id}`,
};

async function round(seed) {
  const roll = dice(seed), any = Math.floor(roll() * STEPS.length), stop = only ? STEPS.findIndex(([w]) => w === only) : any, late = Math.round(roll() ** 2 * 900), cut = Object.keys(CUTS)[Math.floor(roll() * 3)], did = {}, saw = {}, wrong = [], early = [], out = { seed, cut, at: `${STEPS[stop][0]} +${late}`, wrong, early };
  try {
    sh(`am force-stop ${APP}; pm clear ${APP}; pm grant ${APP} android.permission.POST_NOTIFICATIONS`); await open(); await until('Hello', 30, async () => (await text()).includes('I am Vidura'));
    for (const [i, [what, go, seen]] of STEPS.entries()) {
      if (i < stop) { did[what] = Date.now(); await go(); await seen(); saw[what] = Date.now(); await wait(roll() * 150); continue; }
      // Half a sentence is typed to its end first, so that the age of its last letter is known: at least `late`, and what the cut itself needs to arrive.
      if (what === 'half') { did.half = Date.now(); await go(); did['half done'] = Date.now(); }
      const id = pid(), ended = new Promise((r) => { spawn('adb', ['shell', CUTS[cut](id, late)], { stdio: 'ignore' }).on('close', r); }); did[what] = Date.now();
      await (what === 'half' ? Promise.resolve() : go()).then(() => { did[`${what} done`] = Date.now(); return seen(); }).then(() => { if (pid() === id) saw[what] = Date.now(); }).catch(() => {}); await ended; await until('the end of the app', 15, () => pid() !== id); break;
    }
  } catch (e) { out.lost = `before the cut: ${e.message}`; return out; }
  try {
    // The phone rings by itself, so the alarm has to stand while the app is closed. A forced stop takes every app's alarms away: that is Android's rule.
    if (saw['say R'] && cut !== 'stop' && Date.now() - saw['say R'] > 1500 && !alarms()) wrong.push('no alarm stands while the app is closed');
    // An opening that does not come is a result. What the phone was doing is written down, and it is opened once more.
    const t = Date.now(); await open().catch(async (e) => { wrong.push(`the first opening did not come within ${Math.round((Date.now() - t) / 1000)} s: ${e.message}, process ${pid() || 'none'}, in front: ${trySh('dumpsys activity activities').match(/ResumedActivity[^\n]*/)?.[0]?.slice(0, 140) ?? '?'}`); await open(); }); await until('anything at all', 20, async () => { return page("!!document.querySelector('.page-in[aria-busy=false]') || /I am Vidura|I could not open|I cannot open/.test(document.querySelector('#app')?.innerText ?? '')"); }).catch(async () => { wrong.push(`does not open: ${(await text().catch(() => '')).slice(0, 90)}`); }); out.ms = Date.now() - t;
    await wait(2000); const now = await text(), hello = now.includes('I am Vidura'), typed = await page("document.querySelector('.say textarea')?.value ?? ''"); if (/I could not open|I cannot open/.test(now)) wrong.push(`does not open: ${now.slice(0, 90)}`);
    if (hello && saw.madam) wrong.push('Hello again, though she had answered');
    const go = (h) => page(`location.hash = ${JSON.stringify(h)}; true`), words = async (...must) => { await go(`#/words/${await page("new Date(Date.now() - 4 * 3600e3).toLocaleDateString('en-CA')")}`); let all = ''; for (let i = 0; i < 24; i++) { await wait(250); all = await text(); if (/\d\d:\d\d/.test(all) && must.every((w) => all.includes(w))) break; } await wait(300); return text(); };
    const SAID = [['say A', A], ['say R', R], ['say C', C]], sent = SAID.filter(([s]) => saw[s] || did[`${s} done`]), list = hello ? '' : await words(...sent.map(([, w]) => w).filter((w) => !typed.includes(w)));
    for (const [s, w] of SAID) { const n = times(list, w) + times(typed, w); if (n > 1) wrong.push(`"${w}" ${n} times`); if (!n && saw[s]) wrong.push(`"${w}" is gone, and it had been answered`); else if (!n && did[`${s} done`]) early.push(`"${w}" is gone, not answered yet`); }
    if (did['half done']) { out.half = typed; if (!typed.includes(D)) (late >= 400 ? wrong : early).push(`half a sentence: ${JSON.stringify(typed)} is back, its last letter was ${late} ms old or more`); } if (times(typed, 'Ask Amma') > 1) wrong.push('half a sentence twice');
    if (hello) await press('Madam'); else { await go('#/tasks/personal'); await wait(900); const tasks = await text(); for (const [s, n] of [['say A', 'Water the plants'], ['say C', 'Call Asha']]) { if (times(tasks, n) > 1) wrong.push(`the task "${n}" ${times(tasks, n)} times`); if (saw[s] && !times(tasks, n)) wrong.push(`the task "${n}" is not there, though it was shown`); } }
    if (saw['say R'] && !await until('the alarm', 8, alarms).catch(() => 0)) wrong.push('no alarm stands after it was opened again');
    await go('#/'); await wait(400); await say(E); const last = await words(E); if (times(last, E) !== 1) wrong.push(`what is said afterwards is there ${times(last, E)} times`); for (const [, w] of SAID) if (times(last, w) > 1) wrong.push(`later: "${w}" ${times(last, w)} times`);
  } catch (e) { out.lost = `after the cut: ${e.message}`; }
  return out;
}
const all = []; for (let n = 0; n < many; n++) { const r = await round(seed0 + n); all.push(r); process.stdout.write(`${r.wrong.length ? 'fail ' : r.lost ? 'none ' : 'pass '} ${JSON.stringify(r)}\n`); }
const judged = all.filter((r) => !r.lost); process.stdout.write(`${judged.length} of ${all.length} cuts were judged, ${all.filter((r) => r.wrong.length).length} wrong · opened again within ${Math.max(0, ...judged.map((r) => r.ms ?? 0))} ms at most\n`);
process.exit(all.some((r) => r.wrong.length) || judged.length < all.length * 0.8 ? 1 : 0);
