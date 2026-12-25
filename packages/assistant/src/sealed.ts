// Numbers and secrets that never leave the phone, not even masked, and are not kept in plain words either.
// A shape is looked for in the text as it was typed, and once more in runs that somebody spelled out: "4 8 2 1", "A B C P E", "nine eight four".
import { Even } from './even.ts';
import { plainForm } from './plain.ts';
import { latin } from '@vidura/core';
import { pieces } from './pieces.ts';
import { everyday } from './tongues.ts';
import { firstFrom, barren, beside, known, NAMES, once, opensALock, secretWords, typed as looksTyped } from './numbers.ts';

/** What the mask puts in the place of a word. */
export const STAND_INS = 'P N PLACE LINK EMAIL UPI IFSC VEHICLE PHONE REF ACCOUNT AMOUNT BIRTH ADDRESS NUMBER'.split(' ');
const OURS = new RegExp(`(?:${STAND_INS.join('|')})\\d{1,2}(?!\\d)·?|\\uE000\\d+\\uE001`, 'g');
/** The text with every stand-in blanked out, place for place: the digit in "P1" is ours. */
/** A date with its year in front and an hour of the clock behind it, "2027-12-25 at 17:30", is no number of a card (#130). Only this form: the hour has its colon, and neither more figures nor a line follow. */
const DATED = /(?<![\p{L}\p{N}-])20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]) (?:at |um |a las |às )?(?:[01]\d|2[0-3]):[0-5]\d(?![\p{N}:-])(?! ?\d)/gu;
export const own = (s: string): string => s.replace(OURS, (m) => '\uE002'.repeat(m.length)).replace(DATED, (m) => '\uE002'.repeat(m.length));

export type SealedKind = 'pan' | 'card' | 'aadhaar' | 'tax' | 'code' | 'lock' | 'password' | 'passport' | 'voter' | 'gst';
/** `text`: as it stands in the sentence. `as`: the number in one piece, when it was said piece by piece. */
export interface SealedHit { kind: SealedKind; text: string; as?: string }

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
const PLAIN = list(`kisi kisiko batana samjhani samjhao bataya rules rule ridiculous twelve characters बदलना बदल दो देना है भूल गया गई याद दिला रविवार को कल आज नया पुराना क्या कैसे मत बताना किसी überlegen ausdenken choose think pick pensar inventar inventer pensare bedenken hitta wymyślić sochna encore semana semaine woche settimana vecka hafta tydzień minggu arbeit trabajo travail lavoro trabalho jobb werk iş pracy banco banca banque escuela école schule scuola escola skolan school okul szkoły work team site system asap immediately everyone somewhere anywhere before after during until till since within through via across around between behind near inside outside fürs vom beim nach vor bei auf seit wegen avant après depuis sur chez antes después desde hasta sobre depois até sem prima dopo senza innan efter från på till före na voor op bij uit przed po bez dla önce sonra
  a an the my our your his her its their this that these those it i we you he she they and or but so if then than when while as of to for from in on at by with without about into over under not no never yes ok okay please pls again soon later now today tonight tomorrow yesterday everywhere anymore already still just only also too very more less all any some every each next last first one once twice what how where who whom whose which why hdfc icici sbi axis kotak aadhaar
  is are was were be been has have had do does did can could will would should shall may might must need needs needed want wants let lets
  change changed changes changing reset resets resetting update updated updates updating forget forgot forgotten lost find found remember remind reminder set save saved share shared send sent give given gave get got ask asked tell told said check checked write written wrote use used type typed enter entered put keep kept stop make made fix fixed renew renewed add remove delete try tried expire expired expires expiring hint manager managers protected protect policy length rules generator screen page box field list book app apps email mail link sheet file folder question questions problem problems issue issues recovery change-over working works work worked correct incorrect wrong right same different new old weak strong stronger strongest long longer short easy hard simple safe secret private hidden broken bent loose stuck sharp missing gone empty blank due ready done fine good bad late required mandatory necessary optional pending blocked locked invalid valid active inactive unknown public available confidential
  code codes number numbers cushion board badge badges hole up down back off out money point points drop drops monday tuesday wednesday thursday friday saturday sunday mon tue tues wed thu thur thurs fri sat sun january february march april june july august september october november december week month year morning evening night noon weekend minute minutes hour hours day days
  gmail google netflix amazon hotstar prime spotify facebook instagram whatsapp wifi wi-fi bank banking netbanking laptop phone computer office router website site account accounts upi atm card debit credit irctc email's login logins paytm
  mama papa mom mum dad amma appa
  hai hain tha thi ho hoga nahi nahin nhi mat kya kyu kyun kab kaise kaisa kaun kahan ka ki ke ko se mein me par pe bhi hi aur ya to toh ab abhi aaj kal parso phir wapas yaad bhool bhul bhoola badal badalna badlo badla badli bata batao batana batado bol bolo bolna bhej bhejo bhejna likh likho likhna rakh rakho rakhna daal dalo dalna galat sahi purana puri nayi naya wala wali sab koi kuch mil mila mili milega de do dena diya dedo lagana laga lagao lena chahiye
  el la los las un una es era de del y o que para por con en no se me mi tu su ya hoy mañana cambiar cambié nueva nuevo está mal olvidé perdí
  os as um uma é e ou não nao da do dos das para por com em meu minha seu sua hoje amanhã trocar mudar esqueci nova novo está errada errado
  le les des du est et ou que qui pour avec dans pas mon ma mes son sa à demain changer oublié nouveau faux
  der die das ein eine ist und oder nicht für mit von zu im am mein meine morgen heute ändern vergessen neu neues falsch
  il lo gli di della è e o non per con mio mia oggi domani cambiare dimenticato nuova nuovo sbagliata sbagliato`);
