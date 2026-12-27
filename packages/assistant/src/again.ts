// A sentence that waited is read once more: fetched when something waits and a reader can be asked. If it does not come, the sentence waits on.
import { type Deed } from './acts.ts';
import { described, plainVoice } from './confirm.ts';
import { isRequest } from './door.ts';
import { english } from './tongues.ts';
import { type Answer, type Hands } from './hands.ts';
import { say, voiceFor } from './lines.ts';
import { blank, Mask } from './mask.ts';
import { tooMany } from './medicine.ts';
import { guard } from './guard.ts';
import { howMany } from './how-many.ts';
import { care, nothing } from './shared.ts';
import { against, alarming, allOfToday, BEFOREHAND, carryOut, declined, heardCare, inTheirs, nearOne, meantOf, namesOf, paysAgain, resolve, stops, understand } from './turn.ts';

const same = (a: Deed[], b: Deed[]) => { const key = (d: Deed) => JSON.stringify([d.do, d.money, d.measure?.text, d.when, d.id, d.who?.name, d.money ? '' : d.what.toLowerCase()]); return a.map(key).sort().join() === b.map(key).sort().join(); };
export async function reread(said: string, before: { change?: string; deeds: Deed[] }, h: Hands): Promise<Answer | null> {
  const text = said.trim(), v = voiceFor(h.me.address, text), keep = blank(text, h.me.cleared); if (alarming(text, h.me)) return care(keep, h, v); if (!isRequest(text)) return null;
  // What waited in another language: the reader is asked about danger, and nothing else is heard of it (#183). Filed already, it stays as it was filed.
  if (english.only && !guard(text, h.me.people) && (await import('./other-tongue.ts').catch(() => undefined))?.inAnother(text, nearOne(text, h.me))) {
    const sent: Answer['sent'] = [], got = await understand(text, h, new Mask(h.me), sent); if (heardCare(got)) return { ...care(keep, h, v), sent };
    return !('reading' in got) || before.change ? null : { ...nothing(keep), abroad: true, sent, line: say('englishFirst', {}, plainVoice(v)) };
  }
  if (!h.me.whole && BEFOREHAND.test(text)) { const led = await (await import('./hour-before.ts')).rereadLed(text, before, h, v, keep); if (led !== undefined) return led; }
  await inTheirs(text, v, h.me);
  if (howMany(text, h.me.medicines) && guard(text, h.me.people) !== 'now') return before.change ? null : allOfToday(text, nothing(keep), v);
  if (guard(text, h.me.people)) return before.change ? null : await declined(text, h, v, keep) ?? null;
  const mask = new Mask(h.me), sent: Answer['sent'] = [], got = await understand(text, h, mask, sent); if (heardCare(got)) return { ...care(keep, h, v), sent }; if (!('reading' in got)) return null;
  const { reading } = got;
  if (!before.change) return carryOut(reading, text, h, mask, v, keep, sent);
  if (reading.acts.some((a) => a.do === 'care' || tooMany(a, text, h.me.medicines, namesOf(h.me)))) return care(keep, h, v);
  const plan = await resolve(reading, text, h, mask, v, sent);
  // Filed as heard, and read the same way now: there is nothing to say. A question is not worth raising either, because the first reading still stands.
  if (!plan.deeds.length || plan.question || same(before.deeds, plan.deeds)) return null;
  // A medicine rings on as the first reading left it, where the second one would silence it on words that are not clear.
  if (h.me.medicines?.some((m) => m.at) && plan.deeds.some((d) => d.do === 'drop' || d.left)) { const g = await stops(), x = g.firstHeard(plan.deeds, keep, h, v); if (x.kept || 'question' in g.stopSure(x.deeds, keep, h, v)) return null; plan.deeds = x.deeds; }
  if (h.me.medicines?.length && 'question' in (await meantOf()).whoMeant(plan.deeds, keep, h, v)) return null;
  // Which payment on record it takes the place of was asked with the first reading, or has to be asked: the first one stands.
  if (plan.deeds.some((d) => paysAgain(d) && !!h.pays?.(d).length)) return null;
  const must = against(plan.deeds, keep, h), done = await h.commit(plan.deeds, before.change), quiet = plainVoice(v), tell = (d: Deed[]) => d.map((x) => described(x, h, v)).join('; ');
  return { ...nothing(keep), state: 'done', line: say('rereadChanged', { before: tell(before.deeds), after: tell(plan.deeds) }, quiet), deeds: plan.deeds, change: done.change, sent, ...(must.length ? { must } : {}) };
}
