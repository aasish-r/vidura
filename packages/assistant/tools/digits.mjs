// Writes src/digits.ts: the words for nought to nine in every language of Unicode's CLDR that spells its numbers out, and the round tens.
// npm pack cldr-rbnf@49.0.0 && tar xzf cldr-rbnf-49.0.0.tgz && node packages/assistant/tools/digits.mjs package/rbnf        (nothing of it is installed, and only the words are kept)
import fs from 'node:fs'; import path from 'node:path';
const from = process.argv[2]; if (!from) { console.error('Where are the *-SpelloutRules.txt?'); process.exit(2); }
/** Rule sets that say a year, an order ("third"), a sum of money on a cheque or a digit as a digit. What is left counts. */
const LEFT_OUT = /ordinal|year|financial|lenient/;
/** By hand: what people say and no rule book lists, and languages that CLDR does not spell. Nought to nine, parted by "|". */
const SAID = {
  en: 'oh o nought nil zilch|||||||||', de: '|||||fuenf||||', de2: 'null||zwo|||||||', pt: '||||||meia|||', es: '||||||||ocho|', fr: '|une||||||', it: '|una||||||||', hi: 'jero shunya ज़ीरो जीरो|ikk||||paanch panch|chhe che chhah chah||aath ath|nau',
  ja: 'ゼロ ぜろ れい レイ マル まる 〇 零 zero rei maru|いち イチ ichi|に ニ ni|さん サン san|よん ヨン し シ yon shi|ご ゴ go|ろく ロク roku|なな ナナ しち シチ nana shichi|はち ハチ hachi|きゅう キュウ キュー く kyu kyuu',
  ko: '영 공 제로 yeong gong|일 하나 il hana|이 둘 dul|삼 셋 sam set|사 넷 sa net|오 다섯 daseot|육 륙 여섯 yuk yeoseot|칠 일곱 chil ilgop|팔 여덟 pal yeodeol|구 아홉 gu ahop',
  zh: '零 〇 洞 ling|一 幺 壹 yi yao|二 两 兩 贰 er liang|三 叁 san|四 肆 si|五 伍 wu|六 陆 liu|七 柒 拐 qi|八 捌 ba|九 玖 jiu', yue: '零 ling|一 jat|二 兩 yi|三 saam|四 sei|五 ng|六 luk|七 cat|八 baat|九 gau',
  th: 'soon sun|nueng neung|song|sam|si|ha|hok|jet|paet pad|kao gao', km: 'soun|muoy|pi|bei|buon|pram|||', lo: 'soun|neung|song|sam|si|ha|hok|chet|paet|kao', my: 'thounnya|tit ta|hnit na|thoun|lay|nga|chauk|khunit|shit|ko',
  ar: 'sifr|wahid wahed واحدة|ithnan itnen tnen اتنين إثنين|thalatha talata tlata تلاتة|arbaa arba3a arba|khamsa|sitta setta|sabaa sab3a|thamania tamanya tmanya تمنية|tisaa tis3a tes3a', he: 'efes|ahat ehad|shtayim shnayim|shalosh|arba|hamesh|shesh|sheva|shmone shmona|tesha', fa: 'sefr|yek|do|seh se|chahar char|panj|shesh shish شیش|haft|hasht|noh',
  ur: 'sifar|ek|do|teen|char chaar|panch paanch|chhe che|saat|aath|nau', el: 'miden|ena|dio dyo δυο|tria|tessera|pente|exi eksi|efta επτα|okto οχτω|ennia εννια', ru: 'nol|odin раз|dva|tri|chetyre|pyat|shest|sem|vosem|devyat', uk: 'nul|odyn|dva|try|chotyry|pyat|shist|sim|visim|devyat',
  ta: 'poojiyam pujyam saiber ஜீரோ|onnu ondru ஒன்னு|rendu irandu ரெண்டு|moonu munu moondru மூணு|naalu nalu naangu நாலு|anju ainthu aindhu அஞ்சு|aaru aru|ezhu elu yezhu|ettu|onbadhu onpathu ombadhu ombothu', te: 'sunna sunnaa జీరో|okati okkati|rendu|moodu mudu|naalugu nalugu|aidu|aaru|edu yedu|enimidi yenimidi|tommidi thommidi', kn: 'sonne|ondu|eradu yeradu|mooru muru|naalku nalku|aidu|aaru|elu yelu|entu yentu|ombattu ombathu', ml: 'poojyam|onnu|randu|moonnu moonu|naalu nalu|anchu|aaru|ezhu|ettu|onpathu ombathu',
  mr: 'shunya|ek|don|teen tin|char|paach pach|saha|saat|aath|nau nav', bn: 'shunno shunyo জিরো|ek|dui|tin teen|char chaar|panch pach|chhoy choy chhoi|shat saat|aat at|noy noi', gu: 'shunya mindu|ek|be|tran|char chaar|paanch panch|chha|saat|aath|nav', pa: 'sifar|ikk ik|do|tinn tin|char chaar|panj|chhe|satt|atth|naun', or: 'shunya|eka|dui|tini|chari|pancha|chha|sata|atha|na', ne: 'sunya|ek|dui|tin|char|panch|chha|saat|aath|nau',
  si: 'binduwa බින්දුව|eka එක|deka දෙක|thuna තුන|hathara හතර|paha පහ|haya හය|hatha හත|ata අට|namaya නවය', as: 'শূন্য|এক|দুই|তিনি|চাৰি|পাঁচ|ছয়|সাত|আঠ|ন', sd: 'ٻڙي|هڪ|ٻه|ٽي|چار|پنج|ڇهه|ست|اٺ|نو', ps: 'صفر|یو|دوه|درې|څلور|پنځه|شپږ|اووه|اته|نهه',
  vi: 'khong|mot|hai|ba|bon tu|nam lam|sau|bay|tam|chin', id: 'kosong||||||enem|||', ms: 'sifar||||||||lapan|', fil: 'wala|isa|dalawa|tatlo|apat|lima|anim|pito|walo|siyam', jv: 'nol|siji|loro|telu|papat|lima|enem|pitu|wolu|sanga', ceb: 'wala sero|usa|duha|tulo|upat|lima|unom|pito|walo|siyam',
  eu: 'zero huts|bat|bi|hiru|lau|bost|sei|zazpi|zortzi|bederatzi', gl: 'cero|un unha|dous duas|tres|catro|cinco|seis|sete|oito|nove', oc: 'zero|un una|dos doas|tres|quatre|cinc|sieis|set|uech|nou', ht: 'zewo|en youn|de|twa|kat|senk|sis|set|uit|nef', br: 'mann|unan|daou|tri|pevar|pemp|chwech|seizh|eizh|nav', gd: 'neoni|aon|dha|tri|ceithir|coig|sia|seachd|ochd|naoi', cy: 'sero|un|dau dwy|tri tair|pedwar pedair|pump pum|chwech chwe|saith|wyth|naw',
  uz: 'nol|bir|ikki|uch|tort|besh|olti|yetti|sakkiz|toqqiz', mn: 'тэг|нэг|хоёр|гурав|дөрөв|тав|зургаа|долоо|найм|ес', tg: 'сифр|як|ду|се|чор|панҷ|шаш|ҳафт|ҳашт|нӯҳ', tk: 'nol|bir|iki|uc|dort|bas|alty|yedi|sekiz|dokuz', ku: 'sifir|yek|du|se|car|penc|ses|heft|hest|neh',
  sw: 'sufuri|moja|mbili|tatu|nne|tano|sita|saba|nane|tisa', so: 'eber|kow hal|laba|saddex|afar|shan|lix|toddoba|siddeed|sagaal', ha: 'sifili|daya|biyu|uku|hudu|biyar|shida|bakwai|takwas|tara', yo: 'odo|okan|eji|eta|erin|arun|efa|eje|ejo|esan', ig: 'efu|otu|abuo|ato|ano|ise|isii|asaa|asato|itoolu', zu: 'iqanda|kunye|kubili|kuthathu|kune|kuhlanu|isithupha|isikhombisa|isishiyagalombili|isishiyagalolunye', xh: 'iqanda|nye|mbini|ntathu|ne|ntlanu|ntandathu|sixhenxe|sibhozo|lithoba',
  sn: 'zero|poshi|piri|tatu|ina|shanu|nhanhatu|nomwe|sere|pfumbamwe', rw: 'zeru|rimwe|kabiri|gatatu|kane|gatanu|gatandatu|karindwi|umunani|icyenda', lg: 'zero|emu|bbiri|ssatu|nnya|ttaano|mukaaga|musanvu|munaana|mwenda', ln: 'libungutulu|moko|mibale|misato|minei|mitano|motoba|nsambo|mwambe|libwa', wo: 'tus|benn|naar|nett|nent|juroom||||', ti: 'ዜሮ|ሓደ|ክልተ|ሰለስተ|ኣርባዕተ|ሓሙሽተ|ሽዱሽተ|ሸውዓተ|ሸሞንተ|ትሽዓተ', mg: 'aotra|iray|roa|telo|efatra|dimy|enina|fito|valo|sivy', mi: 'kore|tahi|rua|toru|wha|rima|ono|whitu|waru|iwa',
};
/** At most this many forms of one digit out of the rule book: Finnish has forty-two, and what is said to a phone is the first few. */
const FORMS = 6, ENOUGH = 30_000;
const table = {}, put = (lang, i, words, most = 99) => { table[lang] ??= Array.from({ length: 11 }, () => new Set()); const t = table[lang]; for (const w of words) if (w && t[i].size < most && (w.length > 1 || /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Cherokee}]/u.test(w) || i < 10 && /\P{ASCII}/u.test(w) && !/\p{Script=Georgian}/u.test(w))) t[i].add(w); };
for (const file of fs.readdirSync(from).filter((f) => f.endsWith('-SpelloutRules.txt')).sort()) {
  const lang = file.split(/[-_]/)[0]; if (lang === 'root') continue; let skip = false;
  for (const line of fs.readFileSync(path.join(from, file), 'utf8').split('\n')) {
    // A set with two marks is a part of another: the end of "fourth", the "and" in the middle. Only what is a whole number of its own is read.
    const set = /^(%%?)(.+):$/.exec(line.trim()); if (set) { skip = LEFT_OUT.test(set[2]) || (set[1] === '%%' && !/cardinal|numbering|^spellout-base$|^number-en$/.test(set[2])); continue; } if (skip) continue;
    // "7: saith;" is a word. "20: dau ddeg[ >>];" is one with room for more, and only a word when nothing else has to be put in.
    const rule = /^(\d+)(?:\/\d+)?>?: (.*);$/.exec(line.trim()); if (!rule || +rule[1] > 90 || (+rule[1] > 9 && +rule[1] > 20 && +rule[1] % 10)) continue;
    const word = rule[2].replace(/\[[^\]]*\]/g, '').replace(/^'/, '').replace(/[\u00ad\u200b]/g, '').trim(); if (!/^(?:[\p{L}\p{M}’'-]|\u200c|\u200d)+$/u.test(word)) continue;
    put(lang, Math.min(+rule[1], 10), [word.toLowerCase().normalize('NFC')], +rule[1] < 10 ? FORMS : 14);
  }
}
for (const [k, row] of Object.entries(SAID)) row.split('|').forEach((w, i) => { put(k.replace(/\d$/, ''), i, w.split(' ').map((x) => x.normalize('NFC'))); });
/** Hindi has a word of its own for every number to ninety-nine, and sums are said in them. */
const hindi = [], also = { 5: 'पाँच', 6: 'छः छे छ', 7: 'सात', 9: 'नौं', 19: 'उन्नीस', 25: 'पच्चीस', 50: 'पचास' };
for (const line of fs.readFileSync(path.join(from, 'hi-SpelloutRules.txt'), 'utf8').split('\n')) { const m = /^(\d\d?): ([\p{Script=Devanagari}]+);$/u.exec(line.trim()); if (m) hindi[+m[1]] ??= m[2]; }
if (hindi.filter(Boolean).length !== 100) { console.error('Hindi is not whole.'); process.exit(1); }
// One word for two digits of one language would make a number nobody can read. What a rule book says goes before what was written here by hand.
const twice = Object.entries(table).flatMap(([l, t]) => { const by = new Map(); t.slice(0, 10).forEach((ws, i) => { for (const w of ws) { const k = w.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); if (by.has(k) && by.get(k) !== i) { by.set(`!${k}`, `${l}: ${w} is ${by.get(k)} and ${i}`); } else by.set(k, i); } }); return [...by].filter(([k]) => k.startsWith('!')).map(([, v]) => v); });
if (twice.length) { console.error(twice.join('\n')); process.exit(1); }
const rows = Object.entries(table).filter(([, t]) => t.slice(0, 10).filter((s) => s.size).length > 6).sort(([a], [b]) => (a < b ? -1 : 1)).map(([l, t]) => `  ${l}: '${t.map((s) => [...s].join(' ')).join('|').replace(/'/g, "\\'")}',`);
const out = `// Made by packages/assistant/tools/digits.mjs. Do not edit: change what is said by hand there, and run it again.
// Words from Unicode CLDR 49, rule-based number formats (https://github.com/unicode-org/cldr, licence Unicode-3.0, © Unicode, Inc.), and what people say besides.
/** For each language: the words for 0 to 9, parted by "|", and last those that stand for two digits. ${rows.length} languages. */
export const DIGITS: Record<string, string> = {
${rows.join('\n')}
};
/** Hindi from 0 to 99, one word each. "/" parts two spellings. */
export const HINDI = '${hindi.map((w, i) => [...new Set([w, ...(also[i] ?? '').split(' ')])].filter(Boolean).join('/')).join(' ')}';
`;
if (Buffer.byteLength(out) > ENOUGH) { console.error(`${Buffer.byteLength(out)} bytes: every phone loads this, and ${ENOUGH} is the limit.`); process.exit(1); }
fs.writeFileSync(new URL('../src/digits.ts', import.meta.url), out); console.log(`${rows.length} languages, ${Buffer.byteLength(out)} bytes`);
