// Numbers and secrets that never leave the phone, not even masked, and are not kept in plain words either.
// A shape is looked for in the text as it was typed, and once more in runs that somebody spelled out: "4 8 2 1", "A B C P E", "nine eight four".
import { around, byName, listHere, otherwiseNamed, UNSPACED, unread, words } from './beside.ts';
import { Even } from './even.ts';
import { hasLines, linesOf, type Plain, plainForm, withoutSign } from './plain.ts';
import { latin } from '@vidura/core';
import { pieces } from './pieces.ts';
import { everyday } from './tongues.ts';
import { firstFrom, barren, beside, digitWord, holderWords, known, NAMES, once, lockWords, opensALock, secretWords, tens, typed as looksTyped } from './numbers.ts';

/** What the mask puts in the place of a word. */
export const STAND_INS = 'P N PLACE LINK EMAIL UPI IFSC VEHICLE PHONE REF ACCOUNT AMOUNT BIRTH ADDRESS NUMBER'.split(' ');
const OURS = new RegExp(`(?:${STAND_INS.join('|')})\\d{1,2}(?!\\d)·?|\\uE000\\d+\\uE001`, 'g');
/** The text with every stand-in blanked out, place for place: the digit in "P1" is ours. */
/** A date with its year in front and an hour of the clock behind it, "2027-12-25 at 17:30", is no number of a card (#130). Only this form: the hour has its colon, and neither more figures nor a line follow. */
const DATED = /(?<![\p{L}\p{N}-])20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]) (?:at |um |a las |às )?(?:[01]\d|2[0-3]):[0-5]\d(?![\p{N}:-])(?! ?\d)/gu;
export const own = (s: string): string => s.replace(OURS, (m) => '\uE002'.repeat(m.length)).replace(DATED, (m) => '\uE002'.repeat(m.length));

export type SealedKind = 'pan' | 'card' | 'aadhaar' | 'tax' | 'code' | 'lock' | 'password' | 'passport' | 'voter' | 'gst';
/** `text`: as it stands in the sentence. `as`: the number in one piece, when it was said piece by piece. */
/** `doubt`: nothing says that it is one, only that it stands beside the word for a secret and is not on the short list, or that twelve digits have the check digit of Aadhaar. Whoever does not ask the person takes it for a secret. */
export interface SealedHit { kind: SealedKind; text: string; as?: string; doubt?: true }

export const luhn = (s: string) => [...s].reverse().reduce((t, c, i) => { const d = +c * (i % 2 ? 2 : 1); return t + (d > 9 ? d - 9 : d); }, 0) % 10 === 0;
/** Digits of every script as 0 to 9, place for place, so that a match here stands at the same place in the text as it was typed. */
export const ascii = (s: string): string => s.replace(/\p{Nd}/gu, (c) => { if (c.length > 1) return '00'; const n = c.charCodeAt(0), low = n & 15; return String(/\p{Nd}/u.test(String.fromCharCode(n - low)) ? low : low - 6); });
const list = (s: string) => new Set(s.trim().split(/\s+/));

// ---- Digits said as words

const SPOKEN: Record<string, string> = Object.fromEntries([
  ...['zero oh nought cero null nul shunya sunya soonya', 'one ek uno un eins ein um uma', 'two do dos deux zwei dois duas', 'three teen tin tres trois drei tre três', 'four char chaar cuatro quatre vier quattro quatro', 'five paanch panch cinco cinq fünf cinque', 'six chhe che chhah chah seis sechs sei', 'seven saat siete sept sieben sette sete', 'eight aath ocho huit acht otto oito', 'nine nau nueve neuf neun nove']
    .flatMap((row, i) => row.split(' ').map((w) => [w, String(i)])),
  ...'ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').map((w, i) => [w, String(10 + i)]), ...'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').map((w, i) => [w, `${i + 2}0`]),
]);
const TIMES: Record<string, number> = { double: 2, triple: 3, treble: 3 };
interface Run { at: number; to: number; digits: string; said: number }
/** Runs of digits in words, or in words and figures mixed: "nine eight four", "double five", "ninety eight 45". `digits`: what they say. `said`: how many of them were words. One word is no run. */
export function spelled(text: string): Run[] {
  const out: Run[] = []; let run: (Run & { words: number; tens: boolean }) | undefined, times = 1;
  const end = () => { if (run && run.words > 1) out.push({ at: run.at, to: run.to, digits: run.digits, said: run.said }); run = undefined; times = 1; };
  for (const m of text.matchAll(/[\p{L}\p{M}]+|\p{Nd}+/gu)) {
    const w = latin(m[0]).toLowerCase().normalize('NFC'), said = Object.hasOwn(SPOKEN, w) ? SPOKEN[w] : /^\p{Nd}{1,4}$/u.test(m[0]) && !/[\uE000\p{L}]/u.test(text[m.index - 1] ?? '') ? ascii(m[0]) : undefined, near = run && /^[\s,.\-–/]{1,3}$/.test(text.slice(run.to, m.index));
    if (run && !near) end();
    if (Object.hasOwn(TIMES, w)) { run ??= { at: m.index, to: 0, digits: '', said: 1, words: 0, tens: false }; run.to = m.index + m[0].length; times = TIMES[w]; continue; }
    if (said === undefined) { end(); continue; }
    run ??= { at: m.index, to: 0, digits: '', said: 0, words: 0, tens: false }; if (!/^\p{Nd}/u.test(m[0])) run.said++;
    // "Ninety eight" is 98, and not 908.
    run.digits = run.tens && said.length === 1 && said !== '0' ? run.digits.slice(0, -1) + said : run.digits + said.repeat(times);
    run.tens = /^[2-9]0$/.test(said) && !/^\p{Nd}/u.test(m[0]); run.to = m.index + m[0].length; run.words++; times = 1;
  }
  end(); return out;
}

// ---- What follows "password", "pin" or "the code is"

