// A secret that is called neither PIN nor password: the words of a wallet, the memorable word of a bank, the answer to a secret question. What stands behind such a name is asked about, all of it.
// Nothing here ever says that it is one for certain: "Is there a secret in this?" is asked once, and nothing goes out before the answer.
// Fetched with the rules beside a secret (beside.ts), when one of the stems there is in the sentence, or a long row of words. NO NATIVE SPEAKER HAS READ THESE YET.
import { around, UNSPACED, type Unread } from './beside.ts';
import { digitWord } from './numbers.ts';
import { SENTENCE } from './unread.ts';

const L = '\\p{L}*', M = '[\\p{L}\\p{M}]*';
/** By language, so that somebody who speaks it can read his own line. */
const NAMES: Record<string, string> = {
  en: `(?:seed|recovery|secret|wallet|backup|back-up|mnemonic|metamask|crypto|bitcoin|ledger|trezor|phantom|(?:twelve|12|24|twenty[- ]four)[- ]words?)(?: (?:wallet|recovery|secret|seed|backup|twelve|12|24|twenty[- ]four))? ?-?(?:phrases?|words?|seeds?)|mnemonics?|seeds? (?:for|of|to) (?:my |the |our )?(?:\\p{L}+ )?wallet|(?:words|phrase) (?:for|of|to|from) (?:my |the |our )?(?:\\p{L}+ )?wallet|(?:memorable|secret|code|safe|safety|security|(?:tele)?phone[- ]banking|banking|duress|panic|magic|challenge|verification|verbal|alarm(?: company)?) ?words?|(?:security|secret|memorable|hint) (?:answers?|questions?)|my seeds?(?=\\s*(?::|=|is\\s|are\\s))`,
  hi: `(?:gupt|gupta|khufiya|suraksha|secret|raaz ka) (?:shabd${L}|kod|code|vaky${L}|prashn${L}|sawaal|sawal|uttar|jawaab|jawab)|(?:गुप्त|खुफिया|ख़ुफ़िया|सुरक्षा|सीक्रेट) (?:शब्द${M}|कोड|वाक्य${M}|वाक्यांश|प्रश्न${M}|सवाल${M}|उत्तर|जवाब|वर्ड|फ्रेज|फ़्रेज़|उत्तरे)|(?:सीड|रिकवरी|वॉलेट) (?:फ्रेज|फ़्रेज़|फ्रेज़|वर्ड्स?|शब्द)`,
  es: `(?:palabras?|frases?)(?: \\p{L}+)? (?:secretas?|semillas?|memorables?|clave|de (?:recuperaci[oó]n|seguridad))|(?:respuestas?|preguntas?) (?:secretas?|de seguridad)|semilla de (?:la |mi )?(?:cartera|billetera|wallet|monedero)`,
  pt: `palavras?[- ](?:secretas?|passe|chave|semente|de (?:recupera[cç][aã]o|seguran[cç]a))|frase[- ](?:semente|secreta|de (?:recupera[cç][aã]o|seguran[cç]a))|(?:respostas?|perguntas?) (?:secretas?|de seguran[cç]a)|semente da (?:minha )?carteira`,
  fr: `mots? (?:secrets?|m[eé]morables?|de (?:s[eé]curit[eé]|r[eé]cup[eé]ration))|phrase (?:secr[eè]te|mn[eé]monique|de (?:r[eé]cup[eé]ration|d[eé]part|s[eé]curit[eé]))|(?:r[eé]ponse|question)s? (?:secr[eè]tes?|de s[eé]curit[eé])`,
  de: `(?:geheim|sicherheits|code|merk|seed|wiederherstellungs)-?(?:w[oö]rt${L}|phrase${L}|satz${L}|s[aä]tze|frage${L}|antwort${L})|geheime[nrs]? (?:w[oö]rt${L}|frage${L}|antwort${L}|satz)`,
  it: `parol[ae] (?:segret[ae]|chiave|di (?:sicurezza|recupero))|frase (?:seme|segreta|di (?:recupero|sicurezza))|(?:risposta|domanda) (?:segreta|di sicurezza)`,
  nl: `geheime? (?:woord${L}|zin|vraag|antwoord)|(?:herstel|beveiligings|veiligheids|geheim|code)(?:woord${L}|zin|vraag|antwoord)`,
  sv: `(?:hemlig${L}|hemmelig${L}) (?:ord${L}|fråg${L}|svar${L}|fras${L}|spørgsmål${L}|spørsmål${L}|frase${L})|(?:säkerhets|sikkerheds|sikkerhets|återställnings|gendannelses|gjenopprettings|kod|kode)(?:ord${L}|fråg${L}|svar${L}|fras${L}|spørgsmål${L}|spørsmål${L})`,
  fi: `salai${L} (?:sana${L}|kysymy${L}|vastau${L}|lause${L})|(?:turva|palautus)(?:san${L}|kysymy${L}|lause${L}|vastau${L})`,
  pl: `tajn${L} (?:s[lł]ow${L}|has[lł]${L}|pytani${L}|odpowied${L}|fraz${L})|fraz${L} (?:odzyskiwania|seed)|pytani${L} (?:pomocnicz${L}|bezpiecze[nń]stwa)|s[lł]ow${L} (?:kluczow${L}|odzyskiwania)`,
  cs: `tajn${L} (?:slov${L}|ot[aá]zk${L}|odpov${L}|fr[aá]z${L})|bezpe[cč]nostn${L} (?:ot[aá]zk${L}|odpov${L}|slov${L})|obnovovac${L} (?:slov${L}|fr[aá]z${L})`,
  tr: `gizli (?:kelime${L}|s[oö]zc[uü]k${L}|soru${L}|cevap${L}|cevab${L}|yan[iı]t${L}|ifade${L})|g[uü]venlik (?:kelime${L}|s[oö]zc[uü][gğ]${L}|soru${L}|cevab${L})|kurtarma (?:kelime${L}|ifade${L}|c[uü]mle${L})`,
  id: `(?:kata|frasa|pertanyaan|jawaban)(?: \\p{L}+)? (?:rahasia|kunci|pemulihan|benih|keamanan)`,
  sw: `(?:neno|maneno|swali|jibu)(?: \\p{L}+)? (?:[lyw]a )?(?:siri|usalama)`,
  hu: `titkos (?:sz[oó]${L}|sz[aá]v${L}|k[eé]rd[eé]s${L}|v[aá]lasz${L})|biztons[aá]gi (?:sz[oó]${L}|k[eé]rd[eé]s${L}|v[aá]lasz${L})|helyre[aá]ll[ií]t[oó] (?:sz[oó]${L}|szav${L}|kifejez[eé]s${L})`,
  ro: `(?:cuv[aâ]nt${L}|cuvinte${L}|fraz${L}|r[aă]spuns${L}|[iî]ntreb${L}) (?:secret${L}|de (?:recuperare|securitate|siguran[tț][aă]))`,
  ru: `(?:секретн|кодов|контрольн|тайн|таємн)${L} (?:слов${L}|фраз${L}|вопрос${L}|ответ${L}|питан${L}|відпов${L})|(?:сид|сід|seed)[- ]?фраз${L}|фраз${L} (?:восстановлени${L}|відновлення)|слов${L} (?:восстановлени${L}|відновлення)`,
  el: `μυστικ${L} (?:λέξη|λέξεις|φράση|ερώτηση|απάντηση)|(?:λέξη|λέξεις|φράση|ερώτηση|απάντηση) (?:ασφαλείας|ανάκτησης|κλειδί)`,
  ar: `(?:ال)?(?:كلمة|كلمات|عبارة|جملة|سؤال|جواب|إجابة)${M} (?:ال)?(?:سري${M}|سر|أمان|أمني${M}|استرداد|استعادة|بذرة)`,
  ur: `(?:خفیہ|سیکرٹ) (?:لفظ|الفاظ|جملہ|سوال|جواب|کوڈ|ورڈ)|(?:کلمه|عبارت|کلمات) (?:مخفی|رمز|بازیابی)`,
  he: `(?:ה)?(?:מילה|מילת|מילות|שאלת|שאלה|תשובת|תשובה|ביטוי) (?:ה)?(?:סודית|סודי|סוד|אבטחה|ביטחון|שחזור)`,
  bn: `(?:গোপন|নিরাপত্তা) (?:শব্দ|বাক্য|প্রশ্ন|উত্তর|কোড)${M}|(?:সিড|রিকভারি) ফ্রেজ`,
  te: `(?:రహస్య|భద్రతా|సీక్రెట్) (?:పద|ప్రశ్న|సమాధాన|కోడ్|వర్డ్|వాక్య)${M}|(?:సీడ్|రికవరీ) ఫ్రేజ్`,
  kn: `(?:ರಹಸ್ಯ|ಭದ್ರತಾ|ಸೀಕ್ರೆಟ್) (?:ಪದ|ಪ್ರಶ್ನೆ|ಉತ್ತರ|ಕೋಡ್|ವಾಕ್ಯ|ವರ್ಡ್)${M}`,
  ta: `(?:ரகசிய|இரகசிய|பாதுகாப்பு) ?(?:ச் |க் |ப் )?(?:சொல்|வார்த்தை|கேள்வி|பதில்|வாக்கிய|குறியீ)${M}|(?:ரகசியச்|ரகசியக்|ரகசியப்|பாதுகாப்புக்) (?:சொல்|கேள்வி|பதில்)${M}`,
  ml: `(?:രഹസ്യ|സുരക്ഷാ) ?(?:വാക്ക്|പദ|ചോദ്യ|ഉത്തര|കോഡ്)${M}`,
  gu: `(?:ગુપ્ત|સુરક્ષા) (?:શબ્દ|પ્રશ્ન|સવાલ|જવાબ|ઉત્તર|કોડ|વાક્ય)${M}`, pa: `(?:ਗੁਪਤ|ਸੁਰੱਖਿਆ) (?:ਸ਼ਬਦ|ਸਵਾਲ|ਜਵਾਬ|ਕੋਡ|ਵਾਕ)${M}`, or: `ଗୁପ୍ତ (?:ଶବ୍ଦ|ପ୍ରଶ୍ନ|ଉତ୍ତର|କୋଡ୍)${M}`,
  vi: `(?:từ|cụm từ|câu hỏi|câu trả lời|câu) (?:bí mật|khôi phục|bảo mật|khóa)`,
};
/** Scripts without spaces between the words. */
const UNSPACED_NAMES = '秘密の(?:言葉|ことば|質問|答え|フレーズ|合言葉)|合言葉|(?:リカバリー|シード|復元|ニーモニック)(?:フレーズ|ワード)|助[记記][词詞]|(?:恢复|恢復|种子|種子)(?:短语|短語|词|詞)|密[语語]|暗[号號]|(?:安全|密保)(?:问题|問題|答案)|비밀 ?(?:단어|문구|질문|답)|(?:시드|복구) ?(?:구문|문구|단어)|보안 ?(?:질문|답)|คำลับ|วลี(?:กู้คืน|ลับ)|คำถาม(?:ลับ|ความปลอดภัย|เพื่อความปลอดภัย)|คำตอบลับ';
/** Alone these are a memory or a trade. Beside a bank they are what somebody is asked on the telephone. */
const WITH_BANK = `maiden names?|key ?words?|apellido de solter[ao]|nome de solteir[ao]|nom de jeune fille|m[aä]dchennamen?|cognome da nubile|meisjesnaam|flicknamn${L}|pi[gk]enavn${L}|nazwisk${L} panie[nń]ski${L}|k[iı]zl[iı]k soyad${L}|shaadi se pehle ka (?:naam|surname)`, BANK = /bank|banc[oa]|banque|security|seguridad|seguran|sécurité|sicherheit|sicurezza|login|account|konto|cuenta|conta|compte|बैंक|банк/iu;
let named: RegExp | undefined, beside: RegExp | undefined;
const whole = (s: string) => `(?<![\\p{L}\\p{M}])(?:${s})(?![\\p{L}\\p{M}])`;
const theNames = (): RegExp => named ??= new RegExp(`${whole(Object.values(NAMES).join('|'))}|${UNSPACED_NAMES}`, 'giu'), theBankNames = (): RegExp => beside ??= new RegExp(whole(WITH_BANK), 'giu');

