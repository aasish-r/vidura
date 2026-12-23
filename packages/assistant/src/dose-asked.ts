// "Did I take the BP tablet yesterday?" (#77 h). Which medicines and which days somebody asks about, and the answer. It states what stands on record, with the name, the day and the hour of each, and never a bare yes or no (decision 151).
// A name that is not on record is said first. A day that was said and not understood is asked about.
// It never looks at today for a word it does not know. The person's own words decide the day, and a reader's day counts only where they say none.
// A file of its own, fetched at once for whoever has a medicine on record. Where it does not come, the question stays unread (turn.ts). No native speaker has read these words.
import { addDays, type Clock, type Day, dow, fold } from '@vidura/core';
import type { Act } from './acts.ts';
import { likeness, ownerOf, slips } from './alike.ts';
import { HOURS } from './clock.ts';
import { bare, type DayPart, daySaid, partOf } from './daywords.ts';
import { later } from './later.ts';
import { dayOf, isTomorrow, monthOf } from './day-names.ts';
import type { Asks, DoseSeen, Hands, Me, Medicine, Unread } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { namedIn, namesOne, saysMedicine } from './medicine.ts';
import { BESIDE, usual } from './said-open.ts';
import { tookSaid } from './taken.ts';
import { aboutIt, hoursIn } from './which.ts';

