// "Remind me about this when I get home", "ghar pahunchte hi Asha ko call karna yaad dilana", "ఇంటికి వెళ్ళాక గుర్తు చేయి": a reminder that a place may bring forward.
// What is understood stands here as a list. A sentence that is not on it is read as any other, and what is left over of one that is on it is asked about.
// A place alone is not enough ("home loan", "dinner at home at 8"): somebody has to come, go or be there, and it has to be the person themselves.
// No native speaker has read the words that are not English.
import { addDays, type ByPlace, type Clock, type Day, hourBehind, type Meal, MEAL_FROM, minWall, wall, type Wall, wallMin } from '@vidura/core';
import { later } from './later.ts';
import { norm } from './medicine.ts';
import { reminds } from './remind.ts';

/** `key`: one of the places everybody has, or empty for a name of their own. `name`: as they said it. */
export interface PlaceSaid { key: string; name: string }
export interface PlaceRead {
  place: PlaceSaid; on: ByPlace['on']; back: boolean;
  /** Without the place, the time and the asking. Empty: nobody said what. `this`: "about this". */
  what: string; this?: true;
  from?: Wall; hour: Wall; guessed: boolean;
  /** "Every day when I get home". */ every?: true;
  /** Words that say when, and that nobody understood. */ left?: string;
  /** The sentence without the place, for whatever may not wait for one. */ rest: string;
}
/** `other`: it asks where somebody else is. */
export type PlaceSays = { is: 'mine'; read: PlaceRead } | { is: 'other' };

const L = '(?<![\\p{L}\\p{M}\\d])', R = '(?![\\p{L}\\p{M}\\d])';
/** Each as it is said in Latin letters, and as the scripts come out in them. */
const NAMES: Record<string, string> = {
  home: 'home|house|place|ghar|hom|inti|illu|intlo', room: 'room|kam(?:a)?r[ae]|rum|roomu|rumu|gadi', office: 'office|work|workplace|o(?:ph|f+)is(?:u)?|a(?:ph|f+)is(?:u)?|officeu|daph?tar|daftar', hostel: 'hostel|hastal|hostal|hastel', flat: 'flat|apartment|phlait|phlat',
  gym: 'gym|jim', college: 'college|kalej|kaleji|university|campus', school: 'school|skul|iskul', market: 'market|supermarket|ba+za+r|markit|marketu|mandi|market yard', shop: 'shop|store|dukaa?n|kottu', library: 'library|laibreri', station: 'station|railway station|steshan', airport: 'airport',
};
const COMMON = Object.keys(NAMES);
/** What everybody calls so is no secret, and hiding it from a reader would spoil "home loan". */
export const isCommonPlace = (name: string): boolean => COMMON.includes(keyOf(name));
export const keyOf = (name: string): string => { const n = norm(name).replace(/^(?:my|the|our|apn[ea]|mer[ea]|naa?) /, ''); return COMMON.find((k) => new RegExp(`^(?:${NAMES[k]})$`, 'u').test(n)) ?? ''; };
const MEALS: Record<Meal, string> = { breakfast: 'breakfast|na+sh?ta|na+shte|brekphast|tiffin|tiphin', lunch: 'lunch|lanch|dopahar (?:ke|ka) kha+n[ae]|madhyahna bhojanam', dinner: 'dinner|supper|dinar|din+ar|ra+t (?:ke|ka) kha+n[ae]|khana khane|khane|khana|ratri bhojanam|bhojanam' };
const MEAL = Object.values(MEALS).join('|'), EVENT = `(?:${MEAL}|the (?:film|movie|party|concert|show|match)|a (?:film|movie|walk|run)|(?:film|movie|party|walk|run|shopping|class|classes|tuition|the gym|gym|work|office|drinks|coffee))`;

