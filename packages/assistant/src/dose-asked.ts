// "Did I take the BP tablet yesterday?" (#77 h). Which medicines and which days somebody asks about, and the answer. It states what stands on record, with the name, the day and the hour of each, and never a bare yes or no (decision 151).
// A name that is not on record is said first. A day that was said and not understood is asked about.
// It never looks at today for a word it does not know. The person's own words decide the day, and a reader's day counts only where they say none.
// A file of its own, fetched at once for whoever has a medicine on record. Where it does not come, the question stays unread (turn.ts). No native speaker has read these words.
import { partsOf } from './heavy.ts';
import { addDays, type Clock, type Day, dow, fold } from '@vidura/core';
import type { Act } from './acts.ts';
import { KIN, likeness, ownerOf, slips } from './alike.ts';
import { HOURS } from './clock.ts';
import { bare, type DayPart, daySaid, partOf } from './daywords.ts';
import { later } from './later.ts';
import { dayOf, isTomorrow, monthOf } from './day-names.ts';
import type { Asks, DoseSeen, Hands, Me, Medicine, Unread } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { seven } from './seven.ts';
import { namedIn, namesOne, saysMedicine } from './medicine.ts';
import { BESIDE, usual } from './said-open.ts';
import { tookSaid } from './taken.ts';
import { aboutIt, hoursIn } from './which.ts';