/** `odd`: something in it says a day, and nobody understood which. `again`: a day of the week that is today's, so it can be this one or the last. `night`: the night of that day, up to four in the morning. `rest`: the sentence without its days. */
export interface DaysAsked { days: Day[]; odd?: true; again?: Day; part?: DayPart; night?: true; at?: string[][]; rest: string }
const alt = (s: string) => [...new Set(s.split('|').map((x) => bare(x.replace(/_/g, ' '))))].sort((a, b) => b.length - a.length).join('|'), re = (s: string, f = 'gu') => new RegExp(`(?<= )(?:${s})(?= )`, f);
/** "Yesterday" and the day before in the other languages, from the platform itself. */
const FAR = later(() => ([-1, -2] as const).map((n) => re([...new Set('mr kn ml bn gu pa ur nl sv da pl cs ru uk tr ar fa he id vi el ro hu fi'.split(' ').map((code) => bare(new Intl.RelativeTimeFormat(code, { numeric: 'auto' }).format(n, 'day'))).filter((w) => w.length > 3 && !/[\p{N}.()]/u.test(w)))].join('|') || '#')));
const WORDS = later(() => {
  const DAYW = alt("days?|day's|din|dino|dinon|दिन|दिनों|roju|rojula|rojulu|rojulaku|రోజు|రోజుల|రోజులు|naal|nal|naatkal|natkal|naatkalukku|natkalukku|naalukku|nalukku|நாள்|நாட்கள்|நாட்களுக்கு|நாளைக்கு|dias?|días?|jours?|tage?n?|giorno|giorni"), WEEKW = alt('weeks?|hafte|hafta|हफ्ते|हफ़्ते|सप्ताह|varam|vaaram|varala|vaarala|వారం|వారాల|vaarathukku|varathukku|வாரத்திற்கு|வாரத்துக்கு|semanas?|semaines?|woche|wochen|settimana|settimane'), AGO = alt('ago|back|earlier|pehle|pahle|pahele|पहले|kritam|kritham|kindata|kinda|క్రితం|కిందట|mundu|ముందు|mun|munnadi|munnaadi|munbu|munpu|முன்|முன்பு|முன்னாடி|முன்னாடி|atras|fa');
  return {
    two: re(alt('day_before_yesterday|parso|parson|परसों|monna|మొన్న|mundhanal|munthanal|mundhaanaal|munthanaal|mundanal|muntha_naal|முந்தாநாள்|முந்தா_நாள்|நேற்று_முன்தினம்|nethu_munnadi_naal|anteayer|antier|antes_de_ayer|antes_de_ontem|anteontem|avant_hier|vorgestern|altro_ieri|l_altro_ieri|avant_ieri|avantieri')),
    ago: re(`(\\S+) (${DAYW}|${WEEKW}) (?:${AGO})|(?:hace|ha|il y a|vor) (\\S+) (${DAYW}|${WEEKW})`), week: new RegExp(`^(?:${WEEKW})$`, 'u'),
    // "Last night" is the night of the day before, and "kal" in a question about what was is yesterday. "Hier" is also German for "here".
    one: re(alt('the_day_yesterday|yesterday|yesterdays|yday|ystrday|yest|last_night|last_evening|kal|कल|beeta_kal|ninna|ninnati|నిన్న|నిన్నటి|nethu|netru|nettru|nethikku|netrikku|நேற்று|நேத்து|நேத்திக்கு|ayer|anoche|ontem|gestern|ieri')), hier: re('hier'), nuit: /(?<= )(?:last (?:night|evening)|anoche)(?= )/u,
    now: re(alt('today|todays|tonight|this_morning|this_afternoon|this_evening|so_far|right_now|just_now|now|already|yet|aaj|aj|आज|abhi|अभी|ee_roju|i_roju|eeroju|eroju|iroju|ఈరోజు|ఈ_రోజు|ivala|ivvala|ivaala|ఇవాళ|ఇవ్వాళ|nedu|నేడు|ippudu|innaiku|innaikku|inniku|innikku|indru|inru|இன்று|இன்னைக்கு|இன்னிக்கு|hoy|esta_manana|esta_tarde|esta_noche|hoje|esta_manha|esta_noite|aujourd_hui|ce_matin|ce_soir|ce_midi|cet_apres_midi|cette_nuit|heute|heut|jetzt|schon|oggi|stamattina|stasera|stanotte|stamane|questa_mattina|questa_sera|di_gia')),
    last: alt('last|past|previous|this_past|pichhle|pichle|pichhli|pichli|पिछले|पिछली|gaye|gata|గత|pona|kadantha|போன|கடந்த|pasado|pasada|passado|passada|ultimo|ultima|dernier|derniere|passe|letzten|letzte|letzter|letztem|vergangenen|scorso|scorsa'), on: alt('on|the|of|ko|ke|को|na|nadu|నాడు|am|el|la|le|il|no|den|der|em|de|du|del|dia|feira|kizhamai|kilamai|kelamai|anniki|annaikku|andru|andu'),
    newest: re(`(?:the )?last(?= (?!week|night|evening|month|time|(?:mon|tues|wednes|thurs|fri|satur|sun)day)(?:\\S+ ){0,2}(?:tablets?|doses?|pills?|one|goli) )|once`),
    odd: re(`${DAYW}|${WEEKW}|${AGO}|${alt('daily|every|each|always|ever|lately|recently|usually|last|past|previous|next|before|since|between|until|till|till|through|thru|from|week|weekend|weekends|month|months|mahine|mahina|maheene|year|other_day|the_other|day_before|after|agle|agla|se|tak|roz|rozana|har|prati|varaku|nunchi|nundi|varai|vara|hafta|desde|hasta|ate|depuis|entre|bis|seit|zwischen|dal|fino|cada|toda|todas|todos|chaque|jeden|ogni|neulich|kurzlich|mes|mois|monat|mese|ano|annee|jahr|anno|finde|fin_de_semana|fim_de_semana|wochenende|otro_dia|outro_dia|autre_jour|altro_giorno|vispera|veille|vortag|proximo|pasado|pasada|passado|passada|dernier|derniere|letzte|letzten|letzter|scorso|scorsa|demain|manana|amanha|domani|ubermorgen|christmas|diwali|sankranti|pongal|holi|eid|navidad|natal|noel|weihnachten|natale|birthday')}`),
  };
});
/** "Not at eight in the morning", and "with breakfast": nothing in them is a day. */
const flat = (said: string): string => ` ${bare(said.normalize('NFC').toLowerCase().replace(BESIDE, ' ').replace(/(\d)(?:st|nd|rd|th|er|º|ª)(?!\p{L})/gu, '$1 #').replace(/(\d)\.(?=\s|$)/g, '$1 #')).replace(/(?<=\d)[/.-](?=\d)/g, '/').replace(/[^\p{L}\p{M}\p{N}/:#]+/gu, ' ').trim().replace(/\s+/g, ' ')} `;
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
  t.forEach((w, i) => { const n = num(i); if (n === undefined || !n || n > 31) return; const marked = t[i + 1] === '#' || /^(?:tareekh|tarikh|tarik|taarikh|tedi|tedhi|thethi|thedhi|tethi)$/.test(t[i + 1] ?? '') || (/^(?:el|dia|le|il|am)$/.test(t[i - 1] ?? '') && !/^(?:mg|am|pm)$/.test(t[i + 1] ?? '') && w !== ''); if (!marked) return; const d = gone(n, undefined, today); cut.add(i); cut.add(i + 1); beside(i, i + 1, d); if (d) days.add(d); else odd = true; });
  // A day of the week is the last one there was. On that very day it can be both, unless "last" is said.
  const turned = new RegExp(`^(?:${W.last})$`, 'u'), link = new RegExp(`^(?:${W.on})$`, 'u');
  t.forEach((_, i) => { const d = dayName(i); if (!d) return; cut.add(i); let past = false; for (const step of [-1, 1]) { let k = i + step; while (t[k] !== undefined && link.test(t[k]) && !turned.test(t[k])) { if (step > 0) cut.add(k); k += step; } if (t[k] !== undefined && turned.test(t[k])) { cut.add(k); past = true; } } if (d.many || /^(?:dose|doses|pastilha|comprimido|capsula|vez)$/.test(t[i + 1] ?? '')) { odd = true; return; } const back = (dow(today) - d.i + 7) % 7; if (!back && !past) { again = addDays(today, -7); odd = true; return; } days.add(addDays(today, -(back || 7))); });
  s = ` ${t.filter((_, i) => !cut.has(i)).join(' ')} `;
  take(W.one, () => addDays(today, -1)); FAR().forEach((r, i) => { take(r, () => addDays(today, -1 - i)); }); if (!german) take(W.hier, () => addDays(today, -1)); if (/\| (?:s )?(?:day before|before that)/.test(s)) odd = true;
  // "Already" and "yet" say today only where no other day is said.
  if (/ (?:already|yet) /.test(s) && !days.size) days.add(today); let here = false; s = s.replace(W.now, (x) => { if (!/^(?:already|yet|now|abhi|schon|jetzt|ippudu|di gia)$/.test(x)) here = true; if (/^(?:tonight|cette nuit|stanotte)$/.test(x)) part ??= 'night'; if (/morning|manana|manha|matin|mattina|stamane/.test(x)) part ??= 'morning'; else if (/afternoon|tarde|apres/.test(x)) part ??= 'afternoon'; else if (/evening|noche|noite|soir|sera/.test(x)) part ??= 'evening'; return '|'; }); if (here) days.add(today);
  const parts = [...new Set(s.split(' ').map((w) => (/^morgen$/.test(w) ? 'morning' : partOf(w))).filter((x): x is DayPart => !!x))]; part = parts.length === 1 ? parts[0] : parts.length ? undefined : part;
  const left = s.split(' ').filter((w) => w && w !== '|' && w !== '#' && !partOf(w) && w !== 'morgen'), rest = ` ${left.join(' ')} `;
  // What is left and still sounds like a day: a week, "since", "the other day", a slip of the pen.
  W.odd.lastIndex = 0; if (W.odd.test(rest) || left.some((w) => isTomorrow(w) || (/^\p{L}+$/u.test(w) && !partOf(w) && (monthOf(w) && w.length > 4 ? true : KNOWN.some((k) => w.length > 5 && w !== k && slips(w, k) <= 2))))) odd = true;
  if (!odd && !days.size && daySaid(rest)) odd = true;
  // "At night?" in the morning is about the night that is over. After midnight "last night" and "yesterday" can be two days, and both are shown.
  const late = now.slice(0, 10) !== today, begins = { morning: 4, afternoon: 11, evening: 16, night: 16 }, back = part && !days.size && !odd && !late && +now.slice(11, 13) < begins[part]; if (back) days.add(addDays(today, -1)); if (late && days.has(addDays(today, -1)) && !/\d/.test(said)) days.add(today);
  const at = hoursIn(said); return { ...(part === 'night' || part === 'evening' ? { night: true as const } : {}), days: [...days].sort(), ...(odd || days.size > 4 ? { odd: true as const } : {}), ...(again ? { again } : {}), ...(part ? { part } : {}), ...(at.length ? { at } : {}), rest: rest.trim() };
}