const make = (own: string) => {
  const names = [...Object.values(NAMES), ...(own ? [own] : [])].join('|'), PL = `(?:(?:my|the|our) )?(?:own )?(?<p>${names})`, I = "(?:i am|i'm|im|i have|i've|i)";
  const WHEN = "(?:the next time|next time|when(?:ever)?|once|as soon as|the (?:moment|minute|second)|after)";
  const pl = () => PL.replace('?<p>', () => '?:');
  const EN_EVENT = `(?: (?:from|after) (?:${I} (?:go|got|get|went|gone|been|had|have|eat|ate|finish|finished|come back|step|stepped)?(?: back)?(?: out)?(?: (?:to|for|from|with))? ?)?(?:(?:my|our|the) )?(?<e>${EVENT})(?: out)?)?`;
  const H = `(?:(?:apn[ea]|mer[ea]) )?(?<p>${names})`, HP = '(?: (?:pe|par|me|men|mein|mai|ko))?', HB = '(?: (?:wa+pas|va+pas|wapis|vapis|laut(?: ?(?:kar|ke))?|dobara))?', HE = `(?:(?<e>${EVENT})(?: (?:se|ke ba+d|kar ke|karke|kha ?ke|kha ?kar|khaakar))? )?`;
  const PAH = '(?:pah?u+n?ch|pah?o+n?ch|poh?o+n?ch|pau+nch)', T = `(?<p>${names})(?: ?(?:ki|ku|loki|lo))?`, TB = '(?: (?:tirigi|malli|venakki|marala))?', TE = `(?:(?<e>${EVENT})(?: (?:tarvata|taruvata|tharvatha|tarvatha|ayyaka|ayaka|chesaka|tini|nunchi|ki velli))? )?`;
  const TV = '(?:ve+l+h?|ve+ll?|che+r|vach+h?|ra+|po+)[\\p{L}]*', TEND = '(?:a+ka|akka|ina ?ap+udu|inap+udu|a+ga+ne|ga+ne|ina (?:taruvata|tarvata|tharvatha|tarvatha|ventane|vent(?:a)?ne))';
  const all: [ByPlace['on'], string][] = [
    // Leaving for work is leaving home.
    ['go', `${WHEN} ${I} (?:leave|left|leaving|set off|start|head)(?: (?:the |my )?(?:home|house))? for (?:the |my )?(?:${names})(?<h>)`],
    ['go', `${WHEN} ${I} (?:leave|left|leaving|exit|(?:get|go|come|step|walk|head|going|getting|stepping|heading) out of|get off)(?: from)? ${PL}(?: today| tonight)?`],
    ['come', `${WHEN} ${I}(?: just)?(?: (?:get|got|getting|reach|reached|reaching|come|came|arrive|arrived|return|returned|enter|walk|go|gone|am))?(?: (?<b>back))?(?: (?:to|at|in|into|home to|inside))? ${PL}(?: (?<b2>back|again))?${EN_EVENT}`],
    ['come', `${WHEN} ${I}(?: (?:get|got|come|came|return|returned|am))? (?<b>back)(?: (?:from|after) (?:${I} (?:go|got|get|went|gone|been|had|have|eat|ate|finish|finished)?(?: out)?(?: (?:to|for|from))? ?)?(?:(?:my|our|the) )?(?<e>${EVENT})(?: out)?)?${R}`],
    ['go', `(?:(?:jab|jaise hi|jaise)(?: bhi)? )?(?:(?:main|mai|hum) )?${H} se (?:ba+har )?(?:nik(?:a)?l|chal|ja)[\\p{L}]*(?: (?:wa(?:q|k)t|va(?:q|k)t|samay|time|hi|par|pe|ke ba+d|to|toh|tab|jau[\\p{L}]*|raha hu[\\p{L}]*|rahi hu[\\p{L}]*|lagu[\\p{L}]*))+`],
    ['go', `(?:jab|jaise hi|jaise)(?: bhi)? (?:(?:main|mai|hum) )?${H} se (?:ba+har )?(?:nik(?:a)?lu?n?|nik(?:a)?loon|chalu+n?|ja+u+n?)${R}(?: (?:to|toh|tab))?`],
    ['come', `(?:jab|jaise hi|jaise)(?: bhi)? (?:(?:main|mai|hum) )?${HE}(?:jab )?(?:(?:main|mai) )?${H}${HP}(?<b>${HB})(?: (?:${PAH}[\\p{L}]*|a+(?:u+n?|oon|ta|ti|te|)|ja+(?:u+n?|oon)|lau?t[\\p{L}]*))(?: (?:ja+u*n?|jaoon|gaya|gayi|hu[\\p{L}]*))?${R}(?: (?:to|toh|tab))?`],
    ['come', `${HE}${H}${HP}(?<b>${HB}) (?:${PAH}(?:a?te|a?t[ei]|a?ne)?|a+(?:te|ne)|ja+(?:te|ne)|lau?t(?:a?te|a?ne)) (?:hi|par|pe|ke ba+d|ke bhaad)${R}`],
    ['come', `${HE}${H}${HP}(?<b>${HB}) (?:${PAH} ?(?:kar|ke)|a+ ?(?:kar|ke)|ja+ ?(?:kar|ke)|lau?t ?(?:kar|ke))${R}`],
    ['go', `(?<p>${names})(?:lo)? ?(?:nunchi|nundi|nunci|numchi)(?: (?:bayat[\\p{L}]*|bayalu))? [\\p{L}]*${TEND}${R}`],
    ['come', `${TE}(?:(?:nenu|naa|na) )?${T}(?<b>${TB}) ${TV}${TEND}${R}`],
  ];
  return { mine: all.map(([on, s]) => [on, new RegExp(`${L}(?:${s})`, 'u')] as const), at: new RegExp(`${L}at (?:(?:my|the) )?(?<p>${names})${R}`, 'u'),
    // Somebody else comes or goes, and it asks to be told.
    other: new RegExp(`${L}(?:${WHEN} (?!i )(?:my |the )?[\\p{L}']+(?: [\\p{L}']+)? (?:gets|reaches|comes|arrives|leaves|returns|is|goes|has (?:reached|left|come)|get|reach|come|leave|are|arrive)(?: back)?(?: (?:to|at|in|into|from|out of))? ${pl()}|(?:jab )?(?!main |mai |hum )[\\p{L}]+ (?:${names})(?: (?:pe|par|me|mein|se))? (?:${PAH}(?:e|en|egi|ega|i|a)|nik(?:a)?l(?:e|en|i|a)|a+(?:ye|e|yegi|yega))(?: (?:ja+ye|jaye|gaya|gayi|to|toh|tab))*|[\\p{L}]+ (?:inti|illu|office|aphisu?|room)(?: ?(?:ki|ku|nunchi|nundi))? (?:cheri|vell?i|ve+l+i|vach+i)te)${R}`, 'u') };
};
const plainForms = later(() => make(''));