/** `odd`: something in it says a day, and nobody understood which. `again`: a day of the week that is today's, so it can be this one or the last. `night`: the night of that day, up to four in the morning. `rest`: the sentence without its days. */
export interface DaysAsked { days: Day[]; odd?: true; again?: Day; part?: DayPart; night?: true; at?: string[][]; rest: string; /** All days of a week, told together. */ week?: true }
const alt = (s: string) => [...new Set(s.split('|').map((x) => bare(x.replace(/_/g, ' '))))].sort((a, b) => b.length - a.length).join('|'), re = (s: string, f = 'gu') => new RegExp(`(?<= )(?:${s})(?= )`, f);
/** "Yesterday" and the day before in the other languages, from the platform itself. */
const FAR = later(() => ([-1, -2] as const).map((n) => re([...new Set('mr kn ml bn gu pa ur nl sv da pl cs ru uk tr ar fa he id vi el ro hu fi'.split(' ').map((code) => bare(new Intl.RelativeTimeFormat(code, { numeric: 'auto' }).format(n, 'day'))).filter((w) => w.length > 3 && !/[\p{N}.()]/u.test(w)))].join('|') || '#')));
const WORDS = later(() => {
  const DAYW = alt("days?|day's|din|dino|dinon|दिन|दिनों|roju|rojula|rojulu|rojulaku|రోజు|రోజుల|రోజులు|naal|nal|naatkal|natkal|naatkalukku|natkalukku|naalukku|nalukku|நாள்|நாட்கள்|நாட்களுக்கு|நாளைக்கு|dias?|días?|jours?|tage?n?|giorno|giorni"), WEEKW = alt('weeks?|hafte|hafta|हफ्ते|हफ़्ते|सप्ताह|varam|vaaram|varala|vaarala|వారం|వారాల|vaarathukku|varathukku|வாரத்திற்கு|வாரத்துக்கு|semanas?|semaines?|woche|wochen|settimana|settimane'), AGO = alt('ago|back|earlier|pehle|pahle|pahele|पहले|kritam|kritham|kindata|kinda|క్రితం|కిందట|mundu|ముందు|mun|munnadi|munnaadi|munbu|munpu|முன்|முன்பு|முன்னாடி|atras|fa');
  return {
    two: re(alt('day_before_yesterday|parso|parson|परसों|monna|మొన్న|mundhanal|munthanal|mundhaanaal|munthanaal|mundanal|muntha_naal|முந்தாநாள்|முந்தா_நாள்|நேற்று_முன்தினம்|nethu_munnadi_naal|anteayer|antier|antes_de_ayer|antes_de_ontem|anteontem|avant_hier|vorgestern|altro_ieri|l_altro_ieri|avant_ieri|avantieri')),
    ago: re(`(\\S+) (${DAYW}|${WEEKW}) (?:${AGO})|(?:hace|ha|il y a|vor) (\\S+) (${DAYW}|${WEEKW})`), week: new RegExp(`^(?:${WEEKW})$`, 'u'),
    // "Last night" is the night of the day before, and "kal" in a question about what was is yesterday. "Hier" is also German for "here".
    one: re(alt('the_day_yesterday|yesterday|yesterdays|yday|ystrday|yest|last_night|last_evening|kal|कल|beeta_kal|ninna|ninnati|నిన్న|నిన్నటి|nethu|netru|nettru|nethikku|netrikku|நேற்று|நேத்து|நேத்திக்கு|ayer|anoche|ontem|gestern|ieri')), hier: re('hier'), nuit: /(?<= )(?:last (?:night|evening)|anoche)(?= )/u,
    now: re(alt('today|todays|tonight|this_morning|this_afternoon|this_evening|so_far|right_now|just_now|now|already|yet|aaj|aj|आज|abhi|अभी|ee_roju|i_roju|eeroju|eroju|iroju|ఈరోజు|ఈ_రోజు|ivala|ivvala|ivaala|ఇవాళ|ఇవ్వాళ|nedu|నేడు|ippudu|innaiku|innaikku|inniku|innikku|indru|inru|இன்று|இன்னைக்கு|இன்னிக்கு|hoy|esta_manana|esta_tarde|esta_noche|hoje|esta_manha|esta_noite|aujourd_hui|ce_matin|ce_soir|ce_midi|cet_apres_midi|cette_nuit|heute|heut|jetzt|schon|oggi|stamattina|stasera|stanotte|stamane|questa_mattina|questa_sera|di_gia')),
    last: alt('last|past|previous|this_past|pichhle|pichle|pichhli|pichli|पिछले|पिछली|gaye|gata|గత|pona|kadantha|போன|கடந்த|pasado|pasada|passado|passada|ultimo|ultima|dernier|derniere|passe|letzten|letzte|letzter|letztem|vergangenen|scorso|scorsa'), on: alt('on|the|of|ko|ke|को|na|nadu|నాడు|am|el|la|le|il|no|den|der|em|de|du|del|dia|feira|kizhamai|kilamai|kelamai|anniki|annaikku|andru|andu'),
    newest: re(`(?:the )?last(?= (?!week|night|evening|month|time|(?:mon|tues|wednes|thurs|fri|satur|sun)day)(?:\\S+ ){0,2}(?:tablets?|doses?|pills?|one|goli) )|once`),
    odd: re(`${DAYW}|${WEEKW}|${AGO}|${alt('daily|every|each|always|ever|lately|recently|usually|last|past|previous|next|before|since|between|until|till|through|thru|from|week|weekend|weekends|month|months|mahine|mahina|maheene|year|other_day|the_other|day_before|after|agle|agla|se|tak|roz|rozana|har|prati|varaku|nunchi|nundi|varai|vara|hafta|desde|hasta|ate|depuis|entre|bis|seit|zwischen|dal|fino|cada|toda|todas|todos|chaque|jeden|ogni|neulich|kurzlich|mes|mois|monat|mese|ano|annee|jahr|anno|finde|fin_de_semana|fim_de_semana|wochenende|otro_dia|outro_dia|autre_jour|altro_giorno|vispera|veille|vortag|proximo|pasado|pasada|passado|passada|derniere?|letzte[nr]?|scors[oa]|demain|manana|amanha|domani|ubermorgen|christmas|diwali|sankranti|pongal|holi|eid|navidad|natal|noel|weihnachten|natale|birthday')}`),
  };
});
/** As it was said, with "after dinner". */
const flatly = (said: string): string => ` ${bare(said.normalize('NFC').toLowerCase()).replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `;
/** "Not at eight in the morning", and "with breakfast": nothing in them is a day. */
export const flat = (said: string): string => ` ${bare(said.normalize('NFC').toLowerCase().replace(BESIDE, ' ').replace(/(\d)(?:st|nd|rd|th|er|º|ª)(?!\p{L})/gu, '$1 #').replace(/(\d)\.(?!\S)/g, '$1 #')).replace(/(?<=\d)[/.-](?=\d)/g, '/').replace(/[^\p{L}\p{M}\p{N}/:#]+/gu, ' ').trim()} `;
const real = (y: number, m: number, d: number): Day | undefined => { const t = new Date(Date.UTC(y, m - 1, d)); return m >= 1 && m <= 12 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) as Day : undefined; };
/** The last such date there was. */
function gone(d: number, m: number | undefined, today: Day): Day | undefined { const [y, now] = [+today.slice(0, 4), +today.slice(5, 7)]; for (let i = 0; i < 13; i++) { const at = m ? real(y - i, m, d) : ((n) => real(y + Math.floor(n / 12), ((n % 12) + 12) % 12 + 1, d))(now - 1 - i); if (at && at <= today) return at; } return undefined; }
const KNOWN = ['yesterday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'anteayer', 'miercoles', 'mercredi', 'vendredi', 'dienstag', 'mittwoch', 'donnerstag', 'mercoledi', 'giovedi', 'gestern', 'vorgestern'];

/** The days in Tamil as they are written in Latin letters. */
const TAMIL: Record<string, number> = { nyayiru: 0, gnayiru: 0, nayiru: 0, thingal: 1, tingal: 1, sevvai: 2, chevvai: 2, budhan: 3, pudhan: 3, vyazhan: 4, viyazhan: 4, velli: 5, sani: 6 };
export function daysAsked(said: string, today: Day, now = `${today}T23:59`): DaysAsked {
  const W = WORDS(), days = new Set<Day>(), many = (w: string): number | undefined => (/^\d{1,3}$/.test(w) ? +w : /^(?:a|an|one|ek|oka|oru|una?|une|eine[rmn]?|uma?)$/.test(w) ? 1 : HOURS().get(w)); let s = flat(said), odd = false, again: Day | undefined, part: DayPart | undefined; const german = / (?:habe|hab|ich) /.test(s);
  const take = (r: RegExp, use: (m: string[]) => Day | undefined | false) => { s = s.replace(r, (...a) => { const got = use(a.map((x) => (typeof x === 'string' ? x : ''))); if (got === false) return a[0]; if (got) days.add(got); else odd = true; return '|'; }); };
  s = s.replace(W.newest, '|'); if (W.nuit.test(s)) part = 'night';
  take(W.two, () => addDays(today, -2)); if (/\| (?:before|vorher|antes) /.test(s)) odd = true;
  take(W.ago, (m) => { const n = many(m[1] || m[3]), unit = m[2] || m[4]; return n ? addDays(today, -n * (W.week.test(unit) ? 7 : 1)) : undefined; });
  take(re('(\\d{4})/(\\d{1,2})/(\\d{1,2})'), (m) => { const d = real(+m[1], +m[2], +m[3]); return d && d <= today ? d : undefined; });
  // 22/12 is one day everywhere, and 5/12 is two.
  take(re('(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?'), (m) => { const [a, b] = [+m[1], +m[2]], y = m[3] ? +m[3] % 100 + 2000 : 0, one = (d: number, mo: number) => (mo > 12 ? undefined : y ? real(y, mo, d) : gone(d, mo, today)), all = [...new Set([one(a, b), one(b, a)].filter((x): x is Day => !!x && x <= today))]; return all.length === 1 ? all[0] : undefined; });
  // The dates with a month by its name, a day of the week beside them included. If the two do not agree, it is asked.
  const t = s.trim().split(' '), cut = new Set<number>(), dayName = (i: number) => { const d = t[i] === undefined || cut.has(i) ? undefined : TAMIL[t[i]] !== undefined ? { i: TAMIL[t[i]], many: false } : t[i] === undefined ? undefined : t[i] === 'sat' && /^ba?je$/.test(t[i + 1] ?? '') ? undefined : dayOf(t[i]) ?? dayOf(t[i].replace(/(?:k?kizhamai|kilamai|kkilamai|na|nadu|nati|anniki|annaikku)$/, '')); return d; }, num = (i: number) => (/^\d{1,2}$/.test(t[i] ?? '') && !cut.has(i) ? +t[i] : undefined), small = (x: string | undefined) => x === '#' || /^(?:of|de|the|le|el|il|den|am)$/.test(x ?? '');
  const beside = (from: number, to: number, day: Day | undefined) => { let a = from - 1, b = to + 1; while (small(t[a])) a--; while (small(t[b])) b++; for (const i of [a, b]) { const d = dayName(i); if (!d) continue; cut.add(i); if (day && dow(day) !== d.i) odd = true; break; } };
  t.forEach((w, i) => { if (/^\d/.test(w) || !monthOf(w) || dayName(i)) return; let a = i - 1, b = i + 1; while (small(t[a])) a--; while (small(t[b])) b++; const at = num(a) !== undefined ? a : num(b) !== undefined ? b : -1; if (at < 0) return; const d = gone(num(at)!, monthOf(w), today); for (let k = Math.min(at, i); k <= Math.max(at, i); k++) cut.add(k); beside(Math.min(at, i), Math.max(at, i), d); if (d) days.add(d); else odd = true; });
  // "The 21st", "22 tareekh", "el 21", "am 21."
  t.forEach((w, i) => { const n = num(i); if (!n || n > 31) return; const marked = t[i + 1] === '#' || /^(?:tareekh|tarikh|tarik|taarikh|tedi|tedhi|thethi|thedhi|tethi)$/.test(t[i + 1] ?? '') || (/^(?:el|dia|le|il|am)$/.test(t[i - 1] ?? '') && !/^(?:mg|am|pm)$/.test(t[i + 1] ?? '') && w !== ''); if (!marked) return; const d = gone(n, undefined, today); cut.add(i); cut.add(i + 1); beside(i, i + 1, d); if (d) days.add(d); else odd = true; });
  // A day of the week is the last one there was. On that very day it can be both, unless "last" is said.
  const turned = new RegExp(`^(?:${W.last})$`, 'u'), link = new RegExp(`^(?:${W.on})$`, 'u');
  t.forEach((_, i) => { const d = dayName(i); if (!d) return; cut.add(i); let past = false; for (const step of [-1, 1]) { let k = i + step; while (t[k] !== undefined && link.test(t[k]) && !turned.test(t[k])) { if (step > 0) cut.add(k); k += step; } if (t[k] !== undefined && turned.test(t[k])) { cut.add(k); past = true; } } if (d.many || /^(?:dose|doses|pastilha|comprimido|capsula|vez)$/.test(t[i + 1] ?? '')) { odd = true; return; } const back = (dow(today) - d.i + 7) % 7; if (!back && !past) { again = addDays(today, -7); odd = true; return; } days.add(addDays(today, -(back || 7))); });
  s = ` ${t.filter((_, i) => !cut.has(i)).join(' ')} `;
  take(W.one, () => addDays(today, -1)); FAR().forEach((r, i) => { take(r, () => addDays(today, -1 - i)); }); if (!german) take(W.hier, () => addDays(today, -1)); if (/\| (?:s )?(?:day before|before that)/.test(s)) odd = true;
  // "Already" and "yet" say today only where no other day is said.
  if (/ (?:already|yet) /.test(s) && !days.size) days.add(today); let here = false; s = s.replace(W.now, (x) => { if (!/^(?:already|yet|now|abhi|schon|jetzt|ippudu|di gia)$/.test(x)) here = true; if (/^(?:tonight|cette nuit|stanotte)$/.test(x)) part ??= 'night'; if (/morning|manana|manha|matin|mattina|stamane/.test(x)) part ??= 'morning'; else if (/afternoon|tarde|apres/.test(x)) part ??= 'afternoon'; else if (/evening|noche|noite|soir|sera/.test(x)) part ??= 'evening'; return '|'; }); if (here) days.add(today);
  const parts = [...new Set(s.split(' ').map((w) => (/^morgen$/.test(w) ? 'morning' : partOf(w))).filter((x): x is DayPart => !!x))]; part = parts.length === 1 ? parts[0] : parts.length ? undefined : part;
  const left = s.split(' ').filter((w) => w && w !== '|' && w !== '#' && !partOf(w) && w !== 'morgen'), rest = ` ${left.join(' ')} `, plain = left.filter((w) => !SMALL().has(w));
  // What is left and still sounds like a day: a week, "since", "the other day", a slip of the pen.
  W.odd.lastIndex = 0; if (W.odd.test(rest) || plain.some((w) => isTomorrow(w) || (/^\p{L}+$/u.test(w) && !partOf(w) && (monthOf(w) && w.length > 4 ? true : KNOWN.some((k) => w.length > 5 && w !== k && slips(w, k) <= 2))))) odd = true;
  if (!odd && !days.size && daySaid(plain.join(' '))) odd = true;
  // "At night?" in the morning is about the night that is over. After midnight "last night" and "yesterday" can be two days, and both are shown.
  const late = now.slice(0, 10) !== today, begins = { morning: 4, afternoon: 11, evening: 16, night: 16 }, back = part && !days.size && !odd && !late && +now.slice(11, 13) < begins[part]; if (back) days.add(addDays(today, -1)); if (late && days.has(addDays(today, -1)) && !/\d/.test(said)) days.add(today);
  if (!part && / (?:overnight|bedtime|(?:after|with|before) (?:my )?(?:dinner|supper)|raat ke khane|cena|jantar|abendessen) /.test(flatly(said))) { part = 'night'; if (!days.size && !odd && !late && +now.slice(11, 13) < 16) days.add(addDays(today, -1)); }
  const at = hoursIn(said); return { ...(part === 'night' || part === 'evening' ? { night: true as const } : {}), days: [...days].sort(), ...(odd || days.size > 4 ? { odd: true as const } : {}), ...(again ? { again } : {}), ...(part ? { part } : {}), ...(at.length ? { at } : {}), rest: rest.trim() };
}

/** What asks after something that was taken, in the languages Vidura answers in and those it hears most. */
const TOOK = later(() => re(`${alt("did_i_have|have_i_had|had_i_had|did_i_miss|did_i_skip|did_i_forget|have_i_missed|have_i_skipped|have_i_forgotten|miss|missed|skipped|marked|ticked|done|taken|take|took|swallow|swallowed|li|liya|khai|khayi|khaya|khali|leli|ली|लिया|खाई|खायी|खाया|వేసుకున్నానా|తీసుకున్నానా|మింగానా|వేసుకున్నాను|వేసుకున్నా|சாப்பிட்டேனா|போட்டேனா|எடுத்தேனா|சாப்பிட்டேன்|போட்டேன்|tome|tomado|tomada|tomei|pris|prise|avale|genommen|geschluckt|eingenommen|preso|presa|ingoiato")}|(?:vee?|tee?|ti)(?:se)?su?kunn?aa?n{0,2}a{0,2}u?|minga+na+|sa+pp?it?t?h?en(?:a+)?|sa+pt?h?en(?:a+)?|po+tt?(?:ut)?t?en(?:a+)?|eduth?t?h?en(?:a+)?`));
/** "Have I already had", "did I really take". */
const straight = (s: string): string => s.replace(/ (?:already|just|ever|even|also|really|actually)(?= )/g, '');
/** Taken along, and not taken: "Did I take my tablet to work?", "my medicines with me?" */
const ALONG = / (?:to (?:work|school|college|office|town|the \S+|my \S+)|with (?:me|us|him|her|them)|along|out of the|saath le) /;
export const asksTook = (said: string): boolean => { const r = TOOK(), s = straight(flat(said)); r.lastIndex = 0; return r.test(s) && !ALONG.test(s); };
/** Whether it was missed, left out or forgotten: "yes" would then say the opposite. */
const MISSED = re(alt('miss|missed|skip|skipped|forget|forgot|forgotten|not|didn_t|didnt|haven_t|havent|never|leave|bhool|bhul|bhuli|chhod|chhodi|chhut|miss_ho|nahi|nahin|नहीं|भूल|छोड़|marchi[a-z]*|marichi[a-z]*|maranth?[a-z]*|marand[a-z]*|maranth?en|olvid[a-z]*|salte|no|esqueci|esquec[a-z]*|pulei|nao|oubli[a-z]*|pas|saute|vergessen|nicht|ausgelassen|dimenticat[a-z]*|saltat[a-z]*|non'), 'u');
const WHEN = /^ (?:(?:and|so|but) )?(?:when|what time|kab|कब|eppudu|eppo|eppozhudhu|cuando|quando|a que hora|a que horas|quand|a quelle heure|wann|a che ora)(?= )|(?<= )(?:kab|eppudu|eppo|eppozhudhu)(?= )/u;

/** "Did I take everything today?", with a medicine on record and nothing else named. */
const EVERYTHING = / (?:everything|sab kuch|sab|sabhi|anni|annee|ellam|ellaam|todo|tudo|tout|alles|tutto) /;
/** One of the words that say a day nobody can tell. */
const oddly = (w: string): boolean => { const r = WORDS().odd; r.lastIndex = 0; return r.test(` ${w} `); };
/** The medicines that are named in it, also between words of a language that puts them the other way round: "la compressa BP". */
export function askedOf(said: string, meds: Medicine[]): Medicine[] {
  const s = usual(said.replace(/[?？!.¿]+/g, ' ').replace(/\s+/g, ' ').trim(), meds), all = namedIn(s, meds); if (all.length || !saysMedicine(s)) return all;
  const w = flat(s).trim().split(' ').filter((x) => x.length > 1 && !SMALL().has(x) && !saysMedicine(x)); return meds.filter((m) => w.some((x) => namedIn(`${x} tablet`, [m]).length > 0));
}
const quoted = (x: string): string => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** "Did Amma get her Telma?", "has Amma had her Metformin yet?", "did I give Amma her Telma?": asked of the tablet that stands under her name, as "did I take Amma's Telma" is (#167, N). Only where that one is on record; anything more goes its usual way. English. */
export function ofTheirs(text: string, me: Me): string | undefined {
  const said = text.trim().replace(/[?？.!\s]+$/, ''); if (said.length > 80) return undefined;
  for (const m of me.medicines ?? []) {
    const own = /^(.+?)['’]s (.+)$/.exec(m.name); if (!own) continue; const [who, what] = [quoted(own[1]), quoted(own[2])];
    const x = new RegExp(String.raw`^(?:(?:so|and|hey|ok|vidura),? )?(?:(?:did|has|have) ${who}(?: already)? (?:get|got|gotten|take|taken|have|had|been given)|(?:did|have) (?:i|we|you|anyone|somebody|someone)(?: already)? (?:give|given|gave) ${who}) (?:(?:her|his|their|the) )?${what}(?: (?:tablet|pill|dose|medicine)s?)?(?<on>(?: (?:today|tonight|yesterday|yet|already|this morning|this evening))?)$`, 'iu').exec(said);
    if (x) return `did i take ${m.name}${/yet|already/i.test(x.groups!.on) ? ' today' : x.groups!.on}?`;
  }
  return undefined;
}
/** "Oh no wait, I didn't", right after "taken": that mark, and nothing else, is taken back. It would be silent, though nobody took it (#167, F). Only where the very last thing was that mark and the whole sentence says so. */
const NOT_SO = /^(?:(?:oh|ah|no|wait|sorry|oops|actually|hang on|hold on|hmm|my mistake)[\s,.!-]*)*(?:i (?:did ?n[o'’]?t|have ?n[o'’]?t|did not|have not)(?: (?:actually|really))?(?: (?:take|taken|had|have)(?: (?:it|that|them|(?<what>.+?)(?: (?:tablet|pill)s?)?))?)?(?: yet)?|not yet)$/iu;
export function unsaid(text: string, me: Me): boolean {
  const last = me.last && (me.medicines ?? []).find((m) => m.doses?.some((x) => x.took && (x.id === me.last!.id || x.id === me.last!.once))); if (!last || text.length > 80) return false;
  const m = NOT_SO.exec(text.trim().replace(/[.!\s]+$/, '')); return !!m && (!m.groups?.what || namedIn(m.groups.what, [last]).length > 0);
}
/** A question about it, in the shapes that a phone can read alone. Any word that may be another matter leaves it to a reader. */
export function askedTaken(text: string, me: Me): Act | undefined {
  const meds = me.medicines ?? []; if (text.length > 120 || !asksTook(text)) return undefined; const s = flat(text), opens = /^ (?:(?:hey|vidura|so|and|but|sorry|ok|wait) )*(?:\S+ ){0,3}?(?:did|didn ?t|have|haven ?t) i /.test(s);
  if (!opens && / (?:take|taken|took) /.test(s)) return undefined;
  if (!opens && !/[?？]/.test(text) && !/ (?:kya|est ce que|ai je) /.test(s)) return undefined; if (/[,;.!?].*\p{L}/u.test(text.replace(/^[^\p{L}]*/u, '')) && claims(text)) return undefined;
  const plainly = usual(text.replace(/[?？!.¿]+/g, ' ').replace(/\s+/g, ' ').trim(), meds), named = askedOf(text, meds), it = / (?:it|them|everything) /.test(s) || EVERYTHING.test(s); if (!named.length && !saysMedicine(plainly) && !((opens || EVERYTHING.test(s)) && (namesOne(text) || (it && meds.length) || meds.some((m) => wordsIn(plainly).some((w) => w.length > 1 && !SMALL().has(w) && fits(w, m.name)))))) return undefined;
  const { rest, odd } = daysAsked(plainly, me.today), T = TOOK(), names = new Set(named.flatMap((m) => flat(m.name).trim().split(' '))), leftOf = (x: string): string[] => x.split(' ').filter((w) => { T.lastIndex = 0; return w && !(odd && oddly(w)) && !names.has(w) && !saysMedicine(w) && !SMALL().has(w) && !/^[\d:#]+$/.test(w) && !EVERYTHING.test(` ${w} `) && w !== 'kuch' && !HOURS().has(w) && !T.test(` ${w} `) && !meds.some((m) => fits(w, m.name)); }), left = leftOf(rest);
  // What stands beside the question is never passed over: another sentence that is no question about a dose, no day and no tablet, words in front of "did I", or a second "I". It may matter more, and a reader hears all of it.
  if (partsOf(text).some((x) => !asksTook(x) && !saysMedicine(x) && !/ one $/.test(flat(x)) && leftOf(daysAsked(x, me.today).rest).length > 0) || MANY.test(s)) return undefined;
  if (left.length && (/ i /.test(s.replace(/ (?:did|didn ?t|have|haven ?t) i(?= )/g, ' ')) || leftOf(/^(.*?) (?:did|didn ?t|have|haven ?t) i /.exec(s)?.[1].replace(/^ how many /, ' ').trim() ?? '').length)) return undefined;
  // With the shape of the question in English one or two words more change nothing: the answer names the day, and writes nothing down.
  if (left.length > (named.length || saysMedicine(plainly) || namesOne(text) ? 2 : 0) || (left.length && / (?:and|aur|mariyu|y|e|et|und|or) /.test(` ${rest} `))) return undefined; if (WHEN.test(s) && !named.length && !saysMedicine(plainly) && !(opens && it)) return undefined;
  return { do: 'ask_records', what: named.length === 1 ? named[0].name : 'medicine', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' } as unknown as Act;
}
/** "Too many" is no question about a mark. */
const MANY = / (?:too m(?:any|uch)|more than|saar[ie]|[zj]yada|sari (?:goli|dawai)\w*|सार[ीे]|ज़्यादा|ज्यादा|demasiad[ao]s?|demais|trop|zu viele?|troppe|troppi) /;
const SMALL = later(() => new Set(flat(`i ive my the a an this that it one ones of for in at on by and also too really even ever actually please tell me do does is was were be been am pm oclock did have had not s t so hey hello hi please vidura sorry ok okay wait but morning evening night when what which time last can you remember check if whether
  maine mainne mene main mai ne meri mera mere apni apna ki ka ke ko wali wala vali vala thi tha hai hain kya bhi to toh na nahi baje hi ho gayi gaya miss मैंने मैने मैं मेरी अपनी की का के को वाली थी था है क्या भी तो नहीं कब kab
  nenu naa na nenu nu ni aa ki ku lo నేను నా ని ను eppudu naan nan en ennoda enga a va நான் என் என்னோட ஐ eppo
  yo ya mi mis la las lo los el de del para una un me he ha si no eu ja meu minha o os as do da um uma tomei esta manha ai je j est ce que mon ma mes le les l du des bien deja pas cachet ich habe hab die der das den mein meine meinen eine einen es sie ihn schon nicht wirklich eigentlich ho hai io il lo gia mia una non per della dell delle tablette tabletten comprime comprimes compressa compresse pillola pillole pastille matra matralu mathirai maathirai mattirai mandu marundu goli aur and und y e et mariyu pichle pichhle gata pona am hier cette cet diese dieser questa questo esta autre altro otro`).trim().split(' ')));
/** Does one part of it say that something was taken, beside the part that asks? */
const claims = (text: string): boolean => { const all = text.split(/[,;.!?؟]+| (?:and|but|so|aur|lekin) /i).filter((p) => /\p{L}/u.test(p)); return all.length > 1 && all.some((p) => asksTook(p) && !/^ (?:\S+ ){0,3}?(?:did|didn ?t|have|haven ?t) i | (?:kya|when|kab) /.test(flat(p))); };

const inPart = (at: string, part: DayPart): boolean => { const h = +at.slice(11, 13); return part === 'morning' ? h >= 4 && h < 12 : part === 'afternoon' ? h >= 11 && h < 18 : h >= 16 || h < 4; };
/** "Yesterday, Tue 22 Dec". The date stands beside every day but today, because "kal" is two days and "yesterday" is another one after midnight. */
export function dayName(day: Day, h: Hands, v: Voice): string {
  const today = h.me.today, late = h.me.now.slice(0, 10) !== today, code = v.other ?? (v.lang === 'hi' ? 'hi' : 'en'), word = day === today || day === addDays(today, -1) ? (code === 'hi' ? (day === today ? 'aaj' : 'kal') : new Intl.RelativeTimeFormat(code, { numeric: 'auto' }).format(day === today ? 0 : -1, 'day')) : '';
  if (day === today && !late) return word; const date = v.other ? new Intl.DateTimeFormat(v.other, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`)) : h.f.day(day); return [word, date].filter(Boolean).join(', ');
}
/** "Which tablets did I take this week?" (#77 j): its days so far. Only where nothing else in the sentence speaks of a day. */
const WEEKS: [RegExp, (today: Day, monday: Day) => [Day, Day]][] = [
  [/(?<!\p{L})(?:(?:in )?(?:the )?(?:last|past) (?:7|seven) days|(?:over |in )?the past week|pich+h?le (?:7|saat) din)(?!\p{L})/iu, (t) => [addDays(t, -6), t]], [/(?<!\p{L})(?:last week|pich+h?le ha?fte)(?!\p{L})/iu, (_, m) => [addDays(m, -7), addDays(m, -1)]],
  [/(?<!\p{L})(?:(?:so far )?this week(?: so far)?|is+ ha?fte)(?!\p{L})/iu, (t, m) => [m, t]]];
export function weekAsked(said: string, today: Day): Day[] | undefined {
  for (const [r, of] of WEEKS) { const m = r.exec(said); if (!m) continue; const rest = daysAsked(`${said.slice(0, m.index)} ${said.slice(m.index + m[0].length)}`, today), [a, b] = of(today, addDays(today, -((dow(today) + 6) % 7))); if (rest.odd || rest.days.length || rest.at?.length || rest.part) return undefined; const all: Day[] = []; for (let d = a; d <= b; d = addDays(d, 1)) all.push(d); return all; }
  return undefined;
}
// en, hi, es, pt, fr, de, it
const WEEK_LINES = { had: ['{x}, marked: {d}.', '{x}, mark hai: {d}.', '{x}, marcado: {d}.', '{x}, marcado: {d}.', '{x}, marqué : {d}.', '{x}, abgehakt: {d}.', '{x}, segnato: {d}.'], not: ['{x}, not marked: {d}.', '{x}, mark nahi hai: {d}.', '{x}, sin marcar: {d}.', '{x}, sem marcação: {d}.', '{x}, pas marqué : {d}.', '{x}, nicht abgehakt: {d}.', '{x}, non segnato: {d}.'], left: ['{x}, left out: {d}.', '{x}, chhodi gayi: {d}.', '{x}, omitido: {d}.', '{x}, pulado: {d}.', '{x}, sauté : {d}.', '{x}, ausgelassen: {d}.', '{x}, saltato: {d}.'], none: ['{x}: nothing is on record for these days.', '{x}: in dinon ka kuch likha nahi hai.', '{x}: no hay nada anotado de esos días.', '{x}: nada está anotado desses dias.', '{x} : rien n’est noté pour ces jours-là.', '{x}: Von diesen Tagen ist nichts aufgeschrieben.', '{x}: di questi giorni non è segnato niente.'] };
/** The question which day. A tap asks the same sentence again about that day. */
export function whichDay(d: DaysAsked, h: Hands, v: Voice): Asks {
  const t = h.me.today, all = [...new Set([...d.days, ...(d.again ? [t, d.again] : []), t, addDays(t, -1), addDays(t, -2)])].filter((x) => x <= t).slice(0, 4).sort().reverse();
  return { text: say('whichDoseDay', {}, { ...v, address: '' }), options: all.map((day, i) => ({ key: `d${i + 1}`, label: ((x) => x.charAt(0).toUpperCase() + x.slice(1))(dayName(day, h, v)), doseDay: day })) };
}
const KINFOLK = new RegExp(`^(?:${KIN}|ma|maan|man|pita|pitaji|mata|mataji|nanna|naanna|amma|appa|ayya|akka|anna|thambi|tammudu|chelli|bhabhi|chacha|mama|mami|sasur|saas|pati|patni|beta|beti)$`);
/** A word for somebody of the family, in every script. */
const isKin = (x: string): boolean => KINFOLK.test(bare(x));
/** Whose it is in this part, in every script. Somebody who is only named beside it ("Amma ne di") counts as well: then it is not surely one's own. */
export const whoseIn = ownerOf;

/** The same thing in the languages that are answered in, so that "Schilddrüsen" is no unknown tablet to whoever has one for the thyroid. No illness is concluded from a name here, but for the few that carry it. */
const SAME: [RegExp, string][] = [[/^(?:th?yro\w*|thairo\w*|tiroid\w*|tireoid\w*|schilddrus\w*|eltroxin|levothyrox\w*)$/, 'thyroid'], [/^(?:bp|bipi|pressure|hypertension|hipertension|hipertensao|ipertensione|bluthochdruck|blutdruck\w*|tension|pression|pressione|pressao|presion)$/, 'bp'], [/^(?:sugar|shugar|diabet\w*|azucar|acucar|zucker\w*|sucre|zucchero|glucose)$/, 'sugar'], [/^(?:heart|corazon|coracao|coeur|herz\w*|cuore|dil|gunde)$/, 'heart'], [/^(?:vit|vitamins?|vitamin\w*)$/, 'vitamin'], [/^(?:iron|hierro|ferro|fer|eisen\w*)$/, 'iron'], [/^(?:calcium|calcio|kalzium)$/, 'calcium']];
const same = (w: string): string => SAME.find(([r]) => r.test(w))?.[1] ?? w.replace(/(?<=\p{L}{3})s$/u, '');
const wordsIn = (n: string): string[] => (n.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).map(bare);
const root = (w: string): string => same(bare(w.toLowerCase()));
const isVitamin = (w: string): boolean => root(w) === 'vitamin';
/** Does one word of a question fit a name on record? "Vitamin" alone is every one that is called so, and beside another word it is no fit by itself. */
const fits = (w: string, n: string): boolean => { const x = root(w); return x !== 'vitamin' && ownerOf(w) === undefined && !saysMedicine(w) && !GENERIC.test(x) && ((x.length > 1 && !GENERIC.test(x) && !LINKS.test(x) && wordsIn(n).some((y) => same(y) === x)) || namedIn(`${w} tablet`, [{ id: n, name: n }]).length > 0); }, far = (s: string): boolean => /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}\p{M}]/u.test(s);
/** Which medicines a question names. `known`: on record, by their names. `not`: what it names and nobody has on record, in the words that were said: "thyroid tablet", "syrup", "Papa's BP tablet". Neither: it is about whatever there is.
 *  `unsure`: it names one, and nobody can tell for certain whether that is on record: half a name, one with a slip in it, or one in another script. That is said, all marks are listed, and none is picked. In doubt this one: a denial that is wrong is a second tablet, and the mark of another one is a tablet left out. */
export function askedFor(said: string, names: string[], today: Day): { known: string[]; not: string[]; unsure: boolean } {
  const own = whoseIn(said), all = names.map((name) => ({ id: name, name })), text = usual(said.replace(/[?？!¿]+/g, ' ').replace(/[.\s]+$/, ''), all), left = new Set(daysAsked(text, today).rest.split(' ')), t = [...text.matchAll(/[\p{L}\p{M}\p{N}'’.]*[\p{L}\p{M}\p{N}]/gu)].map((m) => ({ raw: m[0], from: m.index, to: m.index + m[0].length, w: bare(m[0].toLowerCase()).replace(/['’]s$/, '') })), T = TOOK();
  const noun = (i: number) => !!t[i] && (saysMedicine(t[i].raw) || NOUNS.test(t[i].w)), link = (i: number) => !!t[i] && LINKS.test(t[i].w), and = (i: number) => !!t[i] && /^(?:and|aur|mariyu|y|e|et|und|or)$/.test(t[i].w), clock = (i: number) => /^\d{1,2}(?::\d\d)?$/.test(t[i].w) && (/^(?:am|pm|baje|o'clock|oclock|uhr|gantalaki)$/.test(t[i + 1]?.w ?? '') || /^(?:at|by|um|alle)$/.test(t[i - 1]?.w ?? ''));
  const says = (i: number): boolean => { if (!t[i] || noun(i)) return false; const w = t[i].w; if (/^[a-k]\d{0,2}$/.test(w) && same(t[i - 1]?.w ?? '') === 'vitamin') return true; T.lastIndex = 0; return left.has(w) && !SMALL().has(w) && !T.test(` ${w} `) && !MISSED.test(` ${w} `) && !partOf(w) && !ASIDE.test(w) && !clock(i) && !/^\d+(?:am|pm|mg|mcg|ml)$/.test(w) && !HOURS().has(w); };
  const known = new Set<string>(), not: string[] = []; let unsure = false; const plainly = said.replace(/\d{1,2}(?:[:.]\d\d)? ?(?:[ap]\.?m\b\.?|o'?clock|baje|uhr)/giu, ' '), mine = names.filter((n) => whoseIn(n) === own);
  // In another script nobody can tell a person from a colour, so every word has to fit, on both sides: "पापा की बीपी की गोली" is not simply the BP tablet.
  const whole = (name: string[], n: string) => name.every((x) => !far(x) || isVitamin(x) || fits(x, n)) && (!far(n) || (n.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).every((y) => (own !== undefined && isKin(y)) || saysMedicine(y) || [GENERIC, NOUNS, LINKS].some((r) => r.test(bare(y))) || SMALL().has(bare(y)) || name.some((x) => fits(x, y))));
  // "Calcium and Vitamin D" is one tablet with two names in it, and each of them is said for it.
  const parts = (n: string): string[] => { const all = n.split(/\s*(?:[+&,/]|(?<!\p{L})(?:and|with|aur|y|e|et|und|con|mit|avec|और)(?!\p{L}))\s*/iu).filter((x) => /\p{L}/u.test(x)); return all.length > 1 ? [n, ...all.map((x) => (own ? `${own}'s ${x.replace(/^\S+['’]s /, '')}` : x))] : [n]; };
  const about = (from: number[], thing: string, kind: string) => {
    const words = from.map((k) => t[k].raw).filter((x) => (ownerOf(x) === undefined && !isKin(x)) || own === undefined), name = words.length ? words : kind ? [kind] : []; if (!name.length && own === undefined) return;
    const one = (n: string): 'yes' | 'no' | 'maybe' => { if (!name.length) return 'yes'; if (name.length === 1 && isVitamin(name[0]) && wordsIn(n).some(isVitamin)) return 'yes'; const like = likeness(`${own && ownerOf(n) !== undefined ? `${own}'s ` : ''}${name.join(' ')}`, n); return like === 'other' ? 'no' : like === 'near' ? 'maybe' : like === 'same' || name.some((x) => fits(x, n)) ? (ownerOf(n) === ownerOf(plainly) && likeness(plainly, n) === 'near') || !whole(name, n) ? 'maybe' : 'yes' : name.some(far) || far(n) ? 'maybe' : 'no'; }, how = mine.map((n) => { const all = parts(n).map(one); return all.includes('yes') ? 'yes' : all.includes('maybe') ? 'maybe' : 'no'; }), hit = mine.filter((_, i) => how[i] === 'yes');
    if (hit.length) { for (const n of hit) known.add(n); return; } // "The BP tablet", and only Papa's is on record: that may be his.
    if (how.includes('maybe') || (own === undefined && names.some((n) => whoseIn(n) !== undefined && name.some((x) => fits(x, n)))) || ((name.some(far) || t.some((x) => far(x.raw) && isKin(x.raw))) && names.length)) { unsure = true; return; }
    const theirs = /(?:tiroid|tireoid)[\p{L}\p{M}]*/iu.exec(said)?.[0], it = theirs ? thing.replace(/thyroid/i, theirs) : thing; not.push(own && ownerOf(thing) === undefined ? `${t.find((x) => ownerOf(x.raw) === own)?.raw ?? own} ${it}`.trim() : it);
  };
  t.forEach((_, i) => {
    if (!noun(i)) return; let a = i - 1; const from: number[] = [], back = () => { const one: number[] = []; while (link(a) && !says(a)) a--; while (says(a) && one.length < 3) { one.unshift(a--); if (link(a) && far(t[a].raw) && says(a - 1)) a--; } return one; }; from.push(...back());
    // "The calcium and BP tablets": two names before one word.
    while (from.length && and(a)) { a--; const one = back(); if (!one.length) break; about(one, text.slice(t[one[0]].from, t[one.at(-1)!].to), ''); }
    let b = i; if (!from.length) { let k = i + 1; while (link(k)) k++; while (says(k) && from.length < 2) { from.push(k); b = k++; } }
    const start = from.length && from[0] < i ? from[0] : i; about(from, text.slice(t[start].from, t[b].to), GENERIC.test(t[i].w) ? '' : t[i].raw);
    // "The BP tablet and the calcium": the second one has no word of its own, and counts when it is one that is known.
    if (and(b + 1)) { let k = b + 2; while (link(k)) k++; if (says(k) && !noun(k + 1) && (mine.some((n) => fits(t[k].raw, n)) || namesOne(t[k].raw))) about([k], t[k].raw, ''); }
  });
  // By its name alone, without a word for a tablet: "Did I take Thyronorm?"
  if (!known.size && !not.length && !unsure) t.forEach((x, i) => { if (!noun(i) && says(i) && (mine.some((n) => fits(x.raw, n) || likeness(x.raw, n) === 'near') || same(x.w) === 'vitamin' || namesOne(x.raw) || /^b(?:6|9|12)$/.test(x.w))) { const two = says(i + 1) && same(x.w) === 'vitamin'; about(two ? [i, i + 1] : [i], two ? text.slice(x.from, t[i + 1].to) : x.raw, ''); } }); return { known: unsure ? [] : [...known], not: [...new Set(not)], unsure };
}
/** The words that say no more than "medicine", the others that say a kind of it, and what stands between it and its name. */
const GENERIC = /^(?:tab|tabs|tablets?|tabletlu|pills?|medicines?|medications?|meds|capsules?|doses?|goli|goliyan|goliyaan|gooli|golee|dawa+i?|dava+i?|dawaiyan|pastillas?|comprimidos?|comprimes?|medicinas?|medicament\w*|remedios?|tabletten?|pillen?|compress[ae]|pillol[ae]|pastigli[ae]|pasticc?he|ma+tra\w*|ma+t+h?i?rai\w*|mandu\w*|marundhu|marundu)$/, NOUNS = /^(?:comprimes?|tabletten?|pillen?|compress[ae]|pillol[ae]|pastigli[ae]|ma+tra\w*|ma+t+h?i?rai\w*|mandu\w*|marundhu|marundu|sirope|jarabe|xarope|sirop|saft|sciroppo)$/, LINKS = /^(?:della|delle|dell|dello|des|du|der|den|die|von|ki|ka|ke|ko|wali|vali|wala|vala|de|del|la|el|for|the|my|para|pour|fur|per|contra|gegen|il|lo|le|di|da|do|a|an|any|some|all|both|other)$/;
/** Words beside a tablet that name none. */
const ASIDE = /^(?:which|what|how|many|much|kaun|kaunsi|konsi|kitni|kitne|kitna|que|cual|cuales|cuantas|cuantos|quais|quantos|quantas|quels|quelles|combien|welche|wieviele|viele|quali|quante|quanti|evi|enni|enna|ethana|ethanai|calendar|two|twice|once|again|other|both|all|any|some|enough|extra|another|second|first|half|whole|same|my|that|those|these|honestly|really|usual|regular|daily|dono|donon|doosr[iae]|dusr[iae]|sab|sari|saari|rendu|anni|ella|dos|dois|deux|zwei|due|ambas|ambos|beide|tutte|toutes|todas|todos|otra|outra|autre|andere|altra|everything|kuch|sabhi|ellam|ellaam|annee|todo|tudo|tout|alles|tutto)$/;
/** A small word that names nothing. */
export const rests = (x: string): boolean => SMALL().has(x) || ASIDE.test(x) || LINKS.test(x) || /^[\d:#|]+$/.test(x);
type Seen = DoseSeen['doses'][number];
/** The answer. `open`: what was said since and nobody read stands before the marks, whatever they say, and after a name that nobody has on record. */
export function doseAnswer(seen: DoseSeen, said: string, asked: DaysAsked, h: Hands, v: Voice): string {
  const quiet = { ...v, address: '' }, now = h.me.now, today = h.me.today, clock = (x: string) => h.f.clock(x.slice(11, 16) as Clock), on = (day: Day) => dayName(day, h, v), later = (x: string) => `${clock(x)} (${on(x.slice(0, 10) as Day)})`, took = (x: Seen) => x.state === 'done', up = (x: string) => x.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  // What was written down as taken and does not ring is on record as well.
  const names = [...new Map([...(h.me.medicines ?? []).map((m) => m.name), ...seen.doses.map((x) => x.name)].map((n) => [fold(n), n])).values()].filter((n) => (h.me.medicines ?? []).some((m) => fold(m.name) === fold(n)) || !seen.doses.every((x) => x.loose || fold(x.name) !== fold(n)) || saysMedicine(n) || namesOne(n) || likeness(said, n) === 'same');
  const { known, not, unsure } = askedFor(said, names, today), apart = unsure || (not.length > 0 && !known.length), own = names.filter((n) => whoseIn(n) === undefined), of = known.length ? known : apart ? names : own.length ? own : names, is = (x: Seen, n: string) => fold(x.name) === fold(n) || (x.loose === true && ['same', 'part'].includes(likeness(x.name, n, true)));
  const before = [...(unsure ? [say('notSure', {}, quiet)] : []), ...not.map((thing) => say('noSuch', { thing }, quiet)), ...openAbout(seen.open, unsure ? names : not.length ? [] : of, h.me.medicines ?? [], !!not.length).map((x) => say(x.asked === 'open' ? 'saidOpen' : x.asked ? 'saidOnly' : 'saidUnread', { time: x.day && x.day !== today ? `${h.f.clock(x.at)} (${on(x.day)})` : h.f.clock(x.at), words: x.text }, quiet))];
  const end = (...x: string[]) => [...before, ...x].join(' '), when = (x: Seen) => `${on(x.day)}${x.took ? `, ${x.took.slice(0, 10) === x.day ? clock(x.took) : later(x.took)}` : ''}`;
  if (seen.last && !seen.doses.length && !of.length) return end(...(apart ? [] : [say('noMedicines', {}, quiet)]));
  if (seen.last) return end(...of.flatMap((n) => { const x = seen.doses.find((y) => is(y, n)); return x ? [say('lastDose', { thing: n, day: when(x) }, quiet)] : apart ? [] : [say('neverMarked', { thing: n }, quiet), say('cannotTell', {}, quiet)]; }));
  // One of half past midnight belongs to the night before as well, and in that very night only to it.
  const early = (x: Seen) => !!x.at && x.at.slice(11) < '04:00', late = now.slice(0, 10) !== today, of1 = (day: Day): Seen[] => {
    const next = addDays(day, 1), night = seen.doses.filter((x) => x.day === next && early(x) && (x.at! <= now || took(x)) && (asked.night || !asked.days.includes(next))); return [...seen.doses.filter((x) => x.day === day && !(early(x) && (asked.night || (late && day === today && night.some((y) => fold(y.name) === fold(x.name)))))), ...night];
  }, lines: string[] = []; let unknown = 0, stated = 0;
  // It asks about something else: what is marked is stated all the same, and nothing is said of the rest.
  if (apart) return end(...asked.days.map((day) => {
    const all = of1(day), had = all.filter(took), open = [...new Set(all.filter((x) => x.state === 'planned' && x.at && x.at <= now).map((x) => up(`${x.name}, ${on(x.day)}`)))]; if (had.length) return say('markedAre', { day: on(day), list: had.map((x) => [x.name, x.took ? clock(x.took) : ''].filter(Boolean).join(', ')).join('; ') }, quiet);
    // Not marked is not "not taken", and that is said wherever the first is said.
    return [...(open.length ? open.map((dose) => say('unmarked', { dose }, quiet)) : [say('noMarks', { day: up(on(day)) }, quiet)]), say(open.length > 1 ? 'cannotTellOf' : 'cannotTell', {}, quiet)].join(' ');
  }));
  // A week is told by the medicine and not by the day: each day stands with its name under what is on record of it, and what is still to come today is left out.
  if (asked.week) {
    let open = 0; const put = (k: keyof typeof WEEK_LINES, x: string, d = ''): string => seven(WEEK_LINES[k], quiet, { x: up(x), d });
    for (const n of of) {
      const all = asked.days.flatMap(of1).filter((x) => is(x, n) && (took(x) || x.state === 'skipped' || !x.at || x.at <= now)), often = new Set(all.map((x) => x.at?.slice(11))).size > 1, of2 = (xs: Seen[]) => xs.map((x) => `${h.f.day(x.day)}${often && x.at ? ` ${clock(x.at)}` : ''}`).join(', '), had = all.filter(took), left = all.filter((x) => x.state === 'skipped'), not = all.filter((x) => !took(x) && x.state !== 'skipped');
      open += not.length + (all.length ? 0 : 1); lines.push(...(had.length ? [put('had', n, of2(had))] : []), ...(left.length ? [put('left', n, of2(left))] : []), ...(not.length ? [put('not', n, of2(not))] : []), ...(all.length ? [] : [put('none', n)]));
    }
    return end(...lines, ...(open ? [say('cannotTellOf', {}, quiet)] : []));   // not marked is not "not taken", and nothing on record is no "nothing was due"
  }
  for (const day of asked.days) {
    for (const n of of) {
      const all = of1(day).filter((x) => is(x, n)), at = asked.at?.length ? all.filter((x) => x.at && asked.at!.some((y) => y.includes(x.at!.slice(11, 16)))) : [], part = asked.part ? all.filter((x) => (x.at || x.took) && inPart(x.at ?? x.took!, asked.part!)) : [], mine = at.length ? at : part.length ? part : all;
      const over = mine.filter((x) => x.state !== 'planned' || !x.at || x.at <= now), show = over.length ? over : mine.slice(0, 1), many = all.filter((x) => x.at).length > 1 || all.some(early);
      if (!show.length && of.length > 1 && !known.length) continue; stated++;
      if (!show.length) { lines.push(say('noDose', { dose: `${n}, ${on(day)}` }, quiet)); unknown++; continue; }
      for (const x of show) {
        const dose = up(`${n}, ${dayName(x.day, h, v)}${many && x.at ? `, ${clock(x.at)}` : ''}`), time = !x.took ? '' : x.took.slice(0, 10) === x.day || (early(x) && !late) ? clock(x.took) : later(x.took);
        if (took(x)) lines.push(time ? say('marked', { dose, time }, quiet) : say('markedOnly', { dose }, quiet)); else if (x.state === 'skipped') lines.push(say('wasLeft', { dose }, quiet)); else if (x.at && x.at > now) { unknown++; lines.push(say('notDueYet', { dose, time: clock(x.at) }, quiet)); } else { unknown++; lines.push(say('unmarked', { dose }, quiet)); }
      }
    }
    if (!stated) { lines.push(say('noMarks', { day: up(on(day)) }, quiet)); unknown++; } stated = 0;
  }
  // Of somebody else's: nobody asked whether "you" took it.
  return end(...lines, ...(unknown ? [say(lines.length > 1 ? 'cannotTellOf' : of.length > 0 && of.every((n) => whoseIn(n) !== undefined) ? 'cannotTellTheirs' : 'cannotTell', {}, quiet)] : []));
}
/** Is it asked when, and no day is said? Then it is the last one that was marked. */
export const asksWhen = (said: string, d: DaysAsked): boolean => !d.days.length && WHEN.test(flat(said));

// ---- What was said and nobody read
/** "The other one too": it names one medicine and speaks of more. */
const OTHERS = /(?<!\p{L})(?:others?|both|all|everything|rest|dono|donon|sab|sabhi|baaki|dusr[ia]|doosr[ia]|rendu|anni|ellam|irandu|otr[ao]s?|ambas|ambos|tod[ao]s|outr[ao]s?|autres?|tou(?:te)?s|beide|ander[en]*|alle|altr[aeio]|tutt[ei]|entramb[ei])(?!\p{L})/iu;
const OPENS = /^[\s¿"“]*(?:(?:hey|vidura|so|and|but|or|also|please)[, ]+)*(?:(?:did|do|does|have|has|had|is|are|was|were|am|can|could|should|shall|will|would|may|might) (?:i|you|we|he|she|it|they|the|my|that|this|there|amma|papa)|what|when|where|which|who|whose|why|how|kya|kab|kahan|kaun|kitn\w+|kyu\w*|क्या|कब|que|qué|cu[aá]ndo|d[oó]nde|cu[aá]l|quien|quando|onde|qual|quem|est-ce|quand|o[uù]|quel\w*|qui|habe ich|ist|soll|darf|kann|wann|wo|welche\w*|dove|chi)(?!\p{L})/iu;
/** The part of a sentence that tells something. A question is never quoted as something that was said: of "I have taken the BP tablet, did I take the thyroid one?" the first half is left. A doubt belongs to it: "popped the BP tablet or was that the thyroid one?" stands there whole. */
function tells(t: string): string {
  if (!/[?？]$/.test(t)) return ENDS.test(flat(t)) || (/^[\s"“]*(?:what|when|where|which|who|whose|why|how)(?!\p{L})/iu.test(t) && !tookSaid(t)) ? '' : t; if (OPENS.test(t)) return '';
  const cut = [...t.matchAll(/[,;:–-]+\s+(?!(?:or|ya|leda|o|ou|oder)\s)|\s+(?=(?:and|but|so|aur|lekin|par|mariyu|kaani|y|pero|e|mas|et|mais|und|aber|ma)\s)|(?<!\s(?:or|ya|o|ou|oder))\s+(?=(?:did|have|had|was|is) (?:i|it|that) )/giu)].find((m) => /^[\s,]*(?:and|but|so|aur|lekin|y|pero|e|mas|et|mais|und|aber|ma)?\s*(?:right|correct|na|no|yes|ok|is it|isn't it|wasn't it)?[?？]*$/iu.test(t.slice(m.index + m[0].length)) || OPENS.test(t.slice(m.index + m[0].length)) || !tookSaid(t.slice(m.index + m[0].length)));
  return cut ? t.slice(0, cut.index).trim() : /(?<!\p{L})(?:or|ya|leda|o|ou|oder)(?!\p{L})/iu.test(t) && tookSaid(t) ? t : '';
}
/** Sentences that ask without a mark: "maine BP goli li kya", "BP tablet vesukunnana". */
const ENDS = / (?:kya|kab|\p{L}*unn?a+n{1,2}a+|\p{L}+ten{1,2}a+) $|^ (?:kya|kab|did i|have i) /u;
/** A question about a tablet, read or not. No task is ever offered for it: it would stand in the day as something to do. */
export const asksOfDose = (text: string, meds: Medicine[]): boolean => (/[?？]/.test(text) || OPENS.test(text) || ENDS.test(flat(text))) && (saysMedicine(usual(text, meds)) || namesOne(text) || askedOf(text, meds).length > 0 || (meds.length > 0 && asksTook(text) && EVERYTHING.test(flat(text))));
/** Longer than this a sentence is cut in the answer: it stands whole in the day. */
const QUOTED = 140;
/** What nobody read and may speak of these medicines (`of`: their names, `any`: of one that is not on record): each one that says it was taken, or else the newest.
 *  Too many is a line too much, and too few may be a second dose, so only one that names another medicine, and one that only asks, stays out. */
function openAbout(open: Unread[], of: string[], medicines: Medicine[], any: boolean): Unread[] {
  const mine = open.flatMap((x): (Unread & { took: boolean })[] => {
    const text = x.text.split(/(?<=[.!।?])\s+|\n+/).map((t) => tells(t.trim())).filter(Boolean).find((t) => {
      const s = usual(t.replace(/[?？]+/g, ' ').trim(), medicines), named = namedIn(s, medicines); if (named.length && !OTHERS.test(s)) return named.some((m) => of.includes(m.name)); return saysMedicine(s) || namesOne(s) || (!any && aboutIt(s));
    }); if (!text) return []; return [{ ...x, text: text.length > QUOTED ? `${text.slice(0, QUOTED).replace(/\s+\S*$/, '')}…` : text, took: tookSaid(text) }];
  });
  const said = mine.filter((x) => x.took); return (said.length ? said : mine.slice(-1)).map(({ took: _, ...it }) => it);
}