const WORD = `(?:pass ?words?|pass ?codes?|pwd|passwd|contrase[ñn]a|senha|mot de passe|mdp|passwort|kennwort|parola d'ordine|पासवर्ड)`, PINS = '(?:otp|cvv2?|cvc|m?pin|one[- ]time (?:code|password)|verification code|geheimzahl|पिन|ओटीपी|सीवीवी)';
/** "Locker code 4821". Before a word such as "area" or "discount" a code is no secret. */
const LOCKED = '(?:locker|door|gate|safe|vault|alarm|lock|entry|access|security|bike|building|garage|flat|lift|card|atm|phone|house|main door|almirah|tijori|suitcase|trunk)', OPEN = /\b(?:pin|zip|post(?:al)?|area|country|city|dial(?:ling)?|std|discount|promo|coupon|voucher|offer|referral|gift|dress|error|source|qr|bar|morse|colou?r|hsn|sac|ifsc|swift|branch|product|item|course|subject|exam|paper|hotel|flight|airport|booking)$/i;
const JOIN = '(?:\\s*[=:]\\s*|\\s+(?:is|are|was|hai|est|es|é|è|ist|to|है)(?:\\s+(?:now|ab|also))?(?:\\s*[:=]\\s*|\\s+)|\\s*[-–]\\s*)', FOR = '(?:\\s+(?:for|of|to|on|ka|ki|ke|de|del|da|do|du|für)\\s+(?:(?:the|my|our|la|le|il|o|a|die|der|das|den|dem|el|los|las|les|os|as|un|une|una|uma|het|de|min|mein\\p{L}*|mi|meu|minha|mon|ma)\\s+)?[\\p{L}\\p{N}\'’-]+(?:\\s+(?:card|account|app|door|bank|wifi|locker))?)?';
/** A stand-in is what the mask put there. It holds nothing. */
const STANDS = new RegExp(`^(?:${STAND_INS.join('|')})\\d{1,2}$`), MONEY = /^(?:₹|\$|€|£|rs\.?)|^[\d.,]+(?:k|rs)$/i;
/** What stands round a word is taken off, from each end once. A pattern for the end would start again at every place of a long row of dots. */
const OPENS = new Set('"\'“”‘’('), CLOSES = new Set('"\'“”‘’).,!?;:');
const trim = (s: string) => { let a = 0, b = s.length; while (a < b && OPENS.has(s[a])) a++; while (b > a && CLOSES.has(s[b - 1])) b--; return s.slice(a, b); }, ordinary = (s: string) => { const t = trim(s); return !t || PLAIN.has(t.toLowerCase().replace(/['’]s$/, '')) || STANDS.test(t) || MONEY.test(t) || /^•+$/.test(t); };

/** Models and names that look like something typed into a password field. */
const NOT_TYPED = new Even(/^(?:iphone|ipad|galaxy|pixel|windows|redmi|oneplus|covid|playstation|xbox|macbook|web|office)[-\s]?\d+\p{L}*$|@.+\.|^https?:|^www\.|^[\d.,:/+-]+\p{L}{0,6}$|^\p{L}{0,3}\d{1,2}$/iu);
/** What a login or a password is said to be. */
const GIVEN = new Even(/(?<!\p{L})(?:contrase[ñn]a|senha|mot de passe|mdp|passwort|kennwort|parol\p{L}*|jelsz[oó]\p{L}*|log ?-?in|l[oö]sen|user ?(?:name|id)|pass(?:word|code|phrase)?|pw|wi-?fi pass\p{L}*|l[oö]senord\p{L}*|passord\p{L}*|adgangskode\p{L}*|wachtwoord|salasana\p{L}*|[sş]ifre\p{L}*|parola\p{L}*|has[lł]o|kata sandi\p{L}*|sandi|nenosiri|heslo|identifiant|парол\p{L}+|كلمة (?:السر|المرور)|पासवर्ड)(?: (?:for|to|of|on|at|in|de|del|da|do|dos|das|d[eu]s?|la|le|the|my|our|für|fürs|zum|vom|för|till|til|från|på|van|voor|na|od|do|di|della|per|pour|para|ke|ka|ki|ya|wa|от|к|для)(?: [^\s:=,.!?]+){0,5}?)?\s*(?::|=|(?<!\p{L})(?:is|are|hai|är|er|is|on|jest|to|adalah|ni|est|ist|lautet|hei(?:ß|ss)t|heter|è|é|es|это|हैं?|هي|هو)(?!\p{L})|[-–—])\s*([^\s]+)/giu);
/** "The wifi is purplekettle", "get on the internet with purple kettle seven". */
const NET = new Even(/(?<!\p{L})(?:wi-?fi\p{L}{0,3}|internet\p{L}{0,2}|wlan|router|hotspot)(?:(?: [^\s:=,.!?]+){1,4}(?=\s*[:=]))?\s*(?::|=|(?<!\p{L})(?:is|with|hai|är|med|er|ist|mit|est|avec|es|con|é|com|è|met|to|jest|z|ile)(?!\p{L}))\s*([^\s]+)/giu);
const EVERYDAY = list(`free included available on off down up ready there here spotty patchy dead working fast faster slower great terrible awful bad very really so still always only being getting going gone just back me you us them him her it this that these those what which some any
  mera meri mein se band chalu kharab theek nahi langsam schnell weg tot da kaputt nicht so zu meinem dem der lent coupé mort en ne pas trop mon ma le la un une bueno malo lento caído muy mi el los las otra otro lento ruim bom muito meu minha o os as uma trasig långsamt min mitt nere igen kapot traag mijn de het weer lento giù molto mio mia il lo i gli yavaş bozuk wolny moim słaby
  slow down fast working wrong old new expired broken too not the a an same fine good bad strong weak short long easy hard gone back off on up due at in for my your in-use taken
  för fel gammalt nytt inte samma utgånget bytt borta bra dåligt fout oud nieuw niet verlopen vergeten goed slecht te hetzelfde kwijt feil ikke gammelt nytt det samme udløbet väärä vanha uusi ei
  yanlış eski yeni aynı değil yok kötü çok zayıf unuttum złe stare nowe nie takie samo wygasło za słabe zbyt salah lama baru sama tidak lupa mbaya zamani mpya si ile неверный старый новый не слишком пора нужно غلط قديمة جديدة galat purana bhool गलत पुराना नया भूल क्या बदलना नहीं`);

/** A password, by its name, in the languages we read. */
const SECRET_WORD = new Even(/(?<!\p{L})(?:log ?-?ins?|inlogg\p{L}*|logge? (?:man |jag |ik )?in|unlock\p{L}*|d[eé]verrouill\p{L}*|entsperr\p{L}*|desbloque\p{L}*|sblocc\p{L}*|ontgrendel\p{L}*|odblok\p{L}*|pass ?w[oa]?r?ds?|pass ?code|pass ?phrase|pwd|contrase[ñn]as?|senhas?|mots? de passe|mdp|passwort\p{L}{0,3}|kennwort\p{L}{0,3}|l[oö]sen(?:ord\p{L}{0,3})?|passord\p{L}{0,3}|adgangskode\p{L}{0,3}|wachtwoord\p{L}{0,3}|salasana\p{L}{0,3}|[sş]ifre\p{L}{0,6}|parol\p{L}{0,6}|has[lł][oaeu]m?|(?:kata )?sandi\p{L}{0,3}|nenosiri|neno la siri|hesl[oa]|jelsz\p{L}{1,4}|пароль?\p{L}{0,3}|κωδικ\p{L}+|كلمة (?:السر|المرور|سر|مرور)|باسورد|पासवर्ड|পাসওয়ার্ড|পাসওয়ার্ড|పాస్‌?వర్డ్|ಪಾಸ್‌?ವರ್ಡ್|கடவுச்சொல்)(?![\p{L}\p{M}])/iu);
/** How it is to be written: "all one word", "sin tilde", "tudo minúsculo". Nobody says that of a word that is no secret. */
const SPELLED_OUT = new Even(/(?<!\p{L})(?:(?:all |as )?one word|no (?:spaces?|caps|capitals)|all (?:lower|small|caps|capital)\p{L}*|(?:lower|upper) ?case|small letters|with a capital|capital \p{L}(?!\p{L})|sin (?:tilde|espacios?|acentos?)|todo junto|min[uú]scul\p{L}*|may[uú]scul\p{L}*|mai[uú]scul\p{L}*|sans (?:espaces?|accents?)|tout attach\p{L}*|majuscules?|zusammen ?geschrieben|(?:klein|gro(?:ß|ss)) ?geschrieben|(?:alles )?in kleinbuchstaben|ohne leerzeichen|aan elkaar|kleine letters|hoofdletters?|tutto attaccato|minuscol\p{L}*|maiuscol\p{L}*|tudo junto|(?:k[uü][cç][uü]k|b[uü]y[uü]k) harf\p{L}*|biti[sş]ik|(?:ma[lł]|wielk)\p{L}* liter\p{L}*|sm[aå] bokst[aä]ver|ihopskrivet|stor bokstav|(?:chhot[ei]|sab chhot[ei]) akshar|huruf kecil|маленьк\p{L}* букв\p{L}*|слитно|с большой буквы)(?!\p{L})/iu);
/** The words in a sentence about a password that the phone does not know. Any of them may be the password, so none of them leaves: "Hasło do poczty zmieniłam na zielonyparasol". Short ones only stop beside "is". */
export function strange(text: string): { at: number; to: number }[] {
  if (!SECRET_WORD.test(text) && !SPELLED_OUT.test(text)) return [];
  const own = [...text.matchAll(new RegExp(`${SECRET_WORD.source}|${SPELLED_OUT.source}`, 'giu'))].map((m) => [m.index, m.index + m[0].length]);
  return [...text.matchAll(/(?<![\p{L}\p{M}\p{N}\uE000\uE001])\p{L}[\p{L}\p{M}'’-]{5,}(?![\p{L}\p{M}\p{N}])/gu)].map((m) => ({ at: m.index, to: m.index + m[0].length, w: m[0].toLowerCase() }))
    .filter((x) => !own.some(([a, b]) => x.at < b && x.to > a) && !x.w.split(/[-'’]/).every((w) => w.length < 3 || PLAIN.has(w) || EVERYDAY.has(w) || everyday(w) || known(w)) && !PLAIN.has(x.w) && !STANDS.test(x.w.toUpperCase()));
}

/** What is sealed in a sentence. A number that was said piece by piece ("A B C, D for Delhi, E, double one ...") is looked at once more in one piece, by the same shapes, and found where it was said. */
export function sealed(text: string): SealedHit[] {
  const plain = plainForm(text), hit = found(plain.text); if (plain.text === text) return hit;
  // What was found in the plain form is given back as it was typed, at every place where it stands.
  return hit.flatMap((h) => { const all = new Set<string>(); for (let i = plain.text.indexOf(h.text); i >= 0; i = plain.text.indexOf(h.text, i + h.text.length)) all.add(plain.typed(i, i + h.text.length)); return [...all].map((t) => ({ ...h, text: t, ...(h.as || t !== h.text ? { as: h.as ?? h.text } : {}) })); });
}
function found(typed: string): SealedHit[] {
  const hit = shapes(typed);
  for (const x of besideTheWord(typed)) if (!hit.some((h) => h.text.includes(x) || x.includes(h.text))) hit.push({ kind: 'password', text: x });
  // A page of single letters is no number, and nobody waits for it to be read in every way there is.
  for (const r of pieces(own(typed)).filter((x) => x.to - x.from < 400).slice(0, 40)) {
    const said = typed.slice(r.from, r.to).trim(); if (hit.some((h) => h.text.includes(said))) continue;
    // Five letters, four figures and a letter, said one by one: nobody spells anything else like that.
    const pan = r.single > 5 && !r.block ? r.as.find((s) => /^[a-z]{5}\d{4}[a-z]$/.test(s)) : undefined;
    if (pan && !hit.some((h) => h.kind === 'pan')) { for (let i = hit.length - 1; i >= 0; i--) if (said.includes(hit[i].text)) hit.splice(i, 1); hit.push({ kind: 'pan', text: said, as: pan.toUpperCase() }); continue; }
    for (const as of r.as) {
      const one = as.toUpperCase(), before = typed.slice(Math.max(0, r.from - 60), r.from), found = shapes(`${before}${/[\p{L}\p{N}]$/u.test(before) ? ' ' : ''}${one}${typed.slice(r.to, r.to + 60)}`).filter((h) => one.includes(h.text) || h.text.includes(one)).sort((a, b) => +SHAPED.has(b.kind) - +SHAPED.has(a.kind))[0]; if (!found) continue;
      // A shape of its own is believed. A code or a password has none, so there its letters have to have been said one by one, and not have been words of the sentence.
      if (!SHAPED.has(found.kind) ? r.block || r.single < 2 || r.spelt < 3 : r.block && r.spelt < 3 && r.single < 1) continue;
      // The whole row goes, and whatever smaller piece of it was found before.
      for (let i = hit.length - 1; i >= 0; i--) if (said.includes(hit[i].text)) hit.splice(i, 1); hit.push({ kind: found.kind, text: said, as: found.text }); break;
    }
  }
  return hit;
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
      const x = words[i]; if (!x || /[.!?;।](?:\s|$)/u.test(typed.slice(Math.min(n.to, x.to), Math.max(n.at, x.at)))) continue; const low = x.w.toLowerCase(), plain = PLAIN.has(low) || EVERYDAY.has(low) || SERVICES.has(low.replace(/['’]s$/, '')) || everyday(low) || known(low) || STANDS.test(x.w) || MONEY.test(x.w);
      if (plain || x.w.length < 4) continue;
      // It looks typed. Or it is in Latin letters where the sentence is not. Or it is a long word nobody knows, said to be the password.
      if ((looksTyped(x.w) && !NOT_TYPED.test(x.w)) || (far && LATIN.test(x.w) && /\p{L}/u.test(x.w) && !NOT_TYPED.test(x.w)) || (real && !far && linked && step < 0 && x.w.length > 5 && /^\p{L}+$/u.test(x.w))) out.push(x.w);
    }
  }
  return out;
}
const SHAPED = new Set<SealedKind>(['pan', 'card', 'aadhaar', 'passport', 'voter', 'gst', 'tax']);
function shapes(typed: string): SealedHit[] {
  const text = ascii(typed), hit: SealedHit[] = [], put = (kind: SealedKind, at: number, to: number) => { const t = typed.slice(at, to).trim(); if (t && !hit.some((h) => h.text === t || h.text.includes(t))) hit.push({ kind, text: t }); };
  const add = (kind: SealedKind, m: RegExpMatchArray, part = m[0]) => { const at = m.index! + m[0].lastIndexOf(part); put(kind, at, at + part.length); };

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
  for (const m of typed.matchAll(new RegExp(`(?<!\\p{L})${WORD}(?!\\p{L})${FOR}(${JOIN})?\\s*(["“'][^"”'\\n]{3,40}["”']|[^\\s]+)`, 'giu'))) if (!ordinary(m[2]) && (m[1] || trim(m[2]).length > 3)) put('password', m.index + m[0].length - m[2].length, m.index + m[0].replace(/[.,!?;:]+$/, '').length);
  for (const m of barren(typed).matchAll(new RegExp(`(?<!\\p{L})(?:${PINS}|(?<open>(?:\\p{L}+ )?)(?:code|código|codigo|codice|combination))(?!\\p{L}| code)${FOR}${JOIN}\\s*(["“'][^"”'\\n]{3,40}["”']|[^\\s]+)`, 'giu'))) if (!ordinary(m[2]) && !OPEN.test((m.groups?.open ?? '').trim())) put('code', m.index + m[0].length - m[2].length, m.index + m[0].replace(/[.,!?;:]+$/, '').length);
  // Letters with figures or marks in them, in a sentence about a password or a login. And "my login is breeandme", in any language we have the words for.
  if (NAMES.test(barren(text)) || /internet|wi-?fi/i.test(text)) {
    for (const m of typed.matchAll(/[^\s"“”]+/gu)) if (looksTyped(trim(m[0])) && !ordinary(m[0]) && !NOT_TYPED.test(trim(m[0]))) put('password', m.index + m[0].indexOf(trim(m[0])), m.index + m[0].indexOf(trim(m[0])) + trim(m[0]).length);
    for (const re of [GIVEN, NET]) for (const m of typed.matchAll(re)) if (!ordinary(m[1]) && !EVERYDAY.has(trim(m[1]).toLowerCase()) && trim(m[1]).length > 2) put('password', m.index + m[0].length - m[1].length, m.index + m[0].replace(/[.,!?;:]+$/, '').length);
  }
  // The rule that needs no shape: a number that is not known to be ordinary, beside a code, a card, a login or a paper. Each line by itself.
  let at = 0; for (const line of text.split('\n')) { const near = beside(own(line)), kind = !near.length ? 'code' : /a+dh?aa?r|आधार/i.test(line) ? 'aadhaar' : /pass(?:port|aport)|पासपोर्ट/i.test(line) ? 'passport' : 'code'; for (const o of near) put(kind, at + o.at, at + o.to); for (const o of once(own(line))) put('code', at + o.at, at + o.to); at += line.length + 1; }
  // "My locker code is 4471": a thing with a lock, and nothing of a bank, a phone or a login beside it. That one has a place under Sealed.
  if (hit.length && hit.every((h) => h.kind === 'code') && opensALock(text)) return hit.sort((a, b) => typed.indexOf(a.text) - typed.indexOf(b.text)).map((h) => ({ ...h, kind: 'lock' }));
  return hit;
}
/** The sentence as it may be kept: the number is gone, the rest is hers. */
export const blank = (text: string): string => sealed(text).sort((a, b) => b.text.length - a.text.length).reduce((t, h) => t.replaceAll(h.text, '•••'), text);