const ASK = new RegExp(`${L}(?:(?:(?:can|could|will|would) you )?(?:(?:please|pls|plz) )?(?:remind me(?: again)?(?: (?:to|about|that|of))?|(?:do not|don't|dont) (?:let me )?forget(?: to)?|(?:set|make|give me|create|add) (?:a |the )?(?:reminder|alarm)(?: (?:to|for|about))?|ping me(?: to)?|(?:tell|alert|notify) me(?: to| about)?|let me know(?: to| about)?)|(?:mujhe |muje |mereko )?(?:yad|yaad) (?:dil|kar|dila)[\\p{L}]*(?: (?:dena|do|de|dijiye|dijiyega|na))*|(?:remind|reminder)(?: (?:kar|kr|laga|de|do|set)[\\p{L}]*)*(?: (?:dena|do|de))?|(?:naa?ku )?(?:gurt?h?u|gurtu|gnapaka[\\p{L}]*) ?(?:che[\\p{L}]*|cheyyi|cheyi|chey|pettu)?(?: andi)?)${R}`, 'gu');
const FILL = `(?:please|pls|plz|kindly|hey|hi|ok|okay|vidura|and|or|then|so|to|that|about|of|for|also|just|mujhe|muje|muje|mujhko|zara|jara|bhai|yaar|toh|tab|aur|ki|naku|naaku|andi|ani|sir|madam|thanks|thank you|,|\\.|;|!|\\?)`;
const HEAD = new RegExp(`^(?:${FILL} )+`, 'u'), TAIL = new RegExp(`(?: ${FILL})+$`, 'u');
const DO = /^(?:call|phone|ring|buy|renew|fix|clean|wash|water|return|collect|pick|print|submit|repair|replace|prepare|pack|reply|apply|get|pay|book|text|send|order|finish|write|read|visit|meet|plan|move|take|check|file|post|make|cook|sort|learn|update|drink|eat|feed|lock|bring|carry|ask|tell|charge|switch|turn|put|start|open|close|empty|message|give|do|look|search|iron|fold|study|practise|practice) /u, TO_DO = /(?:[\p{L}]{2,}n[aei](?: (?:hai|he|h|hain))?|[\p{L}]{2,}a+li)$/u;
const REFUSED = /(?<!\p{L})(?:(?:do not|don't|dont|never|no need to|stop|cancel|delete|remove) (?:\p{L}+ ){0,2}(?:remind|reminder|reminding|alarm)|(?:yaad|yad) (?:mat|na|nahi)|(?:gurt?h?u|gurtu) (?:cheyyaku|cheyaku|cheyoddu|cheyyoddu|vaddu))/u;
const TIME = new RegExp(`${L}(?:(?<w>at|by|before|after|past|till|until|around|latest by) )?(?:(?<part>raat|rat|shaam|sham|sayantram|ratri) )?(?:ko )?(?<h>\\d{1,2})(?:[:.](?<m>\\d\\d))?(?: ?(?<ap>am|pm|a\\.m\\.?|p\\.m\\.?|o'clock|baje|bje|gantalaki|gantalaku|gantala))?(?: (?<w2>ke ba+d|tarvata|taruvata|se pahle|se pehle|tak|lopu))?${R}`, 'u');
const DAYS = new RegExp(`${L}(?:(?<n>today|tonight|aaj(?: (?:raat|shaam|rat|sham))?|aj|ivala|eeroju|iroju|this evening)|(?<t>tomorrow(?: (?:evening|night|afternoon))?|kal|repu)|on (?<d>sunday|monday|tuesday|wednesday|thursday|friday|saturday))${R}`, 'u'), WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const EVERY = new RegExp(`${L}(?:every ?(?:day|time|evening|night)?|each (?:day|time)|daily|always|roz(?:ana)?|har (?:roz|din|baar)|prati ?(?:roju|sari)|rojoo|roju)${R}`, 'u');
const LEFT = new RegExp(`${L}(?:when|whenever|unless|until|till|if|before|after|except|once|while|jab|agar|jab tak|varaku|daaka)${R}[^,.;]*`, 'u');

/** Cheap, and asked of every sentence: is there anything here that this file could read? */
export const maybePlace = (said: string): boolean => said.length <= 240 && /\p{L}/u.test(said);

/** `own`: the names of places they have named themselves. */
export function placeIn(said: string, now: Wall, today: Day, own: string[] = [], end?: Clock): PlaceSays | undefined {
  if (!maybePlace(said)) return undefined;
  // Word by word, so that a piece that was understood in Latin letters can be taken out of the sentence as it was written.
  const words = said.normalize('NFC').replace(/[[\]"“”()]/g, ' ').replace(/’/g, "'").match(/[\p{L}\p{M}\d\u200c\u200d][\p{L}\p{M}\d'\u200c\u200d]*(?:[:.]\d\d)?|[,.;!?]/gu) ?? [], low = words.map((w) => norm(w).replace(/\s+/g, '') || w), gone = new Set<number>();
  const text = () => { let s = ''; const at: number[] = []; low.forEach((w, i) => { if (gone.has(i)) return; at[i] = s.length ? s.length + 1 : 0; s = s ? `${s} ${w}` : w; }); return { s, at }; };
  const take = (re: RegExp): RegExpExecArray | undefined => { const { s, at } = text(), m = new RegExp(re.source, re.flags.replace('g', '')).exec(s); if (!m) return undefined; low.forEach((w, i) => { if (!gone.has(i) && at[i] >= m.index && at[i] + w.length <= m.index + m[0].length) gone.add(i); }); return m; };
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), mine = own.filter((n) => n.length > 1 && !keyOf(n)).map((n) => esc(norm(n))), forms = mine.length ? make(mine.join('|')) : plainForms(), whole = text().s;
  const asked = reminds(said) || new RegExp(ASK.source, 'u').test(whole); if (REFUSED.test(whole)) return undefined;
  if (asked && forms.other.test(whole) && !forms.mine.some(([, re]) => re.test(whole))) return { is: 'other' };
  let on: ByPlace['on'] | undefined, m: RegExpExecArray | undefined; for (const [o, re] of forms.mine) { m = take(re); if (m) { on = o; break; } }
  const g = m?.groups ?? {}; if (!m || !on) { m = asked && !/\b(?:if|unless|agar|meet|dinner|lunch|party|see)\b/.test(whole) ? take(forms.at) : undefined; if (!m) return undefined; on = 'come'; }
  const p = m.groups?.p ?? 'home', key = 'h' in g && g.h !== undefined ? 'home' : keyOf(p), name = key ? '' : own.find((n) => norm(n) === p) ?? p, rest = words.filter((_, i) => !gone.has(i)).join(' ').replace(/ ([,.;!?])/g, '$1').replace(/^[,.; ]+/, '');
  // The meal may stand elsewhere: "after dinner, when I get back to my room, remind me ...".
  const e = g.e ?? take(new RegExp(`${L}(?:(?:after|from) (?:my |the )?(?:${MEAL})(?: out)?|(?:${MEAL}) (?:ke ba+d|tarvata|taruvata|tharvatha))${R}`, 'u'))?.[0], meal = e ? (Object.keys(MEALS) as Meal[]).find((k) => new RegExp(`${L}(?:${MEALS[k]})${R}`, 'u').test(e)) : undefined;
  const every = !!take(EVERY), d = take(DAYS)?.groups, date = now.slice(0, 10), day: Day = d?.t ? addDays(date, 1) : d?.d ? ((k) => addDays(today, k || 7))((WEEK.indexOf(d.d) - new Date(`${today}T00:00Z`).getUTCDay() + 7) % 7) : date;
  let from: Wall | undefined = meal ? wall(day, MEAL_FROM[meal]) : day > date ? wall(day, '04:00') : d?.n && /night|evening|raat|rat|sha+m/.test(d.n) ? wall(day, '17:00') : undefined, hour: Wall | undefined;
  const { s } = text(), t = TIME.exec(s)?.groups, clock = t && (t.w || t.ap || t.w2 || t.part || t.m) && +t.h <= 24 ? at(t, day, now) : undefined;
  if (clock) { take(TIME); if (t!.w === 'after' || t!.w === 'past' || /^(?:ke|tar)/.test(t!.w2 ?? '')) { from = clock; if (/(?:am|'m|im) (?:at )?|jab|once/.test(m[0]) && !/get|got|reach|come|came|arriv|return|back/.test(m[0])) on = 'there'; } else hour = clock; }
  for (let i = 0; i < 3; i++) take(ASK);
  // As it was written, because it is said back, and because it has to be found again in what stays.
  const had = new Set(gone), l = take(LEFT), left = l ? words.filter((_, i) => gone.has(i) && !had.has(i)).join(' ') : ''; if (l) for (const i of [...gone]) if (!had.has(i)) gone.delete(i);
  let kept = words.map((w, i) => (gone.has(i) ? '' : w)), plain = low.map((w, i) => (gone.has(i) ? '' : w)); const trim = (re: RegExp) => { const s = plain.filter(Boolean).join(' '), x = re.exec(s); if (!x) return; const n = x[0].trim().split(' ').length, idx = plain.flatMap((w, i) => (w ? [i] : [])), cut = new Set(re === HEAD ? idx.slice(0, n) : idx.slice(-n)); kept = kept.map((w, i) => (cut.has(i) ? '' : w)); plain = plain.map((w, i) => (cut.has(i) ? '' : w)); };
  trim(HEAD); trim(TAIL); const what = kept.filter(Boolean).join(' ').replace(/ ([,.;!?])/g, '$1').replace(/\s+/g, ' ').replace(/ (?:hai|hain|है|हैं)$/u, '').trim(), lowWhat = plain.filter(Boolean).join(' ');
  if (!asked && !DO.test(`${lowWhat} `) && !(TO_DO.test(lowWhat) && !/(?:^| )(?:the|a) /.test(lowWhat))) return undefined; if (/\?\s*$/.test(said) && !/^\s*(?:can|could|will|would|kya)\b/i.test(said)) return undefined;
  const self = /^(?:this|that|it|iska|isko|ise|yeh|ye|iske bare me[in]*|idi|dini gurinchi)$/.test(lowWhat), base = from && from > now ? from : now;
  return { is: 'mine', read: { place: { key, name }, on, back: on === 'come' && (!!(g.b?.trim() || g.b2) || !!e), what: self ? '' : what, ...(self ? { this: true as const } : {}), ...(from && from > now ? { from } : meal && from ? { from } : {}), hour: hour ?? hourBehind(base, { ...(meal ? { meal } : {}), on, day, ...(end ? { end } : {}) }), guessed: !hour, ...(every ? { every: true as const } : {}), ...(left ? { left } : {}), rest } };
}
/** The hour that was said. "At 8" in the afternoon is this evening: the next time it is eight. */
function at(t: Record<string, string | undefined>, day: Day, now: Wall): Wall {
  const h = +t.h! % 12, m = t.m ?? '00', c = (x: number): Clock => `${String(x).padStart(2, '0')}:${m}`, pm = /^p/.test(t.ap ?? '') || !!t.part || +t.h! > 12, am = /^a/.test(t.ap ?? ''); if (+t.h! > 12 && +t.h! < 24) return wall(day, c(+t.h!));
  const could = am ? [h] : pm ? [h + 12] : [h, h + 12], all = could.map((x) => wall(day, c(x))); return all.find((x) => x > now && (day === now.slice(0, 10) || x.slice(11) >= '07:00')) ?? minWall(wallMin(all[0]) + 1440);
}

/** "in your room", "at the office", "home": where somebody is who is there. */
export const placeAt = (p: PlaceSaid, hi: boolean): string => (hi ? `${nameIn(p, true)} par` : p.key === 'home' ? 'at home' : `${['room', 'flat', 'hostel'].includes(p.key) ? 'in' : 'at'} ${nameIn(p)}`);
/** How the place stands in a line. English and Hindi in Latin letters; every other language is answered in English, as everywhere. */
export function placeWhen(r: Pick<PlaceRead, 'place' | 'on' | 'back'>, hi: boolean, after?: string): string {
  const { key } = r.place, name = nameIn(r.place, hi);
  if (hi) return r.on === 'go' ? `${name} se nikalne par` : r.on === 'there' ? `${name} par hone par${after ? `, ${after} ke baad` : ''}` : `${name} ${r.back ? 'wapas ' : ''}pahunchne par`;
  const in_ = key === 'room' || key === 'flat' || key === 'hostel' ? 'in' : 'at'; if (r.on === 'go') return `when you leave ${name}`; if (r.on === 'there') return `when you are ${key === 'home' ? 'home' : `${in_} ${name}`}${after ? `, after ${after}` : ''}`;
  return r.back ? `when you are back ${key === 'home' ? 'home' : `${in_} ${name}`}` : `when you get ${key === 'home' ? 'home' : `to ${name}`}`;
}
/** "home", "your room", "the market", "Amma's house". */
export const nameIn = (p: PlaceSaid, hi = false): string => !p.key ? p.name : hi ? (p.key === 'home' ? 'ghar' : p.key) : p.key === 'home' ? 'home' : ['room', 'hostel', 'flat'].includes(p.key) ? `your ${p.key}` : `the ${p.key}`;
/** What it is called on record. */
export const titleOf = (p: PlaceSaid): string => { const n = p.key || p.name; return n.charAt(0).toUpperCase() + n.slice(1); };
