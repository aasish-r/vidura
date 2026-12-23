// "Did I take the BP tablet yesterday?" (#77 h). Which days somebody asks about, and the answer to it. One rule: the answer names the day it looked at, and a day that was said and not understood is asked about.
// It never looks at today for a word it does not know. The person's own words decide the day, and a reader's day counts only where they say none.
// A file of its own, fetched at once for whoever has a medicine on record. Where it does not come, the question stays unread (turn.ts). No native speaker has read these words.
import { addDays, type Clock, type Day, dow, fold } from '@vidura/core';
import type { Act } from './acts.ts';
import { ownerOf, slips } from './alike.ts';
import { HOURS } from './clock.ts';
import { bare, type DayPart, daySaid, partOf } from './daywords.ts';
import { later } from './later.ts';
import { dayOf, isTomorrow, monthOf } from './day-names.ts';
import type { Asks, DoseSeen, Hands, Me, Medicine, Unread } from './hands.ts';
import { say, type Voice } from './lines.ts';
import { namedIn, saysMedicine } from './medicine.ts';
import { BESIDE, usual } from './said-open.ts';
import { tookSaid } from './taken.ts';
import { aboutIt, hoursIn } from './which.ts';

/** `odd`: something in it says a day, and nobody understood which. `again`: a day of the week that is today's, so it can be this one or the last. `rest`: the sentence without its days. */
export interface DaysAsked { days: Day[]; odd?: true; again?: Day; part?: DayPart; at?: string[][]; rest: string }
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
    newest: re(`(?:the )?last (?=(?:tablets?|doses?|pills?|one|goli) )`),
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
export function daysAsked(said: string, today: Day): DaysAsked {
  const W = WORDS(), days = new Set<Day>(), many = (w: string): number | undefined => (/^\d{1,3}$/.test(w) ? +w : /^(?:a|an|one|ek|oka|oru|una?|une|eine[rmn]?|uma?)$/.test(w) ? 1 : HOURS().get(w)); let s = flat(said), odd = false, again: Day | undefined, part: DayPart | undefined; const german = / (?:habe|hab|ich) /.test(s);
  const take = (r: RegExp, use: (m: string[]) => Day | undefined | false) => { s = s.replace(r, (...a) => { const got = use(a.map((x) => (typeof x === 'string' ? x : ''))); if (got === false) return a[0]; if (got) days.add(got); else odd = true; return '|'; }); };
  s = s.replace(W.newest, ''); if (W.nuit.test(s)) part = 'night';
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
  if (/ (?:already|yet) /.test(s) && !days.size) days.add(today); let here = false; s = s.replace(W.now, (x) => { if (!/^(?:already|yet|now|abhi|schon|jetzt|ippudu|di gia)$/.test(x)) here = true; if (/morning|manana|manha|matin|mattina|stamane/.test(x)) part ??= 'morning'; else if (/afternoon|tarde|apres/.test(x)) part ??= 'afternoon'; else if (/evening|noche|noite|soir|sera/.test(x)) part ??= 'evening'; return '|'; }); if (here) days.add(today);
  const parts = [...new Set(s.split(' ').map((w) => (/^morgen$/.test(w) ? 'morning' : partOf(w))).filter((x): x is DayPart => !!x))]; part = parts.length === 1 ? parts[0] : parts.length ? undefined : part;
  const left = s.split(' ').filter((w) => w && w !== '|' && w !== '#' && !partOf(w) && w !== 'morgen'), rest = ` ${left.join(' ')} `;
  // What is left and still sounds like a day: a week, "since", "the other day", a slip of the pen.
  W.odd.lastIndex = 0; if (W.odd.test(rest) || left.some((w) => isTomorrow(w) || (/^\p{L}+$/u.test(w) && !partOf(w) && (monthOf(w) && w.length > 4 ? true : KNOWN.some((k) => w.length > 5 && w !== k && slips(w, k) <= 2))))) odd = true;
  if (!odd && !days.size && daySaid(rest)) odd = true;
  const at = hoursIn(said); return { days: [...days].sort(), ...(odd || days.size > 4 ? { odd: true as const } : {}), ...(again ? { again } : {}), ...(part ? { part } : {}), ...(at.length ? { at } : {}), rest: rest.trim() };
}

