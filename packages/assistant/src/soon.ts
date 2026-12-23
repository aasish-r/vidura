// "Drink water in 3 minutes", "3 minute mein paani peena yaad dilana", "3 nimishallo neellu tagali gurthu cheyyi": a time counted from now, wherever it stands in the sentence.
// It is `sure` only when the length was understood whole, a word says that it is counted from now, and the sentence says no other time. Otherwise the minutes are only offered, first of all, and never set.
// No native speaker has read the words that are not English.
import { DOING } from './phrase.ts';
import { DAY, type Token, measured, tokensOf } from './lengths.ts';
import { daySaid } from './daywords.ts';
import { TOO } from './days-said.ts';

export interface Soon { minutes: number; sure: boolean; /** What it is about, without the time and without the asking. */ what: string; /** No other time stands in the sentence. */ alone: boolean; /** A word says that it is counted from now. */ marked: boolean; /** Counted from now, understood whole, whether or not somebody asked to be reminded. */ now: boolean; /** Somebody asked to be reminded. */ asked: boolean; /** The sentence without the time. */ rest: string }
const L = '(?<![\\p{L}\\p{M}\\d])', R = '(?![\\p{L}\\p{M}\\d])', word = (s: string, flags = 'iu'): RegExp => new RegExp(`${L}(?:${s})${R}`, flags);
/** In front of a length it is counted from now. */
const IN = new RegExp(`${L}(?:in|after|en|dentro de|em|daqui a|dans|d'ici|nach|tra|fra)(?: the next| about| around| like| just| exactly| circa| etwa| unos| uns| environ)?\\s*$`, 'iu');
/** And behind it. */
const FROM = new RegExp(`^\\s*(?:(?:'?s )?time|from now|(?:ka|ki|का)(?= (?:timer|alarm|reminder|टाइमर|अलार्म))|later|(?:ke |ka |k )?(?:baad|bad)(?: (?:mein|me|mai))?|(?:ke andar )|mein|mai|main|me|lo|(?:tarvatha|tarvata|tharvata|tharvatha|taruvata|taruvatha|tarwata)(?: ki)?|(?:के )?बाद(?: में)?|में|मे|లో|తర్వాత|తరువాత)${R}`, 'iu');
/** The asking itself, in any place. */
const FORGET = `(?:do not|don'?t|never) (?:let me )?forget|(?:mat|na) bhu?oo?l\\p{L}*|bhu?oo?l(?:na|ne)? (?:mat|na|nahi)(?: (?:dena|jana))?|(?:मत|ना) भूल[\\p{L}\\p{M}]*|भूल(?:ना|ने)? मत|mar(?:i)?chi?po(?:k|vad)\\p{L}*|మ(?:ర్చి|రచి)పో[\\p{L}\\p{M}]*`;
const ASK = `${FORGET}|wake me(?: up)?|remind che\\p{L}*|(?:remind|reminder|alarm|timer) (?:kar|kr|laga|set|de|do|chahiye)\\p{L}*(?: (?:kar|kr)\\p{L}*)?(?: (?:dena|do|de|dijiye|dijiyega|na))*|(?:(?:can|could|will|would) you )?(?:please |pls |plz )?(?:remind me|(?:do not|don't) let me forget|ping me|alert me)|(?:(?:set|give|put|make|add|create)(?: me)? )?(?:an? |the )?(?:reminder|alarm|alert|timer)(?: me)?|(?:yaad|yad) (?:dila|dilw|kara|karw|karv|dilv)\\p{L}*(?: (?:dena|do|de|diyo|dio|dijiye|dijiyega|dijiega|na))*|याद (?:दिला|करा|करवा|दिलवा)[\\p{L}\\p{M}]*(?: (?:देना|दो|दीजिए|दीजिएगा|दे|ना))*|(?:रिमाइंडर|रिमाइंड|अलार्म)(?: (?:कर|लगा|सेट|दे)[\\p{L}\\p{M}]*)*(?: (?:देना|दो|दीजिए))?|(?:naa?ku )?(?:gurt?hu?|gurtu|gurthuku|gnapakam|gyapakam)(?: (?:che|chei)\\p{L}*| cheyy?i| pett\\p{L}*)?(?: (?:andi|please))?|(?:నాకు )?(?:గుర్తు|జ్ఞాపకం)(?: ?(?:చే|చె|పె)[\\p{L}\\p{M}]*)?|recu[eé]rdame|av[ií]same|me (?:lembr|avis)[ea]\\p{L}*|lembre-me|rappelle[- ]moi|pr[ée]viens-moi|erinner[ne]? mich|erinnere mich|ricordami|avvisami`;
const LINK = '(?:to|that|about|of|for|ki|que|de|di|daran|dass|zu|an|d\'|with|ke liye|ka|ko|के लिए|कि|ani|అని)';
const POLITE = 'again|phir se|inko|inka|inkaa|please|pls|plz|kindly|hey|hi|ok|okay|vidura|bhai|bhaiya|yaar|zara|jara|mujhe|mujhko|mereko|mere ko|muje|naku|naaku|andi|konchem|just|मुझे|मुझको|कृपया|ज़रा|నాకు|దయచేసి|por favor|bitte|per favore|thanks|thank you|sir|madam';
const EVERY = /(?<!\p{L})(?:every|each|har|hr|cada|toutes les|alle|jede|ogni|roz|prati|हर|ప్రతి|once in|an?|per|once)\s*$/iu, LASTING = /(?<!\p{L})(?:for|over|por|durante|pendant|für|per|during|within the|lasts?|takes?|took|(?:spent|spend))(?: (?:about|the|another))?\s*$/iu;
const LASTS = /^\s*(?:-|tak|ke liye|ka|ki(?! (?:yaad|gurt))|ke(?! (?:baad|bad))|long|ago|pehle|pahle|before|earlier|ahead|prior|late|old|each|per|every|a day|daily|तक|के लिए|पहले|का|की|mundu|munde|ముందు|పాటు|patu|antes|avant|vor(?:her)?|prima|fa|hace|atr[áa]s|tôt)(?![\p{L}\p{M}])/iu;
const NOT = word("not|don't|dont|never|mat|nahi|nahin|nahee|मत|नहीं|vaddu|vadhu|oddu|వద్దు|no|nicht|kein\\p{L}*|non|pas|n[ãa]o", 'iu');
const CLOCK = /\d{1,2}[:.]\d{2}|\d ?(?:am|pm|baje|bje|बजे|uhr|gantala|గంటల)(?![\p{L}\p{M}])|(?<!\p{L})(?:at|by|around|till|until) (?:\d|noon|midnight|half|quarter)/iu;
/** To be reminded is what is refused here. A "not" elsewhere belongs to what they want to be told. */
const REFUSED = new RegExp(`${L}(?:(?:do not|don'?t|dont|never|no need to|stop|cancel|delete|remove|no)(?: \\p{L}+){0,2} (?:remind\\p{L}*|reminder|alarm|timer|alert)|(?:yaad|yad|remind|reminder|alarm)(?: \\p{L}+)? (?:mat|na|nahi+n?)(?! (?:bhool))|(?:mat|nahi+n?) (?:yaad|remind)|याद (?:मत|न|ना|नहीं)|(?:gurt?hu?|gurtu|remind)(?: \\p{L}+)? ?(?:che\\p{L}*(?:ku|aku|akandi|oddu|avaddu)|vad+h?u|oddu)|గుర్తు ?(?:చే|చె)[\\p{L}\\p{M}]*(?:వద్దు|ొద్దు|కు|కండి))`, 'iu');
/** The hour is counted from something else: "khane ke 10 minute baad", "meeting ayina 10 nimishala tarvata". */
const OF_IT = /(?<![\p{L}\p{M}])(?:ke|ki|se|baje|bje|के|की|से|बजे)\s*$|(?:ina|ayaka|ayyaka|chesaka)\s*$|(?:ిన|యిన|ాక)\s*$/iu;
/** A number, or a part of one, that this length does not hold: "do | teen minute", "okati nnara | gantalo". */
const HALF_SAID = /(?<![\p{L}\p{M}\d])(?:\d+|do|dho|tin|teen|chaa?r|paa?n?ch|ch?heh?|saat|aath|nau|das|ek|sav+a+|sa+r?d?h?e|pau?n[ae]?|p[ao]+ne|dh?e+d+h?|a+dh?[ae]|dhai|okati|oka|rendu|mudu|moodu|nalugu|aidu|aaru|padi|iravai|muppai|[\p{L}]*n+ara|[\p{L}\p{M}]*న్నర|పావు|ముప్పావు|half|quarter|and|or|to)\s*$/iu;
const MONEY = /₹|(?<!\p{L})(?:spent|paid|earned|received|got|lent|borrowed|bought|rs|rupees?|rupaye|kharch\p{L}*|liya|diya|diye|kharid\p{L}*)(?!\p{L})/iu;
/** "Gas band karna hai", "neellu tagali": something to do, without a word for reminding. */
const TO_DO = /(?:\p{L}{2,}n[ae](?: (?:hai|he|h|hain))?|\p{L}{2,}a?ali|[\p{L}\p{M}]+(?:ना|नी)(?: (?:है|हैं))?|[\p{L}\p{M}]+ాలి)$/iu;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Endings of Telugu are cut off their word: "nimishallo" is "nimisha lo". */
const loosen = (s: string): string => s.normalize('NFC').replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).replace(/[౦-౯]/g, (d) => String(d.charCodeAt(0) - 0xc66)).replace(/[’‘`´]/g, "'").replace(/(?<!\p{L})(n[iu]m[iu]sh\p{L}*?|(?:ara)?gant\p{L}*?)l{1,2}o(?!\p{L})/giu, '$1 lo').replace(/(నిమిష|నిముష|గంట|అరగంట)(?:ా)?(?:ల్లో|లలో|ల లో)/gu, (_, w: string) => `${w.startsWith('గ') || w.startsWith('అ') ? w : `${w}ాలు`} లో`).replace(/(నిమిషం|నిముషం|గంట|గంటన్నర)లో/gu, '$1 లో').replace(/\s+/g, ' ').trim();
/** What is left when the time and the asking are gone. */
function nameOf(rest: string): string {
  let s = rest.replaceAll('¦', ' ').replace(new RegExp(`${L}(?:${ASK})${R}`, 'giu'), ' ¦ ').replace(/\s+/g, ' ');
  for (let was = ''; was !== s;) { was = s; s = s.replace(new RegExp(`^(?:[\\s,.;:!?–—-]|¦|${L}(?:${POLITE}|and|aur|और)${R})+`, 'iu'), '¦ ').replace(new RegExp(`(?:[\\s,.;:!?–—-]|¦|${L}(?:${POLITE}|and|aur|और)${R})+$`, 'iu'), ' ¦').replace(new RegExp(`¦ ${LINK}${R}`, 'iu'), '¦').replace(new RegExp(`${L}${LINK} ¦`, 'iu'), '¦').replace(/^¦ ¦$/, '¦'); }
  return cap(s.replaceAll('¦', ' ').replace(/ (?:hai|hain|h|है|हैं)\s*$/iu, '').replace(/\s+([,.])/g, '$1').replace(/\s+/g, ' ').trim());
}
export function soonIn(said: string): Soon | undefined {
  if (said.length > 240) return undefined; const text = loosen(said).replace(/[.!\s]+$/, ''), all = tokensOf(text), found: { at: number; to: number; minutes: number; exact: boolean; marked: boolean }[] = [];
  const has = (t: Token | undefined, of: string): boolean => !!t?.signs?.some(([s]) => of.includes(s)), asks = [...text.matchAll(new RegExp(`${L}(?:${ASK})${R}`, 'giu'))].map((m) => ({ at: m.index, to: m.index + m[0].length })), inAsk = (t: Token): boolean => asks.some((a) => t.at >= a.at && t.to <= a.to);
  for (let i = 0; i < all.length; i++) {
    if (!all[i].signs || inAsk(all[i])) continue; let j = i; while (j < all.length && (all[j].signs || (/^[-–/]$/.test(all[j].w) && /^\d/.test(all[j + 1]?.w ?? '') && /^\d/.test(all[j - 1].w))) && !inAsk(all[j])) j++;
    let from = i, to = j; while (from < to && has(all[from], 'ao') && !has(all[from], 'n')) from++; while (to > from && !has(all[to - 1], 'u') && !(has(all[to - 1], 'hq')) && !(has(all[to - 1], 'n') && has(all[to - 2], 'u') && /^\d\d$/.test(all[to - 1].w))) to--;
    const run = all.slice(from, to); i = j - 1; if (!run.some((t) => has(t, 'u'))) continue;
    let minutes = measured(run, text).minutes ?? (run.length === 1 && FROM.test(text.slice(run[0].to)) && /^(?:ganta|ghante|గంట|घंटे)$/iu.test(run[0].w) ? 60 : undefined), exact = minutes !== undefined;
    // "About ten minutes", "10 to 15 minutes": no hour is set by it, and the last length in it is what is offered.
    for (let k = 1; minutes === undefined && k < run.length; k++) minutes = measured(run.slice(k), text).minutes;
    if (!minutes || minutes >= DAY) continue; const at = run[0].at, end = run.at(-1)!.to, before = text.slice(0, at), after = text.slice(end); if (EVERY.test(before) && !IN.test(before)) return undefined;
    const lead = IN.exec(before), tail = FROM.exec(after); if (!lead && (/^\s*after(?!\p{L})/iu.test(after) || (OF_IT.test(before) && tail))) return undefined; if (!lead && !tail && (LASTS.test(after) || (LASTING.test(before) && !/(?:reminder|alarm|timer|alert) for\s*$/iu.test(before)))) continue; if (lead && /^\s*(?:of|before|ago|after|past)(?!\p{L})/iu.test(after)) return undefined; if (lead && !/(?:in|after|en|em|dans|nach|tra|fra|de|a|d'ici)\s*$/iu.test(lead[0]) && !/just|exactly|next/i.test(lead[0])) exact = false;
    // Whatever stands right before it must be no piece of a number, and a word for an hour alone is one hour only where nothing else could belong to it.
    if (!lead && HALF_SAID.test(before)) exact = false; if (run.length === 1 && !lead && !(!before.trim() || /[,.]\s*$/.test(before) || new RegExp(`(?:${L}(?:${POLITE})|ali|ాలి|n[ae]|ना)\\s*$`, 'iu').test(before))) exact = false;
    // "In 1 hour 15 people come": a number with no unit of its own is minutes only at the end of what is said about the time.
    if (all[j] && /^\d/.test(all[j - 1]?.w ?? '') && has(all[j - 2], 'u') && !/^\s*(?:$|[,.]|(?:to|that)(?!\p{L}))/iu.test(text.slice(all[j - 1].to))) exact = false;
    if (all.slice(to, j).some((t) => has(t, 'nx') && !/^(?:to|just)$/iu.test(t.w))) exact = false;
    if (/^\s*or so(?!\p{L})/iu.test(after)) exact = false;
    // Right behind the asking, and nothing but what it is for behind it: "drink water reminder 3 minutes", "set a timer for 10 minutes to check the rice".
    const close = asks.some((a) => a.to <= at && /^\s*(?:for)?\s*$/iu.test(text.slice(a.to, at))) && /^\s*(?:$|[,.;]|(?:to|that|about)(?!\p{L}))/iu.test(after) || (asks.some((a) => a.to <= at && /(?:reminder|alarm|timer)\s*$/iu.test(text.slice(a.at, a.to)) && /^\s*(?:for)?\s*$/iu.test(text.slice(a.to, at))) && DOING.test(after.trim()));
    found.push({ at: lead ? lead.index : at, to: end + (tail ? tail[0].length : 0), minutes, exact, marked: !!lead || !!tail || close });
  }
  if (!found.length || REFUSED.test(text.replace(new RegExp(`${L}(?:${FORGET})${R}`, 'giu'), ' '))) return undefined; const one = found.filter((x) => x.marked).length === 1 ? found.find((x) => x.marked)! : found[0], rest = `${text.slice(0, one.at)} ${text.slice(one.to)}`.replace(/\s+/g, ' ').trim(), timer = /(?<!\p{L})(timer|alarm|wake me up)(?!\p{L})/iu.exec(text)?.[1], what = nameOf(rest.replace(/^or so(?!\p{L})| or so(?!\p{L})/iu, '')) || (timer ? cap(timer.toLowerCase().replace(' me', '')) : ''), asked = asks.length > 0 || TO_DO.test(rest.replace(/[?.!, ]+$/, ''));
  const sure = found.length === 1 && one.exact && one.marked && asked && !CLOCK.test(rest) && !daySaid(what) && !TOO.test(rest) && !/[.;!?](?=\s+\S)/.test(text) && !NOT.test(rest.replace(new RegExp(`${L}(?:${FORGET})${R}`, 'giu'), ' ')) && !(MONEY.test(rest) && /\d/.test(rest)) && !(/,/.test(what) && /\d/.test(what));
  return { minutes: one.minutes, sure, what, asked, rest, alone: !CLOCK.test(rest) && !daySaid(rest) && !TOO.test(rest), marked: one.marked, now: found.length === 1 && one.exact && one.marked && !/[.;!?](?=\s+\S)/.test(text) };
}
