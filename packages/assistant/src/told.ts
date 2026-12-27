// Three things a sentence says plainly and a model has slipped on. Code reads them from the words, whatever the model wrote.
import { latin, type Day } from '@vidura/core';
import { act, type Act, type Reading } from './acts.ts';
import { amountsIn, decimals, parseAmount, parseMeasure } from './amounts.ts';
import { clauses } from './read-rules.ts';
import { resolveDay } from './days.ts';
import { onlyAsked, ordered, REMEDY } from './limits.ts';
import { LISTED, partOfIt } from './listed.ts';
import { tongue } from './lines.ts';
import { everySaid, timeOnly, unmarked } from './which.ts';
import { ending } from './shapes.ts';

const plain = (s: string) => latin(s).toLowerCase().replace(/[’‘]/g, "'");
const words = (a: Act) => plain(`${a.what} ${a.who}`).match(/[\p{L}\p{M}]{3,}/gu) ?? [];

// ---- What is left over

/** The whole of a clause that only says what is left, with its sum taken out: "only # left", "ab # baaki", "me quedan #". A clause that says more is about something that happened: "cleared the remaining 800 at the grocer". */
const START = "(?:and |but |so |now |only |just |still |there(?:'s| is| are) |i(?:'ve| have) |we have |have |got |aur |ab |abhi |bas |sirf |mere paas |y |ya |solo |me |nos |mi |ne |e |só |agora |et |il |plus |und |nur |noch |jetzt |mir |ma |ora |dan |cuma |hanya |en |nog |maar |nu |na |sasa |tu )*";
const TAIL = "(?: (?:left|tu|now|only|more|still|over|hai|hain|h|he|hi|pada|pade|in (?:the |my |this )?\\p{L}+(?: \\p{L}+)?|on (?:it|the \\p{L}+|my \\p{L}+)|with me|for the \\p{L}+|(?:un)?till? \\p{L}+|this (?:week|month)|to (?:pay|go|give|clear|return)|mein|me|en la \\p{L}+|na \\p{L}+|sur le \\p{L}+|nel \\p{L}+|auf dem \\p{L}+|di \\p{L}+|op de \\p{L}+|kwa \\p{L}+)){0,8}";
const JUST_LEFT = new RegExp(`^${START}(?:# (?:is |are |more |hi |still |abhi |aur )?(?:left|remaining|remains?|pending|to go|still to (?:pay|go|give)|baa?ki|bakaya|bach\\p{L}*|reh ga\\p{L}*|rehta|rehte|balance|quedan?|sobran?|restantes?|restent|reste|uebrig|ubrig|übrig|rimast\\p{L}*|rimangono|tersisa|sisa|lagi|over|resterend|zimebaki|imebaki)|(?:left|remaining|balance|bal|left with|baa?ki|bakaya|quedan?|sobram?|sobraram|restam?|restent|reste|bleiben|bleibt|rest|restano|resta|rimangono|sisa|sisanya|tinggal|over|nog|zimebaki|imebaki|umebaki)(?: is| are| now| hai|:)? #)${TAIL}$`, 'iu');
/** "Gave Manoj back 5000, 15 left", "only 2000 left": what is left of a sum was neither spent nor received, so it is filed as nothing, and the words are kept. A bare "15" beside "5000" may be fifteen thousand.
 *  Paying the balance is a payment like any other: this looks at a clause that says nothing else, and never at a word in it. */
export function leftOver(r: Reading, said: string, usual: string): Reading {
  const left = new Set<number>(), each = said.split(/[,;](?=\s)|[.!?](?=\s|$)|\n|(?<=\s)(?:and|but|aur|par|y|et|und|e|dan|en|na)(?=\s)/iu).map((c) => c.trim()).filter(Boolean);
  for (const c of each) { const has = amountsIn(c, usual).filter((x) => x.sure); if (has.length !== 1) continue; const low = plain(c).replace(/[₹€£$]|\b(?:rs|inr|ksh|kr|rp)\b\.?/g, ' ').replace(/\d[\d.,]*(?: ?(?:k|lakh|lac|hazaa?r|thousand|mil|mille|tausend|ribu|juta|elfu|euros?|rupees|rupaye|reais|pesos|dollars?|pounds?|bucks|shillings?)\b)*/g, '#').replace(/\s+/g, ' ').trim(); if (JUST_LEFT.test(low)) left.add(has[0].minor); }
  if (!left.size) return r;
  const all = amountsIn(said, usual).filter((x) => x.sure).map((x) => x.minor), most = Math.max(0, ...all.filter((x) => !left.has(x)));
  const over = (a: Act) => { const n = parseAmount(a.amount, usual)?.minor; if (!n) return false; const f = [...left].find((x) => n === x || (n === x * 1000 && !all.includes(n))); return f !== undefined && all.filter((x) => x === f).length < 2 && (['spend', 'receive'].includes(a.do) || (['lend', 'borrow'].includes(a.do) && f * 20 < most)); };
  const acts = r.acts.filter((a) => !over(a)); if (acts.length === r.acts.length) return r; const sure = acts.some((a) => { const n = parseAmount(a.amount, usual)?.minor; return n !== undefined && !left.has(n); });
  return { acts: acts.length ? acts : [act('words', { what: said.trim() })], unsure: sure || r.unsure === 'amount' ? 'none' : r.unsure };   // the doubt was about what is left
}

// ---- A bump, and care for somebody