/** "... is tiger", ": tiger", and the same words at the end: "sher mera secret word hai". */
const TOLD = /(?:[:=]|(?<![\p{L}\p{M}])(?:is|are|was|were|will be|hai|hain|h|tha|es|son|era|é|são|est|sont|è|sono|ist|sind|lautet|lauten|war|to|jest|są|är|er|on|ovat|je|jsou|sú|adalah|ni|este|sunt|a|az|είναι|это|є|هي|هو|ہے|ہیں|است|है|हैं|था|আছে|হল|হলো|છે|ਹੈ|ਹਨ|ଅଟେ|là|आहे|आहेत)(?![\p{L}\p{M}])|は|是|는|은|คือ)/giu;
const WORD = /[\p{L}\p{M}〇'’ʼ\u200c\u200d]+|\p{Nd}+/gu;
interface W { at: number; to: number; w: string }
const wordsOf = (s: string, from: number): W[] => [...s.matchAll(WORD)].map((m) => ({ at: from + m.index, to: from + m.index + m[0].length, w: m[0].toLowerCase().replace(/[’ʼ]/g, "'") }));
const small = (x: W): boolean => around().has(x.w) || around().has(x.w.replace(/'s$/, ''));
const THAT = /^(?:that|this|it|that's|it's|yeh|ye|woh|vo|यह|ये|वह|eso|esa|esto|esta|isso|esta|c'est|das|dies|es|questa|questo|dat|det|to|это|це)$/;
/** One word, or none, for what stands from the first word to the last one. */
const over = (ws: W[]): Unread | undefined => (ws.length ? { at: ws[0].at, to: ws[ws.length - 1].to } : undefined);

/** `WINDOW`: how far from a name it is read word by word. What lies further off in the same breath belongs to it, whatever it is. */
const MOST = 24, NEXT = 30, WINDOW = 2_000;
function behind(text: string): Unread[] {
  const all = [...text.matchAll(theNames()), ...(BANK.test(text) ? text.matchAll(theBankNames()) : [])].map((m) => ({ at: m.index, to: m.index + m[0].length })); if (!all.length) return [];
  const parts: { at: number; to: number }[] = []; let at = 0; for (const p of text.split(SENTENCE)) { parts.push({ at, to: at + p.length }); at += p.length; }
  const out: Unread[] = [];
  // Nobody names so many. A page that does is asked about as a whole from there on, and nobody waits for it to be read name by name.
  if (all.length > MOST) out.push({ at: all[MOST].at, to: text.trimEnd().length });
  for (const n of all.slice(0, MOST)) {
    const i = parts.findIndex((p) => n.at < p.to), from = Math.max(parts[i].at, n.at - WINDOW); let last = parts.findIndex((p) => n.to <= p.to), end = parts[last].to, to = Math.min(end, n.to + WINDOW), more = 0, ws = wordsOf(text.slice(n.to, to), n.to);
    // "On" is "is" in Finnish, and "on Monday" is no answer.
    const links = [...text.slice(n.to, to).matchAll(TOLD)].map((m) => ({ at: n.to + m.index, to: n.to + m.index + m[0].length })).filter((l) => text.slice(l.at, l.to).toLowerCase() !== 'on' || !ws.some((x) => x.at >= l.to && x.at <= l.to + 2 && small(x))), real = () => ws.filter((x) => !links.some((l) => x.at >= l.at && x.to <= l.to));
    // Named, and nothing told: the next breath says it, or the lines below do.
    while (last + 1 < parts.length && more++ < NEXT && (!real().length || (ws.length > 1 && plainRow(wordsOf(text.slice(parts[last + 1].at, parts[last + 1].to), 0))))) { end = parts[++last].to; to = Math.min(end, n.to + WINDOW); ws = wordsOf(text.slice(n.to, to), n.to); }
    // "The secret word of my bank is ...": the link counts only where nothing but small words stands before it. "My memorable word tiger is for the bank" tells it at once.
    const link = links.find((l) => ws.some((x) => x.at >= l.to) && ws.every((x) => x.at >= l.at || small(x))), tail = link ? ws.filter((x) => x.at >= link.to) : ws, left = tail.filter((x) => !links.some((l) => x.at >= l.at && x.to <= l.to));
    const behindIt = left.length > 0 && (!!link || left.length > 5 || left.some((x) => !small(x))); if (behindIt) out.push({ ...over(tail)!, ...(end > to ? { to: end } : {}) });
    // It stands before: "bluebird is the answer to my secret question", "sher mera secret word hai", and with no link at all "I chose tiger as my memorable word". Every word there that is on no short list is asked about.
    const before = wordsOf(text.slice(from, n.at), from), ends = [...text.slice(from, n.at).matchAll(TOLD)].map((m) => from + m.index), a = before.findIndex((x) => !small(x));
    if (a < 0) {
      // "Tiger. That is my memorable word."
      const had = parts[i - 1]; if (!behindIt && had && ends.length && before.length && THAT.test(before[0].w)) { const hit = over(wordsOf(text.slice(had.at, had.to), had.at)); if (hit) out.push(hit); } continue;
    }
    // Where it was told behind the name, only a link before it says that something was told there too: "ask the clerk, my memorable word is tiger".
    const upTo = ends.find((e) => e >= before[a].to) ?? (behindIt && link ? undefined : n.at); if (upTo === undefined) continue; let z = before.length - 1; while (z > a && (before[z].to > upTo || small(before[z]))) z--; out.push({ at: from > parts[i].at ? parts[i].at : before[a].at, to: before[z].to });
  }
  return out;
}

/** The small words of three letters and more, without which nobody speaks a whole sentence. All shorter ones count too. None of them is in a list that wallets take their words from. */
const SMALL = new Set(`the and are was were been has had did does but not for from with his her its our their she him them than these those who whom whose could should would don't didn't isn't it's i'm i've
  mera meri mere aur hai hain tha thi the kar karo karna liye nahi nahin mein hum tum aap uska uski unka yeh woh koi kuch bhi toh phir abhi wala wali
  los las una unos unas del con por para que como más muy sus mis esta está son fue hay não com uma das nos nas pela meu minha seu sua são foi está ele ela
  les des une est sont dans avec pour par pas qui mon son ses nous vous ils elle elles cette ces aux être
  der die das den dem des ein eine einen einem einer und ist sind war mit für von auf aus bei nach nicht auch ich wir ihr sie mein meine sein haben wird zum zur
  gli del della dei delle nel nella con per che non una mio mia suo sua anche
  het een dat voor met zijn haar niet naar maar ook ons wij aan uit
  och att det som för med inte har från till ett jag hon vid ikke fra jeg hun han
  się nie jest czy ale dla jak tym oraz przez pro jsem jsou aby
  ve bir için ile bu ama çok gibi ben sen biz var yok
  yang dan ini itu untuk dengan dari saya tidak akan pada ada kami kita juga jam hari setiap berapa
  kwa wangu yangu hii hiyo lakini
  egy hogy nem volt meg
  din pentru sunt care mai
  что это как для или мой моя мне был она они его для при від між але або
  και είναι από που για στο στη την τον της του με
  و في من على إلى هذا هذه أن مع لا هو هي عن کے کی کا میں سے پر ہے ہیں اور نہیں یہ وہ را که این
  में है हैं और की का के को से पर यह वह मैं नहीं भी तो था थी लिए कर हो आहे आणि माझा`.split(/\s+/));
/** A word as it stands in such a row: three letters or more, and no small one. */
const plainWord = (x: W): boolean => !/^\p{Nd}/u.test(x.w) && (UNSPACED.test(x.w) ? x.w.length < 12 : [...x.w].length > 2 && !SMALL.has(x.w));
/** "Word 1 is river, word 2 is winter": a phrase that is told with its places. Two of them are enough. */
const PLACED = /(?<![\p{L}\p{M}])(?:(?:words?|palabra|palavra|mot|wort|parola|woord|ord|sana|s[lł]owo|slovo|kelime|kata|neno|sz[oó]|cuv[aâ]nt(?:ul)?|shabd|शब्द|слово|λέξη|كلمة|מילה|শব্দ|పదం|ಪದ|சொல்|വാക്ക്|શબ્દ|ਸ਼ਬਦ) ?(?:number |num(?:ber)? |no\.? ?|#)?\d{1,2}|(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|last) word)(?![\p{L}\p{M}\p{N}])/giu;
function placed(text: string): Unread[] {
  const all = [...text.matchAll(PLACED)]; if (all.length < 2) return []; const ws = wordsOf(text, 0).filter((x) => x.at >= all[0].index + all[0][0].length && !all.some((m) => x.at >= m.index && x.to <= m.index + m[0].length)), hit = over(ws.filter((x, i) => i > 0 || !COPULA.test(x.w)));
  return hit && ws.some((x) => !small(x)) ? [hit] : [];
}
const COPULA = /^(?:is|are|es|é|è|est|ist|jest|är|er|hai|है)$/;
/** "1. river 2. winter": the number of a line is passed over. */
const counted = (x: W): boolean => /^\p{Nd}{1,2}$/u.test(x.w);
const plainRow = (ws: W[]): boolean => ws.some(plainWord) && ws.every((x) => plainWord(x) || counted(x));
/** Twelve is the shortest that a wallet has. A row of numbers is no such thing, and neither is one word said again and again: nine of them are different, and no numbers. */
const TWELVE = 12, DIFFERENT = 9;
function rowsOf(text: string): Unread[] {
  const out: Unread[] = []; let row: W[] = []; const end = () => { const n = row.filter((x) => !counted(x)); if (n.length >= TWELVE && new Set(n.filter((x) => !digitWord(x.w)).map((x) => x.w)).size >= DIFFERENT) out.push({ ...over(n)!, row: true }); row = []; };
  // "... at the gym. Call Asha ...": where a sentence ends, the row ends.
  let last = 0; for (const x of wordsOf(text, 0)) {
    // "1 is river, 2 is winter".
    if (row.length > 0 && counted(row[row.length - 1]) && COPULA.test(x.w)) { last = x.to; continue; }
    if (/[.!?।]\s/.test(text.slice(last, x.at)) && !/\p{Nd}/u.test(text[last - 1] ?? '')) end(); last = x.to; if (plainWord(x) || (row.length > 0 && counted(x))) row.push(x); else if (!counted(x)) end(); }
  end(); return out;
}
export function byAnotherName(text: string): Unread[] {
  // "Metamask phrase river winter ...": the name is a part of the row, and what stands behind it is the secret.
  const told = [...behind(text), ...placed(text)], rows = rowsOf(text).filter((r) => !told.some((x) => x.at <= r.to && x.to >= r.to && wordsOf(text.slice(r.at, Math.max(r.at, x.at)), 0).length < 5));
  return [...told, ...rows].sort((a, b) => a.at - b.at || b.to - a.to);
}
