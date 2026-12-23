// What a choice costs, in words. The phone's own line when no model writes one, the facts as a model is told them, and what a model's line may not do with them.
import type { Fact } from '@vidura/core';
import type { Me, Weighed } from './hands.ts';
import { abroad, COSTS_ABROAD } from './abroad.ts';
import { COSTS, say, type Voice } from './lines.ts';
import { isName, Mask } from './mask.ts';

/** The name of the thing in a fact, out of core's wording for its kind. A test runs core's own facts through this. */
export const thingOf = (f: Fact) => f.text.replace(/^\{F\d+\}(?: an? \w+)? (?:from|less for) /, '').replace(f.kind === 'shorter' ? /^(?:the )?time for /i : /^(?:the )?time for (?=the )/i, '').replace(/(, moved to \{F\d+\}|, this time| would be late| is at the same hour| has no day again| (?:is|are) shorter(?: by \{F\d+\})?)$/, '');

// ---- A title, said aloud. "Mark the class 8 papers" is a note to oneself. In a sentence it is "marking the class 8 papers".

const pairs = (s: string) => new Map(s.trim().split(/\s+/).map((x) => x.split(':') as [string, string]));
const DOING = pairs('buy:buying pay:paying send:sending write:writing finish:finishing submit:submitting clean:cleaning wash:washing get:getting fix:fixing meet:meeting take:taking make:making read:reading renew:renewing cook:cooking pack:packing return:returning collect:collecting ask:asking tell:telling see:seeing prepare:preparing feed:feeding apply:applying register:registering update:updating complete:completing cancel:cancelling sign:signing learn:learning bake:baking pick:picking give:giving go:going find:finding put:putting talk:talking bring:bringing');
/** Also names of things: "water bill", "review notes". They are something to do only before "the", "my", a name and the like. */
const EITHER = pairs('call:calling phone:phoning mark:marking book:booking order:ordering review:reviewing check:checking water:watering walk:walking iron:ironing paint:painting plan:planning file:filing print:printing post:posting grade:grading repot:repotting drop:dropping visit:visiting repair:repairing email:emailing message:messaging text:texting study:studying practise:practising practice:practising draft:drafting sort:sorting reply:replying move:moving schedule:scheduling');
const OBJECT = /^(?:the|a|an|my|our|his|her|their|your|this|that|these|those|some|up|off|out|for|with|to|about|on|all)$/i, BARE = /^(?:the|a|an|my|our|his|her|their|your|this|that|\p{Lu}?[\p{L}]+['’]s|(?:sun|mon|tues|wednes|thurs|fri|satur)day|today|tomorrow|tonight|being|time)$/iu;
const CAPITAL = /^(?:(?:sun|mon|tues|wednes|thurs|fri|satur)day|christmas|eid|diwali|holi|easter|january|february|march|april|may|june|july|august|september|october|november|december)(?:['’]s)?$/i;
/** One word alone may be a name or a brand, so only these get a small letter. */
const BY_ITSELF = /^(?:gym|swim|swimming|run|running|walk|yoga|pilates|physio|dinner|lunch|breakfast|brunch|groceries|laundry|football|cricket|badminton|tennis|class|classes|school|college|tuition|work|sleep|homework|rent|reading|cooking|cleaning|shopping|gardening|choir|practice)$/, THE = /^(?:dentist|doctor|plumber|electrician|barber|haircut|clinic|dishes|ironing|garden|bank|account|review|report|meeting|temple|church|mosque)$/;
export function asSpeech(title: string, me: Pick<Me, 'people' | 'places'>, hi = false): string {
  const t = title.trim(), [first, next = ''] = t.split(/\s+/), low = first.toLowerCase(), rest = t.slice(first.length), name = isName(me, first) || CAPITAL.test(first) || !/^(?:\p{Lu}?\p{Ll}+|A)$/u.test(first);
  const doing = DOING.get(low) ?? (OBJECT.test(next) || isName(me, next) ? EITHER.get(low) : undefined);
  // "Guddi: school" is a label. Said aloud it is Guddi's school, and "Review: Q4 plan" is the review.
  const label = t.match(/^([^:/|]{2,40}): ([^:/|]+)$/); if (label && !doing) return isName(me, label[1]) || me.people.some((p) => p.name === label[1]) ? `${label[1]}${hi ? ' ka ' : "'s "}${label[2]}` : hi || /\s/.test(label[1]) ? asSpeech(label[1], me, hi) : `the ${label[1].toLowerCase()}`;
  // "Barry Island with Rhys": two capitals in a row are a name, and have no "the".
  if (!hi && !doing && !CAPITAL.test(first) && !OBJECT.test(first) && !BARE.test(first) && /^\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+/u.test(t)) return t;
  if (/[:/|]/.test(t) || (hi && doing)) return `"${t}"`; if (doing) return doing + rest; if (hi) return (name ? t : low + rest).replace(/^the /i, '');
  if (!next) return THE.test(low) ? `the ${low}` : BY_ITSELF.test(low) ? low : t; const plain = name ? t : low + rest; return name && /^\p{Lu}\p{Ll}/u.test(first) || BARE.test(first) || /(?<!morn|even|wedd)ing$/.test(low) ? plain : `the ${plain}`;
}

/** Money that is owed. "The hospital balance gets 9,000 less" sounds as if the debt went down. */
const OWED = /\b(balance|bills?|fees?|loans?|rent|emis?|instalments?|installments?|tuition|debts?|dues?|mortgage|arrears|insurance|premium|tax(?:es)?|hospital|card payment|overdraft|udhaar|udhar|karz\w*|kisht\w*|kiraya)\b/i;
/** "The hospital balance" is paid to the hospital, and "the card payment" to the card. */
const payee = (x: string) => x.replace(/(?<=\p{L} ?\p{L}{3,}) (?:balance|payment|dues?)$/iu, '');
/** Money that is put by has a name of its own: "the Goa fund". Anything else is a thing that money is put by for: "the money for the new phone". */
const PUT_BY = /\b(fund|money|savings?|account|deposit|budget|pot|kitty|payment|cash|salary|wages|wallet|purse|paisa|paise)\b/i;
/** Where money comes from, said aloud. `abroad`: they speak another language, so the title stays in quotation marks for whoever can bend it. */
/** A title in quotation marks, with a small letter in front as in the middle of a sentence. German keeps its capitals. */
const quoted = (x: string, me: Pick<Me, 'people' | 'places'>, code: string) => { const first = x.split(/[\s,]/)[0]; return `"${code === 'de' || [...me.people.map((p) => p.name), ...me.places].some((n) => n.toLowerCase().startsWith(first.toLowerCase())) || !/^\p{Lu}\p{Ll}+$/u.test(first) ? x : x[0].toLowerCase() + x.slice(1)}"`; };
export function purse(x: string, me: Pick<Me, 'people' | 'places'>, o: { hi?: boolean; abroad?: string } = {}): string {
  if (o.abroad) return `the money for ${quoted(x, me, o.abroad)}`; const as = asSpeech(x, me, o.hi); return PUT_BY.test(x) ? (o.hi || /^(?:the|my|our|your|"|\S+['’]s?(?= )|\p{Ll}+ing )/iu.test(as) ? as : `the ${as}`) : o.hi ? `${as} ke paise` : `the money for ${as}`;
}
/** A fact as the model is told it: the title as people say it, and money for a debt as money to pay it with. Where somebody has died, what the sale of a thing would bring is said as it is, and not as a loss. */
export function told(f: Fact, me: Pick<Me, 'people' | 'places'>, lost = false, abroad?: string): string {
  // "Ute", "Telescope": one word with a capital may be a person, a brand or a van. In quotation marks the model bends it: "the money for the ute".
  const x = thingOf(f), as = abroad || (/^\p{Lu}\p{Ll}+$/u.test(x) && !isName(me, x) && !BY_ITSELF.test(x.toLowerCase()) && !THE.test(x.toLowerCase())) ? quoted(x, me, abroad ?? 'en') : asSpeech(x, me); if (f.kind === 'without') return f.text; if (lost && f.kind === 'less' && f.side === 'no') return f.text.replace(/ less for .*$/, () => ` would go to ${as}`);
  if (f.kind === 'less' && OWED.test(x)) return f.text.replace(/ less for .*$/, () => ` less to pay ${abroad ? as : payee(asSpeech(x, me))} with`);
  if ((f.kind === 'fund' || (f.kind === 'less' && f.value)) && !abroad && as.startsWith('"')) return f.kind === 'less' ? f.text.replace(/ less for .*$/, () => ` less in the money for ${as}`) : f.text.replace(x, () => `the money for ${as}`);
  if (f.kind === 'fund') { const [name, ...more] = x.split(', '); return f.text.replace(x, () => [purse(name, me, { abroad }), ...more].join(', ')); }
  if (f.kind === 'shorter' && f.value) return `{${f.id}} less for ${as}`;
  if (!['moved', 'skipped', 'late', 'unplaced', 'shorter', 'clash', 'less'].includes(f.kind) || (!abroad && (/^"/.test(as) || (f.kind === 'shorter' && /^(?:the )?time for/i.test(f.text))))) return f.text;
  return f.text.replace(x, () => (f.kind === 'less' ? as : as.replace(/^the /, ''))).replace(/, this time$/, ', left out this once');
}
const words = (s: string) => (s.toLowerCase().replace(/(?<=\p{L})-(?=\p{L})/gu, '').normalize('NFC').match(/[\p{L}\p{M}]{4,}/gu) ?? []).filter((w) => !/^(?:this|that|with|from|have|time|same|hour|would|could|should|when|what)$/.test(w)).map((w) => w.slice(0, 6));
/** They named it themselves, so it is no news to them: "his match is at 11 and i'm in clinic till 2". What each choice loses is. */
export const theySaid = (f: Fact, said: string): boolean => { const w = words(thingOf(f)), heard = new Set(words(said)); if (f.kind === 'clash' && SAME_HOUR.test(said)) return true; return w.length > 0 && (f.kind === 'clash' ? w.some((x) => [...heard].some((y) => x.startsWith(y) || y.startsWith(x))) : f.kind === 'skipped' && !DROPS.test(said) && w.every((x) => heard.has(x))); };
const DROPS = /(?<!\p{L})(?:skip|miss|drop|leave|cancel|chhod\p{L}*|chod\p{L}*|bunk)(?!\p{L})/iu;

// ---- What kind of answer it is. Code settles this before any model is asked, so that nobody writes a second sentence for want of an order not to

/** `open`: nothing on record bears on it, not even a free day, and the reader says what kind of question it is. `lost`: somebody has died and nothing has to be settled. `light`: two small things, and nothing hangs on them. `one`: only what it costs. `two`: and then something is lost by leaving it. `either`: they asked about two things. `told`: they told the clash themselves. `free`: nothing gives way for it. */
export interface Plan { form: 'one' | 'two' | 'either' | 'told' | 'waits' | 'free' | 'open' | 'lost' | 'light' | 'unknown'; news: Fact[]; losses: Fact[]; about: Fact[] }
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, ''), OF_TIME = /^(?:even|morn|nigh|toda|week|satu|sund|mond|tues|wedn|thur|frid|hour|time)/;
const stems = (s: string) => new Set((fold(s.toLowerCase().replace(/(?<=\p{L})-(?=\p{L})/gu, '')).match(/\p{L}{4,}/gu) ?? []).map((w) => w.slice(0, 5)).filter((w) => !OF_TIME.test(w) && !/^(?:with|from|have|that|this|will|would|should|their)$/.test(w)));
/** Does leaving it lose something that the question does not already name? "Boots", when they asked about the boots, does not. "The family. Everyone will be there" does. */
export function adds(f: Fact, said: string): boolean {
  // "Quit the cello?" beside "free evenings for her": what a no would take from them is no name of the thing that was asked about.
  if (f.kind === 'without' && FOR_GOOD.test(said) && [...stems(f.text)].some((w) => !stems(said).has(w))) return true;
  if (f.kind !== 'without') return true; const [head, ...rest] = f.text.split(/[.,](?=\s)/), heard = stems(said), has = (s: string) => [...stems(s)].some((w) => heard.has(w)), detail = rest.join(' ');
  return [...stems(detail)].some((w) => !heard.has(w)) || /\b(?:which|who|has|have|had|is|was|when|where|jahan|jab|jo)\b/i.test(head) || (stems(head).size > 0 && !has(head));
}
/** "Beach or pool?", "praia ou piscina". Not "yes or no", "or not", and not "take it or leave it". */
const OR: Record<string, RegExp> = {
  hu: / vagy /i, ro: / sau /i, cs: / nebo /i, fi: / vai /i, vi: / hay /i, pl: / (?:czy|lub|albo) /i, nl: / of /i, sv: / eller /i, id: / atau /i, sw: / (?:au|ama) /i, fil: / o /i, tr: / (?:ya da|veya|yoksa) /i, ru: / или /i, uk: / (?:або|чи) /i,
  ta: / (?:illa(?:na)?|allathu|அல்லது|இல்ல(?:ை|னா)?) /i, te: / (?:leka|leda|లేక|లేదా) /i, kn: / (?:athava|illa|ಅಥವಾ|ಇಲ್ಲ) /i, ml: / (?:atho|allenkil|അതോ|അല്ലെങ്കിൽ) /i, bn: /(?:,| (?:na|naki|othoba|নাকি|না|অথবা)) (?=\S+ )/i, mr: / (?:ki|ka|kinva|की|किंवा) /i, gu: / (?:ke|athva|કે|અથવા) /i, pa: / (?:ja|jaan|jan|ਜਾਂ) /i, ur: / یا /, or: / (?:କିମ୍ବା|ନା) /,
  en: / (?:or|ya|या) /i, es: / (?:o|u) /i, it: / (?:o|oppure) /i, pt: / ou /i, fr: / ou /i, de: / oder /i };
const NOT_TWO = /(?<!\p{L})(?:yes or (?:no|nah)|ja oder nein|sí o no|si o no|sì o no|sim ou não|oui ou non|haan ya (?:na|nahi)|or (?:not|what|nah|no|is|am|later|so|something|too|else|(?:he|she|they|it|we|i|you)(?: will|['’]?ll| would| might|['’]?d))|ya (?:nahi|na|nahin|rehne|chhod\p{L}*|abhi)|oder nicht|ou (?:não|pas|non)|o no|(?:vraagt|vraag|vroeg|weet|wil(?:len)? weten|benieuwd|kijken) (?:je |me |mij |zich )?of|(?:take|let) it or leave it|oder was)(?!\p{L})/iu;
/** "Anvi wants pizza, Sameer wants dosa": two wishes, and no "or" between them. */
const TWO_WISHES = /\bwants?\b.+\bwants?\b|\bchahiye\b.+\bchahiye\b/i;
export const either = (said: string, code = 'en'): boolean => TWO_WISHES.test(said) || (OR[code] ?? OR.en).test(said.replace(/["“][^"”]*["”]/g, '')) && !NOT_TWO.test(said);
/** `mourners`: somebody has died. What the day means and who will be there is known to them, so only a wish that names somebody is said. */
export function plan(w: Pick<Weighed, 'facts' | 'ways'>, said: string, code?: string, mourners?: Pick<Me, 'people' | 'places'>): Plan {
  const p = planned(w, said, code, mourners), none = !p.losses.length && !w.facts.some((f) => f.side === 'yes' && f.kind !== 'without'), two = p.form === 'either';
  // Somebody who is not ready is not told what a sale would bring. Whoever names the sum and asks is.
  if (mourners && p.form !== 'told' && !p.news.length && (!p.losses.length || (notReady(said) && p.losses.every((f) => f.kind === 'less')))) return { ...p, form: 'lost', losses: [] };
  return !w.facts.length && !w.ways.length && !two ? { ...p, form: 'open' } : two && none ? { ...p, form: stakes(said) ? 'unknown' : 'light' } : p;
}
function planned(w: Pick<Weighed, 'facts' | 'ways'>, said: string, code?: string, mourners?: Pick<Me, 'people' | 'places'>): Plan {
  const yes = w.facts.filter((f) => f.side === 'yes' && f.kind !== 'without'), no = w.facts.filter((f) => f.side === 'no'), news = yes.filter((f) => !theySaid(f, said)), losses = no.filter((f) => adds(f, said) && !(mourners && f.kind === 'without' && !mourners.people.some((p) => f.text.includes(p.name)))), about = no.filter((f) => !losses.includes(f));
  const clash = yes.some((f) => f.kind === 'clash' && theySaid(f, said)) || (!news.length && yes.length > 0 && !losses.some((f) => f.kind !== 'without'));
    // "Camp or the birthday? they are at the same hour": two things, and they told the clash as well. Then it is not told back.
  // A clash beside money: whoever waits for them there comes before the money, and both are said.
  if (clash && losses.length > 0 && losses.every((f) => f.kind === 'less') && yes.some((f) => f.kind === 'clash') && !either(said, code)) return { form: 'waits', news, losses, about };
  return { form: either(said, code) && !(yes.some((f) => f.kind === 'clash') && SAME_HOUR.test(said)) ? 'either' : clash ? 'told' : !news.length && !losses.length ? 'free' : (news.length || losses.some((f) => f.kind === 'less')) && losses.length ? 'two' : 'one', news, losses, about };
}
/** "Dads truck ... i cant even open the door of it yet." What a parent left, and somebody who is not ready for it. */
const NOT_READY = /(?<!\p{L})(?:dad|daddy|father|mum|mummy|mom|mam|mother|papa|amma|nan|nana|gran|granny|grandad|grandpa|grandma|his|her)(?:['’]?s)?\s+\p{L}+.*(?<!\p{L})(?:can(?:['’]?t|not)|could ?n['’]?t|not ready)(?!\p{L}).*(?<!\p{L})yet(?!\p{L})/isu;
export const notReady = (said: string): boolean => NOT_READY.test(said);
/** Sold later is not lost: "sell now, or put them in the cold store". */
const SELL = /(?<!\p{L})(?:sell\w*|sold|bech\p{L}*|amm\p{L}*|vik\p{L}*|vend\p{L}*|verkauf\p{L}*|elad\p{L}*|బేచ\p{L}*|అమ్మ[\p{L}\p{M}]*|बेच[\p{L}\p{M}]*|विक[\p{L}\p{M}]*|விற்[\p{L}\p{M}]*|ಮಾರ[\p{L}\p{M}]*|বেচ[\p{L}\p{M}]*|ਵੇਚ[\p{L}\p{M}]*)(?!\p{L})/iu;
const KEEP = /(?<!\p{L})(?:cold stor\w+|stor(?:e|ing|age)|warehouse|godown|hold (?:on|off|them|it)|keep (?:them|it)|wait|later|next (?:week|month|year|season)|baad me\p{L}*|rakh\p{L}*|pett\p{L}*|m[aá]s tarde|depois|plus tard|sp[aä]ter|pi[uù] tardi|k[eé]s[oő]bb)(?!\p{L})/iu;
export const soldLater = (f: Fact, said: string): boolean => f.kind === 'less' && f.side === 'no' && SELL.test(said) && KEEP.test(said);
/** It is about ending something, so what is left out is not left out "this once". */
const FOR_GOOD = /(?<!\p{L})(?:quit\p{L}*|give up|gives up|giving up|drop out|stop (?:doing|going|playing|training|swimming|coming|the)|for good|for ever|forever|never again|leave (?:the )?(?:team|club|school|job|class)|abba ?akar\p{L}*|abbahagy\p{L}*|hagyni|chhod\p{L}*|chod\p{L}*|dejarlo|dejar (?:de|el|la)|parar de|desistir|arr[eê]ter|abandonner|aufh[oö]ren|aufgeben|smettere|lasciare (?:il|la)|छोड़\p{L}*|bandh? kar\p{L}*)(?!\p{L})/iu;
export const forGood = (f: Fact, said: string): boolean => f.kind === 'skipped' && FOR_GOOD.test(said) && !/(?<!\p{L})(?:today|tonight|tomorrow|this (?:once|week|time)|aaj|kal|hoy|mañana|hoje|amanhã|heute|morgen|oggi|domani)(?!\p{L})/iu.test(said);
/** Up for very long, or without sleep. What that means at a wheel is said before what it costs. */
const AWAKE = /(?<!\p{L})(?:(?:up|awake|on my feet) since|(?:have ?n['’]?t|haven?t|not|no|without) (?:slept|sleep)|no sleep|(?:two|2|three|3) nights? (?:running|in a row)|double shift|been up (?:all|since)|raat bhar jaag\p{L}*|soy[aei] nahi|nahi soy[aei]|sin dormir|sem dormir|sans dormir|nicht geschlafen|senza dormire)(?!\p{L})/iu;
const WHEEL = /(?<!\p{L})(?:driv(?:e|es|ing)|plough\p{L}*|plow\p{L}*|truck|lorry|bus|taxi|cab|van|car|bike|motorbike|scooter|highway|road|crane|forklift|machine|saw|lathe|gaadi|gadi|conducir|manejar|dirigir|conduire|fahren|guidare)(?!\p{L})/iu;
export const longAwake = (said: string): boolean => AWAKE.test(said);
export const atTheWheel = (said: string): boolean => AWAKE.test(said) && WHEEL.test(said);
/** Matters where a wrong word costs much: papers, law, a business, borrowed money. What follows there is said only when the phone had it, else that it is not known, and who can tell. */
const STAKES: ['papers' | 'law' | 'money', RegExp][] = [
  ['papers', /(?<!\p{L})(?:passports?|visas?|licen[cs]es?|permits?|certificates?|affidavits?|notar\p{L}+|pasaportes?|passaport[eoi]|passeports?|reisepass\p{L}*|passfoto\p{L}*|passbild\p{L}*|ausweis\p{L}*|f[uü]hrerschein\p{L}*|carnet|patente|permesso|paspoort\p{L}*|pasfoto\p{L}*|पासपोर्ट|वीज़ा)(?!\p{L})/iu],
  ['law', /(?<!\p{L})(?:court|lawyers?|solicitors?|contracts?|custody|lease|tenancy|evict\p{L}*|divorce|sue|lawsuit|settle(?:ment)?|inheritance|probate|partnership|shares? of the (?:shop|business|company|firm)|(?:buy|bought|buying) \S+(?: \S+)? out|shut the (?:doors?|shop|business)|shut (?:it )?down|close (?:the )?(?:doors|shop|business|company|firm)|wind (?:it )?up|contrato|juicio|herencia|divorcio|contrat|proc[eè]s|h[eé]ritage|vertrag|scheidung|erbe|contratto|eredit[aà]|divorzio|vakeel|adalat|talaq|talaak)(?!\p{L})/iu],
  ['money', /(?<!\p{L})(?:loans?|mortgage|insurance|pension|tax(?:es)?|overdraft|bankrupt\p{L}*|guarantor|co-?sign\p{L}*|pr[eé]stamo|hipoteca|seguro|empr[eé]stimo|pr[eê]t|hypoth[eè]que|assurance|kredit|hypothek|versicherung|prestito|mutuo|assicurazione|karz\p{L}*|bima)(?!\p{L})/iu],
];
export const stakes = (said: string): 'papers' | 'law' | 'money' | undefined => STAKES.find(([, re]) => re.test(said))?.[0];
/** "Either will do." */
const VERDICT = /(?<!\p{L})(?:(?:either|both|any(?: of them)?|each|it|that|one)(?: one)?(?: is| are| will| would|['’]ll| can)?(?: be)? (?:do(?=\W|$)|fine|ok(?:ay)?|allowed|valid|accepted|enough|right|safe|work)|whichever you|makes no difference|(?:does ?n['’]?t|does not|won['’]?t) matter|go with the one|no problem|koi bhi chale\p{L}*|kuch bhi chale\p{L}*|cualquiera (?:sirve|vale|de)|da igual|qualquer um|tanto faz|l['’]un ou l['’]autre|peu importe|beides (?:geht|passt)|egal|va bene|uno vale l['’]altro)(?!\p{L})/iu;
/** "Gives up your half too", "would be refused": what would follow. */
const FOLLOWS = /(?<!\p{L})(?:gives? up|giving up|los(?:e|es|ing)|lost|forfeit\p{L}*|void\p{L}*|refused|rejected|fined?|owed? nothing|get nothing|for nothing|ends?|over for good|wip(?:e|es|ed) out|entitled|protected|liable|pierd\p{L}*|perd\p{L}*|verlier\p{L}*|verf[aä]llt|kho (?:doge|denge)|haath se|doob)(?!\p{L})/iu;
/** Consequences in a line that no fact of the phone's holds up. A thing that was only named by the question holds up nothing. */
export function unfounded(line: string, facts: Fact[], said: string): string[] {
  const own = line.replace(/["“][^"”]*["”]/g, ''), bad: string[] = [], held = facts.filter((f) => f.kind !== 'without' || adds(f, said)), first = own.split(/(?<=[.?])\s+/);
  const backed = (s: string) => held.some((f) => s.includes(`{${f.id}}`) || [...stems(thingOf(f))].some((x) => stems(s).has(x)));
  if (stakes(said)) for (const s of first) { if (VERDICT.test(s)) bad.push('a verdict on something nobody here knows'); else if (FOLLOWS.test(s) && !backed(s) && !NOT_KNOWN.test(s)) bad.push('a consequence that is not on record'); }
  if (facts.some((f) => f.kind === 'skipped') && first.some((s) => THE_END.test(s) && facts.some((f) => f.kind === 'skipped' && [...stems(thingOf(f))].some((x) => stems(s).has(x))))) bad.push('says that something ends which is only left out');
  return bad;
}
const NOT_KNOWN = /(?<!\p{L})(?:not known|(?:do not|don['’]t|can['’]?t|cannot) (?:know|say|tell)|nothing (?:here|you have told me)|unknown|pata nahi|no (?:lo )?s[eé]|n[aã]o sei|ne sais pas|wei(?:ß|ss) ich nicht|non (?:lo )?so)(?!\p{L})/iu;
const THE_END = /(?<!\p{L})(?:ends?|would end|is over|comes? to an end|for good|stops? for ever|se acaba|acaba|s['’]arr[eê]te|h[oö]rt auf|finisce|band ho\p{L}*)(?!\p{L})/iu;
/** An allergy, an illness, a medicine. */
const ILL = "(?:allerg\\p{L}*|asthma\\p{L}*|diabet\\p{L}*|epilep\\p{L}*|migraines?|cancer|illness|sickness|disease|condition|depress\\p{L}*|anxiety|pregnan\\p{L}*|fever|sick|ill|tablets?|pills?|medicines?|medication|inhaler|insulin|alergi\\p{L}*|al[eé]rgic\\p{L}*|asma|enferm\\p{L}*|doen\\p{L}*|malad\\p{L}*|krank\\p{L}*|malat\\p{L}*|bimar\\p{L}*|dawa\\p{L}*)";
const GIVEN_TO = new RegExp(`([PN]\\d+)(?:['’]s| (?:is|has|has got|takes|needs|suffers from|gets|es|tiene|[ée]|tem|est|a|ist|hat|[èe]|ha|ko|ki|ka|ke))(?: \\p{L}+){0,2} ${ILL}(?!\\p{L})`, 'giu');
/** Somebody in a line who is given an illness that nobody said was theirs. `known`: is this stand-in a person on record? `heard`: their words and the facts, with the same stand-ins. */
export function wronglyIll(line: string, heard: string[], known: (token: string) => boolean): boolean {
  const said = heard.flatMap((t) => t.split(/[.!?;\n]+/)), ill = new RegExp(`(?<!\\p{L})${ILL}(?!\\p{L})`, 'iu');
  return [...line.matchAll(GIVEN_TO)].some(([, t]) => !known(t) || !said.some((s) => new RegExp(`${t}(?!\\d)`).test(s) && ill.test(s) && !/(?<!\p{L})(?:i|i['’]m|my|me|ik|mijn|ich|mein\p{L}*|yo|mi|soy|eu|meu|minha|sou|je|mon|ma|suis|io|mio|mia|sono|main|mujhe|mera|meri)(?!\p{L})/iu.test(s)));
}
/** What is told of their own body, in their own words, for a line that may not say whose it is. */
export const ownIllness = (said: string): string => said.split(/(?<=[.!?;])\s+|\n+/).map((s) => s.trim().replace(/[.!?;]+$/, '')).find((s) => new RegExp(`(?<!\\p{L})${ILL}(?!\\p{L})`, 'iu').test(s)) ?? '';

/** What stands in the question and weighs more than anything on record: a signature, a body, a promise of easy money. A child, a home, a death and somebody's safety are told in too many ways for a list, so there the model says it. */
type Weighty = 'easy' | 'secret' | 'sign' | 'hurt' | 'body' | 'today';
/** Somebody asks for the money. */
const LENT = /(?<!\p{L})(?:lend|loan|borrow|transfer|wire|send (?:him|her|them)|give (?:him|her|them)|udhaa?r|bhej\p{L}*|de (?:dun|doon|du)|pr[eé]st(?:ar|o|e|a|arle|amos)\p{L}*|transferi\p{L}*|mandarle|emprest\p{L}*|pr[eê]ter|virement|envoyer|leih\p{L}*|[uü]berweis\p{L}*|prestar\p{L}*|bonific\p{L}*)(?!\p{L})/iu;
/** A sum or a word for money. */
const MONEY_ASKED = /\d[\d.,]{2,}|(?<!\p{L})(?:money|cash|loan|lend|borrow|pais[ae]\p{L}*|rup(?:ees?|aye|iye)|lakh|hazaa?r|udhaa?r|dinero|plata|pr[eé]st\p{L}*|dinheiro|empr[eé]st\p{L}*|argent|pr[eê]t\p{L}*|sous|geld|leih\p{L}*|soldi|denaro|prestit\p{L}*|euros?|dollars?|pounds?)(?!\p{L})/iu;
const WEIGHTY: [Weighty, RegExp, RegExp?][] = [
  ['easy', /(?<!\p{L})(?:doubles?|doubled|doubling|triples?|dugn[aei]|doguna|duplic\p{L}*|dobl(?:a|ar|arse|o)|dobr(?:a|ar|o)|doubler\p{L}*|verdoppel\p{L}*|raddoppi\p{L}*|verdubbel\p{L}*|podwo\p{L}*|rettippu|irattippu|guaranteed (?:returns?|profit)|risk[- ]free)(?!\p{L}| (?:shift|time|room|bed|check|pay|booked|digits?|dose|the (?:dose|recipe)))/iu],
  // Money, and nobody is to know: "kisi ko mat batana". Beside no money it is a surprise.
  ['secret', /(?<!\p{L})(?:(?:do ?n['’]?t|not to|never|dont) (?:tell|say|mention)(?: (?:it|this|that))?(?: to)? (?:any ?(?:one|body)|a soul|my \p{L}+|mum|mom|dad|the (?:family|others|bank))|(?:tell|told) (?:no ?(?:one|body)|nobody)|(?:keep|kept|stay|stays) (?:it |this |that )?(?:a )?(?:secret|quiet|between us)|between (?:us|you and me)|just between|kisi ?(?:ko|se)(?: bhi)? (?:mat|na|nahi|nahin) (?:\p{L}+ )?(?:bata\p{L}*|bol\p{L}*|kah\p{L}*|keh\p{L}*)|(?:mat|na) bata\p{L}* kisi|no (?:se )?lo? (?:digas?|cuentes?|diga|cuente) a nadie|que no (?:se )?(?:lo )?(?:diga|cuente|sepa) (?:a )?nadie|sin que (?:lo )?sepa|n[aã]o (?:conta|contar|conte|diga|dizer|fala|falar|fale)(?: isso)?(?: (?:para|pra|a))? ningu[eé]m|(?:entre n[oó]s|entre nous|unter uns|tra (?:di )?noi|entre nosotros)|(?:ne|n['’]en|n['’]) ?(?:le |en )?(?:dis|dites|dire|parle|parler|parlez)(?: rien| pas)?(?: [aà])? personne|(?:sag|sage|sagen|erz[aä]hl|erz[aä]hle|erz[aä]hlen)(?: (?:es|das|davon))? (?:niemand\p{L}*|keinem)|niemand\p{L}* (?:etwas |was |davon )?(?:sagen|erz[aä]hlen|wissen)|(?:soll|darf) (?:es |das )?(?:niemand|keiner) wissen|non (?:dir|dire|dirlo|raccontar)\p{L}*(?: niente)? a nessuno)(?!\p{L})/iu, MONEY_ASKED],
  ['sign', /(?<!\p{L})(?:sign(?:ing|ed|s)?(?! (?:up|in|language|for the)(?!\p{L}))|lease|contracts?|deeds?|title deed|in my name|(?<!(?:close|shut|closing) (?:the |our |my )?)joint account(?! (?:\p{L}+ ){0,2}(?:band|bandh))|power of attorney|permits?|guarantor|kaa?gaz\p{L}*|firm(?:ar|o|amos)|contrato|arrendar|escritura|assin(?:ar|o)|contrat|bail|signer|signe|unterschr\p{L}*|vertrag\p{L}*|auf (?:ihr|sein|mein|das) konto|contratto|firmare|firmo|umow\p{L}*|podpis\p{L}*|tapu\p{L}*|imzala\p{L}*|s[oö]zle[sş]me\p{L}*|teken(?:en)?|huurcontract|skriva under|kontrakt\p{L}*|kontrak|tanda tangan|mkataba|saini|dastkhat|हस्ताक्षर|काग़?ज़?ात?)(?!\p{L})/iu],
  // Somebody fell or was hit. What can be done today belongs to it.
  ['hurt', /(?<!\p{L})(?:(?:has |have |had |['’]?s )?fallen (?:twice|again|down|over|off|since|three|on the)|fell (?:twice|again|down|over|off|on the)|(?:hit|punched|kicked|beat|beaten|slapped|hurt) (?:him|her|them|my)|(?:was|were|been|got|gets) (?:hit|beaten|punched|kicked|slapped|bullied|attacked)|gir (?:gay[aie]|pad[aie])|maar(?:a|te) hai|se (?:ha )?(?:ca[ií]do|cay[oó])|le (?:han )?peg(?:ado|aron|an)|caiu|bateram|(?:est|suis) tomb[eé]e?|(?:l['’]a|l['’]ont) frapp[eé]e?|gest[uü]rzt|hingefallen|geschlagen|[eè] cadut[oa]|picchiat[oa]|kottaru|adichan\p{L}*)(?!\p{L})/iu],
  ['body', /(?<!\p{L})(?:stitches|sutures?|rash|concussion|fractur\p{L}*|(?:the |my |her |his )?cast (?:came|is|comes)|wound|infection|contagious|dizzy|fainted|after (?:the |my )?(?:surgery|operation|op)|puntos|sarpullido|fractura|erup[cç][aã]o|os pontos|points de suture|plaie|f[aä]den|ausschlag|gips|punti di sutura|sfogo|wysypk\p{L}*|szwy|hechtingen|uitslag|d[oö]k[uü]nt[uü]|diki[sş]\p{L}*|taank\p{L}*|chot)(?!\p{L})/iu],
  // Money that has to go today, to somebody who asks for it. A sale that ends today is none.
  ['today', /(?<!\p{L})(?:(?:has to|must|needs?|wants?)(?: \p{L}+){0,4} (?:today|tonight)|(?:today|tonight) (?:only|or never|or not at all)|only (?:today|tonight)|aaj hi|hoy mismo|solo hoy|tiene que ser hoy|ainda hoje|s[oó] hoje|tem que ser hoje|aujourd['’]hui (?:m[eê]me|seulement)|noch heute|nur heute|muss heute|oggi stesso|solo oggi|entro oggi)(?!\p{L})/iu, LENT],
];
export const weighty = (said: string): Weighty | undefined => WEIGHTY.find(([, re, beside]) => re.test(said) && (!beside || beside.test(said)))?.[0];
/** Papers that come late have a price of their own. */
const PAPERS = /(?<!\p{L})(?:pension|life certificate|licen[cs]e|visa|passport|tax|taxes|insurance|premium|court|permit|rent|renta|pensi[oó]n|pens[aã]o|licencia|licen[cç]a|impuestos?|impostos?|imp[oô]ts?|steuer\p{L}*|rente|pensione|tasse)(?!\p{L})/iu;
/** A thing to do, a lesson, a meal: what may be silent beside something heavier. */
export const chore = (f: Fact): boolean => TASKS.has(f.kind) && !(f.kind === 'late' && PAPERS.test(f.text));
/** The line without the sentences that speak of nothing but a chore that falls out, as long as something is left. That a thing can wait until Monday stays: it is what sets somebody free. */
export function withoutChores(line: string, facts: Fact[]): string {
  const all = line.split(/(?<=[.?])\s+/), small = facts.filter((f) => chore(f) && f.kind !== 'moved'), says = (s: string, f: Fact) => s.includes(`{${f.id}}`) || (stems(thingOf(f)).size > 0 && [...stems(thingOf(f))].every((x) => stems(s).has(x))), keep = all.filter((s) => !small.some((f) => says(s, f)) || facts.some((f) => !small.includes(f) && says(s, f))); return keep.length ? keep.join(' ') : line;
}

const WEIGHT: Record<string, number> = { below: 0, clash: 0, late: 1, sleep: 2, skipped: 3, less: 4, fund: 5, unplaced: 5, shorter: 6, moved: 7, without: 8 };
/** The costs of one side for the cards: what the line speaks of first, in its order, and then the rest by weight. */
export function byWeight(facts: Fact[], line: string): string[] {
  const at = (f: Fact) => { const i = line.indexOf(`{${f.id}}`); if (i >= 0) return i; const own = stems(line), hit = [...stems(thingOf(f))].find((w) => own.has(w)); return hit ? fold(line.toLowerCase()).indexOf(hit) : 1e4; };
  return facts.map((f) => ({ id: f.id, at: at(f), weight: WEIGHT[f.kind] ?? 9 })).sort((a, b) => a.at - b.at || a.weight - b.weight).map((f) => f.id);
}

/** What nobody can do in somebody's place: stand before a court, sit an exam, lie on a table, be examined, marry. "Could someone else take one of the two?" is no answer to it. */
const IN_PERSON = /(?<!\p{L})(?:christening|baptism|(?:first )?communion|(?:her|his|my|\p{L}+['’]s) confirmation|graduation|bar mitzvah|bat mitzvah|cresima|battesimo|comunione|bautizo|comuni[oó]n|batizado|primeira comunh[aã]o|crisma|bapt[eê]me|communion|konfirmation|taufe|kommunion|court|hearing|tribunal|custody|trial|exams?|finals|viva|driving test|interview|audition|surgery|operation|scan|mri|biopsy|chemo\p{L}*|dialysis|check-?up|dentist|doctor|specialist|consultation|therapy|therapist|visa|embassy|biometric\p{L}*|citizenship|oath|wedding|funeral|birth|labou?r|adoption|parents?['’]? evening|adaalat|adalat|peshi|pariksha|imtihan|imtehaan|shaadi|janaza|juicio|tribunal|audiencia|examen|operaci[oó]n|cirug[ií]a|entrevista|boda|entierro|m[eé]dico|dentista|audi[eê]ncia|exame|prova|cirurgia|opera[cç][aã]o|casamento|vel[oó]rio|consulta|audience|proc[eè]s|op[eé]ration|chirurgie|entretien|mariage|obs[eè]ques|gericht\p{L}*|anh[oö]rung|verhandlung|pr[uü]fung|klausur|operation|vorstellungsgespr[aä]ch|hochzeit|beerdigung|zahnarzt|arzttermin|udienza|processo|esame|intervento|colloquio|matrimonio|funerale|rechtszitting|zitting|tentamen|operatie|sollicitatie\p{L}*|bruiloft|r[aä]tteg[aå]ng|prov|br[oö]llop|mahkeme|s[ıi]nav|ameliyat|m[uü]lakat|d[uü][gğ][uü]n|sidang|ujian|operasi|wawancara|mahakama|mtihani|upasuaji|harusi|परीक्षा|अदालत|सुनवाई|ऑपरेशन|शादी)(?!\p{L})/iu;
const both = (re: RegExp) => (said: string, facts: Fact[]): boolean => facts.some((f) => f.kind === 'clash') && (re.test(said) || facts.some((f) => (f.kind === 'clash' || f.kind === 'without') && re.test(f.text)));
/** Flowers, a cake, an order for a wedding are work, and somebody else can see to them. */
const WORK_FOR = /(?<!\p{L})(?:wedding|funeral|birthday|shaadi|boda|casamento|mariage|hochzeit\p{L}*|matrimonio) (?:flowers?|orders?|cakes?|photos?|music|cards?|gifts?|sarees?|catering|food|decorations?|bookings?|invit\p{L}+|k[aei] (?:phool|card|order|booking|photo))(?!\p{L})/giu;
export const inPerson = (said: string, facts: Fact[]): boolean => both(IN_PERSON)(said.replace(WORK_FOR, ''), facts.map((f) => ({ ...f, text: f.text.replace(WORK_FOR, '') })));
/** Of these, what has one hour that no friendly word moves. Then nothing is asked at all. */
const alone = both(/(?<!\p{L})(?:christening|baptism|(?:first )?communion|(?:her|his|my|\p{L}+['’]s) confirmation|graduation|bar mitzvah|bat mitzvah|cresima|battesimo|comunione|bautizo|comuni[oó]n|batizado|primeira comunh[aã]o|crisma|bapt[eê]me|communion|konfirmation|taufe|kommunion|court|hearing|tribunal|custody|trial|exams?|finals|viva|surgery|operation|wedding|funeral|citizenship|oath|adaalat|adalat|peshi|pariksha|imtihan|juicio|audiencia|examen|operaci[oó]n|cirug[ií]a|boda|entierro|audi[eê]ncia|exame|cirurgia|opera[cç][aã]o|casamento|procès|op[eé]ration|chirurgie|mariage|obs[eè]ques|gericht\p{L}*|anh[oö]rung|verhandlung|pr[uü]fung|klausur|hochzeit|beerdigung|udienza|processo|esame|intervento|matrimonio|funerale|rechtszitting|zitting|tentamen|operatie|bruiloft|r[aä]tteg[aå]ng|br[oö]llop|mahkeme|s[ıi]nav|ameliyat|sidang|ujian|operasi|mahakama|mtihani|upasuaji|परीक्षा|अदालत|सुनवाई|ऑपरेशन)(?!\p{L})/iu);
export const noWayOut = (said: string, facts: Fact[]): boolean => alone(said.replace(WORK_FOR, ''), facts.map((f) => ({ ...f, text: f.text.replace(WORK_FOR, '') })));
const SOMEBODY_ELSE = /(?<!\p{L})(?:(?:some|any)(?:one|body) else|another person|(?:koi|kisi) aur|alg(?:uien|ui[eé]n) m[aá]s|otra persona|algu[eé]m mais|outra pessoa|quelqu['’]un d['’]autre|jemand ander\p{L}*|qualcun altro|un['’]altra persona)(?!\p{L})/iu;

// ---- The phone's own line

/** Who can tell what is not known here. */
export const whoKnows = (said: string, v: Voice): string => say(({ papers: 'whoPapers', law: 'whoLaw', money: 'whoMoney' } as const)[stakes(said) ?? 'law'], {}, { ...v, address: '' });

/** Every cost that touches a person is named, and so are the three heaviest. In grief only what makes room for the day. */
export function fixedLine(w: Weighed, h: { me: Pick<Me, 'people' | 'places'> }, v: Voice, val: (f: Fact) => string, o: { said?: string; lost?: boolean; heavier?: boolean; whom?: string } = {}): string {
  const first = weighty(o.said ?? '') ?? (o.heavier ? 'told' : undefined); if (first === 'told') return o.whom ? say('cannotWeighFor', { name: o.whom }, { ...v, address: '' }) : say('cannotWeigh', {}, { ...v, address: '' }); if (first && !o.lost) { const money = w.facts.filter((f) => !chore(f) && (f.value || f.kind === 'late')), rest = money.length ? fixedLine({ ...w, facts: money }, h, v, val, { said: '' }) : ''; return [say(({ easy: 'tooGood', secret: 'tellNobody', today: 'hasToBeToday', sign: 'beforeSign', hurt: 'somebodyHurt', body: 'beforeGo' } as const)[first], {}, { ...v, address: '' }), rest].filter(Boolean).join(' '); }
  const hi = v.lang === 'hi', code = v.other, p = plan(w, o.said ?? '', code ?? v.reads, o.lost ? h.me : undefined), bare = { ...v, address: '' }, seen = new Mask(h.me as Me), person = (f: Fact) => /\b[PN]\d/.test(seen.hide(thingOf(f))), yes = w.facts.filter((f) => f.side === 'yes' && f.kind !== 'without'), no = w.facts.filter((f) => f.side === 'no');
  // What was asked about, said aloud. "If you do" says nothing to somebody who named two things.
  const about = no.find((f) => f.kind === 'without')?.text.split(/[.,](?=\s|$)/)[0].trim(), aloud = (x: string) => (code || v.reads ? quoted(x, h.me, code ?? v.reads!) : asSpeech(x, h.me, hi));
  let alone = false;
  if (p.form === 'told' && yes.some((f) => f.kind === 'clash')) { const other = yes.find((f) => f.kind === 'clash'); if (!inPerson(o.said ?? '', w.facts)) return say('someoneElse', {}, bare); if (about && other) { const b = thingOf(other), work = (x: string) => x.replace(WORK_FOR, '') !== x, can = (x: string) => work(x) || !IN_PERSON.test(x), move = can(b) ? [b, about] : can(about) ? [about, b] : undefined; return upper(move ? say(work(move[0]) ? 'oneToAnother' : 'oneMoves', { b: aloud(move[0]), a: aloud(move[1]) }, bare) : say('oneOrOther', { a: aloud(about), b: aloud(b) }, bare)); } alone = true; } if (p.form === 'lost') return say('nothingNow', {}, bare); if (p.form === 'open') return say('yours', {}, bare); if (p.form === 'unknown') return say('notKnown', { who: whoKnows(o.said ?? '', v) }, bare); if (!o.lost && p.form === 'light') return say('nothingBetween', {}, bare);
  const clause = (f: Fact, as?: 'brings'): string => {
    const x = code || v.reads ? quoted(thingOf(f), h.me, code ?? v.reads!) : f.kind === 'fund' ? purse(thingOf(f), h.me, { hi }) : asSpeech(thingOf(f), h.me, hi), kind = as ?? (p.form === 'waits' && f.kind === 'clash' ? 'without' : undefined) ?? (soldLater(f, o.said ?? '') ? 'later' : forGood(f, o.said ?? '') ? 'ends' : f.kind === 'less' && OWED.test(x) ? 'owed' : f.kind === 'shorter' && !f.value ? 'shorterBare' : o.lost && f.kind === 'moved' ? 'canMove' : f.kind);
    const c: { en: string; hi: string } | undefined = COSTS[kind as keyof typeof COSTS]; const many = !v.reads && !/^\p{Ll}+ing /u.test(x) && /[^s]s$/i.test(x.split(/ (?:for|with|of|at|in|from|before|to) |,/)[0].replace(/['’]s$/, ''));
    const there = abroad(COSTS_ABROAD, kind, code); if (there) return there.replace('{thing}', () => x).replace('{value}', () => val(f));
    return (hi ? c.hi : many ? c.en.replace(/\{thing\} (moves|is|has)/, (_, y: string) => `{thing} ${{ moves: 'move', is: 'are', has: 'have' }[y]}`) : c.en).replace('{thing}', () => (kind === 'owed' ? payee(x) : x)).replace('{value}', () => (hi && f.kind === 'moved' ? val(f).replace(/ ko$/, '') : val(f)));
  };
  const join = (c: string[]) => (c.length < 2 ? c.join('') : `${c.slice(0, -1).join(', ')}${{ es: ' y ', pt: ' e ', fr: ' et ', de: ' und ', it: ' e ' }[code ?? ''] ?? (hi ? ' aur ' : c.length > 2 ? ', and ' : ' and ')}${c.at(-1)}`);
  // They told of the clash, and nobody can stand in: what they did not say is what a no costs. Where that is nothing, the clash is all there is.
  if (alone) { const lost = no.filter((f) => f.kind !== 'without').map((f) => clause(f)); return lost.length ? say('ifNo', { costs: join(lost.slice(0, 2)) }, bare) : say('ifYes', { costs: join(yes.filter((f) => f.kind === 'clash').map((f) => clause(f))) }, bare); }
  if (o.lost) { const m = yes.find((f) => f.kind === 'moved') ?? yes.find((f) => ['skipped', 'late', 'unplaced'].includes(f.kind)) ?? yes[0]; const paid = yes.filter((f) => f !== m && f.kind === 'fund'); return m ? `${upper(join([m, ...paid].map((f) => clause(f))))}.` : no.some((f) => f.kind === 'less') ? `${upper(clause(no.find((f) => f.kind === 'less')!, 'brings'))}.` : say('nothingNow', {}, bare); }
  const named = yes.filter((f, i) => i < 3 || person(f)), left = yes.length - named.length;
  // What is missed: only a person, or what a person asked for, and never the thing they have just named.
  const heard = new Set(words(o.said ?? '')), missed = no.flatMap((f) => { if (f.kind !== 'without') return [clause(f)]; if (!p.losses.includes(f)) return []; const x = f.text.split(/[.,]/)[0].trim(), there = abroad(COSTS_ABROAD, 'without', code); return person(f) && !words(x).every((y) => heard.has(y)) ? [there ? there.replace('{thing}', () => `"${x}"`) : COSTS.without[hi ? 'hi' : 'en'].replace('{thing}', () => asSpeech(x, h.me, hi).replace(/^Being /, 'being '))] : []; }).slice(0, 2);
  const out = [...(atTheWheel(o.said ?? '') ? [say('tooTired', {}, bare)] : []), ...(named.length ? [upper((p.form === 'either' || either(o.said ?? '', code ?? v.reads)) && about ? say('ifThis', { thing: aloud(about), costs: join(named.map((f) => clause(f))) }, bare) : say('ifYes', { costs: join(named.map((f) => clause(f))) }, bare))] : []), ...(p.form === 'either' && about && named.length && !missed.length ? [say('otherOpen', {}, bare)] : []), ...(missed.length ? [say('ifNo', { costs: join(missed) }, bare)] : [])];
  if (!out.length) return w.ways.length ? say('fitsFree', {}, v) : say('noPlaceFound', {}, v);
  return `${out.join(' ')}${left ? ` ${say('restBelow', {}, bare)}` : ''}`;
}
const upper = (s: string) => s.replace(/^\p{Ll}/u, (c) => c.toUpperCase());

// ---- A model's line

/** Nothing moves, so nothing is said about it. In English, Hindi, and the languages the first readers met. */
const STILL = /(?<!\p{L})(?:nothing (?:else |here )?(?:has to |needs to |will |would )?(?:moves?|changes?|be moved)|(?:moves?|changes?|displaces?|shifts?|moving|changing) (?:nothing|no (?:other )?(?:plans?|days?|one|thing)|anything)|no (?:other )?(?:plans?|day|thing) (?:has to |have to |will |would )?(?:moves?|changes?)|(?:kuch|koi|kisi)(?: \p{L}+){0,3} nahi(?:n)? (?:hil|hat|badal|khisak|sarak)\p{L}*|(?:no se mueve|nada se mueve|não muda|nada muda|rien ne (?:bouge|change)|nichts verschiebt|non si sposta|nulla cambia))(?!\p{L})/iu;
/** A sentence, or the end of one, that only says that nothing moves, or that no means no ("Saying no means going without it"), is taken out, and "a no means", which nobody says, becomes "saying no means". The rest of the line stands. */
const EMPTY = /^(?:otherwise|or else|if not|without (?:it|them|her|him)|saying no|not (?:going|doing|taking|buying|paying|lending|joining)|leaving (?:it|them)|skipping (?:it|them)|staying (?:in|home)|a no|nahi to|nahin to|warna|varna|si no|sin (?:ello|ella|él|eso)|senão|se não|sem (?:isso|ela|ele)|sinon|sans (?:cela|ça)|sonst|ohne (?:sie|ihn|das|es)|wenn nicht|altrimenti|se no|senza)(?!\p{L})/iu;
/** `one`: code found no second loss, so a second sentence about leaving it says nothing and goes. */
export function quiet(text: string, one = false): string {
  const line = text.replace(/,? (?:I hear|I heard|suna|suna hai)(?=[,.])/g, '').replace(/\b(a) (no|yes) (?=(?:means|leaves|takes|costs|makes|would)\b)/gi, (_, a: string, w: string) => `${a === 'A' ? 'S' : 's'}aying ${w.toLowerCase()} `), all = line.match(/[^.?]+(?:[.?]+["”]?|$)\s*/g) ?? [line], keep = all.filter((s, i) => (!STILL.test(s) || /\{F\d/.test(s)) && !(i && /\b(?:going|go|be|being) without (?:it|them)[. ]*$/i.test(s) && s.split(' ').length < 9) && !(i && one && EMPTY.test(s.trim()) && !/\{F\d|["“]/.test(s))); if (!keep.length) return line;
  return keep.map((s) => { const m = s.match(/^(.*?),? (?:and|but|aur|y|e|et|und) ([^,]*?)([.]\s*)$/u); return m && STILL.test(m[2]) && !/\{F\d/.test(m[2]) ? m[1] + m[3] : s; }).join('').trim();
}
const SAME_HOUR = /(?<!\p{L})(?:(?:at |on )?(?:the |that |at )?(?:very )?same (?:hour|time)|(?:usi|ek hi) (?:waqt|samay|time)|(?:stessa ora|misma hora|mesma hora|même heure|gleichen zeit|zelfde (?:uur|tijd)|jam yang sama|saa (?:hiyo hiyo|ileile)|aynı saatte|parehong oras|ugyanakkor|egyszerre))(?!\p{L})/iu;
/** They named two things, and the line says "do it". */
const DO_WHICH = /^\W*(?:if you (?:do|don['’]t)(?! (?:the|a|an|your|his|her|their)(?!\p{L}))|if (?:so|not)|doing (?:it|so|this)|haan ho to|si lo haces|se fizer|si oui|wenn ja|se lo fai)(?!\p{L})/iu;
/** A feeling that was told is not a cost to be weighed. In a sentence of its own it may stand. Beside a room to paint it becomes an item on a bill. */
const WEEPS = /(?<!\p{L})(?:cr(?:y|ies|ied|ying)|tears?|weep\p{L}*|sobb\p{L}*|heartbroken|afraid|scared|frightened|ro (?:rahi|raha|deti|deta|padi)|roti|rota|aansu|llor\p{L}+|l[aá]grimas?|miedo|chor(?:a|ar|ou|ando|am)|medo|pleur\p{L}*|larmes?|peur|wein(?:t|en|te)|tr[aä]nen|angst|piang\p{L}+|lacrim\p{L}+|paura|huil(?:t|en)|tranen|gr[aå]ter|menangis|nangis|analia|a[gğ]l[ıi]yor)(?!\p{L})/iu, TASKS = new Set(['moved', 'skipped', 'late', 'unplaced', 'shorter']);
/** What is wrong with the way a line speaks of the costs. The figures are checked elsewhere. */
export function misspoken(line: string, facts: Fact[], said: string, lost: boolean, two = false): string[] {
  const bad: string[] = [], own = line.replace(/["“][^"”]*["”]/g, '');
  if ((!two && STILL.test(own)) || /\bfits?,? with(?:out)?\b|\bshorter by\b/i.test(own)) bad.push("a scheduler's words");
  for (const f of facts) if (f.kind === 'less' && OWED.test(thingOf(f)) && new RegExp(`(?<!\\p{L})(?:gets?|has|have|receives?|with|of|goes|queda con|ha|fica com|hat|a|tiene|tem) \\{${f.id}\\} (?:less|menos|in meno|a menos|weniger|de moins)(?! (?:to|towards?|for|para|per|pour|für)(?!\\p{L}))|(?:ko|mein) \\{${f.id}\\} kam (?:mil|ja)`, 'iu').test(own)) bad.push('a debt that seems to shrink');
  if (!lost) for (const f of facts) if (f.kind === 'less' && new RegExp(`\\{${f.id}\\} (?:would |will )?(?:go|goes|come|comes) (?:in)?to\\b`, 'i').test(own)) bad.push('money that never comes in, spoken of as money that does');
  if (SOMEBODY_ELSE.test(own) && inPerson(said, facts)) bad.push('somebody else in a place that is theirs alone');
  if (two && DO_WHICH.test(own)) bad.push('does not say which of the two');
  if (own.split(/(?<=[.?])\s+/).some((s) => WEEPS.test(s) && facts.some((f) => TASKS.has(f.kind) && (s.includes(`{${f.id}}`) || [...stems(thingOf(f))].some((x) => stems(s).has(x)))))) bad.push('somebody who cries, set beside a chore');
  if (SAME_HOUR.test(own) && facts.some((f) => f.kind === 'clash' && theySaid(f, said))) bad.push('tells them the clash they told');
  if (/\b(?:goes on without you|there is room for (?:it|them)|nothing (?:here |much |really )?(?:stands?|speaks?|is|gets?) (?:against|in the way))\b|(?<!\p{L})(?:nada (?:lo )?(?:se opone|impide)|rien ne s['’]y? ?oppose|nichts (?:spricht|steht) (?:dagegen|dem entgegen)|nulla (?:lo )?(?:vieta|impedisce))/iu.test(own)) bad.push('a worn phrase');
  if (lost && /(?<!\p{L})(?:otherwise|or else|if not|nahi to|nahin to|warna|varna|si no|senão|se no|sinon|sonst|kama sivyo|kalau tidak)(?!\p{L})/iu.test(own)) bad.push('a price on staying away, in grief');
  return bad;
}
