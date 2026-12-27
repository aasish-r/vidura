// Puts the four apps on an emulated phone, each in another of Android's drawers, takes the phone off its charger, turns the screen off and waits. `node apps/android/look/measure.ts <apks> <folder> <minutes>`
import { execFileSync, spawn } from 'node:child_process';
import { globSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';

const [apks, out, minutes = '300'] = process.argv.slice(2), sh = (...a: string[]) => { try { return execFileSync('adb', ['shell', ...a], { encoding: 'utf8', maxBuffer: 64e6 }); } catch (e) { return `! ${(e as Error).message.split('\n')[0]}`; } };
const DRAWER = { a: 'active', b: 'working_set', c: 'frequent', d: 'rare', e: 'working_set alarm' } as const, wait = (ms: number) => new Promise((r) => { setTimeout(r, ms); });
if (process.argv[2] === '--serve') { let asked = 0; createServer((q, r) => { if (q.url === '/asked') { r.end(String(asked)); return; } asked++; q.resume(); r.setHeader('content-type', 'application/cbor'); r.end(Buffer.alloc(56, 1)); }).listen(8099); await new Promise(() => {}); }        // the size of "nothing new"
// A process of its own, or it would be silent whenever this one waits for the phone.
mkdirSync(out, { recursive: true }); const server = spawn(process.execPath, [import.meta.filename, '--serve'], { stdio: 'inherit' }); await wait(1500);
for (const x of Object.keys(DRAWER)) for (const f of globSync(path.join(apks, `**/look-${x}-*.apk`))) console.log(x, execFileSync('adb', ['install', '-r', '-g', f], { encoding: 'utf8' }).trim().split('\n').at(-1));
sh('input', 'keyevent', '82'); sh('dumpsys', 'battery', 'reset');
for (const x of Object.keys(DRAWER)) { console.log(sh('am', 'start', '-W', '-n', `day.vidura.look.${x}/day.vidura.look.Main`, '--es', 'url', 'http://10.0.2.2:8099/pull', '--ei', 'groups', '5', '--ei', 'minutes', '15', '--ez', 'boxes', x === 'a' ? 'true' : 'false', '--ez', 'alarm', x === 'e' ? 'true' : 'false').split('\n').find((l) => /Status|Error/.test(l))); await wait(x === 'a' ? 90_000 : 12_000); sh('input', 'keyevent', '3'); }
const lines = (x: string) => sh('run-as', `day.vidura.look.${x}`, 'cat', 'files/looks.txt');
console.log(lines('a')); if (!/good=5\/5/.test(lines('a'))) { console.log('the first copy reaches no server, so nothing can be measured'); server.kill(); process.exit(1); }
sh('dumpsys', 'battery', 'unplug'); sh('dumpsys', 'battery', 'set', 'level', '80'); sh('dumpsys', 'batterystats', '--reset'); for (const [x, d] of Object.entries(DRAWER)) sh('am', 'set-standby-bucket', `day.vidura.look.${x}`, d.split(' ')[0]);
sh('input', 'keyevent', '223'); const began = Date.now(), states: string[] = [];
// The phone is looked at from outside once a minute. That reads a state and wakes nothing.
while (Date.now() - began < +minutes * 60_000) { const deep = sh('dumpsys', 'deviceidle', 'get', 'deep').trim(), light = sh('dumpsys', 'deviceidle', 'get', 'light').trim(), at = Math.round((Date.now() - began) / 60_000); if (!states.length || !states.at(-1)!.endsWith(`${deep} ${light}`)) { states.push(`${at} min: ${deep} ${light}`); console.log(states.at(-1)); }
  if (at % 30 === 0) { for (const [x, d] of Object.entries(DRAWER)) { const n = lines(x).split('\n').filter((l) => /^look (work|alarm)/.test(l)).length; console.log(`  ${at} min, ${d}: ${n} looks, now ${sh('am', 'get-standby-bucket', `day.vidura.look.${x}`).trim()}`); } } await wait(60_000); }
for (const [x, d] of Object.entries(DRAWER)) { const all = lines(x); writeFileSync(path.join(out, `${d.replace(' ', '-')}.txt`), all); console.log(`\n== ${d}\n${all}`); writeFileSync(path.join(out, `jobs-${d.replace(' ', '-')}.txt`), sh('dumpsys', 'jobscheduler', `day.vidura.look.${x}`)); }
writeFileSync(path.join(out, 'states.txt'), states.join('\n')); writeFileSync(path.join(out, 'battery.txt'), sh('dumpsys', 'batterystats', '--charged')); writeFileSync(path.join(out, 'idle.txt'), sh('dumpsys', 'deviceidle')); const asked = +await (await fetch('http://127.0.0.1:8099/asked')).text(); server.kill(); console.log(`the server was asked ${asked} times`); process.exit(asked ? 0 : 1);
