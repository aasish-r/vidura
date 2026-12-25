// Ten examples of "what usually happens to people", for the owner to read before it is switched on, each with its source. `node packages/engine/tools/usually.mjs`
// Every question in it is invented. The engine is the real one; only the reading of the question and its kind are given, so no model is asked.
import { USUAL } from '../../assistant/src/usually.ts';
import { demoEngine } from '../src/demo.ts';

const act = (m) => ({ do: 'choice', what: '', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '', ...m }), ASKED = [
  ['Should I try to finish painting the gate by Sunday?', { what: 'finish painting the gate' }], ['Can I get the photo album done in two evenings?', { what: 'the photo album' }],
  ['Should I say no to the wedding invitation from Divya for Saturday at 7?', { what: 'say no to the wedding', day: 'saturday', time: '19:00' }], ['Should I skip the office party tonight at 8?', { what: 'skip the office party', day: 'today', time: '20:00' }],
  ['Should I write to my old friend Kiran?', { what: 'write to Kiran' }], ['Should I call Divya after all these years?', { what: 'call Divya' }],
  ['Should I ask Arjun to help me with the sofa on Sunday at 11?', { what: 'ask Arjun to help', day: 'sunday', time: '11:00' }], ['Should I ask the neighbours to water the plants?', { what: 'ask the neighbours' }],
  ['Should I take the free trial of the music app?', { what: 'the free trial' }], ['Should I subscribe to the cooking magazine? 300', { what: 'the cooking magazine', amount: '300' }],
]; let n = 0;
for (const [said, m] of ASKED) {
  const relay = async (job) => (job === 'understand' ? { ok: true, out: { acts: [act(m)], unsure: 'none' } } : job === 'sort' ? { ok: true, out: { kind: 'everyday' } } : { ok: false, why: 'late' }), t = await demoEngine({ relay, tellsUsual: true }).say(said), u = USUAL.find((x) => t.line?.includes(x.line));
  console.log(`**${++n}. "${said}"**\nVidura: ${t.line}\n${u ? `Source: ${u.source.who}, ${u.source.year}, "${u.source.title}". ${u.source.found}` : 'Nothing about people is said here.'}\n`);
}
