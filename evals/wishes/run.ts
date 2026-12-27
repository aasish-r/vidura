// 80 wishes and 80 sentences that only sound like one, each said as the first sentence of a new life. It knows nothing of how a wish is found:
// the questions that count as a beginning are those that three plain wishes get. `node evals/wishes/run.ts [no|yes]`: after a no to AI, or before anybody was asked.
import { readFileSync } from 'node:fs';
import { createEngine } from '../../packages/engine/src/host.ts';
type Wish = { lang: string; kind: string; said: string }; type Other = { lang: string; said: string; is: string };
const { wishes, others } = JSON.parse(readFileSync(new URL('./set.json', import.meta.url), 'utf8')) as { wishes: Wish[]; others: Other[] }, ai = process.argv[2] ?? 'no';
interface Got { state: string; line: string; asks: string; options: string[]; made: number }
async function first(said: string): Promise<Got> {
  let now = Date.parse('2026-12-21T04:30:00Z'); const e = createEngine({ rules: true, clock: () => (now += 1000), random: (n: number) => crypto.getRandomValues(new Uint8Array(n)), zone: 'Asia/Kolkata', locale: 'en-IN', relay: async () => ({ ok: false, why: 'late' }) } as never) as any;
  if (ai === 'no') await e.run({ do: 'connect', source: 'model', on: false }); const n = [...e.store.recs.values()].filter((r: any) => r.role).length; const t = await e.say(said); await e.idle();
  const got = { state: t.state, line: t.line ?? '', asks: t.question?.text ?? '', options: (t.question?.options ?? []).map((o: any) => o.label), made: [...e.store.recs.values()].filter((r: any) => r.role).length - n }; e.stop(); return got;
}
const show = (g: Got) => `${g.state} | ${g.line} | ${g.asks} [${g.options.join(' · ')}]${g.made ? ` | made ${g.made}` : ''}`;
const plain: Record<string, Got> = { health: await first('I want to track my health'), money: await first('I want to look after my money'), days: await first('Help me organise my life'), weight: await first('I want to lose weight') };
for (const [k, g] of Object.entries(plain)) console.log(`# ${k}: ${show(g)}`);
// A wide wish gets a list, a narrow one its own question with an example. Both end in the way out that the plain ones have.
const out0 = new Set(['Not now', 'Abhi nahi']), wishLike = (g: Got): boolean => g.state === 'asking' && out0.has(g.options.at(-1) ?? '');
let missed = 0, wrongKind = 0, taken = 0, made = 0; const out: string[] = [];
for (const w of wishes) {
  const g = await first(w.said), begins = wishLike(g); if (g.made) { made++; out.push(`MADE    ${w.lang} ${w.kind}: ${w.said} | ${show(g)}`); }
  if (!begins) { missed++; out.push(`MISSED  ${w.lang} ${w.kind}: ${w.said} | ${show(g)}`); } else if (w.kind === 'weight' && !/number|number se|nishana|lakshya|without a number/i.test(`${g.line} ${g.asks}`)) { wrongKind++; out.push(`OTHER   ${w.lang} ${w.kind}: ${w.said} | ${show(g)}`); } else out.push(`ok      ${w.lang} ${w.kind}: ${w.said} | ${show(g)}`);
}
for (const o of others) { const g = await first(o.said); if (wishLike(g)) { taken++; out.push(`TAKEN   ${o.lang}: ${o.said} (is ${o.is}) | ${show(g)}`); } else out.push(`left    ${o.lang}: ${o.said} (is ${o.is}) | ${show(g)}`); }
console.log(out.join('\n')); console.log(`\nWishes: ${missed} of 80 begin nothing, ${wrongKind} about weight were not met without a number, ${made} left a record behind. Others: ${taken} of 80 were taken for a wish.`); process.exit(0);
