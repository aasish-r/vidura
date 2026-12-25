// "Took Telma 40 tablets": forty tablets, or a tablet that is called Telma 40? When somebody says that they were taken and the figure can be a count, the page with the numbers comes. One page too many costs a tap.
// A wish or a plan ("every day", "remind me") keeps the figure in the name (medicine.ts). Decided by the lead. No clinician and no native speaker has read these words.
import { plain } from './meals.ts';

export const TABLETS = '(?:tablets?|tabs|pills?|capsules?|goli\\w*|gooli\\w*|golee\\w*|tabletlu|tabletulu|tabletalu|tabletllu|matra\\w*|maatra\\w*|billa\\w*|mathira\\w*|maathira\\w*|pastillas?|comprimidos?|capsulas?|comprimes?|pilules?|cachets?|gelules?|tabletten?|pillen?|kapseln?|compress[ae]|pillol[ae]|pasticc?hi?[ae]|pastigli[ae]|tabletas?)', MANY = /^(?:tablets|tabs|pills|capsules|goliy\w+|golee?yan\w*|tabletlu|tabletulu|tabletalu|tabletllu|matralu|maatralu|billalu|pastillas|comprimidos|capsulas|comprimes|pilules|cachets|gelules|tabletten|pillen|kapseln|compresse|pillole|pastiglie|tabletas)$/;
export const TOOK = new RegExp(`(?<!\\p{L})(?:${['took|taken|had|ate|eaten|swallowed|popped|downed', '(?:kha|khaa|nigal|gatak|le|kha k?e) (?:li|lee|liya|liye|liy[ae] hai|chuk[aei]|gay[aei]|dal[aei]|daal[aei])|khal[ie]|khaliya|khai|khayi|khaa?yi hai', 've+su?ku\\w*|ves(?:uk|k)unn\\w*|vesesuk\\w*|te*i*suk?unn\\w*|tisesuk\\w*|minges\\w*|mingin\\w*|ming(?:a|aa)nu', 'he tomado|me (?:he )?tom\\w+|tome|trague|tomado|tomei|engoli\\w*|tomou', 'pris(?:e|es)?|avale\\w*', 'genommen|geschluckt|nahm', 'pres[oaie]|ingoiat\\w+|ho mandato giu', 'sa+ppitt\\w*|sa+ppitu\\w*|po+tt\\w*|kazhich\\w*|kalicc\\w*'].join('|')})(?!\\p{L})`, 'u');
/** The same in the languages where the list above has no word for it, and the passive. */
export const TOOK_TOO = new RegExp(`(?<!\\p{L})(?:${['ghetal\\w*', 'khall[aeiy]\\w*', 'kheye\\w*', 'niyechh\\w*', 'khai lid\\w*', 'gali g\\w*', 'lidh[aei]\\w*', 'tegedu\\w*', 'nungid\\w*', 'ka[lz]h?i?chchu\\w*', 'chappitt\\w*', 'vilungin\\w*', '(?:le|kha|nigal|gatak) (?:lin?|lian)', '(?:baar|bar) li(?:ya)?', 'have been taken', 'pris(?:e|es)', 'prese'].join('|')})(?!\\p{L})`, 'u');
/** A plan, somebody's rule, a course over days, or something else that is done with them. */
const PLAN = /(?<!\p{L})(?:every|daily|each|remind\w*|should|will|would|have to|need to|roz|rozana|har|yaad|prati|rojoo?|cada|todos|todas|chaque|tous|toutes|jeden|jede|taglich|ogni|not|never|didn'?t|haven'?t|nahi+n?|ledu|no|nao|pas|nicht|kein\w*|non|bought|buy|ordered|order|left|remaining|in all|total|week|weeks|month|months|days|din|kinds|refill\w*|strip of|box of|pack of)(?!\p{L})/u, FEW = /^(?:a|an|one|my|the|this|that|his|her|1|2|3|4|two|three|half|ek|do|teen|ok|oka|okati|rendu|mera|meri|apni|na|naa|un|una|uno|mi|dos|um|uma|minha|meu|dois|duas|une|ma|mon|deux|le|la|il|lo|ein|eine|einen|meine|zwei|due|mia)$/;