/** Words that stand after these in an everyday sentence and give nothing away: "reset my gmail password tomorrow", "the pin is bent". */
let ownWords: Set<string> | undefined, wordsOfDays: Set<string> | undefined;
const ordinaryWords = (): Set<string> => { const all = words().plain; ownWords ??= list(all); return ownWords; };
const everydayWords = (): Set<string> => { const all = words().everyday; wordsOfDays ??= list(all); return wordsOfDays; };
const WORD = `(?:pass ?words?|pass ?codes?|pwd|passwd|contrase[ñn]a|senha|mot de passe|mdp|passwort|kennwort|parola d'ordine|पासवर्ड)`, PINS = '(?:otp|cvv2?|cvc|[mtie]?-?pin|one[- ]time (?:code|password)|verification code|geheimzahl|पिन|ओटीपी|सीवीवी)';
/** "Locker code 4821". Before a word such as "area" or "discount" a code is no secret. */
const LOCKED = '(?:locker|door|gate|safe|vault|alarm|lock|entry|access|security|bike|building|garage|flat|lift|card|atm|phone|house|main door|almirah|tijori|suitcase|trunk)', OPEN = /\b(?:pin|zip|post(?:al)?|area|country|city|dial(?:ling)?|std|discount|promo|coupon|voucher|offer|referral|gift|dress|error|source|qr|bar|morse|colou?r|hsn|sac|ifsc|swift|branch|product|item|course|subject|exam|paper|hotel|flight|airport|booking)$/i;
const JOIN = '(?:\\s*[=:]\\s*|\\s+(?:is|are|was|hai|est|es|é|è|ist|to|है)(?:\\s+(?:now|ab|also))?(?:\\s*[:=]\\s*|\\s+)|\\s*[-–]\\s*)', FOR = '(?:\\s+(?:for|of|to|on|ka|ki|ke|de|del|da|do|du|für)\\s+(?:(?:the|my|our|la|le|il|o|a|die|der|das|den|dem|el|los|las|les|os|as|un|une|una|uma|het|de|min|mein\\p{L}*|mi|meu|minha|mon|ma)\\s+)?[\\p{L}\\p{N}\'’-]+(?:\\s+(?:card|account|app|door|bank|wifi|locker))?)?';
/** A stand-in is what the mask put there. It holds nothing. */
const STANDS = new RegExp(`^(?:${STAND_INS.join('|')})\\d{1,2}$`), MONEY = /^(?:₹|\$|€|£|rs\.?)|^[\d.,]+(?:k|rs)$/i;
/** What stands round a word is taken off, from each end once. A pattern for the end would start again at every place of a long row of dots. */
const OPENS = new Set('"\'“”‘’('), CLOSES = new Set('"\'“”‘’).,!?;:');
const trim = (s: string) => { let a = 0, b = s.length; while (a < b && OPENS.has(s[a])) a++; while (b > a && CLOSES.has(s[b - 1])) b--; return s.slice(a, b); }, ordinary = (s: string) => { const t = trim(s); return !t || ordinaryWords().has(t.toLowerCase().replace(/['’]s$/, '')) || STANDS.test(t) || MONEY.test(t) || /^•+$/.test(t); };

/** Models and names that look like something typed into a password field. */
const NOT_TYPED = new Even(/^(?:iphone|ipad|galaxy|pixel|windows|redmi|oneplus|covid|playstation|xbox|macbook|web|office)[-\s]?\d+\p{L}*$|@.+\.|^https?:|^www\.|^[\d.,:/+-]+\p{L}{0,6}$|^\p{L}{0,3}\d{1,2}$/iu);
/** What a login or a password is said to be. */
const GIVEN = new Even(/(?<!\p{L})(?:contrase[ñn]a|senha|mot de passe|mdp|passwort|kennwort|parol\p{L}*|jelsz[oó]\p{L}*|log ?-?in|l[oö]sen|user ?(?:name|id)|pass(?:word|code|phrase)?|pw|wi-?fi pass\p{L}*|l[oö]senord\p{L}*|passord\p{L}*|adgangskode\p{L}*|wachtwoord|salasana\p{L}*|[sş]ifre\p{L}*|parola\p{L}*|has[lł]o|kata sandi\p{L}*|sandi|nenosiri|heslo|identifiant|парол\p{L}+|كلمة (?:السر|المرور)|पासवर्ड)(?: (?:for|to|of|on|at|in|de|del|da|do|dos|das|d[eu]s?|la|le|the|my|our|für|fürs|zum|vom|för|till|til|från|på|van|voor|na|od|do|di|della|per|pour|para|ke|ka|ki|ya|wa|от|к|для)(?: [^\s:=,.!?]+){0,5}?)?\s*(?::|=|(?<!\p{L})(?:is|are|hai|är|er|is|on|jest|to|adalah|ni|est|ist|lautet|hei(?:ß|ss)t|heter|è|é|es|это|हैं?|هي|هو)(?!\p{L})|[-–—])\s*([^\s]+)/giu);
/** "The wifi is purplekettle", "get on the internet with purple kettle seven". */
const NET = new Even(/(?<!\p{L})(?:wi-?fi\p{L}{0,3}|internet\p{L}{0,2}|wlan|router|hotspot)(?:(?: [^\s:=,.!?]+){1,4}(?=\s*[:=]))?\s*(?::|=|(?<!\p{L})(?:is|with|hai|är|med|er|ist|mit|est|avec|es|con|é|com|è|met|to|jest|z|ile)(?!\p{L}))\s*([^\s]+)/giu);

/** A password, by its name, in the languages we read. */
const SECRET_WORD = new Even(/(?<!\p{L})(?:log ?-?ins?|inlogg\p{L}*|logge? (?:man |jag |ik )?in|unlock\p{L}*|d[eé]verrouill\p{L}*|entsperr\p{L}*|desbloque\p{L}*|sblocc\p{L}*|ontgrendel\p{L}*|odblok\p{L}*|pass ?w[oa]?r?ds?|pass ?code|pass ?phrase|pwd|contrase[ñn]as?|senhas?|mots? de passe|mdp|passwort\p{L}{0,3}|kennwort\p{L}{0,3}|l[oö]sen(?:ord\p{L}{0,3})?|passord\p{L}{0,3}|adgangskode\p{L}{0,3}|wachtwoord\p{L}{0,3}|salasana\p{L}{0,3}|[sş]ifre\p{L}{0,6}|parol\p{L}{0,6}|has[lł][oaeu]m?|(?:kata )?sandi\p{L}{0,3}|nenosiri|neno la siri|hesl[oa]|jelsz\p{L}{1,4}|пароль?\p{L}{0,3}|κωδικ\p{L}+|كلمة (?:السر|المرور|سر|مرور)|باسورد|पासवर्ड|পাসওয়ার্ড|পাসওয়ার্ড|పాస్‌?వర్డ్|ಪಾಸ್‌?ವರ್ಡ್|கடவுச்சொல்)(?![\p{L}\p{M}])/iu);
/** How it is to be written: "all one word", "sin tilde", "tudo minúsculo". Nobody says that of a word that is no secret. */
const SPELLED_OUT = new Even(/(?<!\p{L})(?:(?:all |as )?one word|no (?:spaces?|caps|capitals)|all (?:lower|small|caps|capital)\p{L}*|(?:lower|upper) ?case|small letters|with a capital|capital \p{L}(?!\p{L})|sin (?:tilde|espacios?|acentos?)|todo junto|min[uú]scul\p{L}*|may[uú]scul\p{L}*|mai[uú]scul\p{L}*|sans (?:espaces?|accents?)|tout attach\p{L}*|majuscules?|zusammen ?geschrieben|(?:klein|gro(?:ß|ss)) ?geschrieben|(?:alles )?in kleinbuchstaben|ohne leerzeichen|aan elkaar|kleine letters|hoofdletters?|tutto attaccato|minuscol\p{L}*|maiuscol\p{L}*|tudo junto|(?:k[uü][cç][uü]k|b[uü]y[uü]k) harf\p{L}*|biti[sş]ik|(?:ma[lł]|wielk)\p{L}* liter\p{L}*|sm[aå] bokst[aä]ver|ihopskrivet|stor bokstav|(?:chhot[ei]|sab chhot[ei]) akshar|huruf kecil|маленьк\p{L}* букв\p{L}*|слитно|с большой буквы)(?!\p{L})/iu);
/** The words in a sentence about a password that the phone does not know. Any of them may be the password, so none of them leaves: "Hasło do poczty zmieniłam na zielonyparasol". Short ones only stop beside "is". */
export function strange(text: string): { at: number; to: number }[] {
  if (!SECRET_WORD.test(text) && !SPELLED_OUT.test(text)) return [];
  const own = [...text.matchAll(new RegExp(`${SECRET_WORD.source}|${SPELLED_OUT.source}`, 'giu'))].map((m) => [m.index, m.index + m[0].length]);
  return [...text.matchAll(/(?<![\p{L}\p{M}\p{N}\uE000\uE001])\p{L}[\p{L}\p{M}'’-]{5,}(?![\p{L}\p{M}\p{N}])/gu)].map((m) => ({ at: m.index, to: m.index + m[0].length, w: m[0].toLowerCase() }))
    .filter((x) => !own.some(([a, b]) => x.at < b && x.to > a) && !x.w.split(/[-'’]/).every((w) => w.length < 3 || ordinaryWords().has(w) || everydayWords().has(w) || everyday(w) || known(w)) && !ordinaryWords().has(x.w) && !STANDS.test(x.w.toUpperCase()));
}

/** What is sealed in a sentence. A number that was said piece by piece ("A B C, D for Delhi, E, double one ...") is looked at once more in one piece, by the same shapes, and found where it was said. */
/** `ours`: a line of a request that we wrote. Twelve things in a row are a list there. */
export function sealed(text: string, ours = false): SealedHit[] {
  if (!hasLines(text)) return sealedIn(text, plainForm(text), ours);
  // Once with the signs of a list passed over, and once with every figure where it stands: "4 9 0", and "2." on the next line. There only a row of figures counts.
  const each = [...new Set(linesOf(text))].slice(0, 100), byLine = each.flatMap((l) => sealedIn(l, plainForm(l), ours)).filter((h) => h.doubt && ['code', 'password', 'lock'].includes(h.kind));
  // "Login", and under it a name and a word: how people write down a way in. The line under the name is asked about, and one that stands there alone too.
  const rows = linesOf(text).map(withoutSign), way = rows.length > 6 ? -1 : rows.findIndex((l) => LOGIN.test(l)), under = way < 0 ? [] : rows.slice(way + 1, way + 3).map((l) => l.trim()).filter((l) => l && l.split(/\s+/).length < 5 && wordsIn(l).some((w) => !around().has(w))).slice(-1); byLine.push(...under.map((t) => ({ kind: 'password' as const, text: t, doubt: true as const })));
  const all = joined(text, [...byLine, ...sealedIn(text, plainForm(text, false, true), ours), ...sealedIn(text, plainForm(text), ours).filter((h) => !['code', 'password', 'lock'].includes(h.kind) || readDigits(plainForm(h.text).text) > 2)]); if (!all.some((h) => !h.doubt)) return all;
  // In a list, "change the wifi password" stands above "buy milk". What only the next line made a secret is a guess, unless it looks like one by itself or was told to be one.
  const lines = [...new Set(linesOf(text).map(withoutSign))].slice(0, 100), alone = lines.flatMap((l) => sealedIn(l, plainForm(l), ours).filter((h) => !h.doubt).map((h) => plainForm(h.text).text)), whole = plainForm(text).text;
  // A line that is a number and little else: "4471", "it is four four". "Pay 1200 for school" says what its number is.
  const said = [...new Set(linesOf(text))].map((l) => plainForm(l).text).filter((l) => { const names = secretWords(l); return readDigits(l) > 0 && [...l.matchAll(/[\p{L}\p{M}]+/gu)].every((m) => ASIDE.has(m[0].toLowerCase()) || digitWord(m[0].toLowerCase()) || names.some((n) => m.index < n.to && m.index + m[0].length > n.at)); }).map((l) => (ascii(l).match(/\d+|[\p{L}\p{M}]+/gu) ?? []).filter((w) => /\d/.test(w) || digitWord(w.toLowerCase())));
  const there = ascii(all.map((h) => plainForm(h.text).text).join(' ')), counted = said.flat().filter((w) => there.includes(w)).reduce((n, w) => n + readDigits(w), 0);
  return all.map((h) => { const t = h.as ?? h.text, seen = plainForm(h.text).text; return h.doubt || !['code', 'password', 'lock'].includes(h.kind) || alone.some((a) => seen.includes(a)) || counted > 3 || t.split(' ').some((w) => looksTyped(trim(w))) || TELLS.test(whole.slice(0, Math.max(0, whole.indexOf(seen)))) ? h : { ...h, doubt: true as const }; });
}
const LEADS = new RegExp(`^${WORD}`, 'iu');
/** "The password for the school portal": what it belongs to, and no more than a guess (unread.ts). */
const BELONGS = /\s(?:for|of|to|on|para|de|do|da|del|pour|du|für|von|per|di|voor|van|till|für|ka|ki|ke)\s/iu;
const LOGIN = /^\s*(?:(?:my |the |for the )?(?:[\p{L}\p{N}]+ )?(?:log ?-?in|user ?name|user ?id|credentials|zugangsdaten|usuario|usu[aá]rio|identifiants?|utente|accesso))\s*[:.\-–]?\s*$/iu;
/** What may stand beside a number and leave it the only thing on its line. */
const ASIDE = list('it its is the my our this that a and then new old card atm bank number no hai mera meri es mi la el le la mon ma die der meine il mio minha o a');
/** What two looks found in one text: where they lie over each other they are one, and certain if one of them is. */
function joined(text: string, hits: SealedHit[]): SealedHit[] {
  const at = hits.flatMap((h) => { const all: { from: number; to: number; h: SealedHit }[] = []; for (let i = text.indexOf(h.text); i >= 0; i = text.indexOf(h.text, i + h.text.length)) all.push({ from: i, to: i + h.text.length, h }); return all; }).sort((a, b) => a.from - b.from || b.to - a.to), out: typeof at = [];
  for (const x of at) {
    const last = out[out.length - 1]; if (!last || x.from >= last.to) { out.push({ ...x }); continue; }
    const to = Math.max(last.to, x.to), t = text.slice(last.from, to), best = last.h.doubt && !x.h.doubt ? x.h : last.h, whole = best.text === t ? best : { kind: best.kind, text: t, as: plainForm(t).text }; const { doubt: _, ...sure } = whole; out[out.length - 1] = { from: last.from, to, h: last.h.doubt && x.h.doubt ? { ...whole, doubt: true } : sure };
  }
  return [...new Map(out.map((x) => [x.h.text, x.h])).values()];
}
/** "Is", ":" or "=" right before it. */
const TELLS = /(?:[:=]|(?<!\p{L})(?:is|are|was|hai|es|é|è|est|ist|lautet|to|jest|är|er|on|adalah|ni|है|हैं|আছে|ہے))\s*$/iu;
/** How many digits can be read in it, in figures or in words. */
const readDigits = (s: string): number => (ascii(s).match(/\d/g)?.length ?? 0) + (s.match(/[\p{L}\p{M}]+/gu) ?? []).reduce((n, w) => n + (digitWord(w.toLowerCase()) ? (tens(w.toLowerCase()) ? 2 : 1) : 0), 0);
function sealedIn(text: string, plain: Plain, ours: boolean): SealedHit[] {
  const hit = found(plain.text, ours); if (plain.text === text) return hit;
  // What was found in the plain form is given back as it was typed, at every place where it stands.
  return hit.flatMap((h) => { const all = new Set<string>(); for (let i = plain.text.indexOf(h.text); i >= 0; i = plain.text.indexOf(h.text, i + h.text.length)) all.add(plain.typed(i, i + h.text.length)); return [...all].map((t) => ({ ...h, text: t, ...(h.as || t !== h.text ? { as: h.as ?? h.text } : {}) })); });
}
function found(typed: string, ours: boolean): SealedHit[] {
  const hit = shapes(typed);
  for (const x of besideTheWord(typed)) if (!hit.some((h) => h.text.includes(x) || x.includes(h.text))) hit.push({ kind: 'password', text: x });
  // A page of single letters is no number, and nobody waits for it to be read in every way there is.
  for (const r of pieces(own(typed)).filter((x) => x.to - x.from < 400).slice(0, 40)) {
    const said = typed.slice(r.from, r.to).trim(); if (hit.some((h) => h.text.includes(said))) continue;
    // Five letters, four figures and a letter, said one by one: nobody spells anything else like that.
    const pan = r.single > 5 && !r.block ? r.as.find((s) => /^[a-z]{5}\d{4}[a-z]$/.test(s)) : undefined;
    if (pan && !hit.some((h) => h.kind === 'pan')) { for (let i = hit.length - 1; i >= 0; i--) if (said.includes(hit[i].text)) hit.splice(i, 1); hit.push({ kind: 'pan', text: said, as: pan.toUpperCase() }); continue; }
    for (const as of r.as) {
      const one = as.toUpperCase(), before = typed.slice(Math.max(0, r.from - 60), r.from), found = shapes(`${before}${/[\p{L}\p{N}]$/u.test(before) ? ' ' : ''}${one}${typed.slice(r.to, r.to + 60)}`).filter((h) => one.includes(h.text) || h.text.includes(one)).sort((a, b) => +SHAPED.has(b.kind) - +SHAPED.has(a.kind))[0]; if (!found || (found.kind === 'card' && NO_CARD.test(ascii(said)))) continue;
      // A shape of its own is believed. A code or a password has none, so there its letters have to have been said one by one, and not have been words of the sentence.
      if (!SHAPED.has(found.kind) ? r.block || r.single < 2 || r.spelt < 3 : r.block && r.spelt < 3 && r.single < 1) continue;
      // The whole row goes, and whatever smaller piece of it was found before.
      for (let i = hit.length - 1; i >= 0; i--) if (said.includes(hit[i].text)) hit.splice(i, 1); hit.push({ kind: found.kind, text: said, as: found.text, ...(found.doubt ? { doubt: true as const } : {}) }); break;
    }
  }
  // What stands beside the word for a secret and cannot be read is the secret. The longer row takes the place of the piece that was read.
  for (const u of unread(own(typed))) {
    // Two rows that lie over each other are one.
    let { at, to } = u, sure = !!u.sure; for (const h of hit) { const i = typed.indexOf(h.text, Math.max(0, at - h.text.length)); if (i >= 0 && i < to && i + h.text.length > at) { sure ||= !h.doubt; at = Math.min(at, i); to = Math.max(to, i + h.text.length); } }
    const x = typed.slice(at, to); if (hit.some((h) => h.text.includes(x))) continue; for (let i = hit.length - 1; i >= 0; i--) if (x.includes(hit[i].text)) hit.splice(i, 1); hit.push({ kind: 'code', text: x, ...(sure ? {} : { doubt: true as const }) });
  }
  // The words of a wallet, a memorable word, the answer to a secret question: whole, and with whatever was found in them.
  for (const u of byName(own(typed), ours)) {
    let { at, to } = u, sure = false; for (const h of hit) { const i = typed.indexOf(h.text, Math.max(0, at - h.text.length)); if (i >= 0 && i < to && i + h.text.length > at) { sure ||= !h.doubt; at = Math.min(at, i); to = Math.max(to, i + h.text.length); } }
    const x = typed.slice(at, to); if (hit.some((h) => h.text.includes(x))) continue; for (let i = hit.length - 1; i >= 0; i--) if (x.includes(hit[i].text)) hit.splice(i, 1); hit.push({ kind: 'password', text: x, ...(sure ? {} : { doubt: true as const }) });
  }
  // "ATM PIN 12:45": one PIN in seven looks like an hour, and dictation writes it as one. Straight beside the name it is asked about. "At 12:45", "12:45 pm" and "12:45 baje" are hours.
  for (const x of hoursBeside(typed)) if (!hit.some((h) => h.text.includes(x))) hit.push({ kind: 'code', text: x, doubt: true });
  // A thing with a lock keeps its place under Sealed, whoever found the number.
  if (hit.some((h) => h.kind === 'lock' || h.kind === 'code') && hit.every((h) => h.kind === 'lock' || h.kind === 'code') && opensALock(typed)) return hit.map((h) => ({ ...h, kind: 'lock' as const }));
  return hit;
}
const LOOKS_LIKE_HOUR = '(?:[01]?\\d|2[0-3])[:：∶][0-5]\\d(?!\\d|[:：∶]\\d)', NO_HOUR_WORD = '(?!\\s*(?:am|pm|a\\.m|p\\.m|baje|bje|बजे|uhr|h|hrs|hours?|o.?clock|noon)(?![\\p{L}]))';
/** What may stand between a PIN and its number: "of the card", "for my HDFC card", "hai". */
const BETWEEN = "(?:\\s|[,=:–-]|(?<![\\p{L}\\p{M}])(?:is|es|est|ist|hai|है|to|for|of|on|the|my|our|de|del|do|da|la|le|el|mi|meu|minha|ma|mon|der|die|das|mein\\p{L}*|für|von|di|il|ka|ki|ke|mera|meri|का|की|के|new|old|naya|hdfc|icici|sbi|axis|kotak|bank)(?![\\p{L}\\p{M}]))*";
function hoursBeside(typed: string): string[] {
  const names = secretWords(typed); if (!names.length || typed.search(new RegExp(LOOKS_LIKE_HOUR, 'u')) < 0) return [];
  const things = [...names, ...holderWords(typed), ...lockWords(typed)], bare = typed.split(''); for (const n of things) for (let i = n.at; i < n.to; i++) bare[i] = ' '; const out: string[] = [], shown = bare.join('');
  for (const n of names) { const after = new RegExp(`^${BETWEEN}(${LOOKS_LIKE_HOUR})${NO_HOUR_WORD}`, 'iu').exec(shown.slice(n.to, n.to + 60)), before = new RegExp(`(?<!(?<![\\p{L}])(?:at|by|till|until|from|um|às|à|alle|las|kl|om|baje)\\s*)(?<!\\d)(${LOOKS_LIKE_HOUR})${BETWEEN}$`, 'iu').exec(shown.slice(Math.max(0, n.at - 60), n.at)); for (const m of [after, before]) if (m) out.push(m[1]); }
  return out;
}
/** Small words between a password and the word for it: "is", "my", "the new one". */
const LINKS = list(`is are was be now the my our his her its this that new old for of to = : - hai hain tha ka ki ke mera meri hamara naya nayi है हैं का की के मेरा मेरी नया ہے ہیں کا کی کے میرا میری نیا است هو هي هذا ist lautet mein meine das die der neue neues es son mi nuestra la el las los nueva é são minha nossa a o nova est sont mon ma notre le nouveau nouvelle è sono mia nostra il nuova är mitt min vårt det er mit jest moje moj to nowe on oma uusi on minu je moje mé můj nové yra mano ir mana este mea noua είναι ο η το μου это мой пароль є мій е моята benim bu yeni adalah saya ini baru ni yangu unnudaya en ennoda ஆகும் என் நா నా ఇది ನನ್ನ എന്റെ আমার হল হলো મારો છે ਮੇਰਾ ਹੈ माझा आहे`), LATIN = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]+$/u;
/** Names of services, which are said beside a password and are none. */
const SERVICES = list('gmail google email e-mail mail wifi wi-fi netflix amazon hotstar prime spotify facebook instagram whatsapp paytm phonepe gpay hdfc icici sbi axis kotak irctc apple icloud microsoft outlook yahoo linkedin twitter telegram youtube zoom upi atm app login id user username bank net netbanking laptop router internet pin otp password passcode code account card phone mobile office school portal vpn aadhaar pan epfo sim iphone android windows disney zomato swiggy uber');
/** "پاس ورڈ Akhrot ہے", "marmaladeoctopus is my wifi password": what stands beside the word, on either side, and is no word of an ordinary sentence. */
function besideTheWord(typed: string): string[] {
  const out: string[] = [], named = secretWords(typed); if (!named.length) return out;
  const words = [...typed.matchAll(/[^\s"“”]+/gu)].map((m) => ({ at: m.index, to: m.index + m[0].length, w: trim(m[0]).replace(/[।؟،؛]+$/u, '') }));
  for (const n of named) {
    const far = !LATIN.test(typed.slice(n.at, n.to)), real = SECRET_WORD.test(typed.slice(n.at, n.to)) || far; let linked = false;
    for (const step of [1, -1]) {
      let i = firstFrom(words, step > 0 ? n.to : n.at), skipped = 0; linked = false; if (step < 0) { i--; while (i >= 0 && words[i].to > n.at) i--; }
      while (words[i] && skipped < 4 && (LINKS.has(words[i].w.toLowerCase()) || (step < 0 && SERVICES.has(words[i].w.toLowerCase().replace(/['’]s$/, ''))) || !words[i].w)) { linked ||= /^(?:is|are|was|hai|=|:|है|ہے|ist|lautet|es|é|est|è|är|er|jest|to|on|je|yra|ir|este|είναι|это|є|е|adalah|ni|છે|ਹੈ|आहे)$/iu.test(words[i].w); i += step; skipped++; }
      const x = words[i]; if (!x || /[.!?;।](?:\s|$)/u.test(typed.slice(Math.min(n.to, x.to), Math.max(n.at, x.at)))) continue; const low = x.w.toLowerCase(), plain = ordinaryWords().has(low) || everydayWords().has(low) || SERVICES.has(low.replace(/['’]s$/, '')) || everyday(low) || known(low) || STANDS.test(x.w) || MONEY.test(x.w);
      if (plain || x.w.length < 4) continue;
      // It looks typed. Or it is in Latin letters where the sentence is not. Or it is a long word nobody knows, said to be the password.
      if ((looksTyped(x.w) && !NOT_TYPED.test(x.w)) || (far && LATIN.test(x.w) && /\p{L}/u.test(x.w) && !NOT_TYPED.test(x.w)) || (real && !far && linked && step < 0 && x.w.length > 5 && /^\p{L}+$/u.test(x.w))) out.push(x.w);
    }
  }
  return out;
}
const SHAPED = new Set<SealedKind>(['pan', 'card', 'aadhaar', 'passport', 'voter', 'gst', 'tax']);
const WITHIN = list('my the a an of in our your on');
/** A password of several words goes on until a small word, or until the breath ends: "purple kettle seven, for the guests". */
function onTo(typed: string, to: number): number {
  const end = to - (/[.,!?;:]+$/.exec(typed.slice(Math.max(0, to - 8), to))?.[0].length ?? 0); if (end < to) return end; let at = to;
  // "Blarg my zeep": one small word inside it, and an unknown one right behind.
  const after = (i: number): boolean => { const n = /^ +([^\s]+)/.exec(typed.slice(to + i)), x = n && trim(n[1]).toLowerCase(); return !!x && !around().has(x) && !everydayWords().has(x); };
  for (const m of typed.slice(to, to + 120).matchAll(/ +([^\s]+)/gy)) { const w = trim(m[1]).toLowerCase(); if (!w || ((around().has(w) || everydayWords().has(w)) && !(WITHIN.has(w) && after(m.index + m[0].length)))) break; at = to + m.index + m[0].replace(/[.,!?;:]+$/, '').length; if (/[.,!?;:]$/.test(m[1]) || at - to > 60) break; }
  return at;
}
/** Letters of Cyrillic and Greek that nobody can tell from Latin ones. */
const TWINS = new Map([...'АВЕКМНОРСТУХІЈЅԚԜҮһΑΒΕΖΗΙΚΜΝΟΡΤΥΧ'].map((c, i) => [c, 'ABEKMHOPCTYXIJSQWYHABEZHIKMNOPTYX'[i]] as const));
/** Such letters in what has the shape of a PAN or a GST number, or was said one by one, as the Latin ones they look like. Every other word stays, and so does every place. */
const NUMBERED = /(?<![\p{L}\p{N}])(?:\d{2}[ .-]?)?\p{L}{5}[ .-]?\d{4}[ .-]?\p{L}(?:[ .-]?[\p{L}\d][ .-]?\p{L}[ .-]?[\p{L}\d])?(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])[\p{L}\d](?:[ .,:;\-–—_/|·•*~]{1,3}[\p{L}\d](?![\p{L}\p{N}])){9,}/gu;
const latinTwins = (s: string): string => (/[\u0370-\u052f]/.test(s) ? s.replace(NUMBERED, (m) => m.replace(/[\u0370-\u052f]/g, (c) => { const up = c.toUpperCase(), t = TWINS.get(up); return t ? (c === up ? t : t.toLowerCase()) : c; })) : s);
const TURN = ['0123456789', '1234067895', '2340178956', '3401289567', '4012395678', '5987604321', '6598710432', '7659821043', '8765932104', '9876543210'], MOVE = ['0123456789', '1576283094', '5803796142', '8916043527', '9453126870', '4286573901', '2793806415', '7046913258'];
/** Aadhaar's own check digit. */
export const verhoeff = (s: string): boolean => [...s].reverse().reduce((c, d, i) => +TURN[c][+MOVE[i % 8][+d]], 0) === 0;
/** Twelve figures typed in one go, or a mobile number with 91 in front, and beside it a small word that is a figure in some language: "91 98450 12345 pe", "to a/c 493212240639". No card is said like that. */
const NO_CARD = /^(?:[\p{L}/]+ ){0,2}(?:91[ -]?[6-9]\d{4} ?\d{5}|\d{12})(?: [\p{L}/]+)?$/u;
/** Without the word, a right check digit is a doubt: one in ten of all numbers has one. */
const AADHAAR = /(?<!\p{L})(?:a+dh?aa?r|uidai|आधार|ఆధార్|ஆதார்|ಆಧಾರ್|ആധാർ|আধার|આધાર|ਆਧਾਰ)(?!\p{L})/iu;
/** What else has twelve digits and says so: the number of an account, a payment, an order, a parcel. A mobile number with 91 in front has them too, and says so by itself. */
const NUMBER_OF = /(?<!\p{L})(?:upi|utr|rrn|imps|neft|ref(?:erence)?|txn|transaction|order|awb|tracking|invoice|bill|ticket|booking|consumer|policy|folio|acc(?:oun)?t|a\/c|khata|consignment|parcel|docket|shipment|meter|pnr|loan|customer|member(?:ship)?|registration|application|complaint|ticket)(?: ?(?:no|number|id|ref|transaction))?\.?(?: (?:is|hai))?[ :#/-]*$/iu;
function shapes(typed: string): SealedHit[] {
  const text = latinTwins(ascii(typed)), hit: SealedHit[] = [], put = (kind: SealedKind, at: number, to: number, doubt = false) => { const t = typed.slice(at, to).trim(); if (t && !hit.some((h) => h.text === t || h.text.includes(t))) hit.push({ kind, text: t, ...(doubt ? { doubt: true as const } : {}) }); };
  const add = (kind: SealedKind, m: RegExpMatchArray, part = m[0], doubt = false) => { const at = m.index! + m[0].lastIndexOf(part); put(kind, at, at + part.length, doubt); };

  // Digits and letters one by one, and digits in words. Each run is read as if it had been written in one piece.
  const runs = [...[...text.matchAll(/(?<![\p{L}\p{N}])[A-Z0-9](?:[ .,:;\-–—_/|·•*~]{1,3}[A-Z0-9](?![\p{L}\p{N}])){3,}/giu)].map((m) => ({ at: m.index, to: m.index + m[0].length, plain: m[0].replace(/[^A-Z0-9]/gi, '') })), ...spelled(typed).map((r) => ({ at: r.at, to: r.to, plain: r.digits }))];
  for (const r of runs) {
    const before = text.slice(Math.max(0, r.at - 40), r.at), after = text.slice(r.to, r.to + 20), n = r.plain;
    if (/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/i.test(n)) put('gst', r.at, r.to);
    else if (/^[A-Z]{3}[ABCFGHJLPT][A-Z]\d{4}[A-Z]$/i.test(n)) put('pan', r.at, r.to);
    else if (/^\d{13,19}$/.test(n) && luhn(n)) put('card', r.at, r.to);
    else if (/^\d{12}$/.test(n) && /\ba+dh?aa?r\b/i.test(before)) put('aadhaar', r.at, r.to);
    else if (/^[A-Z]{0,2}\d{6,8}$/i.test(n) && /\bpassport\b/i.test(before)) put('passport', r.at, r.to);
    else if (/^[A-Z]{3}\d{7}$/i.test(n) && /\b(?:voter|epic)\b/i.test(before)) put('voter', r.at, r.to);
    else if (/^\d{3,8}$/.test(n) && (new RegExp(`(?:\\b${PINS}\\b(?! ?codes?\\b)|\\b${WORD}|\\b${LOCKED} code\\b|\\bcode (?:is|hai)\\b)[^\\d.!?\\n]*$`, 'iu').test(before) || new RegExp(`^\\s+(?:is|hai)?\\s*(?:the|my|mera|your)?\\s*${PINS}\\b(?! ?code)`, 'i').test(after))) put('code', r.at, r.to);
  }

  for (const m of text.matchAll(/(?<![A-Z\d])\d{2}[ -]?[A-Z]{5}[ -]?\d{4}[ -]?[A-Z][ -]?[A-Z\d][ -]?Z[ -]?[A-Z\d](?![A-Z\d])/gi)) add('gst', m);
  for (const m of text.matchAll(/\b[A-Z]{3}[ABCFGHJLPT][A-Z][ .-]?\d{4}[ .-]?[A-Z]\b/gi)) add('pan', m);
  // Beside the word itself the fourth letter need not be one that the tax office gives out: it is what they take for their PAN.
  for (const m of text.matchAll(/(?<![\p{L}\p{N}])(?:pan|पैन|పాన్|பான்|ಪ್ಯಾನ್|പാൻ|প্যান|પાન|ਪੈਨ)(?![\p{L}\p{M}])[^\n]{0,30}?(?<![A-Z\d])([A-Z]{5}[ .-]?\d{4}[ .-]?[A-Z])(?![A-Z\d])/giu)) add('pan', m, m[1]);
  for (const m of text.matchAll(new RegExp(`(?<!\\d)\\d(?:[\\s.\\-–—_|·•*~]{0,3}\\d){12,18}(?!\\d)`, 'g'))) if (luhn(m[0].replace(/\D/g, ''))) add('card', m);
  for (const m of text.matchAll(/(?<!\d)\d{4}([\s.–—_|·•*~-]{1,3})\d{4}\1\d{4}(?![\s.–—_|·•*~-]?\d)/g)) add('aadhaar', m);
  for (const m of text.matchAll(/\ba+dh?aa?r\D{0,20}(\d{12})\b/gi)) add('aadhaar', m, m[1]);
  for (const m of text.matchAll(/(?<![\p{L}\d+.,])[2-9]\d{11}(?![\p{L}\d]|[.,]\d)/gu)) if (verhoeff(m[0]) && (AADHAAR.test(text) || !/^91[6-9]/.test(m[0]) && !NUMBER_OF.test(text.slice(Math.max(0, m.index - 24), m.index)))) add('aadhaar', m, m[0], !AADHAAR.test(text));
  for (const m of text.matchAll(/(?<!\d)(?:\d{3}-\d{2}-\d{4}|\d{3}\.\d{3}\.\d{3}-\d{2})(?!\d)/g)) add('tax', m);                         // US social security, Brazil's CPF
  // A letter and seven digits, or eight or nine digits beside the word. "Passport renewal on 14" has too few.
  for (const m of text.matchAll(/\bpass(?:port|aporte|aporto|eport|eport)\b[^\d.!?\n]{0,25}?(?<![\p{L}\d])([A-Z]{0,2}[ -]?\d(?:[ -]?\d){5,8})(?![\d,]|[ -]?\d)/giu)) add('passport', m, m[1]);
  for (const m of text.matchAll(/(?<![\p{L}\p{N}#/-])[A-Z][ -]?\d{7}(?![\p{L}\p{N}])/gu)) if (/\bpassport\b/i.test(text)) add('passport', m);
  for (const m of text.matchAll(/\b(?:voter|epic)\b[^\d.!?\n]{0,25}?(?<![\p{L}\d])([A-Z]{3}[ -]?\d{7})(?!\d)/giu)) add('voter', m, m[1]);
  // "The OTP is 482913", "CVV 123", "774120 is the otp". Not "pin code 560001", and not a price beside the word.
  for (const m of text.matchAll(new RegExp(`\\b(?:${PINS}|passcode)\\b(?!\\s*code)[^\\d.!?\\n]{0,40}?(?<!(?:₹|\\brs\\.?|\\binr|\\$|€|£) ?)\\b(\\d{3,8})\\b(?![.,]\\d| ?(?:rs|rupees|rupaye|inr|euros?|pounds|dollars|bucks|quid)\\b)`, 'gi'))) add('code', m, m[1]);
  for (const m of text.matchAll(new RegExp(`(?<![\\d.,₹])\\b(\\d{4,8})\\s+(?:is|hai)?\\s*(?:the|my|mera|your)?\\s*${PINS}\\b(?!\\s*code)`, 'gi'))) add('code', m, m[1]);
  for (const m of text.matchAll(new RegExp(`\\b${LOCKED} (?:code|combination|number)\\b(?: is| hai|:|=)?\\s*(\\d{3,8})\\b(?![.,]\\d)`, 'gi'))) add('code', m, m[1]);
  // Whatever stands after the word, also when it is a plain word: "password hunter", "my gmail password is Sunshine", "the code is blue42".
  for (const m of typed.matchAll(new RegExp(`(?<!\\p{L})${WORD}(?!\\p{L})${FOR}(${JOIN})?\\s*(["“'][^"”'\\n]{3,40}["”']|[^\\s]+)`, 'giu'))) if (!ordinary(m[2]) && (m[1] || (trim(m[2]).length > 3 && (looksTyped(trim(m[2])) || !BELONGS.test(m[0].slice(0, m[0].length - m[2].length).replace(LEADS, '')))))) put('password', m.index + m[0].length - m[2].length, m.index + m[0].replace(/[.,!?;:]+$/, '').length);
  for (const m of barren(typed).matchAll(new RegExp(`(?<!\\p{L})(?:${PINS}|(?<open>(?:\\p{L}+ )?)(?:code|código|codigo|codice|combination))(?!\\p{L}| code)${FOR}${JOIN}\\s*(["“'][^"”'\\n]{3,40}["”']|[^\\s]+)`, 'giu'))) if (!ordinary(m[2]) && !OPEN.test((m.groups?.open ?? '').trim())) put('code', m.index + m[0].length - m[2].length, m.index + m[0].replace(/[.,!?;:]+$/, '').length);
  // Letters with figures or marks in them, in a sentence about a password or a login. And "my login is breeandme", in any language we have the words for.
  if (NAMES.test(barren(text)) || /internet|wi-?fi/i.test(text)) {
    for (const m of typed.matchAll(/[^\s"“”]+/gu)) if (looksTyped(trim(m[0])) && !ordinary(m[0]) && !NOT_TYPED.test(trim(m[0]))) put('password', m.index + m[0].indexOf(trim(m[0])), m.index + m[0].indexOf(trim(m[0])) + trim(m[0]).length);
    for (const re of [GIVEN, NET]) for (const m of typed.matchAll(re)) if (!ordinary(m[1]) && !everydayWords().has(trim(m[1]).toLowerCase()) && trim(m[1]).length > 2) put('password', m.index + m[0].length - m[1].length, onTo(typed, m.index + m[0].length));
  }
  // The rule that needs no shape: a number that is not known to be ordinary, beside a code, a card, a login or a paper. Each line by itself.
  let at = 0; for (const line of text.split('\n')) { const near = beside(own(line)), kind = !near.length ? 'code' : /a+dh?aa?r|आधार/i.test(line) ? 'aadhaar' : /pass(?:port|aport)|पासपोर्ट/i.test(line) ? 'passport' : 'code'; for (const o of near) put(kind, at + o.at, at + o.to); for (const o of once(own(line))) put('code', at + o.at, at + o.to); at += line.length + 1; }
  // "My locker code is 4471": a thing with a lock, and nothing of a bank, a phone or a login beside it. That one has a place under Sealed.
  if (hit.length && hit.every((h) => h.kind === 'code') && opensALock(text)) return hit.sort((a, b) => typed.indexOf(a.text) - typed.indexOf(b.text)).map((h) => ({ ...h, kind: 'lock' }));
  return hit;
}
const wordsIn = (s: string): string[] => ascii(s).toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
/** What is a secret in it once the person has looked at `cleared`, touched "No, go on", and so said that this one sentence holds none. What is certain stays one, whatever was touched. So does every word that did not stand before their eyes. */
export function secret(text: string, cleared?: string, ours = false): SealedHit[] {
  const hit = sealed(text, ours); if (cleared === undefined || hit.some((h) => !h.doubt)) return hit;
  const seen = new Set(wordsIn(cleared)); return hit.filter((h) => !wordsIn(h.text).every((w) => seen.has(w) || STANDS.test(w.toUpperCase())));
}
/** A part of a sentence, and whether it is what may be the secret. */
export interface Mark { text: string; is?: true }
/** The sentence with the words in question marked, where nothing in it is certain. Nothing, where there is no secret or no doubt. */
export function inDoubt(text: string): Mark[] | undefined {
  const hit = sealed(text); if (!hit.length || hit.some((h) => !h.doubt)) return undefined;
  return marked((a, b) => text.slice(a, b), text.length, hit.flatMap((h) => { const all: [number, number][] = []; for (let i = text.indexOf(h.text); i >= 0; i = text.indexOf(h.text, i + h.text.length)) all.push([i, i + h.text.length]); return all; }));
}
function marked(piece: (from: number, to: number) => string, size: number, at: [number, number][]): Mark[] {
  const out: Mark[] = []; let from = 0; at.sort((a, b) => a[0] - b[0]);
  for (const [a, b] of at) { if (b <= from) continue; if (a > from) out.push({ text: piece(from, a) }); out.push({ text: piece(Math.max(a, from), b), is: true }); from = b; }
  if (from < size) out.push({ text: piece(from, size) }); return out;
}
/** The words that a waiting question is about, said again by themselves while it waits: "blarg zeep". They wait too. Small words of the short list are nobody's secret, and one of the others is enough. */
export function saidAgain(text: string, waiting: readonly Mark[][]): Mark[] | undefined {
  const asked = waiting.flat().filter((m) => m.is).map((m) => plainForm(m.text).text), words = new Set(asked.flatMap(wordsIn).filter((w) => !around().has(w))); if (!words.size) return undefined;
  const plain = plainForm(text), on = plain.text.toLowerCase(), found: [number, number][] = [...ascii(on).matchAll(/[\p{L}\p{M}\p{N}]+/gu)].filter((m) => words.has(m[0])).map((m) => [m.index, m.index + m[0].length]);
  // Without spaces between words there is no word to compare, so the whole of it is looked for.
  for (const w of words) if (UNSPACED.test(w)) for (let i = on.indexOf(w); i >= 0; i = on.indexOf(w, i + w.length)) found.push([i, i + w.length]);
  return found.length ? marked(plain.typed, plain.text.length, found) : undefined;
}
/** Does nothing of a secret stand in what is on record now? Looked at with the reader again, and not remembered from the writing. */
export const keptNone = (said: string, stored: readonly string[]): boolean => { const hit = sealed(said).map((h) => plainForm(h.as ?? h.text).text.toLowerCase()); return stored.every((s) => { const p = plainForm(s).text.toLowerCase(); return !sealed(s).length && !hit.some((h) => p.includes(h)); }); };
/** The sentence as it may be kept: the number is gone, the rest is hers. What is left is read once more, and where it still holds a secret nothing of it is kept. */
export function blank(text: string, cleared?: string): string {
  let out = text; for (let i = 0; i < 4; i++) { const hit = secret(out, cleared); if (!hit.length) return out; out = hit.sort((a, b) => b.text.length - a.text.length).reduce((t, h) => t.replaceAll(h.text, HOLE), out); }
  return HOLE;
}
const HOLE = '•••';
/** Twelve plain words in a row in one text of theirs, a note from last year perhaps: they stay here, and the rest may go. `cleared`: the sentence they have just looked at. */
export function withoutRows(text: string, cleared?: string): string {
  const seen = cleared === undefined ? undefined : new Set(wordsIn(cleared)); return byName(text).filter((r) => r.row && !(seen && wordsIn(text.slice(r.at, r.to)).every((w) => seen.has(w)))).reverse().reduce((t, r) => t.slice(0, r.at) + HOLE + t.slice(r.to), text);
}
/** Does it name a secret, or something that has one, while the words of an ordinary sentence are not here yet (beside.ts)? Then nobody can tell the one from the other. */
export const lacksList = (text: string, ours = false): boolean => !listHere() && (otherwiseNamed(text, ours) || secretWords(text).length > 0 || holderWords(text).length > 0 || [SECRET_WORD, SPELLED_OUT, GIVEN, NET].some((re) => text.search(re) >= 0));
