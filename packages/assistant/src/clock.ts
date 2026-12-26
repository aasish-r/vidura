// An hour as it is written and said, made into one form before anything looks for hours: "half past two in the afternoon" is 2:30 with its part of the day, "2 p. m." is 2:00 pm, "dhai baje" is 2:30, "halb drei" is 2:30.
// What was said is never made rounder. Where a half, a quarter or some minutes stand beside a number and no rule here can reckon it, the number is no hour (`unsure`), and the hour is asked. No native speaker has read the words.
import { partOf } from './daywords.ts';
import { DIGITS } from './digits.ts';
import { later } from './later.ts';
import { norm } from './medicine.ts';

/** The languages whose words for hours are read. With all of the 118, "at" and "ng" would be hours too. English first: where two languages share a word, the first one keeps it. */
const READ = 'en hi es pt fr de it te ta kn ml mr bn gu pa or ur nl sv da fi pl cs hu ro ru uk el tr ar fa he id vi fil sw ja zh ko th'.split(' ');
export const HOURS = later(() => {
  const all = new Map<string, number>(); for (const code of READ) (DIGITS[code] ?? '').split('|').slice(0, 10).forEach((ws, n) => { for (const w of ws.trim().split(/\s+/)) { const k = norm(w); if (k && !all.has(k) && !/^(?:at|a|an|to|on|in|as|or|be|he|me|the|day|is|by|and|of|go|we|so|no)$/.test(k)) all.set(k, n); } });
  // In these the words for two digits begin with ten, eleven and twelve.
  for (const code of 'hi te ta kn mr bn gu pa or ur nl sv da pl cs ru uk el fa'.split(' ')) (DIGITS[code] ?? '').split('|')[10]?.split(/\s+/).slice(0, 3).forEach((w, i) => { const k = norm(w); if (k.length > 1 && !all.has(k)) all.set(k, 10 + i); });
  // "Ekta", "duto", "tinte": in Bengali the number carries its own word for "o'clock".
  'একটা দুটো তিনটে চারটে পাঁচটা ছটা সাতটা আটটা নটা দশটা এগারোটা বারোটা'.split(' ').forEach((w, i) => { for (const x of [w, `${w}য়`, `${w}য়`, w.replace(/ো$/, 'া'), w.replace(/ে$/, 'া')]) all.set(norm(x), i + 1); });
  // The hour in Polish is an ordinal.
  'pierwszej drugiej trzeciej czwartej piątej szóstej siódmej ósmej dziewiątej dziesiątej jedenastej dwunastej'.split(' ').forEach((w, i) => { all.set(norm(w), i + 1); });
  for (const [n, ws] of [[2, 'do'], [10, 'ten das dus diez dez dix zehn dieci padi pathu hattu'], [11, 'onbir eleven gyarah gyara once onze elf undici padakondu pathinonnu'], [12, 'oniki twelve barah bara baarah doce doze douze zwolf dodici noon midnight midday mediodia mezzogiorno mittag mitternacht minuit midi medianoche mezzanotte']] as const) for (const w of ws.split(' ')) all.set(w, n);
  // The evening in Punjabi comes out as "sam", which is three in Thai. A word for a part of the day is no hour, in no place that asks.
  for (const w of all.keys()) if (partOf(w) && !NOON.test(w)) all.delete(w); return all;
});
/** Words for ten to fifty in the same languages. Beside an hour they are its minutes. */
const TENS = later(() => { const all = new Set<string>(); for (const code of READ) for (const w of (DIGITS[code] ?? '').split('|')[10]?.split(/\s+/) ?? []) { const k = small(w); if (k && !HOURS().has(k)) all.add(k); } return all; });
const small = (w: string): string => norm(w).normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i');
const list = (s: string): Set<string> => new Set(s.split(' '));

/** What stands before the hour: how many minutes from it. */
const BEFORE: [RegExp, number][] = [[/^half past /, 30], [/^quarter past /, 15], [/^quarter (?:to|before) /, -15], [/^(?:sadhe|saadhe|sarhe|sade|saade|sada|share|ساڑھے) /, 30], [/^(?:sava|sawa|savva|savvaa|soya|showa|سوا) /, 15], [/^(?:paune|pavne|pavane|pona|poune|pone|پونے) /, -15],
  [/^(?:halb|half|halv) /, -30], [/^(?:viertel nach|kwart over|kvart over) /, 15], [/^(?:kwadrans po) /, 15], [/^(?:za kwadrans|без четверти) /, -15], [/^(?:wpo[lł] do|половине) /, -30], [/^(?:viertel vor|drei viertel|dreiviertel|kwart voor|kvart i|quinze para as|quinze para a) /, -15]];
