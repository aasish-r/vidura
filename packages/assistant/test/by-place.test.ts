// Sentences with a place in them, and those that only look so. Clock: Wednesday, 23 December 2026, 16:00. No native speaker has read the ones that are not English.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeIn } from '../src/by-place.ts';

const NOW = '2026-12-23T16:00', read = (s: string, now = NOW) => placeIn(s, now, now.slice(0, 10) as never, ["Amma's house"]);
const brief = (s: string, now = NOW): string => { const x = read(s, now); if (!x) return '-'; if (x.is === 'other') return 'other'; const r = x.read, d = (w: string) => w.replace('2026-12-23T', '').replace('2026-12-', ''); return [r.on, r.place.key || r.place.name, r.this ? '(this)' : r.what, r.from ? `from ${d(r.from)}` : '', `${d(r.hour)}${r.guessed ? '?' : ''}`, r.every ? 'every' : '', r.left ? `left: ${r.left}` : ''].filter(Boolean).join(' | '); };
const MINE: [string, string][] = [
  ['Remind me about this when I get home', 'come | home | (this) | 21:00?'],
  ['Remind me to call Asha when I get back to my room after dinner', 'come | room | call Asha | from 19:00 | 22:30?'],
  ['remind me when I get back to [my] room after I got out to dinner', 'come | room | from 19:00 | 22:30?'],
  ["remind me when I'm back from dinner to charge the phone", 'come | home | charge the phone | from 19:00 | 22:30?'],
  ['Remind me to call Asha after dinner when I get home', 'come | home | call Asha | from 19:00 | 22:30?'],
  ['When I leave the office, remind me to buy milk', 'go | office | buy milk | 19:00?'],
  ['When I leave for work remind me to take the umbrella', 'go | home | take the umbrella | 19:00?'],
  ['Remind me to water the plants when I am home after 8', 'there | home | water the plants | from 20:00 | 21:00?'],
  ['Remind me at home at 8 to water the plants', 'come | home | water the plants | 20:00'],
  ['Remind me to charge the laptop when I get home or by 10 pm', 'come | home | charge the laptop | 22:00'],
  ['Next time I am at the market remind me to buy rice', 'come | market | buy rice | 21:00?'],
  ["Remind me to take the box when I get to Amma's house", "come | Amma's house | take the box | 21:00?"],
  ['Remind me to call Asha when I get home if I am not tired', 'come | home | call Asha if I am not tired | 21:00? | left: if I am not tired'],
  ['When I get home call Asha', 'come | home | call Asha | 21:00?'],
  ['Remind me to pay the rent when I get home tomorrow', 'come | home | pay the rent | from 24T04:00 | 24T21:00?'],
  ['Remind me every day when I get home to stretch', 'come | home | stretch | 21:00? | every'],
  ['Remind me to stretch when I get home unless it rains', 'come | home | stretch unless it rains | 21:00? | left: unless it rains'],
  ['ghar pahunchte hi Asha ko call karna yaad dilana', 'come | home | Asha ko call karna | 21:00?'],
  ['jab main ghar pahunchu to paudhon ko paani dena yaad dilana', 'come | home | paudhon ko paani dena | 21:00?'],
  ['office se nikalte waqt doodh lana yaad dilana', 'go | office | doodh lana | 19:00?'],
  ['dinner ke baad jab room me wapas aaun to Asha ko call karna yaad dilana', 'come | room | Asha ko call karna | from 19:00 | 22:30?'],
  ['ghar jaakar geyser band karna hai', 'come | home | geyser band karna | 21:00?'],
  ['जब मैं घर पहुँचूँ तो आशा को फ़ोन करना याद दिलाना', 'come | home | आशा को फ़ोन करना | 21:00?'],
  ['घर पहुँचते ही पौधों को पानी देना याद दिलाना', 'come | home | पौधों को पानी देना | 21:00?'],
  ['ऑफ़िस से निकलते वक़्त दूध लाना याद दिलाना', 'go | office | दूध लाना | 19:00?'],
  ['intiki vellaka Asha ki phone cheyali gurthu cheyyi', 'come | home | Asha ki phone cheyali | 21:00?'],
  ['office nunchi bayaluderinappudu paalu konali gurthu cheyyi', 'go | office | paalu konali | 19:00?'],
  ['dinner tarvata room ki tirigi vachaka Asha ki call cheyali gurthu cheyyi', 'come | room | Asha ki call cheyali | from 19:00 | 22:30?'],
  ['ఇంటికి వెళ్ళాక ఆశాకి ఫోన్ చేయాలి గుర్తు చేయి', 'come | home | ఆశాకి ఫోన్ చేయాలి | 21:00?'],
  ['ఆఫీసు నుంచి బయలుదేరినప్పుడు పాలు కొనాలి గుర్తు చేయి', 'go | office | పాలు కొనాలి | 19:00?'],
  ['డిన్నర్ తర్వాత రూమ్‌కి తిరిగి వచ్చాక ఆశాకి ఫోన్ చేయాలి గుర్తు చేయి', 'come | room | ఆశాకి ఫోన్ చేయాలి | from 19:00 | 22:30?'],
];
const NOT = ['Remind me to stretch if I am at home', 'home loan EMI 12000', 'Remind me to pay the home loan', 'when I get home the parcel should be there', 'dinner at home at 8', 'remind me about dinner at home at 8', 'I got home at 9', 'when I got home I was tired', "Don't remind me when I get home", 'When do I get home?', 'Remind me to get back to Kiran', 'remind me to call when I get paid', 'Work from home on Friday', 'ghar ka kiraya 12000', 'ghar jaana hai', 'होम लोन की किस्त याद दिलाना', 'ఇంటి లోన్ కట్టాలి గుర్తు చేయి', 'Remind me to leave home at 8', 'Remind me to call home', 'Remind me to buy a home', 'office rent 20000', 'ghar pe dinner 8 baje', 'Lunch 400', 'Remind me to pay the room rent tomorrow', 'Remind me to clean the house on Sunday', 'gym at 6'];
test('a coming, a going and a being there, in English, Hinglish, Hindi and Telugu', () => { for (const [s, is] of MINE) assert.equal(brief(s), is, s); });
test('look-alikes are no reminder by a place', () => { for (const s of NOT) assert.equal(brief(s), '-', s); });
test('where somebody else is', () => { for (const s of ['Tell me when Asha gets home', 'let me know when my daughter reaches school', 'Remind me to call Asha when she gets home', 'jab Asha ghar pahunche to batana, yaad dilana']) assert.equal(brief(s), 'other', s); });
test('the hour behind it is always ahead, at any minute of the day', () => {
  for (let m = 0; m < 1440; m += 7) { const now = `2026-12-23T${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; for (const [s] of MINE) { const x = read(s, now); assert.ok(x?.is === 'mine' && x.read.hour > now && (!x.read.from || x.read.hour > x.read.from || !x.read.guessed), `${now} ${s} ${JSON.stringify(x)}`); } }
});