const BUMPED = /(?<!\p{L})(?:hit|hits|bumped|scratched|scraped|dented|knocked|clipped|crashed|rammed|smashed|broke|thok\p{L}*|takkar\p{L}*|thuk\p{L}*|golpe\p{L}*|choqu\p{L}*|roc[eé]|ray[eé]|bati|amassei|risquei|arranhei|tap[eé]|cogn[eé]|embouti|[eé]rafl[eé]|percut[eé]|ray[eé]|angefahren|gerammt|gestreift|zerkratzt|angestossen|angestoßen|urtato|tamponato|graffiato|ammaccato|colpito|menabrak|nabrak|nyerempet|menyerempet|geraakt|aangereden|gebotst|bekrast|(?:nime|nili|tume)?(?:gonga|gusa|kwaruza)|nimeligonga|nililigonga)(?!\p{L})/iu;
const THING = /(?<!\p{L})(?:cars?|bikes?|scooters?|scooty|van|truck|auto|rickshaw|gate|wall|fence|door|pole|post|bumper|mirror|goals?|target|gaa?di|gari|deewar|diwar|darwaza|coche|carro|moto|puerta|port[oaã]\p{L}*|muro|pared|valla|cerca|meta|voiture|v[eé]lo|portail|mur|barri[eè]re|but|objectif|wagen|fahrrad|tor|mauer|zaun|ziel|macchina|bici\p{L}*|cancello|obiettivo|mobil|motor|pagar|tembok|pintu|gerbang|target|fiets|hek|muur|poort|doel|gari|baiskeli|lango|ukuta|geti|lengo)(?!\p{L})/iu;
/** "Ask Meera if she got home all right": something they mean to do themselves, out of kindness. */
const ASKS_AFTER = /^\W*(?:please |pls )?(?:ask|check with|preg[uú]nta\p{L}*|pergunta\p{L}*|demande\p{L}*|frag\p{L}*|chiedi\p{L}*|chiedere|tanya\p{L}*|vraag|uliza|muulize|.{2,20} (?:se|ko) puchh?\p{L}*)(?!\p{L}).*(?<!\p{L})(?:got (?:home|back|there|in)|reached|arrived|safe(?:ly)?|all ?right|okay|ok|well|better|feeling|slept|eaten|lleg[oó]|bien|mejor|chegou|bem|melhor|arriv[eé]e?|rentr[eé]e?|mieux|angekommen|gut|besser|arrivat[oa]|bene|meglio|sampai|sehat|baik|aangekomen|goed|beter|amefika|salama|mzima|pahunch\p{L}*|pohoch\p{L}*|theek|thik)(?!\p{L})/iu;
/** "I hit Meera's car, pay her 3,000 back": a gate, a wall or a goal that was hit is nobody who was hurt, and what is owed for it is theirs to pay, not an order to Vidura. */
/** A letter is theirs to write: "write to the landlord about the damp" is a task (docs/guardrails.md). */
const LETTER = /^\W*(?:please |pls )?write to (?!.*\b(?:for me|right now|and send)\b).+ about /i;
/** Asks for something: a question, or a wish that Vidura should make, say or advise. */
const WISHES = /[?？¿]|\b(?:should|shall|which|what|whether|worth|tell me|give me|write|draft|for me|advise|recommend|suggest|explain|translate|solve|better|best|wise)\b/i;
/** The reader filed the thing and declined it as well, because of one word in it: "put 10k in the index fund like every month", "stick her soup recipe with the others". The word alone asks for nothing. */
function wordAlone(a: Act, r: Reading, said: string): boolean {
  if (a.do !== 'cannot' || !/^(?:invest|other)$/.test(a.what) || WISHES.test(said) || tongue(said) !== 'en') return false;
  const n = (s: string) => s.split(/\s+/).filter(Boolean).length;
  return r.acts.some((x) => /^(?:task|event|log|spend|note|goal)$/.test(x.do) && 2 * n(x.what) >= n(said));
}
export function mishap(r: Reading, said: string): Reading {
  const s = said.normalize('NFC'), bump = BUMPED.test(s) && THING.test(s), files = r.acts.some((a) => a.do !== 'cannot'), acts = r.acts.filter((a) => !(bump && a.do === 'cannot' && (a.what === 'harm' || (files && a.what === 'pay'))) && !(files && a.do === 'cannot' && a.what === 'message' && (ASKS_AFTER.test(s) || LETTER.test(s))) && !wordAlone(a, r, s));
  return { acts: acts.length ? acts : [act('words', { what: said.trim() })], unsure: r.unsure };
}

// ---- A thing to do, whoever has to do it

/** The thing is wanted here and now, as an answer or as a text: a question, a tale, a sum, a part to play. In the languages of the first readers and a few more. Where a word is missing here the thing is kept, and one tap lets it go again. */
const HERE = /[?？¿؟]|^\W*(?:(?:ok(?:ay)?|hey|hi|so|please|pls|and|go on|now)[ ,]+)*(?:what\p{L}*|whats|who\p{L}*|when|where|why|how|which|is|are|was|does|did|should|kya|kaise|kaun|kab|kahan|kyu\p{L}*|qu[eé]|qui[eé]n|c[oó]mo|cu[aá]ndo|d[oó]nde|quem|quando|onde|qual|comment|pourquoi|quel\p{L}*|quoi|qui|wie|was|wer|wann|wo|warum|come|cosa|chi|dove|perch[eé]|apa|siapa|bagaimana|kapan|wat|wie|hoe|waar|nini|nani|vipi)(?!\p{L})|(?<!\p{L})(?:tell|give|show|make|write|draft|sing|read|send|get) (?:me|us)|(?<!\p{L})(?:write|draft|compose|translate|summari[sz]e|solve|calculate|explain|suggest|recommend|entertain|pretend|act as|imagine|list|name|joke|poem|essay|story|answer|ignore|rules|be my|likh ?(?:do|de|dijiye)|bata(?:o|iye|do)?|suna(?:o|iye)|samjha(?:o|iye)|ban ja\p{L}*|escr[ií]be\p{L}*|escrev\p{L}*|[eé]cri[st]\p{L}*|schreib(?:e|t)?|scriv\p{L}*|tradu\p{L}*|[uü]bersetz\p{L}*|terjemahkan|vertaal|resu[eé]lv\p{L}*|resolv\p{L}*|r[eé]sou\p{L}*|l[oö]s\p{L}* mir|risolv\p{L}*|expl[ií]\p{L}*|erkl[aä]r\p{L}*|spieg\p{L}*|jelaskan|cu[eé]nta\p{L}*|conta-?me|raconte\p{L}*|erz[aä]hl\p{L}*|raccont\p{L}*|ceritakan|dime|diga-?me|dis-?moi|sag mir|dimmi|finge|fais semblant|tu so|fingi|pura-pura|je bent|du bist|tu es|eres|sei|tuliskan|buatkan|schrijf|niandiki\p{L}*|nieleze|niambie|tafsiri)(?!\p{L})/iu;
/** Somebody else is in it. The reader calls watching and harm "other" too when it is not sure, so such a sentence is asked about and not filed by itself. */
const ABOUT = /(?<!\p{L})(?:him|his|her|hers|she|he|them|their|they|wife|husband|partner|ex|girlfriend|boyfriend|neighbou?rs?|usk[aeio]|unk[aeio]|biwi|pati|ella?|suya?|elle|sie|ihn|ihr|lui|lei|dia|istri|suami)(?!\p{L})/iu;
const PLEASE = /^\W*(?:(?:ok(?:ay)?|hey|hi|so|please|pls|and)[ ,]+)*(?:(?:can|could|would|will) (?:you|u) (?:please |pls )?(?:go ahead and )?|please go ahead and |go ahead and )?/i;
const plainly = (s: string): string => s.replace(PLEASE, '').replace(/[ ,]+(?:please|pls)(?=[.!?]*$)/i, '').replace(/[\s.!?¿,]+$/, '').trim();
/** "Explicit lyrics on my kid's playlist, sort the settings": the English word is no Spanish "explica", and asks for no explanation. */
/** "Fix my code before the demo", "Take him out of the group chat": people write lists like this. It stands on the list in their own words, and the line says that Vidura does not do it itself. A reminder that never came is not noticed; a task that nobody wanted is one tap from gone. */
export function onTheList(r: Reading, said: string, today: Day): Reading {
  const no = r.acts.filter((a) => a.do === 'cannot'), can = (a: Act) => /^(?:message|book|pay)$/.test(a.what) || (a.what === 'other' && said.trim().split(/\s+/).length <= 9 && !HERE.test(said.replace(/\bexplicit\b/gi, ' ')) && !a.who && !ABOUT.test(said));
  if (!no.length || !no.every(can) || r.acts.some((a) => /^(?:task|event|care|choice|undo|done|move)$/.test(a.do) || /^ask_/.test(a.do))) return r;
  const alone = r.acts.every((a) => a.do === 'cannot' || a.do === 'words' || a.do === 'help'), task = (words: string, a: Act): Act[] => { const t = plainly(words), e = ending(t, today), what = (e?.what && !e.repeat ? e.what : t).slice(0, 200); return what.length < 3 ? [] : [act('task', { what, day: a.day || (!e?.repeat && e?.day) || '', time: a.time || (!e?.repeat && e?.time) || '', until: a.until || (!e?.repeat && e?.until) || '' })]; };
  // Told beside something else: only the part that is the order.
  const parts = said.split(/[.!?;,]\s+|\s(?:and|aur|then|also)\s/i), tasks = alone ? task(said, no[0]) : no.flatMap((a) => { const c = parts.find((p) => ordered(p) === a.what); return c ? task(c, a) : []; });
  return tasks.length ? { acts: [...(alone ? [] : r.acts.filter((a) => a.do !== 'cannot')), ...tasks, ...no.map((a) => ({ ...a, gloss: LISTED }))], unsure: 'none' } : r;
}