/** What asks after something that was taken, in the languages Vidura answers in and those it hears most. */
const TOOK = later(() => re(`${alt("did_i_have|have_i_had|had_i_had|did_i_do|did_i_miss|did_i_skip|did_i_forget|have_i_missed|have_i_skipped|have_i_forgotten|miss|missed|skipped|marked|ticked|done|taken|take|took|swallow|swallowed|li|liya|khai|khayi|khaya|khali|leli|ली|लिया|खाई|खायी|खाया|వేసుకున్నానా|తీసుకున్నానా|మింగానా|వేసుకున్నాను|వేసుకున్నా|சாப்பிட்டேனா|போட்டேனா|எடுத்தேனா|சாப்பிட்டேன்|போட்டேன்|tome|tomado|tomada|tomei|pris|prise|avale|genommen|geschluckt|eingenommen|preso|presa|ingoiato")}|(?:vee?|tee?|ti)(?:se)?su?kunn?aa?n{0,2}a{0,2}u?|minga+na+|sa+pp?it?t?h?en(?:a+)?|sa+pt?h?en(?:a+)?|po+tt?(?:ut)?t?en(?:a+)?|eduth?t?h?en(?:a+)?`));
export const asksTook = (said: string): boolean => { const r = TOOK(); r.lastIndex = 0; return r.test(flat(said)); };
/** Whether it was missed, left out or forgotten: "yes" would then say the opposite. */
const MISSED = re(alt('miss|missed|skip|skipped|forget|forgot|forgotten|not|didn_t|didnt|haven_t|havent|never|leave|bhool|bhul|bhuli|chhod|chhodi|chhut|miss_ho|nahi|nahin|नहीं|भूल|छोड़|marchi[a-z]*|marichi[a-z]*|maranth?[a-z]*|marand[a-z]*|maranth?en|olvid[a-z]*|salte|no|esqueci|esquec[a-z]*|pulei|nao|oubli[a-z]*|pas|saute|vergessen|nicht|ausgelassen|dimenticat[a-z]*|saltat[a-z]*|non'), 'u');
const WHEN = /^ (?:(?:and|so|but) )?(?:when|what time|kab|कब|eppudu|eppo|eppozhudhu|cuando|quando|a que hora|a que horas|quand|a quelle heure|wann|a che ora)(?= )|(?<= )(?:kab|eppudu|eppo|eppozhudhu)(?= )/u;