/** Whole by themselves, with the word for "o'clock" behind them. "Dhai hazaar" is money. */
const ALONE: Record<string, string> = { dedh: '1:30', derh: '1:30', did: '1:30', dodh: '1:30', 'ڈیڑھ': '1:30', dhai: '2:30', dhaai: '2:30', adhai: '2:30', adich: '2:30', adhich: '2:30', adhi: '2:30', 'ڈھايی': '2:30', sava: '1:15', sawa: '1:15', paune: '12:45' }, WHOLE: Record<string, string> = { dedata: '1:30', adaita: '2:30', derta: '1:30', araita: '2:30' };
/** Half past, in one word, in the languages of the south: from one to twelve. */
const HALVES = later(() => { const all = new Map<string, number>(); for (const ws of ['okatinnara rendunnara mudunnara nalugunnara aidunnara arunnara edunnara enimidinnara tommidinnara padinnara padakondunnara pannendunnara', 'ontinnara x moodunnara x x aarunnara yedunnara', 'onrarai irantarai munrarai nankarai aintarai ararai elarai ettarai onpatarai pattarai patinonrarai pannirantarai',
  'onnarai rendarai moonarai naalarai anjarai aararai ezharai ettarai onbatharai patharai pathinonnarai pannendarai', 'x x x nalarai', 'onduvare eraduvare muruvare nalkuvare aiduvare aruvare eluvare entuvare onbattuvare hattuvare hannonduvare hanneraduvare', 'onnara rantara munnara nalara anchara arara elara ettara onpatara pattara patinonnara pantrantara']) ws.split(' ').forEach((w, i) => { all.set(w, i + 1); }); return all; });