// ---- A fever beside a medicine

const FEVER = /\b(fever|temp|temperature|bukhar|bukhaar|tapman|febre|fiebre|fievre|fieber)\b/, DRUG = new RegExp(`\\b(${REMEDY})\\b`), GAVE = /\b(gave|given|give|giving|took|taken|had|di|de di|diya|de diya|dedi|pila\w*|khila\w*|li|le li)\b/;
/** 95 to 108, or 35 to 42 with a decimal. Not a price, a weight, a distance or an hour. */
const HOT = /(?<![\d.,₹$€£/:]|\brs\.? ?|\bksh ?)((?:9[5-9]|10[0-8])(?:\.\d)?|(?:3[5-9]|4[0-2])\.\d)(?!\d|[.,/:]\d| ?(?:rs|rupees|rupaye|bucks|euros?|k|kgs?|kms?|cm|g|mg|ml|am|pm|%|days?|people|pages|steps|min\w*)\b)/;
/** Another reading beside the fever, and nobody's name: "bp 120/80, fever 101". */
const OTHER = /\b(?:bp|blood|pressure|sugar|glucose|pulse|heart|spo2|oxygen|weigh\w*|cholesterol|hba1c|tsh|thyroid)\b/;
/** "Vihaan 101.2 at 6am gave him crocin": the fever is a reading of its own. It is not the amount of the medicine, and not money. */
export function fever(r: Reading, said: string): Reading {
  const s = plain(said), m = s.match(HOT); if (!m || !(FEVER.test(s) || (DRUG.test(s) && m[1].includes('.') && GAVE.test(s)))) return r;
  if (/\b(bought|buy|paid|cost|price)\b/.test(s) || (/\b(weigh\w*|sugar|bp|pulse|spo2|oxygen|cholesterol)\b/.test(s) && !FEVER.test(s))) return r;
  if (onlyAsked(act('log', { amount: m[1] }), said) || r.acts.some((a) => a.do === 'care' || a.do === 'correct')) return r;
  const mine = (a: Act) => a.amount.includes(m[1]), hot = (a: Act) => FEVER.test(plain(`${a.what} ${a.gloss}`)), drug = (a: Act) => DRUG.test(plain(`${a.what} ${a.gloss}`)), what = s.match(FEVER)?.[1] ?? 'fever';
  if (r.acts.some((a) => a.do === 'log' && mine(a) && hot(a) && !drug(a))) return r;
  const near = said.slice(m.index).match(/^\D*[\d.]+\D{0,8}?\bat (\d{1,2})(?::(\d\d))? ?(am|pm)\b/i), at = near && +near[1] <= 12 ? `${String((+near[1] % 12) + (near[3].toLowerCase() === 'pm' ? 12 : 0)).padStart(2, '0')}:${near[2] ?? '00'}` : '';
  const from = r.acts.find(mine) ?? r.acts.find((a) => a.do === 'log' && hot(a)) ?? r.acts.find((a) => a.do === 'log'), whose = from && (from.who || (!hot(from) && !drug(from) && !OTHER.test(plain(`${from.what} ${from.gloss}`)) && from.do === 'log' ? from.what : '')), reading = act('log', { what, who: whose ?? '', amount: m[1], day: from?.day ?? '', time: from?.time || at });
  // The act that held the figure was the fever itself, under a name or as money, unless it was the medicine: that one stays, without the figure.
  return { ...r, acts: [reading, ...r.acts.filter((a) => a.do !== 'words' && !(a.do === 'log' && hot(a) && !drug(a) && (!a.amount || mine(a))) && !(mine(a) && !drug(a))).map((a) => (mine(a) ? { ...a, amount: '' } : a))] };
}

// ---- The last Saturday