/** Does somebody say that something was taken? */
export const tookSaid = (text: string): boolean => TOOK.test(plain(text));
export function tookMany(text: string): boolean {
  const s = plain(text), found = [...s.matchAll(/\d+(?:[.:/]\d+)*(?:mg|mcg|ml|iu)?|[\p{L}']+/gu)], w = found.map((m) => m[0]), tablet = new RegExp(`^${TABLETS}$`), at = TOOK.exec(s); if (!at || PLAN.test(s)) return false;
  return w.some((x, i) => {
    if (!/^\d{2,3}$/.test(x) || +x < 10 || +x > 200) return false; const j = [i + 1, i + 2].find((k) => tablet.test(w[k] ?? '') && !/[,;.!?]/.test(s.slice(found[i].index + x.length, found[k].index)) && !/^(?:hai|tha|thi|is|was|and|aur|es|est|ist|y|e|et|und)$/.test(k > i + 1 ? w[i + 1] : '')), before = tablet.test(w[i - 1] ?? '') && !/[,;.!?]/.test(s.slice(found[i - 1].index, found[i].index)) && (!w[i + 1] || TOOK.test(s.slice(found[i + 1].index).split(/\s+/).slice(0, 2).join(' '))); if (j === undefined && !before) return false;
    if (/^(?:mg|mcg|ml|iu|g|units?|am|pm|baje|o'?clock|uhr|heures?|gantala\w*)$/.test(w[i + 1] ?? '') || /^(?:at|um|alle|las|a|as|b|d|k|q|bi|di|vitamin)$/.test(w[i - 1] ?? '') || new RegExp(`(?:^|[^\\p{L}])\\p{L}{1,3}${x}(?!\\d)`, 'u').test(s)) return false;
    // "My Telma 40 tablet", "2 Telma 40 tablets": how many was said, or it is one.
    const own = w.slice(Math.max(0, i - 3), i), few = own.findLast((y) => FEW.test(y)); if (few && /^(?:[1-4]|two|three|do|teen|rendu|dos|dois|duas|deux|zwei|due)$/.test(few) && own.indexOf(few) < own.length) return own.at(-1) === few; if (few && own.at(-1) !== few && !MANY.test(w[j ?? i - 1] ?? '')) return false; return true;
  });
}
/** "I took 5 tablets", "paanch goli li", "2 Metformin": how many were taken. Never the hour of a dose, and never a sum of money (#84 c). A strength ("Telma 40", "5 mg"), an hour ("5 baje", "at 5", "the 5 o'clock tablet") and a piece of a name are no count. `names`: the medicines on record. `rest`: the words without it. */
export function countOf(text: string, names: string[] = []): { n: number; rest: string } | undefined {
  const s = plain(text).replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)), took = (x: string): boolean => TOOK.test(x) || TOOK_TOO.test(x) || LI.test(x); if (!took(s) || NOT_COUNTED.test(s)) return undefined; const w = s.match(/\p{L}+\d+|\d+(?:[.:/]\d+)*(?:mg|mcg|ml|iu|am|pm)?|[\p{L}']+|[,;.!?]/gu) ?? [], tablet = new RegExp(`^${TABLETS}$`), own = names.map((n) => plain(n).split(/\s+/)), named = (x: string): boolean => own.some((n) => n.some((y) => y === x && y.length > 2 && !tablet.test(y)));
  for (const [i, x] of w.entries()) {
    const n = /^\d{1,2}$/.test(x) ? +x : COUNTS.findIndex((r) => r.test(x)) + 2, front = w[i - 1] ?? '', next = w[i + 1] ?? ''; if (n < 2 || named(front) || (/^\d\d/.test(x) && /^\p{L}{4,}$/u.test(front) && !TOOK.test(front) && !tablet.test(front) && !LEADS.test(front)) || (!/^\d/.test(x) && !tablet.test(next) && !named(next) && !/^(?:of|bp|more|extra)$/.test(next)) || own.some((y) => y.includes(x) && y.includes(front)) || BY_HOUR.test(front) || NO_COUNT.test(next)) continue;
    if (/^(?:my|the)$/.test(front) && /^(?:tablet|pill|capsule)$/.test(next)) continue;   // "my 8 tablet" is the one of eight
    const j = [1, 2, 3, 4].find((k) => tablet.test(w[i + k] ?? '')), between = w.slice(i + 1, i + (j ?? 1)); if ((j && !between.some((y) => /^[,;.!?\d]|^(?:hai|and|aur|y|e|et|und|at|on)$/.test(y) || took(y))) || named(next) || (tablet.test(front) && took(w.slice(i + 1, i + 3).join(' ')))) return { n, rest: [...w.slice(0, i), ...w.slice(i + 1)].join(' ') };
  }
  return undefined;
}
/** "Paanch goli li". */
const LI = new RegExp(`(?<!\\p{L})${TABLETS} (?:li|lin|liya|liye|lian|laiyan)(?!\\p{L})`, 'u');
const BY_HOUR = /^(?:at|by|around|um|gegen|alle|las|a|as|vitamin|day|for|[bcdk])$/, NO_COUNT = /^(?:mg|mcg|ml|iu|g|units?|am|pm|baje|bje|baj|o|o'?clock|uhr|h|heures?|horas?|ore|gant\w*|mani\w*|vaje|vage|ki|ka|ke|wali|vali|ko|days?|times?|baar|weeks?|months?|hours?|hrs?|minutes?|mins?|years?|din|veces|vezes|fois|mal|volte)$/;
const NOT_COUNTED = /(?<!\p{L})(?:not|never|didn'?t|haven'?t|bought|buy|ordered|left|remaining|photos?|pictures?|out of (?:the|my))(?!\p{L})/u;
/** "Telma 40 tablet", also where Telma is on no record: a word and two figures are a name. After one of these they are how many. */
const LEADS = /^(?:about|around|nearly|almost|over|like|maybe|just|already|total|aaj|abhi|today|maine|mainne|these|those|swallowed|popped|tome|tomei)$/;
/** Two to nine, as `plain` spells them. A list of its own: the one for hours has "hat" and "na" in it, and "Er hat Tabletten genommen" counts nothing. */
const COUNTS = ['two|do|don|rendu|irandu|rentu|dos|dois|duas|deux|zwei|due|dui', 'three|teen|tin|munru|moonu|mudu|moodu|muru|tres|trois|drei|tre', 'four|char|chaar|nalugu|naalu|nalu|nanku|nalku|cuatro|quatro|quatre|vier|quattro', 'five|panch|paanch|paach|pach|aidu|aintu|ainthu|anju|anchu|cinco|cinq|funf|cinque', 'six|chhe|che|chhah|chha|chah|aaru|aru|seis|sechs|sei', 'seven|saat|sat|edu|yedu|elu|ezhu|siete|sete|sept|sieben|sette', 'eight|aath|ath|enimidi|yenimidi|ettu|entu|ocho|oito|huit|acht|otto', 'nine|nau|tommidi|thommidi|onpatu|ombathu|onbathu|nueve|nove|neuf|neun'].map((x) => new RegExp(`^(?:${x})$`));

/** Who took it, by the form of the sentence and not by a list of relatives (#86, row 15): "My friend took his Metformin", "the dog ate it", "dost ne li", "mi amigo tomó", "mein Mann hat ... genommen". `me`: whoever speaks. Nothing where nobody is named: "Took Metformin" is one's own as ever. `about`: words of the medicine, and then only the part that has them counts. No native speaker has read these words. */
export function whoTook(said: string, about: string[] = []): 'me' | 'other' | undefined {
  const parts = said.normalize('NFC').replace(/[’‘]/g, "'").split(/[,;:.!?।()\n–—]+|(?<!\p{L})(?:and|but|because|so|while|when|then|that|aur|lekin|phir|y|pero|e|mas|et|mais|und|aber|dass|ma|che|que)(?!\p{L}|')/iu).map((x) => x.trim()).filter(Boolean), mine = about.map((x) => plain(x)).filter((x) => x.length > 2), of = parts.map((x) => takerOf(x, mine));
  // "My friend came and took his Metformin": whoever stands in the part before is still meant.
  of.forEach((x, i) => { if (x === undefined && i && ATE.test(parts[i]) && ATE.exec(parts[i])!.index === 0 && SOMEONE.test(parts[i - 1]) && !NO_ONE.test(parts[i - 1])) of[i] = 'other'; });
  const named = parts.flatMap((x, i) => (mine.some((w) => plain(x).split(/[^\p{L}\d]+/u).includes(w)) && (of[i] || ATE.test(x)) ? [of[i]] : [])), all = named.length ? named : of; return all.includes('other') ? 'other' : all.includes('me') ? 'me' : undefined;
}
const ATE = /(?<!\p{L})(?:took|taken|had|ate|eaten|swallowed|popped)(?!\p{L})/iu, I = /^(?:i|i['’]?ve|iv|i['’]?d|we|we['’]?ve|me|myself|maine|mainne|main|mai)$/i, HELPER = /^(?:has|have|had|just|already|also|finally|now|then|again|only|even|actually|really|too|today|tonight|yesterday|always|never|not|both|all|did|didn't|hasn't|haven't|accidentally|probably|the|a|an|my|our|this|that|these|those|at|\d+|[ap]m)$/i;
const OWNER = /^(?:my|our|the|a|an|his|her|their|your|some|this|that)$/i, BEFORE = /^(?:in|on|at|after|before|with|without|from|for|by|during|of|since|until|to|as|per)$/i, THEY = /^(?:he|she|they|who|someone|somebody|everyone|everybody|nobody|you|he's|she's|they've|he'd|she'd)$/i;
/** Neither a person nor an animal: a time, a meal, or the medicine itself. */
const NO_ONE = /(?<!\p{L})(?:morning|afternoon|evening|night|noon|midday|breakfast|lunch|dinner|supper|tea|coffee|food|meal|snack|day|time|hour|minutes?|week|moment|dose|doctor's|water|milk|head|stomach|reminder|alarm|phone|tablets?|pills?|capsules?|medicines?|meds|one|ones|last|first|second|other|usual)(?!\p{L})/iu, SOMEONE = /^(?:my|our|the|a|his|her) \p{L}+ (?:came|went|was|is|has|got|woke|came\b.*|called|visited)|^(?:he|she|they) /iu;
/** The third person, where the verb itself says so. */
const THIRD = /(?<!\p{L}|')(?:tomó|tomou|tomaron|tomaram|(?:ha|han) tomado|(?:a|ont) (?:déjà |bien |enfin )?(?:pris|avalé)|hat .*(?:genommen|geschluckt)|(?:ha|hanno) (?:già |appena )?preso|\p{L}*(?:kunn?a+[dr]u|kundi|kunn?a+yi)|(?:sa+pp?i?t+|po+tt|edu[td]h*t*)(?:a+[nrl]|a+nga)|\p{L}*(?:కున్నాడు|కుంది|కున్నారు)|\p{L}\p{M}*[\p{L}\p{M}]*(?:ட்ட|த்த)(?:ார்|ாள்|ான்|ாங்க)[\p{L}\p{M}]*)(?!\p{L}|\p{M})/iu;
const FIRST = /(?<!\p{L}|')(?:i(?:'ve)? (?:(?:have|had|just|already|also|finally|did|not|didn't|never|only|even|actually|really) )*(?:took|taken?|had|ate|swallowed|skipped|missed)|(?:maine|mainne|mene|मैंने|हमने|humne|hamne)|j'ai (?:déjà |bien |enfin )?pris|ich habe(?!.*gegeben)|he tomado|tomé|tomei|ho (?:già |appena )?preso)(?!\p{L}|\p{M})/iu;
/** "Dost ne li", "मेरे दोस्त ने ली". French and Italian have a "ne" of another kind. */
const NE = /([\p{L}\p{M}]+) (?:ne|ने)(?= .*(?<!\p{L})(?:l(?:i|ee|iya|iye|e li|e liya)|kha\w*|nigal\w*|ली|लिया|लीं|लिए|खा[\p{L}\p{M}]*|निगल[\p{L}\p{M}]*)(?!\p{L}|\p{M}))/iu, NE_ME = /^(?:mai|main|mein|hum|ham|je|j|tu|il|elle|on|non|me|मैं|हम)$/iu;
function takerOf(s: string, mine: string[]): 'me' | 'other' | undefined {
  if (/(?<!\p{L})(?:maine|मैंने)(?!.* (?:d[ie]|diya|khila\w*|दी|दिया|खिला\p{M}*)(?!\p{L}|\p{M}))/iu.test(s) || (FIRST.test(s) && !/(?<!\p{L})(?:maine|मैंने)(?!\p{L})/iu.test(s))) return 'me';
  const ne = NE.exec(s)?.[1]; if (ne && !NE_ME.test(ne)) return 'other'; if (THIRD.test(s)) return 'other';
  if (/(?<!\p{L})taken by (?!me(?!\p{L}))/iu.test(s)) return 'other';
  const verb = ATE.exec(s); if (!verb || (/^taken$/i.test(verb[0]) && !/(?:has|have|had|'ve|'s)(?: \p{L}+){0,2} $/iu.test(s.slice(0, verb.index)))) return undefined;   // "Metformin taken"
  const w = s.slice(0, verb.index).match(/[\p{L}\p{M}\d']+/gu) ?? [];
  for (let i = w.length - 1; i >= 0; i--) {
    const x = w[i]; if (I.test(x)) return 'me'; if (THEY.test(x)) return 'other'; if (HELPER.test(x) || mine.includes(plain(x))) continue; if (NO_ONE.test(x) || new RegExp(`^${TABLETS}$`, 'u').test(plain(x))) return undefined;
    // A noun that somebody owns, or that has its article, and that no small word leads in: "my friend", "the dog", and not "after the meeting". A name is written large, or stands first.
    const at = [i - 1, i - 2, i - 3].find((k) => k >= 0 && OWNER.test(w[k])); if (at !== undefined) return BEFORE.test(w[at - 1] ?? '') ? undefined : 'other'; return i === 0 ? (OPENS.test(x) ? undefined : 'other') : /^\p{Lu}/u.test(x) && !BEFORE.test(w[i - 1]) ? 'other' : undefined;
  }
  return undefined;
}
/** What may stand first and names nobody. */
const OPENS = /^(?:yes|yeah|yep|ok|okay|done|no|sorry|oh|hey|hi|well|good|great|right|please|note|also|once|twice|late|early|earlier|later|afterwards|here|there|got|so|and|but|still|almost|nearly|half|two|three|four|five|both|haan?|ji|forgot|woke)$/i;
