// node apple.mjs safari ios   Safari on the Mac and in the simulated iPhone, the encrypted build. Nothing drives them: the page reports, and this counts.
import { AWAKE, BUSY, quiet, STILL, visit } from './apple-open.mjs';
import { serve } from './serve.mjs';

let files = 0, last = ''; const calm = quiet(), opening = {};
/** A slow opening is no fault, but it shall never be a riddle: which locks there are, how many files were asked for so far, and which was the last. */
const slow = (r) => process.stdout.write(`      ${r.on} step ${r.n}, ${(r.ms / 1000).toFixed(1)} s: ${JSON.stringify(r.slow)} · ${files} files asked for, the last ${last}\n`);
const seen = {}, ended = {}, woke = {}, server = await serve(0, (r) => { if ('awake' in r) { woke[r.on]?.(r); return; } if (r.slow) { seen[r.on] ??= []; slow(r); opening[r.on] = r.slow === 'ready' ? undefined : r; return; } opening[r.on] = undefined; seen[r.on] = [...seen[r.on] ?? [], r]; if (r.last) ended[r.on]?.(); }, (q) => { if (q.url !== '/result') { files++; last = q.url; calm.heard(); } return false; }); let failed = 0;
const say = (ok, name, note = '') => { if (!ok) failed++; process.stdout.write(`${ok ? 'ok   ' : 'FAIL '} ${name}${note ? ` · ${note}` : ''}\n`); };
for (const on of process.argv.slice(2)) {
  const url = `http://localhost:${server.address().port}/packages/engine/e2e/self.html?on=${on}`, done = new Promise((r) => { ended[on] = () => r(true); });
  // Slow is waited for, as long as something is still being asked for. An opening for which nothing is fetched any more, and which is not ready either, stands still.
  const stands = new Promise((r) => { setInterval(() => { if (opening[on] && calm.seconds >= (opening[on].slow.locks === 'no answer' ? BUSY : STILL)) r('still'); }, 500).unref(); });
  // A simulator is asked first whether its browser answers at all (awake.mjs). When it does not, nothing of ours was opened, and the run is red under that name.
  if (on === 'ios') {
    let said = false; const awake = new Promise((r) => { woke[on] = (x) => { said = true; process.stdout.write(`      ${on}: the browser ${x.awake ? 'answers' : 'does not answer yet'} when it is asked for its locks, ${(x.ms / 1000).toFixed(1)} s\n`); if (x.awake) r(true); }; });
    await visit(on, `http://localhost:${server.address().port}/packages/engine/e2e/awake.html?on=${on}&to=${encodeURIComponent(url)}`, () => said);
    if (!await Promise.race([awake, new Promise((r) => { setTimeout(r, AWAKE, false).unref(); })])) { say(false, 'the simulator is awake', `its browser did not answer in ${AWAKE / 1000} seconds when it was asked for its locks. Nothing of ours was opened`); continue; }
  } else await visit(on, url, () => seen[on]);
  // The five minutes are the page's. They begin when the address was taken: on 23 December the simulator needed all but half a minute of them before it opened anything.
  const whole = await Promise.race([done, stands, new Promise((r) => { setTimeout(r, 300_000, false).unref(); })]), all = seen[on] ?? [], rows = (from, to) => all.filter((r) => r.n >= from && r.n <= to), five = (xs, n) => xs.length === n && xs.every((r) => r.rows === 5); process.stdout.write(`${on}\n`);
  if (whole === 'still') say(false, `step ${opening[on].n} stands still`, `nothing was asked for in ${calm.seconds} seconds: ${JSON.stringify(opening[on].slow)}`); else if (!whole) say(false, 'it went through every step', `${all.length} steps were reported`); for (const r of all) if (r.error) say(false, `step ${r.n}`, r.error);
  say(five(rows(0, 0), 1) && all[0].first === true, 'a first start is empty, and keeps what is written', all[0]?.forgets ? 'it says that it keeps nothing' : ''); say(five(rows(1, 5), 5), 'left by a link and opened again, five times'); say(five(rows(6, 10), 5), 'five reloads');
  say(five(rows(11, 11), 2), 'come back with the Back button', rows(11, 11).at(-1)?.back); const p = all.at(-1)?.pools;
  say(p?.careful.heldFails && p.careful.afterHeld === 3 && p.careful.brokenFails && p.careful.after === 3, 'a start that fails leaves the store alone'); say(p?.careless.brokenFails && p.careless.after === 0, 'without the option it is deleted, so the option is needed', JSON.stringify(p?.careless));
}
server.close(); process.exit(failed ? 1 : 0);