/** "В половине второго": half of the second hour. Elsewhere these words are dates. */
const HALF_OF = 'первого второго третьего четвертого пятого шестого седьмого восьмого девятого десятого одиннадцатого двенадцатого'.split(' ');
const AND = /^(?:y|e|et|und|and|na)$/, UNIT = /^(?:o'?clock|oclock|uhr|uur|h|hrs?|hours?|heures?|horas?|ore|baje|bje|bajke|bajkar|bajakar|vajata|vajta|vajun|vagye|vage|vaje|gant\w*|mani\w*|بجے|noon)$/, MARK = /^(?:ba?je|baj\w*|vaj\w*|vag\w*|بجے|ko)$/;
const HALF = list('dreißig media meia demie demi mezza mezzo bucuk bucukta trinta trenta treinta trente thirty dreissig muppai'), QUARTER = list('quarto cuarto quart fifteen quinze quince quindici funfzehn padihenu'), MINUTE = /^(?:min\w*|nimis\w*|nimit\w*|nimid\w*)$/;
/** Halves, quarters and other parts of an hour in the languages we read. Beside a number that no rule above has reckoned, they say that it is not the whole hour. */
const PARTLY = list('twenty veinte venti vinte vingt zwanzig forty cuarenta quarenta quaranta quarante vierzig cincuenta cinquenta cinquanta cinquante funfzig half quarter past thirty fifteen halb viertel dreiviertel halv half kvart kwart puoli wpol pol kwadrans pul ctvrt fel negyed jumatate sfert половина половине половину пол четверть четверти чверть пів μιση μισι τεταρτο bucuk bucukta ceyrek nusf noss rubu והחצי וחצי ורבע רבע חצי نصف والنصف ونصف ونص ربع والربع وربع الا إلا نیم ونیم setengah seperempat ruoi rưoi kalahati nusu robo kasorobo sadhe saadhe sade sava sawa savva soya paune pavane pona media meia demie demi mezza mezzo cuarto quart quarto menos moins meno pavu kal mukkal ساڑھے سوا پونے half ครึ่ง 半 반 pichle innum');
const pm = (k: string | undefined): 'am' | 'pm' | undefined => (k === 'am' || k === 'pm' ? k : undefined), two = (n: number) => String(n).padStart(2, '0');
/** `raw` with each hour in one form. Every other word stays as it was written. */
export function clocked(raw: string): string {
  // Scripts that put no space between the hour and its words: 午後2時半.
  // Letters come whole or in pieces (é, ਸ਼, ज़, 오), as the keyboard sends them. Here they are one form, and so are the words above.
  let s = raw.normalize('NFC').replace(/\p{Nd}/gu, (d) => String(digit(d))).replace(/apr[eè]s[- ]midi/giu, 'apresmidi').replace(/meia[- ]noite/giu, 'minuit').replace(/meio[- ]dia/giu, 'midi').replace(/po południu|po poludniu/giu, 'popołudniu').replace(/öğleden sonra|ogleden sonra/giu, 'öğledensonra').replace(/ตี\s?([1-5])(?![\d:])/gu, ' $1:00 am ').replace(/([1-5])\s?ทุ่ม/gu, (_, n: string) => ` ${+n + 18}:00 `).replace(/(午前|上午|오전|午後|下午|오후|正午|中午|정오)?\s?(?<!\d)(\d{1,2})(?:[:：](\d\d)|\s?(?:時|时|點|点|시)(?:\s?(半|반)|\s?(\d{1,2})\s?(?:分|분))?)/gu, (all, sign?: string, h = '', m?: string, half?: string, n?: string) => {
    if (!sign && /^\s?\d+:/.test(all) && !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(raw)) return all; const at = `${h}:${m ?? (half ? '30' : two(+(n ?? 0)))}`; return ` ${at}${!sign || +h > 12 ? '' : /[前上전]/.test(sign) ? ' am' : ' pm'} `;
  });
  const t = [...s.matchAll(/\d{1,2}[:.]\d\d(?!\d)|\d+|[\p{L}\p{M}][\p{L}\p{M}'’]*/gu)].map((x) => ({ k: small(x[0]), from: x.index, to: x.index + x[0].length })), out: [number, number, string][] = [];
  const gap = (i: number) => s.slice(t[i].to, t[i + 1]?.from ?? t[i].to), word = (i: number) => t[i]?.k ?? '';
  /** am or pm at this place, in one piece or in two, and where it ends. "Um 8 am Abend" has none. */
  const signAt = (i: number): { is: 'am' | 'pm'; next: number } | undefined => { const one = pm(word(i)); if (one) return one === 'am' && /^(?:abend|morgen|vormittag|nachmittag|mittag|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochenende|tag|anfang|ende)/.test(word(i + 1)) ? undefined : { is: one, next: i + 1 }; return /^[ap]$/.test(word(i)) && word(i + 1) === 'm' && /^\.?\s?$/.test(gap(i)) ? { is: `${word(i)}m` as 'am', next: i + 2 } : undefined; };
  const num = (i: number): { h: number; m?: number; figure: boolean; special?: true } | undefined => {
    if (!t[i]) return undefined; const k = word(i), x = /^(\d{1,2})[:.](\d\d)$/.exec(k); if (x) return +x[1] < 24 && +x[2] < 60 ? { h: +x[1], m: +x[2], figure: true } : undefined; if (/^\d{1,2}$/.test(k)) return +k < 24 ? { h: +k, figure: true } : undefined;
    // 1400 hours, 230 pm. A bare figure of four is a year or a price.
    if (/^\d{3,4}$/.test(k) && (signAt(i + 1) || /^(?:hours|hrs|h|uhr)$/.test(word(i + 1)))) { const n = +k; return n / 100 < 24 && n % 100 < 60 ? { h: Math.floor(n / 100), m: n % 100, figure: true } : undefined; }
    const own = k === 'on' && (word(i - 1) === 'saat' || /^(?:bucuk|ceyrek)/.test(word(i + 1))) ? 10 : k === 'час' && /^(?:в|четверти)$/.test(word(i - 1)) ? 1 : k === 'be' && /^vag/.test(word(i + 1)) ? 2 : word(i - 1) === 'половине' ? HALF_OF.indexOf(k.replace('ё', 'е')) + 1 || undefined : undefined; if (own) return { h: own, figure: false, special: true };
    const h = k === 'ett' && SWEDISH.test(s) ? 1 : k === 'saat' && num(i + 1) ? undefined : HOURS().get(norm(s.slice(t[i].from, t[i].to))) ?? HOURS().get(k); return h === undefined || NOON.test(k) || MIDNIGHT.test(k) || h === 0 ? undefined : { h, figure: false };
  };
  const minutes = (i: number): number | undefined => (HALF.has(word(i)) ? 30 : QUARTER.has(word(i)) ? 15 : undefined);
  for (let i = 0; i < t.length; i++) {
    const line = `${word(i)} ${word(i + 1)} ${word(i + 2)} ${word(i + 3)} `, whole = WHOLE[word(i)] ?? (MARK.test(word(i + 1)) ? ALONE[word(i)] : undefined), half = HALVES().get(word(i)) ?? HALVES().get(word(i).replace(/k[iu]$/, '')); let from = i, h: number, m: number | undefined, next: number, moved = 0;
    const lead = BEFORE.find(([re]) => re.test(line)), at = lead ? i + lead[0].exec(line)![0].trim().split(' ').length : i, n = num(at);
    if (whole) { [h, m] = whole.split(':').map(Number); next = i + 1; }
    else if (half) { h = half; m = 30; next = i + 1; }
    else if (lead && n && n.m === undefined && n.h > 0) { h = n.h; m = 0; moved = lead[1]; next = at + 1; if (/^half /.test(line) && lead[1] < 0 && !/(?:^|\s)(?:om|uur|middags|avonds|ochtends|nachts)(?=\s|$)/i.test(s)) continue; }   // "half two" is 2:30 in London and 1:30 in Utrecht
    else {
      const stuck = /^(?:sade|saade|sadhe)(\p{L}+)$/u.exec(word(i)), mine = stuck && HOURS().get(stuck[1]); if (mine) { h = mine; m = 30; next = i + 1; }
      else {
        if (!n || lead) continue; h = n.h; m = n.m; next = i + 1; if (m === undefined) {
          const unit = UNIT.test(word(next)) && word(next) !== 'noon', j = unit ? next + 1 : next, less = /^(?:menos|moins|meno)$/.test(word(j)), k = less ? j + 1 : AND.test(word(j)) ? j + 1 : j, q = /^(?:le|un|uma?)$/.test(word(k)) ? k + 1 : k, mins = minutes(q), fig = /^\d\d$/.test(word(j)) && +word(j) < 60 ? +word(j) : undefined;
          if (word(next) === 'ceyrek' && /^(?:gece|kala)$/.test(word(next + 1))) { m = 0; moved = word(next + 1) === 'kala' ? -15 : 15; next += 2; }
          else if (mins !== undefined && (less ? mins === 15 : true) && (k > j || unit || n.figure || !AND.test(word(j)))) { m = 0; moved = less ? -mins : mins; next = q + 1; if (MINUTE.test(word(next))) next++; }
          else if (fig !== undefined && /^\s?[.-]?\s?$/.test(gap(j - 1)) && (unit ? word(next) !== 'baje' || MINUTE.test(word(j + 1)) : signAt(j + 1) || MARK.test(word(j + 1)))) { m = fig; next = j + 1; if (MINUTE.test(word(next))) next++; }
        }
      }
    }
    // Its own am or pm, with "o'clock" between them or not. Noon and midnight beside a twelve say which twelve.
    const past = UNIT.test(word(next)) && word(next) !== 'noon' ? next + 1 : next, sign = signAt(past); let is = sign?.is, end = sign ? sign.next : next, start = from;
    if (!is && h > 0 && h <= 12) {
      const reach = /^(?:at|of|in|a|del|di|the|after|past)$/.test(word(past)) ? past + 1 : past, near = NOON.test(word(reach)) && (h === 12 || h < 4) ? 'pm' : MIDNIGHT.test(word(reach)) && (h === 12 || h < 5) ? 'am' : undefined;
      if (near) { is = near; end = reach + 1; } else if (i > 0) { const b = /^(?:at|um|a|alle|las|ko|ke)$/.test(word(i - 1)) ? i - 2 : i - 1, joined = b >= 0 && !/[,;]/.test(s.slice(t[b].to, t[i].from)) && !(num(b - 1) && NOON.test(word(b))), lead = !joined ? undefined : NOON.test(word(b)) && (h === 12 || h < 4) ? 'pm' : MIDNIGHT.test(word(b)) && (h === 12 || h < 5) ? 'am' : undefined; if (lead && !out.some((x) => x[1] > t[b].from)) { is = lead; start = b; } }
    }
    const turkish = i > 0 && word(i - 1) === 'saat' && !half && !whole; if (!is && m === undefined) { if (!n?.special && !turkish) continue; m = 0; } if (turkish && start === from) start = i - 1;
    let all = (is && h <= 12 ? (h % 12) + (is === 'pm' ? 12 : 0) : h) * 60 + (m ?? 0) + moved; all = (all + 1440) % 1440; const H = Math.floor(all / 60), M = two(all % 60), sure = is && h <= 12, to = `${sure ? H % 12 || 12 : h === 0 ? '00' : h <= 12 ? H % 12 || 12 : H}:${M}${sure ? H < 12 ? ' am' : ' pm' : is === 'am' && h > 12 ? ' ?' : ''}`;
    if (n?.m !== undefined && !is && !moved) { i = next - 1; continue; }
    out.push([t[start].from, t[end - 1].to + (sign && s[t[end - 1].to] === '.' && /^\.\s*\p{Ll}/u.test(s.slice(t[end - 1].to)) ? 1 : 0), to]); i = end - 1;
  }
  for (const [a, b, to] of out.reverse()) if (s.slice(a, b) !== to) s = `${s.slice(0, a)}${/[\p{L}\p{N}]$/u.test(s.slice(0, a)) ? ' ' : ''}${to}${/^[\p{L}\p{N}]/u.test(s.slice(b)) ? ' ' : ''}${s.slice(b)}`;
  return s;
}
/** "Ett" is one in Swedish, and eight as Tamil comes out in Latin letters. "Saat" is seven in Hindi and "o'clock" in Turkish. */
const SWEDISH = /(?<!\p{L})(?:kl|klockan|kvart|halv|på)(?!\p{L})/iu;
/** In Ethiopia and in Swahili the day is counted from six, so a figure there is no hour of this clock. */
export const FROM_SIX = /\p{Script=Ethiopic}|(?<!\p{L})saa(?!\p{L})/iu;
const FEW = list('cinque dieci cinco diez dez');
export const NOON = /^(?:noon|midday|mediodia|mezzogiorno|mittag|mittags|midi|meio-?dia)$/, MIDNIGHT = /^(?:midnight|mitternacht|minuit|medianoche|mezzanotte|meia-?noite)$/;
/** Does something beside the number at this place say that it is not the whole hour, or are its minutes in a word that nobody reckoned? `w`: the words after `clocked`. */
export function unsure(w: string[], i: number): boolean {
  if (/^\d+:\d\d$/.test(w[i])) return false; if (w[i] === 'ett' && w.some((x) => SWEDISH.test(x) || x === 'pa')) return true; const odd = (x: string | undefined) => !!x && (PARTLY.has(small(x)) || (!/^\d/.test(x) && TENS().has(small(x)))), next = UNIT.test(w[i + 1] ?? '') ? i + 2 : i + 1;
  // "Alle otto e dieci", "a las ocho y diez": ten past eight, or eight and ten. Nobody can tell, so neither is an hour.
  const few = (x: string | undefined) => FEW.has(small(x ?? '')), and = (x: string | undefined) => x === 'y' || x === 'e'; if ((and(w[next]) && few(w[next + 1])) || (few(w[i]) && and(w[i - 1]))) return true;
  // "Kal 6 baje" is tomorrow at six. A quarter it is in Tamil, and nobody says "baje" there (#158).
  const tomorrow = w[i - 1] === 'kal' && /^b(?:a?je|aj)/.test(w[i + 1] ?? '');
  return (!tomorrow && odd(w[i - 1])) || odd(w[next]) || (/^(?:y|e|et|und|and|na|και|och|og|ja|и|і|i|a|ve|aur)$/.test(w[next] ?? '') && odd(w[next + 1])) || (/^(?:do|vor|nach|over|voor|i|o|para)$/.test(w[i - 1] ?? '') && odd(w[i - 2])) || MINUTE.test(w[next + 1] ?? '');
}
/** The figure of a digit in any script: they stand ten in a row. */
export const digit = (d: string): number => { let c = d.codePointAt(0)!, n = 0; while (n < 9 && /\p{Nd}/u.test(String.fromCodePoint(c - 1)) && (c > 57 || c > 48)) { c--; n++; } return d.codePointAt(0)! < 58 ? +d : n; };
