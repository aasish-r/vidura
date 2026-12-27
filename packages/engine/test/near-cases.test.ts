// The phone's Kotlin (Near.kt) and the made-up phone are two hands with one duty. Both play the days in near.json and have to ring the same (docs/decisions/171).
// After a change that is meant: NEAR=write node --test packages/engine/test/near-cases.test.ts
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { createEngine } from '../src/host.ts';
import type { Agenda } from '../src/phone.ts';
import { DINNER, HOME, OFFICE, type Placed, PLANTS, remind } from './by-place.ts';
import { MadeUpPhone, MIN } from './made-up-phone.ts';

const FILE = join(import.meta.dirname, '../../../apps/android/app/src/test/resources/near.json'), at = (s: string) => Date.parse(`2026-12-23T${s}:00+05:30`);
const dice = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** The ids are those of the file; a place that was learned gets one of its own, made from the first. */
type Case = [Placed, task: string, place: string];
const SAID: Case[] = [[DINNER, '3rigc17v9af3m8ao', '6kaia7v4geuhu8ap'], [HOME, 'td2d2kpqg605sv4e', 'ahlja63ovcd8jttb'], [OFFICE, '4dvm60t30dmhq59r', 'plotocfuurll48av'], [PLANTS, 'aroo145vmc58o25a', 'r0dfnn9iue85nvme']];
/** What the core hands to a phone for this reminder, with the place known. A place in the middle of a sea. */
async function agendaOf([r0, task, place]: Case, seed: number): Promise<Agenda> {
  const r = dice(seed); let now = at('16:00'); const e = createEngine({ clock: () => (now += 1), random: (n) => Uint8Array.from({ length: n }, () => Math.floor(r() * 256)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' }) });
  await e.run({ do: 'ringing', ring: 'yes' }); await e.run({ do: 'placing', where: 'yes' }); await remind(e, r0, { task, place });
  await e.run({ do: 'placeIs', id: [...e.store.things('place')][0].id, spot: { lat: 1_234_567, lon: -2_345_678 } }); await e.idle(); e.tick();
  return new Promise((y) => { const stop = e.agenda((a) => { queueMicrotask(() => { stop(); y(a); }); }); });
}
type Step = [at: number, what: 'in' | 'out' | 'restart' | 'blind' | 'open' | 'still' | 'done' | 'look'];

async function made() {
  const agendas = await Promise.all(SAID.map((s, i) => agendaOf(s, 7 + i))), days = [];
  for (let n = 0; n < 240; n++) {
    const r = dice(1000 + n), of = n % SAID.length, a = agendas[of], p = new MadeUpPhone(), circle = a.places!.circles[0].id, steps: Step[] = [], pressed = new Set<string>(); let now = at('16:00'); p.set(a, now);
    while (now < at('16:00') + 20 * 60 * MIN) {
      // Often a few minutes apart, so that what has not lasted long enough is met too.
      const till = now + Math.ceil(r() ** 2 * 70) * MIN; for (let x = p.next(now); x !== undefined && x <= till; x = p.next(now)) { now = x; p.ring(now); } now = till;
      // A notice goes with its first press, and only one that rang by its hour can be told "Still when I am back".
      const x = r(), end = p.rang.at(-1), last = end && !pressed.has(end.id) ? end : undefined, what: Step[1] = x < 0.33 ? 'in' : x < 0.66 ? 'out' : x < 0.72 ? 'restart' : x < 0.74 ? 'blind' : x < 0.84 ? 'open' : x < 0.94 && last ? (r() < 0.7 && last.by === 'hour' ? 'still' : 'done') : 'look'; steps.push([now, what]);
      if (what === 'in' || what === 'out') p.sign({ circle, is: what }, now); else if (what === 'restart') p.restart(now); else if (what === 'blind') p.blind(); else if (what === 'open') p.set(a, now); else if (what === 'look') p.ring(now); else { pressed.add(last!.id); p.press(last!.id, what, now); }
    }
    days.push({ of, steps, rang: p.rang.map((x) => [x.id, x.at, x.by, x.title, x.body ?? '']), circles: p.circles.length });
  }
  return { agendas, days };
}
test('the days that the Kotlin plays are the ones the made-up phone rings by, and all kinds of them are among them', async () => {
  const now = await made(), text = `${JSON.stringify(now)}\n`; if (process.env.NEAR === 'write') writeFileSync(FILE, text); assert.equal(readFileSync(FILE, 'utf8') === text, true, 'near.json is not what the made-up phone does now');
  const by = (w: string) => now.days.filter((d) => d.rang.some((x) => x[2] === w)).length; assert.ok(by('place') > 60 && by('hour') > 60, `${by('place')} by the place, ${by('hour')} by the hour`); assert.ok(now.days.some((d) => d.rang.length === 2 && d.steps.some((s) => s[1] === 'still')), 'rung again after "Still when I am back"');
});
