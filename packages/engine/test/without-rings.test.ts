// The lines about medicines and rings in five languages did not come (decision 157). The same is filed, it rings at the same hours, the same can be tapped, and every word is in their language still.
import '../../assistant/test/many-languages.ts';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { hasFive, setFive } from '../../assistant/src/abroad.ts';
import { LINES } from '@vidura/assistant/lines';
import { createEngine } from '../src/host.ts';

let gone: RegExp | undefined, missed = 0;
registerHooks({ resolve: (name, context, next) => { if (gone?.test(name)) { missed++; throw new Error(`no connection: ${name}`); } return next(name, context); } });

const SAID = ['Recuérdame tomar la pastilla cada día a las 8', 'Recuérdame tomar la pastilla de la tensión a las 6', 'Recuérdame llamar al banco mañana a las 17:00', 'Lembre-me de tomar o remédio todos os dias às 8', 'Rappelle-moi de prendre mon comprimé chaque jour à 8 h', 'Rappelle-moi de prendre mon comprimé chaque matin', 'Erinnere mich daran, Asha anzurufen', 'Erinnere mich jeden Abend an meine Tablette', 'Ricordami di prendere la pastiglia ogni giorno alle 8', 'Ricordami di prendere la pastiglia ogni sera'];
/** English that a turn can say about a medicine or a ring: the words between the holes, when there are enough of them to know it by. */
const ENGLISH = Object.entries(LINES).filter(([k]) => /ring|dose|time|day|hour|medicine|mark|off|often|which|when|last|over|noted|once/i.test(k)).flatMap(([, x]) => x.en.split(/\{[^}]*\}/)).map((x) => x.trim()).filter((x) => x.split(' ').length > 2);

async function life(said: string, without?: RegExp) {
  setFive(undefined); gone = without;
  try {
    let now = Date.parse('2026-12-23T10:00:00+05:30'); const lines: string[] = [], labels: string[] = [], keys: string[][] = [];
    const e = createEngine({ rules: true, clock: () => (now += 1000), random: (n) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', place: () => ({ kind: 'phone' as const }) }); await e.run({ do: 'ringing', ring: 'yes' });
    let t = await e.say(said);
    for (let i = 0; i < 4; i++) {
      lines.push(...[t.line, t.question?.text].filter((x): x is string => !!x)); labels.push(...(t.question?.options ?? []).map((o) => o.label)); const q = t.question; if (!q) break; keys.push(q.options.map((o) => o.key));
      // An hour where one is offered, or else the first button.
      const o = q.options.find((x) => /\d/.test(x.label)) ?? q.options[0]; if (!(await e.run({ do: 'choose', turn: t.id, key: o.key })).ok) break; t = await e.once('turn', { id: t.id });
    }
    let rings: string[] = []; const stop = e.agenda((a) => { rings = a.entries.map((x) => new Date(x.at + 5.5 * 3_600_000).toISOString().slice(0, 16)).sort(); }); await new Promise((r) => { setTimeout(r, 5); }); stop();
    const filed = [...e.store.things('rhythm')].map((x) => `${x.name} ${JSON.stringify(x.rule)}`).sort(), has = hasFive(); await e.idle(); e.stop(); return { did: { filed, rings, keys, labels }, lines, has };
  } finally { gone = undefined; }
}

test('without the lines about medicines and rings the same is filed, the same rings, and nothing is said in English', async () => {
  let other = 0, rang = 0;
  for (const said of SAID) {
    const all = await life(said), some = await life(said, /rings-in-five/); assert.equal(all.has, true, said); assert.equal(some.has, false, said); assert.ok(missed, 'the file was asked for and did not come');
    assert.deepEqual(some.did, all.did, said); assert.equal(some.lines.length, all.lines.length, said); if (all.did.rings.length) rang++;
    for (const [i, line] of some.lines.entries()) { if (line !== all.lines[i]) other++; assert.ok(line.trim()); for (const x of ENGLISH) assert.ok(!line.includes(x), `${said}: ${line}`); }
  }
  assert.ok(rang > 6, `${rang} ring`); assert.ok(other >= 4, `${other} lines had another one in their place`);
});