/** One of the words that say a day nobody can tell. */
const oddly = (w: string): boolean => { const r = WORDS().odd; r.lastIndex = 0; return r.test(` ${w} `); };
/** The medicines that are named in it, also between words of a language that puts them the other way round: "la compressa BP". */
export function askedOf(said: string, meds: Medicine[]): Medicine[] {
  const s = usual(said.replace(/[?？!.¿]+/g, ' ').replace(/\s+/g, ' ').trim(), meds), all = namedIn(s, meds); if (all.length || !saysMedicine(s)) return all;
  const w = flat(s).trim().split(' ').filter((x) => x.length > 1 && !SMALL().has(x) && !saysMedicine(x)); return meds.filter((m) => w.some((x) => namedIn(`${x} tablet`, [m]).length > 0));
}
/** A question about it, in the shapes that a phone can read alone. Any word that may be another matter leaves it to a reader. */
export function askedTaken(text: string, me: Me): Act | undefined {
  const meds = me.medicines ?? []; if (text.length > 120 || !asksTook(text)) return undefined; const s = flat(text), opens = /^ (?:(?:hey|vidura|so|and|but|sorry|ok|wait) )*(?:\S+ ){0,3}?(?:did|didn t|didnt|have|haven t|havent) i /.test(s);
  if (!opens && / (?:take|taken|took) /.test(s)) return undefined;
  if (!opens && !/[?？]/.test(text) && !/ (?:kya|est ce que|ai je) /.test(s)) return undefined; if (/[,;.!?].*\p{L}/u.test(text.replace(/^[^\p{L}]*/u, '')) && claims(text)) return undefined;
  const plainly = usual(text.replace(/[?？!.¿]+/g, ' ').replace(/\s+/g, ' ').trim(), meds), named = askedOf(text, meds), it = / (?:it|them|that|usko|isko|use|ise|adi|adhu|atha|la|lo|le|l|es|sie|ihn|a|o) /.test(s); if (!named.length && !saysMedicine(plainly) && !(opens && (namesOne(text) || (it && meds.length)))) return undefined;
  const { rest, odd } = daysAsked(plainly, me.today), T = TOOK(), names = new Set(named.flatMap((m) => flat(m.name).trim().split(' '))), left = rest.split(' ').filter((w) => { T.lastIndex = 0; return w && !(odd && oddly(w)) && !names.has(w) && !saysMedicine(w) && !SMALL().has(w) && !/^[\d:#]+$/.test(w) && !HOURS().has(w) && !T.test(` ${w} `) && !namedIn(`${w} tablet`, named).length; });
  // With the shape of the question in English one or two words more change nothing: the answer names the day, and writes nothing down.
  if (left.length > (opens || saysMedicine(plainly) ? 2 : 0) || (left.length && / (?:and|aur|mariyu|y|e|et|und|or) /.test(` ${rest} `))) return undefined; if (WHEN.test(s) && !named.length && !saysMedicine(plainly) && !(opens && it)) return undefined;
  return { do: 'ask_records', what: named.length === 1 ? named[0].name : 'medicine', gloss: '', who: '', amount: '', day: '', time: '', until: '', repeat: '' } as unknown as Act;
}
const SMALL = later(() => new Set(flat(`i ive my the a an this that it one ones of for in at on by and also too really even ever actually please tell me do does is was were be been am pm oclock did have had not s t so hey vidura sorry ok wait but morning evening night when what time last can you remember check if whether
  maine mainne mene main mai ne meri mera mere apni apna ki ka ke ko wali wala vali vala thi tha hai hain kya bhi to toh na nahi baje hi ho gayi gaya miss मैंने मैने मैं मेरी अपनी की का के को वाली थी था है क्या भी तो नहीं कब kab
  nenu naa na nenu nu ni aa ki ku lo నేను నా ని ను eppudu naan nan en ennoda enga a va நான் என் என்னோட ஐ eppo
  yo ya mi mis la las lo los el de del para una un me he ha si no eu ja meu minha o os as do da um uma tomei esta manha ai je j est ce que mon ma mes le les l du des bien deja pas cachet ich habe hab die der das den mein meine meinen eine einen es sie ihn schon nicht wirklich eigentlich ho hai io il lo gia mia mio una non per della dell delle tablette tabletten comprime comprimes compressa compresse pillola pillole pastille matra matralu mathirai maathirai mattirai mandu marundu goli aur and und y e et mariyu pichle pichhle gata pona am hier cette cet diese dieser questa questo esta autre altro otro`).trim().split(' ')));
/** Does one part of it say that something was taken, beside the part that asks? */
const claims = (text: string): boolean => { const all = text.split(/[,;.!?؟]+| (?:and|but|so|aur|lekin) /i).filter((p) => /\p{L}/u.test(p)); return all.length > 1 && all.some((p) => asksTook(p) && !/^ (?:\S+ ){0,3}?(?:did|didn t|didnt|have|haven t|havent) i | (?:kya|when|kab) /.test(flat(p))); };

const inPart = (at: string, part: DayPart): boolean => { const h = +at.slice(11, 13); return part === 'morning' ? h >= 4 && h < 12 : part === 'afternoon' ? h >= 11 && h < 18 : h >= 16 || h < 4; };
/** "Yesterday, Tue 22 Dec". The date stands beside every day but today, because "kal" is two days and "yesterday" is another one after midnight. */
function dayName(day: Day, h: Hands, v: Voice): string {
  const today = h.me.today, late = h.me.now.slice(0, 10) !== today, code = v.other ?? (v.lang === 'hi' ? 'hi' : 'en'), word = day === today || day === addDays(today, -1) ? (code === 'hi' ? (day === today ? 'aaj' : 'kal') : new Intl.RelativeTimeFormat(code, { numeric: 'auto' }).format(day === today ? 0 : -1, 'day')) : '';
  if (day === today && !late) return word; const date = v.other ? new Intl.DateTimeFormat(v.other, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`)) : h.f.day(day); return [word, date].filter(Boolean).join(', ');
}
/** The question which day. A tap asks the same sentence again about that day. */
export function whichDay(d: DaysAsked, h: Hands, v: Voice): Asks {
  const t = h.me.today, all = [...new Set([...d.days, ...(d.again ? [t, d.again] : []), t, addDays(t, -1), addDays(t, -2)])].filter((x) => x <= t).slice(0, 4).sort().reverse();
  return { text: say('whichDoseDay', {}, { ...v, address: '' }), options: all.map((day, i) => ({ key: `d${i + 1}`, label: ((x) => x.charAt(0).toUpperCase() + x.slice(1))(dayName(day, h, v)), doseDay: day })) };
}
/** Which medicines a question names. `known`: on record, by their names. `not`: what it names and nobody has on record, in the words that were said: "thyroid tablet", "syrup", "Papa's BP tablet". Neither: it is about whatever there is. */
export function askedFor(said: string, names: string[], today: Day): { known: string[]; not: string[] } {
  const own = ownerOf(said), all = names.map((name) => ({ id: name, name })), text = usual(said.replace(/[?？!¿]+/g, ' ').replace(/[.\s]+$/, ''), all), left = new Set(daysAsked(text, today).rest.split(' ')), t = [...text.matchAll(/[\p{L}\p{M}\p{N}'’.]*[\p{L}\p{M}\p{N}]/gu)].map((m) => ({ raw: m[0], from: m.index, to: m.index + m[0].length, w: bare(m[0].toLowerCase()).replace(/['’]s$/, '') })), T = TOOK();
  const noun = (i: number) => !!t[i] && (saysMedicine(t[i].raw) || NOUNS.test(t[i].w)), link = (i: number) => !!t[i] && LINKS.test(t[i].w), says = (i: number) => { if (!t[i] || noun(i) || /[,;:.!?]/.test(text.slice(t[i].to, t[i + 1]?.from ?? t[i].to))) return !!t[i] && !noun(i) && word(i); return word(i); };
  const word = (i: number): boolean => { const w = t[i].w; T.lastIndex = 0; return left.has(w) && !SMALL().has(w) && !T.test(` ${w} `) && !MISSED.test(` ${w} `) && !partOf(w) && !ASIDE.test(w) && (!HOURS().has(w) || /^\d{2,}$/.test(w)); };
  const known = new Set<string>(), not: string[] = [], mine = (n: string) => ownerOf(n) === own;
  t.forEach((_, i) => {
    if (!noun(i)) return; let a = i - 1, b = i; while (link(a) && !says(a)) a--; const from: number[] = []; while (says(a) && from.length < 3 && !(ownerOf(t[a].raw) !== undefined && own)) from.unshift(a--);
    if (!from.length) { let k = i + 1; while (link(k)) k++; while (says(k) && from.length < 2) { from.push(k); b = k++; } }
    const words = from.map((k) => t[k].raw).join(' '), start = from.length && from[0] < i ? from[0] : i, thing = text.slice(t[start].from, t[b].to), kind = GENERIC.test(t[i].w) ? '' : t[i].raw, name = words || kind; if (!name && own === undefined) return;
    const fits = names.filter((n) => mine(n) && (!name || ['same', 'part'].includes(likeness(own ? `${own}'s ${name}` : name, n, true)) || (words && askedOf(`${words} tablet`, [{ id: n, name: n }]).length > 0 && likeness(words, n, true) !== 'near') || (kind && !words && bare(n.toLowerCase()).split(' ').includes(t[i].w))));
    if (fits.length) for (const n of fits) known.add(n); else not.push(own ? `${t.find((x) => ownerOf(x.raw) === own)?.raw ?? own} ${thing}`.trim() : thing);
  });
  // By its name alone, without a word for a tablet: "Did I take Thyronorm?"
  if (!known.size && !not.length) for (const m of askedOf(said, all)) if (mine(m.name)) known.add(m.name);
  if (!known.size && !not.length && namesOne(said)) for (const x of t) if (namesOne(x.raw) && x.raw.length > 2) not.push(x.raw); return { known: [...known], not: [...new Set(not)] };
}
/** The words that say no more than "medicine", the others that say a kind of it, and what stands between it and its name. */
const GENERIC = /^(?:tab|tabs|tablets?|tabletlu|pills?|medicines?|medications?|meds|capsules?|doses?|goli|goliyan|goliyaan|gooli|golee|dawa+i?|dava+i?|dawaiyan|pastillas?|comprimidos?|comprimes?|medicinas?|medicament\w*|remedios?|tabletten?|pillen?|compress[ae]|pillol[ae]|pastigli[ae]|pasticc?he|ma+tra\w*|ma+t+h?i?rai\w*|mandu\w*|marundhu|marundu)$/, NOUNS = /^(?:comprimes?|tabletten?|pillen?|compress[ae]|pillol[ae]|pastigli[ae]|ma+tra\w*|ma+t+h?i?rai\w*|mandu\w*|marundhu|marundu|sirope|jarabe|xarope|sirop|saft|sciroppo)$/, LINKS = /^(?:della|delle|dell|dello|des|du|der|den|die|von|ki|ka|ke|ko|wali|vali|wala|vala|de|del|la|el|for|the|my|para|pour|fur|per|contra|gegen|il|lo|le|di|da|do|a|an|any|some|all|both|other)$/;
/** Words beside a tablet that name none. */
const ASIDE = /^(?:two|twice|once|again|other|both|all|any|some|enough|extra|another|second|first|half|whole|same|my|that|those|these|honestly|really|usual|regular|daily|dono|donon|doosr[iae]|dusr[iae]|sab|sari|saari|rendu|anni|ella|dos|dois|deux|zwei|due|ambas|ambos|beide|tutte|toutes|todas|todos|otra|outra|autre|andere|altra)$/;
type Seen = DoseSeen['doses'][number];
/** The answer. `open`: what was said since and nobody read stands before the marks, whatever they say, and after a name that nobody has on record. */
export function doseAnswer(seen: DoseSeen, said: string, asked: DaysAsked, h: Hands, v: Voice): string {
  const quiet = { ...v, address: '' }, now = h.me.now, today = h.me.today, clock = (x: string) => h.f.clock(x.slice(11, 16) as Clock), took = (x: Seen) => x.state === 'done', up = (x: string) => x.replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  // What was written down as taken and does not ring is on record as well.
  const names = [...new Map([...(h.me.medicines ?? []).map((m) => m.name), ...seen.doses.map((x) => x.name)].map((n) => [fold(n), n])).values()].filter((n) => (h.me.medicines ?? []).some((m) => fold(m.name) === fold(n)) || !seen.doses.every((x) => x.loose || fold(x.name) !== fold(n)) || saysMedicine(n) || namesOne(n) || likeness(said, n) === 'same');
  const { known, not } = askedFor(said, names, today), own = names.filter((n) => ownerOf(n) === undefined), of = known.length ? known : not.length ? names : own.length ? own : names, is = (x: Seen, n: string) => fold(x.name) === fold(n) || (x.loose === true && ['same', 'part'].includes(likeness(x.name, n, true)));
  const before = [...not.map((thing) => say('noSuch', { thing }, quiet)), ...openAbout(seen.open, not.length ? [] : of, h.me.medicines ?? [], !!not.length).map((x) => say(x.asked === 'open' ? 'saidOpen' : x.asked ? 'saidOnly' : 'saidUnread', { time: x.day && x.day !== today ? `${h.f.clock(x.at)} (${dayName(x.day, h, v)})` : h.f.clock(x.at), words: x.text }, quiet))];
  const end = (...x: string[]) => [...before, ...x].join(' '), when = (x: Seen) => `${dayName(x.day, h, v)}${x.took ? `, ${x.took.slice(0, 10) === x.day ? clock(x.took) : `${clock(x.took)} (${dayName(x.took.slice(0, 10) as Day, h, v)})`}` : ''}`;
  if (seen.last) return end(...of.flatMap((n) => { const x = seen.doses.find((y) => is(y, n)); return x ? [say('lastDose', { thing: n, day: when(x) }, quiet)] : not.length && !known.length ? [] : [say('neverMarked', { thing: n }, quiet)]; }));
  // One of half past midnight belongs to the night before as well, and in that very night only to it.
  const early = (x: Seen) => !!x.at && x.at.slice(11) < '04:00', late = now.slice(0, 10) !== today, of1 = (day: Day): Seen[] => {
    const next = addDays(day, 1), night = seen.doses.filter((x) => x.day === next && early(x) && (x.at! <= now || took(x)) && (asked.night || !asked.days.includes(next))); return [...seen.doses.filter((x) => x.day === day && !(early(x) && (asked.night || (late && day === today && night.some((y) => fold(y.name) === fold(x.name)))))), ...night];
  }, lines: string[] = []; let unknown = 0, stated = 0;
  // It asks about something else: what is marked is stated all the same, and nothing is said of the rest.
  if (!known.length && not.length) return end(...asked.days.map((day) => { const all = of1(day).filter(took); return all.length ? say('markedAre', { day: dayName(day, h, v), list: all.map((x) => [x.name, x.took ? clock(x.took) : ''].filter(Boolean).join(', ')).join('; ') }, quiet) : say('noMarks', { day: dayName(day, h, v) }, quiet); }));
  for (const day of asked.days) {
    for (const n of of) {
      const all = of1(day).filter((x) => is(x, n)), at = asked.at?.length ? all.filter((x) => x.at && asked.at!.some((y) => y.includes(x.at!.slice(11, 16)))) : [], part = asked.part ? all.filter((x) => (x.at || x.took) && inPart(x.at ?? x.took!, asked.part!)) : [], mine = at.length ? at : part.length ? part : all;
      const over = mine.filter((x) => x.state !== 'planned' || !x.at || x.at <= now), show = over.length ? over : mine.slice(0, 1), many = all.filter((x) => x.at).length > 1 || all.some(early);
      if (!show.length && of.length > 1 && !known.length) continue; stated++;
      if (!show.length) { lines.push(say('noDose', { dose: `${n}, ${dayName(day, h, v)}` }, quiet)); unknown++; continue; }
      for (const x of show) {
        const dose = up(`${n}, ${dayName(x.day, h, v)}${many && x.at ? `, ${clock(x.at)}` : ''}`), time = !x.took ? '' : x.took.slice(0, 10) === x.day || (early(x) && !late) ? clock(x.took) : `${clock(x.took)} (${dayName(x.took.slice(0, 10) as Day, h, v)})`;
        if (took(x)) lines.push(time ? say('marked', { dose, time }, quiet) : say('markedOnly', { dose }, quiet)); else if (x.state === 'skipped') lines.push(say('wasLeft', { dose }, quiet)); else if (x.at && x.at > now) lines.push(say('notDueYet', { dose, time: clock(x.at) }, quiet)); else { unknown++; lines.push(say('unmarked', { dose }, quiet)); }
      }
    }
    if (!stated) { lines.push(say('noMarks', { day: up(dayName(day, h, v)) }, quiet)); unknown++; } stated = 0;
  }
  return end(...lines, ...(unknown ? [say(lines.length > 1 ? 'cannotTellOf' : 'cannotTell', {}, quiet)] : []));
}
/** Is it asked when, and no day is said? Then it is the last one that was marked. */
export const asksWhen = (said: string, d: DaysAsked): boolean => !d.days.length && WHEN.test(flat(said));

// ---- What was said and nobody read
/** "The other one too": it names one medicine and speaks of more. */
const OTHERS = /(?<!\p{L})(?:others?|both|all|everything|rest|dono|donon|sab|sabhi|baaki|dusr[ia]|doosr[ia]|rendu|anni|ellam|irandu|otr[ao]s?|ambas|ambos|tod[ao]s|outr[ao]s?|autres?|tou(?:te)?s|beide|ander[en]*|alle|altr[aeio]|tutt[ei]|entramb[ei])(?!\p{L})/iu;
const OPENS = /^[\s¿"“]*(?:(?:hey|vidura|so|and|but|or|also|please)[, ]+)*(?:(?:did|do|does|have|has|had|is|are|was|were|am|can|could|should|shall|will|would|may|might) (?:i|you|we|he|she|it|they|the|my|that|this|there|amma|papa)|what|when|where|which|who|whose|why|how|kya|kab|kahan|kaun|kitn\w+|kyu\w*|क्या|कब|que|qué|cu[aá]ndo|d[oó]nde|cu[aá]l|quien|quando|onde|qual|quem|est-ce|quand|o[uù]|quel\w*|qui|habe ich|ist|soll|darf|kann|wann|wo|welche\w*|dove|chi)(?!\p{L})/iu;
/** The part of a sentence that tells something. A question is never quoted as something that was said: of "I have taken the BP tablet, did I take the thyroid one?" the first half is left. */
function tells(t: string): string {
  if (!/[?？]$/.test(t)) return /^[\s"“]*(?:what|when|where|which|who|whose|why|how)(?!\p{L})/iu.test(t) && !tookSaid(t) ? '' : t; let out = '', from = 0; const cuts = [...t.matchAll(/[,;:–-]+\s+|\s+(?=(?:and|but|or|so|aur|lekin|par|ya|mariyu|kaani|y|pero|e|mas|ou|et|mais|und|aber|oder|ma|o)\s)|\s+(?=(?:did|have|had|was|is) (?:i|it|that) )/giu)];
  const parts = [...cuts.map((m) => { const x = t.slice(from, m.index); from = m.index + m[0].length; return { x, to: m.index }; }), { x: t.slice(from), to: t.length }]; for (const [i, p] of parts.entries()) if (i < parts.length - 1 && !OPENS.test(p.x) && !/^(?:and|but|or|so|aur|lekin|par|ya|mariyu|kaani|y|pero|e|mas|ou|et|mais|und|aber|oder|ma|o)$/i.test(p.x.trim())) out = t.slice(0, p.to); else break; return out.trim();
}
/** Longer than this a sentence is cut in the answer: it stands whole in the day. */
const QUOTED = 140;
/** What nobody read and may speak of these medicines (`of`: their names, `any`: of one that is not on record): each one that says it was taken, or else the newest.
 *  Too many is a line too much, and too few may be a second dose, so only one that names another medicine, and one that only asks, stays out. */
export function openAbout(open: Unread[], of: string[], medicines: Medicine[], any = false): Unread[] {
  const mine = open.flatMap((x): (Unread & { took: boolean })[] => {
    const text = x.text.split(/(?<=[.!।?])\s+|\n+/).map((t) => tells(t.trim())).filter(Boolean).find((t) => {
      const s = usual(t, medicines), named = namedIn(s, medicines); if (named.length && !OTHERS.test(s)) return named.some((m) => of.includes(m.name)); return saysMedicine(s) || namesOne(s) || (!any && aboutIt(s));
    }); if (!text) return []; return [{ ...x, text: text.length > QUOTED ? `${text.slice(0, QUOTED).replace(/\s+\S*$/, '')}…` : text, took: tookSaid(text) }];
  });
  const said = mine.filter((x) => x.took); return (said.length ? said : mine.slice(-1)).map(({ took: _, ...it }) => it);
}