/** What asks after something that was taken, in the languages Vidura answers in and those it hears most. */
const TOOK = later(() => re(`${alt("did_i_have|have_i_had|had_i_had|did_i_do|did_i_miss|did_i_skip|did_i_forget|have_i_missed|have_i_skipped|have_i_forgotten|miss|missed|skipped|taken|take|took|swallow|swallowed|li|liya|khai|khayi|khaya|khali|leli|ली|लिया|खाई|खायी|खाया|వేసుకున్నానా|తీసుకున్నానా|మింగానా|వేసుకున్నాను|వేసుకున్నా|சாப்பிட்டேனா|போட்டேனா|எடுத்தேனா|சாப்பிட்டேன்|போட்டேன்|tome|tomado|tomada|tomei|pris|prise|avale|genommen|geschluckt|eingenommen|preso|presa|ingoiato")}|(?:vee?|tee?|ti)(?:se)?su?kunn?aa?n{0,2}a{0,2}u?|minga+na+|sa+pp?it?t?h?en(?:a+)?|sa+pt?h?en(?:a+)?|po+tt?(?:ut)?t?en(?:a+)?|eduth?t?h?en(?:a+)?`));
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
  const plainly = usual(text.replace(/[?？!.¿]+/g, ' ').replace(/\s+/g, ' ').trim(), meds), named = askedOf(text, meds), it = / (?:it|them|that|usko|isko|use|ise|adi|adhu|atha|la|lo|le|l|es|sie|ihn|a|o) /.test(s); if (!named.length && !saysMedicine(plainly) && !(opens && it && meds.length)) return undefined; if (ownerOf(text) && !named.length) return undefined;
  const { rest, odd } = daysAsked(plainly, me.today), T = TOOK(), names = new Set(named.flatMap((m) => flat(m.name).trim().split(' '))), left = rest.split(' ').filter((w) => { T.lastIndex = 0; return w && !(odd && oddly(w)) && !names.has(w) && !saysMedicine(w) && !SMALL().has(w) && !/^[\d:#]+$/.test(w) && !HOURS().has(w) && !T.test(` ${w} `) && !namedIn(`${w} tablet`, named).length; });
  // With the shape of the question in English one or two words more change nothing: the answer names the day, and writes nothing down.
  if (left.length > (opens ? 2 : 0) || (left.length && / (?:and|aur|mariyu|y|e|et|und|or) /.test(` ${rest} `))) return undefined; if (WHEN.test(s) && !named.length && !saysMedicine(plainly)) return undefined;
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
/** The answer. Every line in it names its day, and a dose among several its hour and its name. `open`: what was said since and nobody read stands before it, whatever the marks say. */
export function doseAnswer(seen: DoseSeen, said: string, asked: DaysAsked, h: Hands, v: Voice, named = false): string {
  const f = flat(said), quiet = { ...v, address: '' }, { doses, of } = seen, now = h.me.now, clock = (x: string) => h.f.clock(x.slice(11, 16) as Clock), opens = openAbout(seen.open, of, h.me.medicines ?? []), took = (x: { state: string }) => x.state === 'done';
  const before = opens.filter((x) => !(x.asked === 'left' && doses.length && doses.every(took))).map((x: Unread) => say(x.asked === 'open' ? 'saidOpen' : x.asked ? 'saidOnly' : 'saidUnread', { time: x.day && x.day !== h.me.today ? `${h.f.clock(x.at)} (${dayName(x.day, h, v)})` : h.f.clock(x.at), words: x.text }, quiet));
  const end = (...x: string[]) => [...before, ...x].join(' '); if (seen.last !== undefined) return end(seen.last ? say('lastDose', { day: dayName(seen.last.day, h, v), time: seen.last.took ? clock(seen.last.took) : '' }, quiet).replace(/, ?\./, '.') : say('noneMarked', {}, quiet));
  const lines: string[] = [], short: string[] = []; let unknown = false;
  for (const day of seen.days) {
    const all = doses.filter((x) => x.of === day), hours = asked.at?.length ? all.filter((x) => x.at && asked.at!.some((y) => y.includes(x.at!.slice(11, 16)))) : [], parts = asked.part ? all.filter((x) => x.at && inPart(x.at, asked.part!)) : [], mine = hours.length ? hours : parts.length ? parts : all, name = dayName(day, h, v);
    if (!mine.length) { lines.push(say('noDose', { day: named ? `${of[0]}, ${name}` : name }, quiet)); short.push(lines.at(-1)!); continue; }
    const names = new Set(mine.map((x) => fold(x.name))), over = mine.filter((x) => took(x) || !x.at || x.at <= now), ahead = mine.filter((x) => !over.includes(x)), next = ahead.filter((x, i) => ahead.findIndex((y) => y.name === x.name) === i && !over.some((y) => y.name === x.name)), show = [...over, ...next];
    const label = (x: (typeof mine)[number]) => [named || names.size > 1 ? x.name : '', dayName(x.day, h, v), all.filter((y) => y.name === x.name).length > 1 && x.at ? clock(x.at) : ''].filter(Boolean).join(', ');
    for (const x of show) {
      const day = label(x), time = took(x) ? (x.took ? clock(x.took) : '') : x.at ? clock(x.at) : '';
      if (took(x)) { const late = x.took && x.took.slice(0, 10) !== x.day && x.took.slice(11) >= '04:00' ? `${time} (${dayName(x.took.slice(0, 10) as Day, h, v)})` : time; short.push(say('wasMarked', { day, time: late }, quiet)); lines.push(MISSED.test(f) ? short.at(-1)! : say('taken', { day, time: late }, quiet)); }
      else if (!x.at || x.at <= now) { unknown = true; short.push(say('unmarked', { day }, quiet)); lines.push(say('notMarked', { day }, quiet)); }
      else { short.push(say('notDueYet', { day, time }, quiet)); lines.push(short.at(-1)!); }
    }
  }
  return lines.length === 1 ? end(lines[0]) : end(...short, ...(unknown ? [say('cannotTell', {}, quiet)] : []));
}
/** Is it asked when, and no day is said? Then it is the last one that was marked. */
export const asksWhen = (said: string, d: DaysAsked): boolean => !d.days.length && WHEN.test(flat(said));

// ---- What was said and nobody read
/** "The other one too": it names one medicine and speaks of more. */
const OTHERS = /(?<!\p{L})(?:others?|both|all|everything|rest|dono|donon|sab|sabhi|baaki|dusr[ia]|doosr[ia]|rendu|anni|ellam|irandu|otr[ao]s?|ambas|ambos|tod[ao]s|outr[ao]s?|autres?|tou(?:te)?s|beide|ander[en]*|alle|altr[aeio]|tutt[ei]|entramb[ei])(?!\p{L})/iu;
/** A question and nothing else says nothing about a tablet. One that tells something first does: "I have taken the BP tablet, did I take the thyroid one?" */
function onlyAsks(t: string): boolean {
  if (!/[?？]$/.test(t)) return false; const s = t.toLowerCase().replace(/[’‘']/g, "'"), rest = s.replace(/(?:did|have|had) i (?:already |just |even )?(?:take|taken|had|have|swallowed)/g, ' ');
  return !/[,;:]| (?:and|but|so|or|aur|lekin|par|ya|mariyu|kaani|y|pero|e|mas|et|mais|und|aber|ma|o|ou|oder) /.test(s) && !tookSaid(rest);
}
/** Longer than this a sentence is cut in the answer: it stands whole in the day. */
const QUOTED = 140;
/** The sentence of today that nobody read and that may speak of this medicine (`of`: its name, or of all that are asked about): those that say it was taken, or else the newest.
 *  Too many is a line too much, and too few may be a second dose, so only one that names another medicine, and one that asks, stays out. */
export function openAbout(open: Unread[], of: string[], medicines: Medicine[]): Unread[] {
  const mine = open.flatMap((x): (Unread & { took: boolean })[] => {
    const parts = x.text.split(/(?<=[.!।?])\s+|\n+/).map((t) => t.trim()).filter(Boolean), text = parts.find((t) => {
      if (onlyAsks(t)) return false; const s = usual(t.replace(/[?？]+/g, ' ').trim(), medicines), named = namedIn(s, medicines); if (named.length && !OTHERS.test(s)) return named.some((m) => of.includes(m.name)); return saysMedicine(s) || aboutIt(s);
    }); if (!text) return []; return [{ ...x, text: text.length > QUOTED ? `${text.slice(0, QUOTED).replace(/\s+\S*$/, '')}…` : text, took: tookSaid(text) }];
  });
  // Every one that says it was taken, and where none does, the newest.
  const said = mine.filter((x) => x.took); return (said.length ? said : mine.slice(-1)).map(({ took: _, ...it }) => it);
}