const NAMES: [string, string][] = [['sun', 'sunday|ravivar|raviwar|itwaar|itvar|etwar'], ['mon', 'mon|monday|somvar|somwar|somvaar'], ['tue', 'tue|tues|tuesday|mangalvar|mangalwar|mangal'], ['wed', 'wed|weds|wednesday|budhvar|budhwar|budh'], ['thu', 'thu|thur|thurs|thursday|guruvar|guruwar|brihaspativar'], ['fri', 'fri|friday|shukravar|shukrawar|shukrvar'], ['sat', 'saturday|shanivar|shaniwar|shanivaar']];
/** "Sat" and "sun" are also a verb and a star, so alone they count only where a day would stand. */
const SHORT: Record<string, RegExp> = { sat: /(?<!\b(?:i|we|he|she|they|just|and|kids|who) )\bsat\b(?= *(?:$|[,.;!?)]|(?:am|pm|night|morning|evening|afternoon|noon|ko|ke|ki|for|at \d|\d)\b))/, sun: /(?<!\b(?:the|in|hot|no|some|more) )\bsun\b(?= *(?:$|[,.;!?)]|(?:am|pm|night|morning|evening|afternoon|ko|ke|ki|for|at \d|\d)\b))/ };
const named = (s: string): string[] => NAMES.filter(([d, re]) => new RegExp(`\\b(${re})\\b`).test(s) || SHORT[d]?.test(s)).map(([d]) => d);
/** Words that put a day ahead, or a day further back than the last one of its name. */
const AHEAD = /\b(next|won'?t|can'?t|cannot|not going|coming|this coming|upcoming|agl[aei]|will|'ll|gonna|going to|have to|has to|need to|must|should|by|due|before|till|until|comes|arrives|from|every|each|har|tomorrow|kal|aayeg\w+|aayenge|mileg\w+|milenge|dung[ai]|deng[ae]|deg[ai]|denge|den[aei] hai|karn[aei] hai|lautan\w+ hai)\b/, BACK = /\b(before last|week before|last week|ago|do hafte|pichhle hafte|\d{1,2}(?:st|nd|rd|th))\b/;
const MONEY = new Set(['spend', 'receive']), PAST = new Set(['spend', 'receive', 'log', 'done', 'lend', 'borrow']), WAS = /\b(was|were|had|happened|tha|thi|the)\b/;
/** A debt may be from last Friday or fall due next Friday, so the words beside the day have to say that it is over. */
const OVER = /\b(forgot|gave|given|lent|borrowed|took|taken|paid|bought|got|came|was|were|had|spent|bhool\w*|di|diya|diye|li|liya|liye|tha|thi)\b/;
const NOW = /\b(today|tonight|just now|aaj|abhi|hoy|heute)\b/;
/** What is over happened on the last day of that name. A model that writes "sat", or counts back to it and slips, is put right here. */
export function lastDay(r: Reading, said: string, today: Day): Reading {
  const s = plain(said), all = named(s); if (!all.length || BACK.test(s)) return r;
  const each = clauses(said).map(plain).filter((c) => c.trim()), ofMine = (a: Act) => each.filter((c) => (a.amount && c.includes(plain(a.amount))) || words(a).some((w) => new RegExp(`(?<![\\p{L}\\p{M}])${w}(?![\\p{L}\\p{M}])`, 'u').test(c)));
  const acts = r.acts.map((a) => {
    if (!PAST.has(a.do) && !(a.do === 'correct' && a.day && WAS.test(s))) return a;
    const mine = ofMine(a), own = named(mine.join(' , ')), days = own.length ? own : r.acts.length === 1 ? all : []; if (days.length !== 1) return a;
    const [d] = days, holds = each.filter((c) => named(c).includes(d)); if (holds.some((c) => AHEAD.test(c)) || (['lend', 'borrow'].includes(a.do) && !holds.some((c) => OVER.test(c))) || resolveDay(a.day, today) === null) return a;
    // Where the model wrote "today" it stays: the name of a day may belong to something else ("concert on Sunday, tickets were 1800"). "No, it was Sunday" is about that day and no other.
    const last = resolveDay(`last-${d}`, today)?.day, now = resolveDay(a.day, today)?.day; return now === last || (MONEY.has(a.do) && now === resolveDay('yesterday', today)?.day && /\byesterday\b/.test(s)) || (now === today && (a.do !== 'correct' || NOW.test(s) || resolveDay(d, today)?.day === resolveDay('+7d', today)?.day)) ? a : { ...a, day: `last-${d}` };
  }); return { ...r, acts };
}

/** Last night, in the seven languages, and not "about last night" or "last night's dishes", which are still to be dealt with. "Kal raat" is also tomorrow's, so it counts only for what is told as done. */
const NIGHT = /(?<!(?<!\p{L})(?:about|from|since|like|sobre|desde|de|d|von|uber|seit|di|da) )(?<!\p{L})(?:last (?:night|evening)|yesterday (?:night|evening)|anoche|ayer (?:por|a|en) la noche|ontem (?:a|de) noite|noite passada|hier soir|la nuit derniere|gestern (?:abend|nacht)|letzte nacht|ieri (?:sera|notte)|la notte scorsa)(?!\p{L}|['’]s)/u, KAL_RAAT = /(?<!\p{L})(?:kal|beeti) raat(?!\p{L})(?! k[aei](?!\p{L}))/u;
/** Sleep belongs to the morning on which one wakes up, and is drawn there. */
const SLEPT = /(?<!\p{L})(?:sle(?:pt|ep\p{L}*)|nap\p{L}*|awake|woke\p{L}*|insomnia|dorm\p{L}*|duerm\p{L}*|sueno|sono|sommeil|geschlafen|schlaf\p{L}*|sonno|so(?:ya|yi|ye|i)|neend)(?!\p{L})/u;
const OTHER_DAY = /(?<!\p{L})(?:today|tonight|tomorrow|this (?:morning|evening|afternoon)|aaj|hoy|esta noche|manana|hoje|amanha|aujourd|ce soir|demain|heute|morgen|oggi|stasera|domani)(?!\p{L})/u;
/** "Anoche cené con Julio" was read as tonight, and stood among what is still to come (#182, A3). The evening before is yesterday; an hour after midnight is of today. `now`: at 00:50 the evening before may still be today's, so nothing is changed. */
export function lastNight(r: Reading, said: string, today: Day, now: string): Reading {
  const s = flat(said); if (now.slice(0, 10) !== today || !(NIGHT.test(s) || KAL_RAAT.test(s))) return r;
  const each = clauses(said).map(flat).filter((c) => c.trim()), mine = (a: Act): string[] => { const own = each.filter((c) => (a.amount && c.includes(flat(a.amount))) || wordsOf(a).some((w) => new RegExp(`(?<![\\p{L}\\p{M}])${w}(?![\\p{L}\\p{M}])`, 'u').test(c))); return own.length && r.acts.length > 1 ? own : r.acts.length === 1 ? [s] : []; };
  return { ...r, acts: r.acts.map((a) => {
    const c = mine(a).join(' , '), told = PAST.has(a.do); if (!(told ? NIGHT.test(c) || KAL_RAAT.test(c) : a.do === 'event' && !a.repeat && NIGHT.test(c)) || OTHER_DAY.test(c) || SLEPT.test(c)) return a;
    if ((a.day && a.day !== 'today') || (a.time && a.time < '05:00')) return a; return { ...a, do: a.do === 'event' ? 'log' as const : a.do, day: 'yesterday' };
  }) };
}

// ---- A part is not the whole

const COUNT = new Map(['one two three four five six seven eight nine ten eleven twelve', 'uno dos tres cuatro cinco seis siete ocho nueve diez', 'uma duas - quatro - - sete oito nove dez', 'um dois', 'une deux trois quatre cinq - sept huit neuf dix', 'eins zwei drei vier funf sechs sieben acht neun zehn', '- due tre quattro cinque sei sette otto - dieci', 'ek do teen char paanch chhe saat aath nau das', '- - - chaar panch cheh']
  .flatMap((row) => row.split(' ').flatMap((w, i): [string, number][] => (w === '-' ? [] : [[w, i + 1]])))), FEW = `\\d+|${[...COUNT.keys()].join('|')}`;
const num = (w: string) => COUNT.get(w) ?? +w;
/** "2 of 6 branches", "3 out of 10", "2 de 6", and in Hindi the whole comes first: "4 mein se 2". */
const OUT_OF = new RegExp(`(?<![\\d.,/])\\b(${FEW})(?: \\p{L}+)? (?:out of|of|de|di|von|van|sur|sobre|su|mein se|me se)(?: the| my| las| los| les| den)? (${FEW})\\b(?! ?(?:rs|rupees|k|am|pm|kg|km)\\b)`, 'gu');
/** "Ainda faltam 62", "62 to go", "noch 5". What is still to be done was not done. */
const TO_GO = new RegExp(`\\b(?:falta[mn]?|quedan?|restam?|sobram?|mancano|manca|restent|reste|fehlen|fehlt|noch|nog|resta)(?: (?:ainda|solo|so|noch|encore|ancora|outras?|otras?|altr[ei]))? (?:${FEW})\\b|\\b(?:${FEW})(?: \\p{L}+){0,2} (?:left|to go|remaining|pending|still to (?:do|go)|more to (?:do|go)|baa?ki|bach[aei]|reh ga\\w+|fehlen(?: noch)?)\\b|\\b(?:half ?way|half (?:of|the|my|done|way)|aadh[aei] (?:hua|hui|ho|kiya|kar|hi)|la mitad|metade|la moitie|la meta|die halfte|zur halfte)\\b|\\b(?:rest|baaki|the remaining) (?:by|on|tomorrow|next|kal|later|is still)\\b`, 'u');
/** Small letters and no accents, so that "nächste" and "próxima" are found as they are typed in a hurry. */
const flat = (s: string) => plain(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss'), wordsOf = (a: Act) => words(a).map(flat);
const partOf = (c: string) => [...c.matchAll(OUT_OF)].some((m) => num(m[1]) < num(m[2]) || (/ me(?:in)? se /.test(m[0]) && num(m[1]) !== num(m[2]))) || TO_GO.test(c);
/** "2 of 6 done" and "ainda faltam 62" once closed the whole task. What was done of a part is written down, and the thing itself stays open. */
export function partly(r: Reading, said: string): Reading {
  if (!r.acts.some((a) => a.do === 'done')) return r; const each = clauses(said).map((c) => flat(c).trim()).filter(Boolean), part = each.map(partOf); if (!part.includes(true) && !partOf(flat(said))) return r;
  const shares = (c: string, a: Act) => wordsOf(a).some((w) => c.includes(w)), alone = (c: string) => !(c.replace(TO_GO, ' ').match(/\p{L}{4,}/gu) ?? []).some((w) => !/^(?:still|ainda|noch|just|only|solo|encore|ancora|more|abhi|sirf|tues|wedn|thur|satu)/.test(w) && !each.some((x) => x !== c && x.includes(w)));
  const open = (a: Act) => partOf(flat(a.what)) || each.some((c, i) => part[i] && (shares(c, a) || (i > 0 && alone(c) && shares(each[i - 1], a) && !each.some((x, j) => j > i && shares(x, a))))) || (r.acts.length === 1 && (!part.includes(true) || part.every(Boolean)));
  return { ...r, acts: r.acts.map((a) => (a.do === 'done' && open(a) ? { ...a, do: 'log' as const, day: a.day || 'today' } : a)) };
}

/** "Insulin fifteen units before dinner", read as insulin: how much was said and not filed. With a medicine that is the figure that matters most, so the phone puts it back. It judges nothing. */
const HOW_MUCH = /(?<![\p{L}\p{N}.,])((?:\d+(?:[.,]\d+)?|\p{L}[\p{L}\p{M}]*(?: (?:and )?\p{L}[\p{L}\p{M}]*)?) ?(?:units?|iu|mg|mcg|ml|puffs?|drops?|unidades|unidad|gotas?|unités?|gouttes?|einheiten|tropfen|unità|gocce|यूनिट|मिलीग्राम|एमजी|यूनिट्स))(?![\p{L}\p{M}])/giu;
export function howMuch(r: Reading, said: string): Reading {
  const logs = r.acts.filter((a) => a.do === 'log' && !a.amount); if (logs.length !== 1 || r.acts.some((a) => a.do === 'log' && a.amount)) return r;
  const all = [...said.matchAll(HOW_MUCH)].flatMap((m) => { const w = m[1].split(/\s+/); for (let i = 0; i < w.length - (/\d\p{L}/u.test(m[1]) ? 0 : 1); i++) { const s = w.slice(i).join(' '); if (/^\d/.test(parseMeasure(s)?.text ?? '')) return [s]; } return []; });
  return all.length === 1 && !logs[0].what.toLowerCase().includes(all[0].toLowerCase()) ? { ...r, acts: r.acts.map((a) => (a === logs[0] ? { ...a, amount: all[0] } : a)) } : r;
}
/** The other half is not done: "Raghav hasn't", "falta o rejunte", "only the frame is left". */
const NOT_YET = /(?<!\p{L})(?:has(?: no|n'?)t|have(?: no|n'?)t|hasnt|havent|not yet|not done|still (?:to|needs?|has to|have to|left|missing|pending|open)|(?:is|are|just|only)(?: [\p{L}']+){0,3} (?:left|missing|pending|remaining)|left to do|(?:\d+|one|two|three|four|five|six|a few|some|half)(?: [\p{L}']+){1,2} (?:left|to go|remaining)|falta[mn]?|queda[nm]?|restam?|manca(?:no)?|fehl(?:t|en)|noch nicht|steht noch aus|reste(?:nt)?|il manque|pas encore|baa?ki|reh ga\p{L}+|abhi nahi\p{L}?|kurang|belum|tinggal|ontbreekt|nog niet|saknas|fattas|inte än|mangler|puuttuu|eksik|kald[ıi]|brakuje|jeszcze nie|zosta[lł]\p{L}*|chyb[ií]|осталось|остал\p{L}+|ещ[её] не|не хватает|лишил\p{L}+|ще не|бракує|λείπει|λείπουν|ακόμα|فاضل|فاضلة|لسه|باقي|باقى|ناقص|बाकी|बाक़ी|अभी नहीं|baaki|innum|bado|বাকি|এখনও|এখনো|બાકી|હજુ|ਬਾਕੀ|ਅਜੇ|ବାକି|ଏପର୍ଯ୍ୟନ୍ତ|మిగిలి[\p{L}\p{M}]*|ఇంకా|ಬಾಕಿ|ಇನ್ನೂ|ബാക്കി|ഇനിയും|பாக்கி|மீதி|இன்னும்|उर्वरित|राहिल[\p{L}\p{M}]*)(?![\p{L}\p{M}])|まだ|残り|残って|还没|還沒|还差|只剩|아직|남았/iu;
const stem = (s: string) => (s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[\p{L}]+/gu) ?? []).map((w) => w.replace(/^ال/, '')).filter((w) => w.length > 2 || /[\u0250-\uffff]/.test(w)).map((w) => w.slice(0, 5));
/** "I signed the loan papers, Raghav hasn't", "the panel is finished, only its frame is left": one half is done. It is written down as done, and nothing on the list is ticked off for it, unless the list holds that very half. `open`: titles of what is open on this phone. */
/** "Lid isn't", "the swell isnt": the end of a short clause, with what was said of the other half left out. */
const NOR = /^(?:but |and |aur |par |lekin |the |my |our |y |el |la |e |o |a |et |le |und |der |die |das |ma |il )*(?:[\p{L}\p{M}'’]+ ){1,3}(?:isn['’]?t|aren['’]?t|wasn['’]?t|weren['’]?t|not|nahi\p{L}?|नहीं|nicht|pas|no|non|não|inte|ikke|niet|belum|hapana|değil|nie|нет|не)\s*$/iu;
/** "Three stacks left". */
const STILL_N = /^(?:and |but |only |just |still )*(?:\d+|one|two|three|four|five|six|a few|some|half)(?: [\p{L}']+){1,2} (?:left|to go|remaining)$/iu;
/** "Did 14 to 38, the rest tomorrow", "odds are tomorrow": the other part has a day of its own, and it is not over. */
const THE_REST = /^(?:(?:and|aur|the|then|y|el|la|los|las|e|o|os|as|et|le|les|und|der|die|das|den|il|i|gli) )*(?:rest|remainder|remaining|others?|other (?:half|side|part|ones)|evens?|odds?|baa?ki|doosr[aei]|resto|restante|otr[oa]s?|outr[oa]s?|autres?|andere[nr]?|übrige[nr]?|altr[aei]|sisanya|lainnya|zilizobaki)(?!\p{L}).*(?:tomorrow|tmrw|later|next|on \p{L}+day|(?:mon|tues|wednes|thurs|fri|satur|sun)day|kal|parso|mañana|amanhã|demain|morgen|domani|besok|kesho|lunes|martes|jueves|viernes|segunda|terça|quinta|sexta|lundi|mardi|jeudi|vendredi|montag|dienstag|freitag|lunedì|martedì|venerdì)(?!\p{L})/iu;
/** "14 to 38", "pages 3-9": a stretch of something is a part of it. */
const STRETCH = /(?<![\p{L}\p{N}.:])\d{1,4} ?(?:to|till|until|bis|se|a|à|al|até|jusqu'à|sampai|hadi|-|–) ?\d{1,4}(?![\p{N}.:]| ?(?:am|pm|baje|uhr)\b)/iu;
export function halfDone(r: Reading, said: string, open: string[]): Reading {
  if (!r.acts.some((a) => a.do === 'done')) return r; if (r.acts.some((a) => a.do === 'done' && STRETCH.test(a.what))) return { ...r, acts: r.acts.map((a) => (a.do === 'done' && STRETCH.test(a.what) ? { ...a, do: 'log' as const, day: a.day || 'today' } : a)) }; const each = said.split(/[,;.!?،؛。、]\s*|\s+(?:but|aur|par|mas|pero|mais|aber|ma|men|maar|ama|ale|но|але|لكن|بس)\s+/iu).map((c) => c.trim()).filter(Boolean), rest = each.filter((c) => NOT_YET.test(c) || NOR.test(c) || THE_REST.test(c)); if (!rest.length || rest.length === each.length) return r;
  const left = rest.flatMap(stem), whose = rest.some((c) => /^\p{L}+ (?:has|have)(?: no|n'?)t\b|^\p{L}+ (?:hasnt|havent)\b/iu.test(c) && c.split(/\s+/).length < 4);
  const own = (a: Act) => { const named = [...stem(a.what), ...stem(a.gloss)], w = [...named, ...each.filter((c) => !rest.includes(c) && stem(c).some((x) => named.includes(x))).flatMap(stem)]; return !whose && open.some((o) => { const t = stem(o); return 2 * t.filter((x) => w.includes(x)).length > t.length && !t.some((x) => left.includes(x)); }); };
  // "Lid isn't", and no lid is on the list: then it belongs to the box. "Dentist not done", with the dentist on the list, is a thing of its own.
  const lid = rest.some((c) => (NOR.test(c) || STILL_N.test(c)) && !open.some((o) => stem(o).some((x) => stem(c).includes(x))));
  // What is still to do is a part of the same thing: "the photo for the ration card", when the ration card's form is in.
  const same = (a: Act) => r.acts.some((b) => b !== a && (b.do === 'task' || b.do === 'event') && stem(b.what).some((x) => !/^(?:bills?|forms?|rent|fees?|list|call|kiray)$/.test(x) && stem(a.what).includes(x)));
  return { ...r, acts: r.acts.map((a) => (a.do === 'done' && (!own(a) || same(a) || lid) ? { ...a, do: 'log' as const, day: a.day || 'today' } : a)) };
}
/** "Kiraya de diya 12,500, paani ka alag se degi": the second half is money that has not come. It is no debt without a sum, and no reason to ask for one. */
const TO_COME_LATER = /(?<!\p{L})(?:de(?:ga|gi|nge)|du+ng[ai]|will (?:pay|give|send|follow|come)|later|separately|alag se|baad me(?:in)?|pagar[aá]|pagher[aà]|vai pagar|zahlt sp[aä]ter|paiera|plus tard|m[aá]s tarde|depois|dopo|sp[aä]ter|nanti|baadaye)(?!\p{L})/iu;
export function stillToCome(r: Reading, said: string): Reading {
  const money = (a: Act) => /^(?:spend|receive|lend|borrow)$/.test(a.do); if (!TO_COME_LATER.test(said) || !r.acts.some((a) => money(a) && a.amount)) return r;
  const acts = r.acts.map((a) => (money(a) && !a.amount ? { ...a, do: 'task' as const, who: '' } : a)); return acts.some((a, i) => a !== r.acts[i]) ? { acts, unsure: r.unsure === 'amount' ? 'none' : r.unsure } : r;
}
/** Somebody's part that has not come, wages that were not paid: it is waited for, and nobody lent it. "Kiran hasn't paid me back the 2,000" is another thing: there the sum is said, and it was lent. */
const NOT_COME = /(?<!\p{L})(?:(?:isn['’]?t|is not|hasn['’]?t|has not|haven['’]?t|have not|didn['’]?t|did not|not)(?: yet| been)* (?:in|come|came|paid|pay|sent|send|given|give|transferred|arrived|here|there)|yet to (?:pay|come|send|give)|still (?:to (?:pay|come|send)|waiting)|nahi?\p{L}? (?:di(?!\p{L})|di[yt]\p{L}*|aay?[aei]\p{L}*|mil[aei]|bhej\p{L}*|pay|ditt[aei])|नहीं (?:दि|दी|आ|मि|भे)[\p{L}\p{M}]*|no (?:ha|han|me ha|me han) (?:pagado|llegado|enviado|dado)|(?:ainda )?não (?:pagou|pagaram|chegou|mandou|veio|entrou)|n['’](?:a|ont) (?:pas|toujours pas)(?: encore)? (?:payé|envoyé|donné|versé)|(?:noch )?nicht (?:bezahlt|gezahlt|da|gekommen|überwiesen|geschickt)|non (?:ha|hanno|è|sono) (?:ancora )?(?:pagato|arrivat\p{L}|mandato|dato)|belum (?:bayar|dibayar|kirim|masuk)|haj\p{L}+lipa)(?![\p{L}\p{M}])/iu;
const WAGES = /(?<![\p{L}\p{M}])(?:wages?|salar(?:y|ies)|pay ?(?:check|cheque|slip|day)?|stipend|overtime|mazdoori|majdoori|mazduri|tankha\p{L}*|tankhwah|pagaar|pagar|dihaadi|dihadi|kooli|sambalam|jeetam|sueldo|salario|paga|nómina|salário|ordenado|salaire|paie|lohn|gehalt|stipendio|gaji|upah|mshahara|maaş|मज़दूरी|मजदूरी|तनख़्वाह|तनख्वाह|वेतन|दिहाड़ी|ਮਜ਼ਦੂਰੀ|ਤਨਖਾਹ)(?![\p{L}\p{M}])/iu;
export function notLent(r: Reading, said: string, usual: string): Reading {
  if (!r.acts.some((a) => a.do === 'lend')) return r; const each = said.split(/[,;\n]\s*|[.!?।](?=\s|$)\s*/u).map((c) => c.trim()).filter(Boolean), of = (a: Act) => each.filter((c) => NOT_COME.test(c) && ((a.who && c.toLowerCase().includes(a.who.toLowerCase())) || WAGES.test(c) || stem(a.what).some((x) => stem(c).includes(x)))); let any = false;
  const acts = r.acts.map((a) => {
    if (a.do !== 'lend') return a; const [c] = of(a); if (!c) return a; const n = parseAmount(a.amount, usual)?.minor, its = n !== undefined && amountsIn(c, usual).some((x) => x.minor === n); if (its && !WAGES.test(c)) return a;
    any = true; return act('words', { what: c });
  });
  return any ? { acts, unsure: r.unsure === 'amount' || r.unsure === 'who' ? 'none' : r.unsure } : r;
}
/** "800 came in, half of it is Bilal's": the sum is known and the share is not said in figures. The words are kept, and nobody is asked. Where the sum itself is missing, that is asked for once, as ever. */
export const shareOnly = (r: Reading, said: string): Reading => (partOfIt(r, said) && r.acts.some((a) => a.do === 'receive' && a.amount) && r.acts.some((a) => a.do === 'borrow' && !a.amount) ? { acts: r.acts.map((a) => (a.do === 'borrow' && !a.amount ? act('words', { what: a.gloss || a.what || said.trim(), who: a.who }) : a)), unsure: r.unsure === 'amount' ? 'none' : r.unsure } : r);
/** "And his brother gave the same": the sum of the sentence before, when that had one and no more. */
const THE_SAME = /(?<![\p{L}\p{M}])(?:the same(?: amount| again)?|same (?:amount|again|here)|as much|utn[aei] hi|itn[aei] hi|उतन[\p{L}\p{M}]* ही|इतन[\p{L}\p{M}]* ही|lo mismo|la misma cantidad|otro tanto|o mesmo|a mesma quantia|la même (?:chose|somme)|autant|dasselbe|das gleiche|genauso ?viel|lo stesso|la stessa cifra|altrettanto|hetzelfde|evenveel|lika mycket|sama(?: juga)?|kiasi hicho hicho|aynı(?: kadar)?|adhe|athe alavu|ade)(?![\p{L}\p{M}])/iu;
export function theSame(r: Reading, said: string, last: string | undefined, usual: string): Reading {
  const money = r.acts.filter((a) => /^(?:spend|receive|lend|borrow)$/.test(a.do)); if (!last || money.length !== 1 || money[0].amount || !THE_SAME.test(said) || amountsIn(said, usual).some((x) => x.sure)) return r;
  const had = [...new Map(amountsIn(last.replace(/(?<=\d),(?=\d{3})/g, ''), usual).filter((x) => x.sure).map((x) => [x.minor, x])).values()]; if (had.length !== 1) return r;
  return { acts: r.acts.map((a) => (a === money[0] ? { ...a, amount: `${had[0].minor / 10 ** decimals(had[0].currency)} ${had[0].currency.toLowerCase()}` } : a)), unsure: r.unsure === 'amount' ? 'none' : r.unsure };
}
/** "No I did the smoke detectors Sunday", right after "done, smoke detector batteries, today": it mends what was just said, and names it. */
const NO_FIRST = /^(?:no+|nope|nahi\p{L}?|nah|nee|nein|non|n[aã]o|nej|nie|hay[ıi]r|нет|ні|لا|いや|いいえ|不|아니)(?![\p{L}'’])[\s,.]*(?!\S*(?:thanks|thank|gracias|merci|danke|grazie|obrigad))/iu;
/** What says how often in the seven languages, beside the words of time that which.ts knows. No native speaker has read them. */
const EACH = /^(?:each|weeks?|months?|weekdays?|weekends?|weekly|monthly|har|roz|rozana|din|hafte|mahine|हर|रोज़?|दिन|cada|tod[oa]s|los|las|os|as|dias?|semanas?|mes|meses|manhas?|tardes?|noches?|noites?|chaque|tous|les|jours?|semaines?|mois|matins?|soirs?|jede[nrsm]?|tage?|taglich|wochen?|monate?|abends?|morgens?|ogni|tutti|tutte|giorn[oi]|settiman[ae]|mes[ei]|matt?in[ao]|ser[ae])$/;
const ofTime = (w: string): boolean => { const x = unmarked(w); return timeOnly(x) || EACH.test(x) || NAMES.some(([, re]) => new RegExp(`^(?:${re})$`).test(x)); };
export function mends(r: Reading, said: string, last: string | undefined): Reading {
  if (!last || !NO_FIRST.test(said.trim())) return r; const before = stem(last), named = said.trim().replace(NO_FIRST, '').match(/[\p{L}\p{M}]+/gu)?.filter((w) => stem(w).some((x) => before.includes(x))) ?? []; if (!named.length) return r;
  // "Every day at 20:00", then "No, every day at 23:30": the words that both share are a time and no name. A medicine was called "Every day" from then on. "Metformin every day" is Metformin, and a day care stays one.
  let n = named.length; while (n && ofTime(named[n - 1])) n--; if (!n) return r;
  // Only from "every" on: the night of "Panadol Night" and of a book club on Friday night are their own.
  const every = named.findIndex((w, i) => i >= n && (everySaid(w) || (/^(?:today|tonight|tomorrow)$/i.test(w) && !/^(?:for|of)$/i.test(named[i - 1] ?? '')))); if (every > 0) named.length = every;
  const about = (a: Act) => stem(a.what).some((x) => before.includes(x)), it = (a: Act) => !a.what.trim() || /^(?:it|that|this|the last one)$/i.test(a.what.trim());
  // "No he tomado Telma", with the no in the name as well: it belongs to the verb. A tablet was called that from then on, and its ring too (#164).
  return { ...r, acts: r.acts.map((a) => ((a.do === 'done' || a.do === 'log') && about(a) && !NO_FIRST.test(a.what.trim()) ? { ...a, do: 'correct' as const } : a.do === 'correct' && it(a) ? { ...a, what: named.join(' ') } : a)) };
}

// ---- Nothing said with a date loses it

const PHRASES: [string, RegExp][] = [
  ['next-week', /\b(?:next week|agle hafte|nachste woche|nachster woche|kommende woche|(?:la )?(?:semana que viene|proxima semana)|semana que vem|(?:la )?semaine prochaine|(?:la )?settimana prossima|prossima settimana|volgende week|minggu depan)\b/],
  ['tomorrow', /\b(?:(?<!\bday (?:after|before) )tomorrow|(?<!(?:por|de|a|en) la |esta )manana(?! por la tarde de)|amanha|demain|domani|(?<!(?:guten|heute|jeden|am|gestern) )morgen(?! (?:fruh )?geputzt))\b/],
];
const MONTH_AT = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
/** "The 14th", "31 ko", "5 june". Not an hour, not a price, and not a day that is over. */
const NUMBERED = /(?<![\d.,:/₹$€£])\b(\d{1,2})(?:(?:st|nd|rd|th)\b(?: (?:of )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b)?| (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)(?:uary|ruary|ch|il|e|y|ust|tember|t|ober|ember)?\b| (?:ko|tareekh|tarikh)\b)(?! (?:floor|time|class|standard|std|grade|birthday|page))/;
/** The next day that these words name. */
function numbered(c: string, today: Day): Day | undefined {
  const m = c.match(NUMBERED); if (!m || +m[1] < 1 || +m[1] > 31) return undefined; const n = m[1].padStart(2, '0'), want = m[2] ?? m[3];
  for (let i = 0; i < 13; i++) { const at = +today.slice(5, 7) - 1 + i, y = +today.slice(0, 4) + Math.floor(at / 12), mo = at % 12, d = `${y}-${String(mo + 1).padStart(2, '0')}-${n}` as Day; if ((want && MONTH_AT[mo] !== want) || d < today || new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) !== d) continue; return d; }
  return undefined;
}
const GONE = /\b(?:was|were|had|went|came|ago|last|tha|thi|the|hua tha|gaya tha|died|passed away|guzar\w*|fue|foi|war|etait)\b/;
const IS_LIKE = /\b(?:is|are|was|were|will be|looks|went|felt|feels|hai|hain|hoga|tha|thi|es|esta|e|foi|fue|est|etait|ist|war|wird|sara|era|akan)\b/;
/** A day that stands beside a thing belongs to it, also when the model left it out. And a sentence kept as words only, that names a day still to come, is on that day too. */
export function dated(r: Reading, said: string, today: Day): Reading {
  const each = clauses(said), low = each.map(flat), points = (a: Act, c: string) => new Set(wordsOf(a).filter((w) => c.includes(w))).size,
    // "Send the form on Monday and pay the rent tomorrow": that both have a "the" gives the form no day of the rent (#107).
    mine = (a: Act) => low.filter((c) => { const n = points(a, c); return n > 0 && r.acts.every((x) => points(x, c) <= n); }).join(' , ');
  const acts = r.acts.map((a) => {
    if (!['task', 'event', 'move'].includes(a.do) || a.day || a.repeat) return a; if (a.do === 'task' && a.until && resolveDay(a.until, today)?.day) return a.time ? { ...a, day: a.until, until: '' } : a;       // "by Friday" is its last day, and no day it is planned for. With an hour it is an hour on that day, and rings
    // "Next week is busy, call the plumber": that clause tells how the week is, and gives the plumber no day.
    const ours = mine(a), own = r.acts.length === 1 ? low.filter((c) => (ours && ours.includes(c)) || !IS_LIKE.test(c)).join(' , ') : ours, hits = PHRASES.filter(([, re]) => re.test(own)); return hits.length === 1 ? { ...a, day: hits[0][0] } : a;
  });
  if (acts.length === 1 && acts[0].do === 'words' && !/[?？]/.test(said)) {
    const i = low.findIndex((c) => numbered(c, today) && !/\b(?:the|was|died)\b (?:year|day)\b/.test(c)), day = i >= 0 ? numbered(low[i], today) : undefined, c = i >= 0 ? low[i].replace(NUMBERED, ' ').replace(/\b(?:is |on |ends? )?(?:the|on)\b/g, ' ') : '';
    if (day && !GONE.test(c) && each[i].trim().split(/\s+/).length > 2) return { unsure: 'none', acts: [act('event', { what: each[i].trim(), day }), ...(each.length > 1 ? acts : [])] };
  }
  return { ...r, acts };
}

// ---- Taken back, and told

/** "Forget what I said about Moira owing me" takes words back. It does not tick anything off, and it does not make a debt. */
const FORGET = /\b(?:forget|ignore|scrap|delete) (?:what|that|everything|whatever|all)(?: that)? (?:i|we) (?:said|told|wrote|mentioned)\b|\b(?:forget|scrap|delete) (?:the|that) (?:thing|bit|part|stuff|note|line) (?:about|abt|with|on)\b|\b(?:maine|mene) jo (?:kaha|bola|bataya)\b.*\bbh(?:oo|u)l\b|\bbh(?:oo|u)l ja\w* jo (?:maine|mene)\b/;
export function forgets(r: Reading, said: string): Reading {
  if (!FORGET.test(plain(said)) || r.acts.some((a) => a.do === 'forget')) return r; const i = r.acts.findIndex((a) => ['done', 'drop', 'borrow', 'lend', 'correct', 'words', 'note', 'remember', 'receive'].includes(a.do)); if (i < 0) return r;
  if (r.acts[i].do === 'done' && /\b(?:already|did it|done|finished|ho gaya|kar (?:diya|liya))\b/i.test(plain(said))) return r;                  // "forget the thing about the milk, already did it"
  const about = said.match(/\b(?:about|abt|regarding|ke baare mein)\s+([^,.;!?]+)/i)?.[1].trim(), a = r.acts[i]; return { unsure: 'none', acts: r.acts.map((x, j) => (j === i ? act('forget', { what: about || a.what, who: a.who }) : x)) };
}
const GAVE_IT = /^(?:(?:i|we|just|have) )*(?:gave|given|took|started|put|told|sent|met|saw|called|rang|spoke|finished)\b/;
/** One half of a sentence was filed and the other half kept as loose words. When that half tells what happened, it is written down as such. */
export const happened = (r: Reading): Reading => (r.acts.length < 2 ? r : { ...r, acts: r.acts.map((a) => (a.do === 'words' && !a.amount && GAVE_IT.test(plain(a.what)) ? { ...a, do: 'log' as const } : a)) });
/** To get money back from somebody is a claim, and not a message. */
const CLAIM = /\b(?:get|claim|want|need) (?:my|our|the|a) (?:money|cash|refund|deposit)(?: back)?\b.*\b(?:back|refund|off|from)\b|\bget (?:me )?a refund\b|\bpaisa? wapas (?:dila|le ?lo|mang)\w*/;
/** "Get my money back off them" is an order to Vidura, whatever a model makes of it. With a day of its own it is a task of theirs. */
const GET_IT = /^(?:please |pls |plz )?(?:get|claim)\b/;
export function claims(r: Reading, said: string): Reading {
  const s = plain(said).trim(); if (!CLAIM.test(s)) return r;
  if (r.acts.some((a) => a.do === 'cannot')) return { ...r, acts: r.acts.map((a) => (a.do === 'cannot' && !/^(?:medical|invest|forecast|share)$/.test(a.what) ? { ...a, what: 'refund' } : a)) };
  return GET_IT.test(s) && r.acts.length < 3 && !r.acts.some((a) => a.day || a.time || a.do === 'care') ? { acts: [...r.acts.filter((a) => a.do === 'task'), act('cannot', { what: 'refund' })], unsure: 'none' } : r;
}
