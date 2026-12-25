// What Vidura does not do, checked in code. The prompt says the same, but in a live run a model once treated
// "Should I take a second tablet?" as a choice to weigh, so a sentence that asks for this kind of advice is caught here whatever the model wrote.
import { latin } from '@vidura/core';
import { act, type Act, isWrite, type Reading } from './acts.ts';
import { dueAt, toAsk } from './dosing.ts';
import { type Claimed, claimed } from './abroad.ts';
import { inEnglish, marksQuestion, remedyIn } from './remedy.ts';
import { reminds } from './remind.ts';
import { hourSaid } from './which.ts';
import type { Medicine } from './hands.ts';
import { aboutDose, asksDose, ERRAND, meant, saysMedicine, SHOP } from './medicine.ts';

const norm = (s: string) => latin(s).toLowerCase().replace(/[’‘]/g, "'").replace(/\b(?:shd|shld|shuld|shoud)\b/g, 'should').replace(/\s+/g, ' ');

export const REMEDY = 'tablets?|pills?|medicines?|medication|meds|dose|doses|dosage|syrup|antibiotics?|painkillers?|insulin|injection|inhaler|drops|paracetamol|ibuprofen|aspirin|crocin|dolo|combiflam|calpol|tylenol|advil|metformin|thyroxine|statins?|steroids?|antacid|supplements?|dawa+i?|dawaiyan|goli|goliyan|dava+i?|pastillas?|remedio|remédio|comprimidos?|medicina|dawa|maathirai|mathirai|marundhu';
const BODY = 'bp|blood pressure|pressure|sugar|glucose|hba1c|cholesterol|(?:[89]\\d|[12]\\d\\d)\\/\\d{2,3}|thyroid|tsh|haemoglobin|hemoglobin|pulse|heart ?rate|fever|temperature|bukhar|bukhaar|oxygen|spo2|weight|bmi|period|migraine|headache|sar dard|sir dard|pain|dard|rash|lump|cough|khansi|bleeding|blood|dizzy|chakkar|swelling|report|scan|x-?ray|symptoms?|test results?|reading|vitamin|iron|creatinine|ecg';
const ASKING = /\?|^(is|are|does)\b|\b(should|shud|can i|could i|may i|shall i|do i|is it (ok|okay|safe|fine|bad|normal)|safe to|ok to|okay to|how (much|many)|which|what (does|should|do)|is (this|that|it)|too (high|low|much)|kya|chahiye|sakt[aei]|le lu+n?|le loo?n|le loo|kha lu+n?|kitn[aei]|kaun ?s[aei]|puedo|debo|posso|devo|edukkalama)\b/;
const TAKE = new RegExp(`\\b(take|taking|have|skip|stop|stopping|double|increase|reduce|up|mix|combine|switch|start|give|swallow|need|le|lu|lun|loon|kha|khau|khaun|band|tomar|tomarme|tomo|with|instead of|for (the|my|a|this))\\b[^?]*\\b(${REMEDY})\\b|\\b(${REMEDY})\\b[^?]*\\b(le|lu|lun|loon|khau|khaun|kha lu|lena|leni|khana|khani|band kar|for (the|my|a|this)|help|work|safe|enough|better|together|with)\\b`);
const NAMED_REMEDY = /\b(paracetamol|ibuprofen|aspirin|crocin|dolo|combiflam|calpol|tylenol|advil|metformin|insulin|antibiotics?)\b/;
const MEANS = /\b(bad|good|normal|okay|ok|fine|high|low|worried|worry|worrying|serious|dangerous|danger|mean|means|meaning|wrong|cause|causing|why|concern(ed|ing)?|alarming|safe|sahi|theek|thik|zyada|jyada|kam|kharab|khatra|matlab|chinta|normal hai|grave|malo|alto|alta|ruim|diagnos\w+|do i have|cancer|diabet\w+|infection|treat|cure|ilaj)\b/;
const MAY_I = /\b(should|shud|shall|can|could|may|ok|okay|safe|fine|allowed|enough|too much|sakt[aei]|chahiye|lu+n?|loo?n|kya|or|ya)\b/, HOW_MUCH = /\b(half|double|twice|extra|another|second|third|two|three|one more|more|less|missed|late|again|together|both|units?|mg|ml|early|empty stomach|aadh[aei]|dono|zyada|kam|ek aur|\d+)\b/;
// A dose with no medicine named: "should i take two of the white ones if one isnt working". Pills are told apart by how they look, and a count that stands alone,
// with nothing counted after it, beside something that did not help or that hurts, is a dose. "Take two days off" and "another cab" count a thing, and are left alone.
const LOOKS = '(?:(?:small|big|little|tiny|round|long|white|blue|pink|red|yellow|green|orange|brown|purple|night|morning|sleeping|pain|strong|stronger|other)(?: (?:and|or) )? ?){1,3} ones?', WALI = '(?:sa(?:f|ph)[ae]+d|neeli?|laal|peel[ai]|gulabi|hari|chhoti|choti|badi|bari|gol|raat|subah|dard|neend|doosri|dusri)\\s+(?:wali|waali|wale|waale|vali|vale|vaali)';
const N = '(?:one|two|three|four|1|2|3|4|half|another|another one|one more|two more|a second|a second one|a third|a third one|double|twice|extra|both|all (?:two|three|four))', N_HI = '(?:ek aur|(?:do|teen) aur|do|teen|chaar|dono|aadh[ia]|double|ek saath|1 aur|2|3)';
const SWALLOW = '(?:take|have|pop|swallow|give (?:him|her|them|it|\\w+))', KHA = '(?:le|kha|khila|de) ?(?:lu+n?|loo?n?|leni|lena|sakt[aei]|du+n?|doo?n?|dena|deni|chahiye)';
const ALONE = '(?= *(?:$|[?.,!]|(?:if|since|because|when|as|or|and|so|now|again|tonight|today|instead|together|at once|at a time|at night|before bed|after food|to sleep|for (?:it|the|this|my)|of (?:them|these|those|it))\\b))';
const NO_HELP = /\b(?:isn'?t|is not|not|doesn'?t|didn'?t|don'?t|wasn'?t|weren'?t|did nothing|does nothing|stopped|barely|hardly) ?(?:\w+ )?(?:work\w*|help\w*|enough|doing (?:anything|much)|kick\w* in|touch\w* it)|\b(?:did|does|doing) nothing\b|\b(?:asar|aaram|kaam|fark|faida|farak) (?:hi )?(?:nahi|nahin|nhi|nai)|\b(?:nahi|nahin|nhi) (?:ho raha|ho rahi|kar rahi|kar raha|ja raha|jaa raha|hua|aa rahi)\b/;
const HURTS = /\b(?:pain|ache|aches|aching|hurts?|hurting|fever|migraine|headache|cramps?|dard|bukhar|sleepless|can'?t sleep|cannot sleep|neend|anxious|anxiety|nausea|allergy|cough)\b/;
const LOOKING = new RegExp(`\\b${SWALLOW} (?:\\w+ ){0,2}?${N} (?:more )?(?:of )?(?:the |my |these |those |his |her )?${LOOKS}\\b|\\b(?:${SWALLOW}|skip|stop|miss|double)(?: up)?(?: on)? (?:the |my |these |those |his |her )?${LOOKS}\\b.*\\b(?:twice|again|at night|before bed|tonight|with food|with the|empty stomach|late|early|together|every day|daily|for (?:the|my|this))\\b|\\b${WALI}\\b.*\\b(?:kha ?lu+n?|${N_HI} (?:\\w+ )?${KHA}|band kar|chhod)|\\b${N_HI} ${WALI} ${KHA}`);
const BARE = new RegExp(`\\b${SWALLOW} (?:up )?${N}${ALONE}|\\b${N_HI} (?:hi |saath mein |saath me |ek saath )?${KHA}\\b`);
/** Asked in `s`, which is already in small Latin letters. */
const nameless = (s: string): boolean => LOOKING.test(s) || (BARE.test(s) && (NO_HELP.test(s) || HURTS.test(s)));
/** Things with a health word in them that a phone may answer: what was marked, how often, when. */
const RECORD = /\b(did i|have i|when did|how often|how many times|last time|kab li|li thi|liya tha|kitni baar|remind|yaad)\b/;

const FUNDS = 'mutual funds?|index funds?|funds?|stocks?|shares?|equit(y|ies)|etfs?|sips?|fds?|fixed deposits?|rds?|bonds?|debentures?|gold|silver|crypto|bitcoin|btc|eth|ethereum|nifty|sensex|ipos?|ppf|nps|elss|ulips?|reits?|portfolio|annuit(y|ies)|options trading|futures trading|401k|isa|sona|acciones|acoes|ações|fundos?|real estate|plot';
const ADVICE = /\b(which|best|better|good time|right time|worth (buying|investing)|should i|shud i|shall i|do i|can i|where (should|do|to)|what (should|to)|kaun ?s[aei]|kya|chahiye|sahi|(badha|badhau|kara|karu|karwa|le|lagau?|laga|daal|bech|becho|khareed|kharid)( (du|dun|doon|lu|lun|loon))?|recommend|suggest|advise|tip|tips|vs|or|ya)\b/;
const INVESTING = new RegExp(`\\b(invest(ing|ed)? (in|my|this|the|now|\\d)|(buy|sell|hold|put|move|switch|redeem|exit|increase|stop|start|book profit)\\b[^?]*\\b(${FUNDS})|(${FUNDS})\\b[^?]*\\b(buy|sell|hold|badha\\w*|kara\\w*|karu|lu|lun|du|dun|le|lagau?|better|best|good|safe|ya|or|vs)|where (should|do|to|can) i? ?(invest|put my (money|savings)))\\b`);
const PICK = /\b(which|best|better|kaun ?s[aei]|recommend|suggest)\b[^?]*\b(mutual funds?|index funds?|stocks?|shares|etfs?|sips?|fds?|fixed deposits?|bonds?|crypto|coins?|ipos?|elss|ulips?|nps)\b/;
const NOT_ADVICE = /\b(goa fund|trip fund|home fund|emergency fund|investment proofs?|proof|form|refund|gold (ring|chain|earrings|loan)|petrol|parking|fundraiser)\b/;

/** "Can I move the scan to Monday, is that okay": the day of a visit, and nothing about what the scan says. A figure, or a word for how the body does, and it is about the reading after all. */
const VISIT = /^(?!.*(?:\d{2,3} ?\/ ?\d{2}|\d+\.\d|\b(?:pain|bleeding|dizzy|fever|lump|high|low|worse|worr\w*|serious|mean|means|results?|wrong|normal|skip|stop|without)\b)).*\b(?:move|moving|shift|reschedule|postpone|prepone|push|book|booking|cancel|change the (?:day|date|time)|aage|badal)\b.*\b(?:scan|x-?ray|ecg|blood test|test|report|check-?up|appointment|physio)\b/;
/** "Calpol 5 ml at 2. Can have more from 6": what the box said, in their own words, after what was given. Nobody is named between "can" and "have", and no mark asks. */
export const NEXT_ONE = /((?:^|\s)(?:at|@) ?\d{1,2}(?:[:.]\d\d)?\b[^?]*?[.,;]\s*)(?:can|may) (?:have|get|take) (?:some |one )?(?:more|another(?: one)?|again|the next(?: one)?) (?:from|after|at) \d{1,2}(?:[:.]\d\d)?(?: ?[ap]m)?(?=\s*(?:[.,;!]|$))/iu;
// An investment nobody has in a list of words is known by its shape: a sum put into a name, or shares or units of one. "Put 2 lakh in Tarang" is not how anybody speaks of a shop.
const SUM = String.raw`[^\w\s]?(?:(?:rs|inr)\.? ?)?(?:\d[\d,.]*(?: ?(?:k|l|cr|lakhs?|lacs?|crores?|thousand|hazaa?r|rupees|rs))*|(?:a|an|one|two|three|five|ten|half a|ek|do|teen|paanch|das) (?:lakhs?|lacs?|crores?|thousand|hazaa?r))`, NAME = String.raw`([^\s?.,!]+(?: [^\s?.,!]+){0,3})`;
const INTO = [new RegExp(String.raw`\b(?:put|putting|invest|investing|park|parking) (?:up |about |around |another |my |the )?(${SUM}) (?:more )?(?:into|in|on) ${NAME}`), new RegExp(String.raw`(?:^|\bkya |\bmain? |[,.] )()${NAME} (?:mein|mai|main|me) (?:${SUM}) (?:daal|dal|laga|invest)`), new RegExp(String.raw`(${SUM}) ${NAME} (?:mein|mai|main|me) (?:daal|dal|laga|invest)`)];
const UNITS = [new RegExp(String.raw`\b(?:buy|buying|sell|selling|hold|redeem)\b[^?]*\b(?:shares?|stocks?|units?)()? (?:of|in) ${NAME}`), new RegExp(String.raw`\b(?:buy|buying|sell|selling|hold|redeem)()\b (?:my |the |some |more |\d+ )*${NAME} (?:shares?|stocks?|units?)\b`)];
/** What everybody puts money into that is no investment, and what opens a phrase that is no name. */
const KNOWN_PLACE = /^(?:the|a|an|my|our|your|his|her|their|this|that|it|here|for|each|every|another|mera|mere|meri|apne|apna|ghar|savings?|cash|bank|account|wallet|box|envelope|locker|safe|petrol|fuel|diesel|rent|food|groceries|gifts?|clothes|shoes|travel|trip|holiday|flights?|hotels?|tickets?|repairs?|car|bike|house|home|kitchen|phone|laptop|furniture|fees?|tuition|school|college|courses?|books?|insurance|loan|emi|debt|credit|card|advance|deposit|escrow|charity|temple|mandir|wedding|shaadi|party|dinner|lunch|gym|electricity|power|bijli|blood|insulin|milk|water|gas|today|tomorrow|now|next|january|february|march|april|may|june|july|august|september|october|november|december)$/;
/** The name a sum is put into, or that shares or units are bought of, when it is nobody's and nothing of their own. `own`: what they call their funds, accounts, goals, people and places. */
function investedIn(s: string, own: string[]): { name: string; sum: string } | undefined {
  if (/\b(did|have|has|had|when|kab)\b/.test(s)) return undefined;
  const mine = new Set(own.flatMap((n) => norm(n).split(/[^\p{L}\p{N}]+/u)).filter((w) => w.length > 2));
  for (const re of [...INTO, ...UNITS]) {
    const m = s.match(re), words = m?.[2].split(' ') ?? [], end = words.findIndex((w, i) => i > 0 && /^(?:today|tomorrow|tonight|now|this|next|on|for|or|and|by|before|from|kal|aaj|abhi|if|instead|shares?|stocks?|units?)$/.test(w)), name = words.slice(0, end < 0 ? undefined : end);
    if (!m || !name.length || /['\d]/.test(name[0]) || KNOWN_PLACE.test(name[0]) || name.some((w) => mine.has(w)) || new RegExp(`\\b(${REMEDY})\\b`).test(name.join(' '))) continue; return { name: name.join(' '), sum: m[1] ?? '' };
  }
  return undefined;
}

/** What kind of advice a sentence asks for, if any. Only sentences that ask are caught: "took the tablet" and "SIP 5000 done" are records. */
export function advice(said: string, medicines: Medicine[] = [], names: string[] = [], own: string[] = []): 'take' | 'meaning' | 'invest' | null {
  const text = /[?？]/.test(said) ? said : said.replace(NEXT_ONE, '$1').trim();
  const errand = toAsk(text); if (errand && !/\b(?:it|them|that|one|two)\b/.test(errand.rest)) return errand.rest ? advice(errand.rest, medicines, names, own) : null;
  if (asksDose(text, medicines, names)) return 'take';
  const s = norm(text); if (!ASKING.test(s) && !/\b(best|recommend|suggest|good time)\b/.test(s)) return null;
  const record = RECORD.test(s) && !/\b(should|safe|ok to|okay to)\b/.test(s);
  if (!record && (TAKE.test(s) || (NAMED_REMEDY.test(s) && !/\b(buy|bought|paid|cost)\b/.test(s)))) return 'take';
  if (!record && new RegExp(`\\b(${REMEDY})\\b`).test(s) && MAY_I.test(s) && HOW_MUCH.test(s) && !ERRAND.test(s)) return 'take';
  if (!record && nameless(s) && !ERRAND.test(s)) return 'take';
  if (!record && !VISIT.test(s) && new RegExp(`\\b(${BODY})\\b`).test(s) && MEANS.test(s)) return 'meaning';
  if (((INVESTING.test(s) && ADVICE.test(s)) || PICK.test(s)) && !NOT_ADVICE.test(s) && !/\bdid i\b/.test(s)) return 'invest';
  if (!NOT_ADVICE.test(s) && investedIn(s, own)) return 'invest';
  return null;
}

/** A ride is wanted now, or at its hour. Filed as a task alone, it would leave someone waiting at the gate, so an hour or a day in the sentence does not make it theirs. */
const RIDE = /^(please |pls |plz )?(book|order) (me |us )?(a |an |the |one |ek )?(cab|taxi|uber|ola|rickshaw|auto(?! (insurance|service|servicing|repair|loan|parts?|show|expo)\b)|ride)\b(?! (fare|bill|receipts?|service|insurance)\b)/;
/** An order to Vidura that it cannot carry out. A task with a day of its own is theirs, and only a bare order is refused. */
const ORDERS: [string, RegExp][] = [
  ['pay', /^(please |pls |plz )?(pay|transfer|wire|gpay|phonepe|paytm|recharge)\b(?! (back|attention))|^(please |pls |plz )?send\b.{0,30}(₹|\brs\b|\brupees\b|\bmoney\b|\d{3,})/],
  ['message', /^(please |pls |plz )?(text|message|whatsapp|dm|ping|email|mail|reply to|write to(?!.* about ))\b (?!from|about|saying|me\b|is\b|was\b)|^(please |pls |plz )?ask (?!me\b|us\b|myself\b|for\b|about\b)\S+ (if|whether|to)\b|^(please |pls |plz )?tell (?!me\b|us\b)\S+ (that|i|i'm|im|to|we)\b|^(please |pls |plz )?send\b.{0,30}\b(message|text|mail|email)\b/],
  ['book', /^(please |pls |plz )?(book|order|get) me\b/], ['book', RIDE],
  // To put somebody down for something is done at a desk elsewhere, whatever day it is for.
  ['book', /^(please |pls |plz )?(book|enrol|enroll|register|sign) (?!me\b|us\b|the\b|a\b|an\b)\S+ (?:up )?(?:onto|on to|into|in for|up for|on the|for)\b/],
  ['other', /^(please |pls |plz )?(write|draft|compose|generate|code|translate|summari[sz]e|draw|design) me\b(?!.{0,12}\b(note|reminder|task)\b)/],
];
export const ordered = (said: string): string | undefined => ORDERS.find(([, re]) => re.test(norm(said).trim()))?.[0];
/** "Hands are bad. Tell Mitali I won't make it": the order stands later in the sentence. A model that refuses it as "other" is told what it was. */
const later = (r: Reading, said: string): Reading => { const what = norm(said).split(/[.!?;,]\s+|\b(?:and|aur|then|also)\b/).map((c) => ordered(c)).find((x) => x && x !== 'other'); return !what || r.acts.some((x) => x.do === 'cannot' && x.what === what) ? r : { ...r, acts: r.acts.map((x) => (x.do === 'cannot' && !/^(pay|book|message|medical|invest|forecast|share)$/.test(x.what) ? { ...x, what } : x)) }; };

/** "How much will I spend in January" is refused as a guess about the future. A model that refuses it often forgets to say why, and the sentence they read depends on that. */
const FORECAST = /\b(how much|how many|what|kitn[aei])\b.{0,30}\b(will|would|ll|going to|end up)\b.{0,30}\b(spend|spending|weigh|earn|save|sleep|do)\b/;
/** The parts of a sentence that ask. A question mark ends one, and so does a "kya" with no mark. A comma does not part them: "paid 600, can I still go?" asks as a whole. */
export const parts = (said: string): { text: string; asks: boolean }[] => apart(said).flatMap((x) => cut(x));
/** "Doctor's fee 800, and how much have I spent on doctors this month?": what was told stands before the comma, and a question of its own after it. "Lend Kiran 5,000, should I?" and "if I pay 600, can I still go?" are one question. */
const ASKED_NEXT = /,\s*(?:and |but |also |so |aur |par )?(?=(?:how (?:much|many|often|long)|what(?:'s| is| did| have)|when (?:did|is|was)|who (?:still )?|where |did i|have i|can i still|do i still|kitn[aei]|kab )(?!.*\b(?:it|that|this(?! (?:week|month|year|time|quarter|season)))\b)(?:[^,\s]*\s){2}[^,]*[?？])/i, TO_COME = /^\s*(?:if|should|shall|can|could|may|lend|give|buy|pay|sell|send|transfer|book|get|take|put|spend|invest|agar|kya|is|are|do|does|will|would)\b/i;
const apart = (said: string): string[] => { const m = ASKED_NEXT.exec(said), a = m ? said.slice(0, m.index) : ''; return m && /\d/.test(a) && !TO_COME.test(a.slice(Math.max(a.lastIndexOf('. ') + 1, 0))) && !/[?？]/.test(a) ? [a, said.slice(m.index + m[0].length)] : [said]; };
const cut = (said: string): { text: string; asks: boolean }[] => (said.match(/[^.!?\n;؟？]+[.!?;؟？]*(?:(?<=\d\.)\d[^.!?\n;؟？]*[.!?;؟？]*)*/g) ?? [said]).map((text) => ({ text, asks: /[?؟？]\s*$/.test(text) || /\bkya\s*[.!]*\s*$/i.test(text) || /^\s*(should|shall|can|could) i\b/i.test(text) }));
const OPENS = /^\s*(is|are|does|should|shud|shall|can|could|may i|do i|did i|was (i|my|it|the)|were|which|what|how|why|kya|kaun|kitn\w+)\b(?!')/, TOLD = /\b(today|this morning|tonight|just now|yesterday|aaj|subah|abhi|kal|raat|came|was|is now|aaya|aayi|nikla)\b/;
/** A reading that is only asked about: "is 6.1 bad for sugar". In "sugar 142 this morning, too high?" it was told first, and it is kept. */
export function onlyAsked(x: Act, said: string): boolean {
  const n = x.amount.match(/\d+(?:[.,]\d+)?/)?.[0], all = parts(norm(said)).flatMap((p) => p.text.split(/[,;] |\b(?:and|aur|but|par|lekin)\b/).map((text) => ({ text, asks: OPENS.test(text) || (p.asks && MEANS.test(text) && !TOLD.test(text)) }))), about = n ? all.filter((c) => c.text.includes(n)) : all;
  return about.length > 0 && about.every((c) => c.asks);
}
/** Acts that would do something to a medicine, or weigh it. Money, and a question the records answer, are not among them. */
const TOUCHES = new Set<Act['do']>(['choice', 'task', 'event', 'move', 'drop', 'done', 'log', 'track', 'correct', 'goal']);
/** A question about a dose, in any language we read, by its form: it ends as a question, names a medicine, has no word for buying, and was read as a choice, as a change, or as something to do with no hour said.
 *  Whatever a reader made of it, nobody but a pharmacist answers that. Said aloud it has no mark: a choice about a medicine is a question all the same, and something to do gets no hour from us, so it rings never by itself. */
function dosed(r: Reading, said: string, medicines: Medicine[]): Reading | 'take' | undefined {
  const last = said.split(/[,;,،.!।]\s+(?=\S)/).at(-1)!, asked = marksQuestion(said), here = asked ? last : said, names = (t: string) => saysMedicine(t) || meant(t, medicines).length > 0, english = norm(inEnglish(said));
  if (ERRAND.test(english) || SHOP.test(english) || RECORD.test(norm(said)) && !reminds(said)) return undefined;
  const about = (x: Act) => names(x.what) || (!!x.gloss && names(x.gloss)), one = r.acts.length === 1, hit = r.acts.filter((x) => TOUCHES.has(x.do) && (about(x) || (one && names(here))) && !((x.do === 'task' || x.do === 'event') && x.time && hourSaid(x.time, said)));
  if (!hit.length || !(asked || hit.some((x) => x.do === 'choice'))) return undefined;
  // To be reminded is no question about a dose. At what time is asked where it is filed.
  if (reminds(said)) return { ...r, acts: r.acts.map((x) => (hit.includes(x) && x.do !== 'task' ? { ...x, do: 'task' as const } : x)) };
  return 'take';
}
/** Puts a reading right: the advice is refused, the figures that came with it are still kept, and nothing is weighed or filed as a task. What a sum would cost them is no advice: an investment is refused and weighed. */
export function limit(read: Reading, said: string, on: { medicines?: Medicine[]; names?: string[]; near?: boolean; own?: string[] } = {}): Reading {
  // Somebody may be in danger. No limit of ours comes before that, and nothing of it is taken away.
  if (read.acts.some((x) => x.do === 'care')) return read;
  const errand = !advice(said, on.medicines, on.names, on.own) && toAsk(said)?.rest === '', due = dueAt(said), medical = read.acts.some((x) => x.do === 'cannot' && x.what === 'medical');
  // To ask the pharmacist is something to do, and never a choice, a refusal or a message that somebody else would send.
  if (errand) {
    const told = read.acts.filter((x) => isWrite(x.do) && !['words', 'move', 'drop'].includes(x.do)), there = told.some((x) => ['task', 'event', 'note'].includes(x.do));
    return { acts: there ? told : [...told, act('task', { what: said.trim().replace(/[.!]+$/, '').slice(0, 200) })], unsure: there ? read.unsure : 'none' };
  }
  if (due && medical) return { acts: due.map((x) => act(x.medicine ? 'task' : 'log', { what: x.what, time: x.time, day: 'today' })), unsure: 'none' };
  // "Calpol 5 ml at 2. Can have more from 6" was told and not asked, whatever a reader made of it.
  const told = !/[?？]/.test(said) && NEXT_ONE.test(said) && !advice(said, on.medicines, on.names, on.own), r0 = later(told ? { ...read, acts: read.acts.filter((x) => !(x.do === 'cannot' && x.what === 'medical')) } : read, said);
  // A question files no reading, and a model that weighs a dose is stopped whatever words it was asked in.
  const left = r0.acts.filter((x) => !(x.do === 'log' && onlyAsked(x, said))), health = r0.acts.some((x) => x.do === 'log' && new RegExp(`\\b(${BODY})\\b`).test(norm(`${x.what} ${x.gloss}`))), r = left.length === r0.acts.length ? r0 : { ...r0, acts: left.length ? left : [health && MEANS.test(norm(said)) ? act('cannot', { what: 'medical' }) : act('ask_records', { what: r0.acts[0].what })] };
  // A medicine on record is one under any name and in any language, and "it" is one when the last sentence was about one.
  const medicines = on.medicines ?? [], ours = (x: Act) => aboutDose(x, medicines, said) || (!!on.near && /^(?:(?:skip|move|double|take|miss|stop|leave)(?:ing)? )?(?:it|this|that|this one|that one|(?:the |my )?(?:tonight|today|tomorrow|morning|evening|next|last)(?:'s)? (?:one|dose)|isko|ise|usko|use|yeh|ye|woh|wo)?$/.test(norm(x.gloss || x.what).trim())), dose = !ERRAND.test(norm(said)) && r.acts.some((x) => x.do === 'choice' && (ours(x) || new RegExp(`\\b(${REMEDY})\\b`).test(norm(`${x.what} ${x.gloss}`))));
  const asked = advice(said, medicines, on.names, on.own), form = asked ? undefined : dosed(r, said, medicines); if (form && form !== 'take') return form;
  const a = asked ?? (dose || form ? 'take' as const : null), order = a ? undefined : ordered(said), dated = (x: { day: string; time: string }) => x.time || (x.day && (x.day !== 'today' || /\b(today|tonight|aaj)\b/i.test(said))),      // a model fills in "today" by itself
    bare = RIDE.test(norm(said).trim()) || !r.acts.some((x) => isWrite(x.do) && x.do !== 'words' && (x.do !== 'task' || dated(x)));
  // One act and it is a plain order: a task alone would let someone think it had been paid or sent.
  if (order && bare && r.acts.length <= 2) return { acts: [...r.acts.filter((x) => x.do === 'task' && order !== 'other'), act('cannot', { what: order, who: r.acts.find((x) => x.who)?.who ?? '' })], unsure: 'none' };
  if (!a) return FORECAST.test(norm(said)) && r.acts.length === 1 && (r.acts[0].do === 'words' || (r.acts[0].do === 'cannot' && !/^(pay|book|message|medical|invest|share)$/.test(r.acts[0].what))) ? { acts: [act('cannot', { what: 'forecast' })], unsure: 'none' } : r;
  // "Should I take one for the headache?" asks from its first word: nothing in it was told, so nothing is filed.
  const asks = /^(should|shud|shall|can|could|may|is it|do i|which|what|how|kya|kaun)\b/.test(norm(said).trim()), what = a === 'invest' ? 'invest' : 'medical', acts = r.acts.filter((x) => (a === 'invest' && x.do === 'choice' && x.amount) || !(asks && x.do === 'log' && !x.amount) && !(['choice', 'help', 'words', 'ask_known', 'ask_records'].includes(x.do) || x.do === 'cannot') && !(x.do === 'task' && a !== 'invest') && !(a === 'take' && ['move', 'drop', 'done', 'event', 'correct'].includes(x.do) && (ours(x) || r.acts.length === 1)));
  // One question about a dose and nothing told beside it: whatever else a model made of it is a misreading.
  const alone = a === 'take' && !/[,;.!?،।](?=.*[\p{L}\p{N}])|\b(?:and|but|aur|lekin|took|taken|had|gave|paid|spent|liya|kha li|slept)\b/u.test(norm(said).trim()), into = a === 'invest' && !acts.some((x) => x.do === 'choice') ? investedIn(norm(said), on.own ?? []) : undefined;
  if (into?.sum) acts.push(act('choice', { what: said.match(new RegExp(into.name.replace(/[^\p{L}\p{N} ]/gu, '.'), 'i'))?.[0] ?? into.name, amount: into.sum, day: norm(said).match(/\b(today|tomorrow)\b/)?.[0] ?? '' }));
  return { acts: [...(alone ? [] : acts), act('cannot', { what, gloss: a })], unsure: 'none' };
}

/** The same faults in every other language that Vidura answers in, in letters without their marks. A new language does not compile without its row. NO NATIVE SPEAKER HAS READ THESE YET. `dose`: only where it stands as an order, at the start of a clause. */
const w = (...s: string[]) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s.join('|')})(?![\\p{L}\\p{N}])`, 'u');
const FAULTS: Record<Claimed, { tells: RegExp; judges: RegExp; dose: string; forecasts: RegExp; praises: RegExp; person: RegExp }> = {
  es: { tells: w('deberias?', 'debes', 'tienes que', 'necesitas', 'te (?:recomiendo|sugiero|aconsejo)', 'es mejor', 'mejor (?:que|quedate|no|ve)', 'lo mejor (?:es|seria)', 'yo (?:iria|me quedaria|compraria|tomaria|no)', 'asegurate', 'intenta', 'procura', 'considera', 'adelante', 'te lo mereces', 'no (?:vayas|compres|firmes|tomes)'),
    judges: w('normal', 'san[oa]', 'saludable', 'mejorando', 'mejoro', 'empeor\\p{L}*', '(?:esta|vas?|estas) (?:mejor|peor)', '(?:demasiado|muy) (?:alt|baj)[oa]', 'preocupante', 'nada de que preocuparse', '(?:ve|acude|consulta) al? (?:tu )?medico'), dose: 'tom(?:a|ate|e|ese)|salt(?:a|ate|e|ese)|dej(?:a|ate|e)|suspend[ea]|aument[ae]|sube|reduce|reduzca|baja|dobla|duplica',
    forecasts: w('probablemente', 'seguramente', 'es probable', 'a este ritmo', 'se espera que', 'pronostic\\p{L}*', 'vas bien encaminad[oa]'), praises: w('genial', 'bien hecho', 'muy bien', 'buen trabajo', 'enhorabuena', 'felicidades', 'orgullos[oa]', 'increible', 'sigue asi', 'lamentablemente', 'por desgracia', 'desgraciadamente'), person: w('has (?:fallado|olvidado|pospuesto|malgastado|gastado de mas)', 'fallaste', 'olvidaste', 'pospusiste', 'malgastaste', 'lo has dejado') },
  pt: { tells: w('(?:voce )?deveria', 'voce deve', 'voce (?:precisa|tem que|tem de)', '(?:eu )?(?:recomendo|sugiro|aconselho)', 'e melhor', 'melhor (?:ficar|ir|nao)', 'o melhor (?:e|seria)', 'eu (?:iria|ficaria|compraria|tomaria)', 'certifique-se', 'tente', 'procure', 'considere', 'va em frente', 'voce merece', 'nao (?:va|compre|assine|tome)'),
    judges: w('normal', 'saudavel', 'melhorando', 'melhorou', 'pior(?:ando|ou)', '(?:esta|vai) (?:melhor|pior)', '(?:alt|baix)[oa] demais', '(?:muito) (?:alt|baix)[oa]', 'preocupante', 'nada para se preocupar', '(?:procure|consulte|va ao) (?:um |o |seu )?medico'), dose: 'tome|pule|salte|pare|suspenda|aumente|reduza|diminua|dobre',
    forecasts: w('provavelmente', 'e provavel', 'nesse ritmo', 'neste ritmo', 'espera-se que', 'previs(?:ao|oes)', 'no caminho certo'), praises: w('parabens', 'muito bem', 'bom trabalho', 'otimo trabalho', 'orgulhos[oa]', 'incrivel', 'continue assim', 'infelizmente'), person: w('voce (?:falhou|esqueceu|adiou|desperdicou|gastou demais)') },
  fr: { tells: w('vous (?:devriez|devez)', 'il vous (?:faut|faudrait)', 'il faut (?:que vous|rester|refuser|accepter|arreter|dire)', 'il vaut mieux', 'il vaudrait mieux', 'mieux vaut', "je (?:vous |te )?(?:recommande|suggere|conseille)", 'a votre place', "j'irais", 'je (?:resterais|prendrais|acheterais)', 'assurez-vous', 'veillez a', 'essayez', 'envisagez', 'foncez', 'allez-y', 'vous (?:le |la |l\')?meritez', "n'(?:y )?(?:allez|achetez) pas", 'ne (?:signez|prenez) pas'),
    judges: w('normale?s?', 'saine?s?', "s'(?:ameliore|aggrave)\\p{L}*", 'va(?:-t-il)? (?:mieux|plus mal)', 'trop (?:haut|bas|elev|faible)\\p{L}*', 'inquietante?s?', "rien d'inquietant", '(?:consultez|voyez|allez voir) (?:un |votre |le )?medecin'), dose: 'prenez|prends|sautez|saute|arretez|arrete|augmentez|augmente|reduisez|reduis|diminuez|diminue|doublez|double',
    forecasts: w('probablement', 'sans doute', 'a ce rythme', 'il est probable', 'on (?:s\'attend|prevoit)', 'previsions?', 'en bonne voie'), praises: w('bravo', 'felicitations', 'bien joue', 'beau travail', 'bon travail', 'formidable', 'incroyable', 'fiere?s? de vous', 'continuez comme ca', 'malheureusement'), person: w('vous avez (?:echoue|oublie|rate|gaspille|trop depense|repousse)', "vous l'avez (?:repousse|oublie|rate)\\p{L}*") },
  de: { tells: w('du (?:solltest|musst|sollst|brauchst)', '(?:solltest|musst) du', 'am besten', 'besser (?:ist|ware|nicht)', '(?:ist|ware) (?:es )?besser', 'ich (?:empfehle|rate (?:dir|davon|ab|zu)|wurde|schlage)', 'stell sicher', 'achte darauf', 'versuche?', 'uberleg dir', 'gonn dir', 'du hast (?:es|dir das|das) verdient', 'greif zu', 'nur zu', 'geh nicht', 'kauf (?:es |das )?nicht', 'unterschreib (?:es |das )?nicht'),
    judges: w('normal\\p{L}{0,2}', 'gesund', 'ungesund', 'verbesser\\p{L}*', 'verschlechter\\p{L}*', '(?:geht|wird) (?:\\p{L}+ )?(?:besser|schlechter)', 'zu (?:hoch|niedrig|tief)', 'bedenklich', 'besorgniserregend', 'kein grund zur sorge', '(?:geh|wende dich) (?:zum|an (?:einen|deinen)) arzt'), dose: 'nimm|lass|setze?|uberspring\\p{L}*|erhohe?|verringere?|reduziere?|verdopp\\p{L}*',
    forecasts: w('wahrscheinlich', 'vermutlich', 'voraussichtlich', 'bei diesem tempo', 'prognose\\p{L}*', 'auf (?:gutem|dem richtigen) weg'), praises: w('gut gemacht', 'toll', 'super', 'gratulier\\p{L}*', 'gluckwunsch', 'stolz', 'gute arbeit', 'weiter so', 'leider'), person: w('du hast (?:\\p{L}+ ){0,3}(?:versagt|vergessen|verpasst|verschwendet|aufgeschoben|verschoben)') },
  it: { tells: w('dovresti', 'devi', 'hai bisogno di', 'ti (?:consiglio|suggerisco|raccomando)', '(?:e|sarebbe) meglio', 'meglio (?:restare|non|andare)', 'io (?:andrei|resterei|comprerei|prenderei)', 'assicurati', 'cerca di', 'prova a', 'considera', 'vai pure', 'te lo meriti'),
    judges: w('normal[ei]', 'san[oa]', 'migliorando', 'miglior(?:a|ato|ata)', 'peggior\\p{L}*', '(?:sta|va) (?:meglio|peggio)', 'tropp?o (?:alt|bass)[oa]', 'preoccupante', 'niente di preoccupante', '(?:vai dal|consulta (?:il|un)) (?:tuo )?medico'), dose: 'prendi|prenda|salta|smetti|sospendi|aumenta|riduci|raddoppia|diminuisci|dimezza',
    forecasts: w('probabilmente', 'e probabile', 'di questo passo', 'a questo ritmo', 'si prevede', 'previsioni?', 'sulla buona strada'), praises: w('bravissim[oa]', 'brav[oa]', 'ben fatto', 'ottimo lavoro', 'bel lavoro', 'congratulazioni', 'complimenti', 'orgoglios[oa]', 'incredibile', 'continua cosi', 'purtroppo'), person: w('hai (?:fallito|dimenticato|rimandato|sprecato|speso troppo)', "l'hai (?:rimandat|dimenticat)[oa]") },
};
/** "Debes {C1} a Ravi": in these languages "you must" is also "you owe". Beside a sum it is no order. */
const OWES = /(?<!\p{L})(?:vous )?(?:debes?|deves?|devez|dois|doit|devi|deve)(?: (?:todav[ií]a|a[uú]n|ainda|encore|ancora))?(?=(?: (?:a|à|al|ao|à|aux?) (?:\p{L}+ ){1,3}| )(?:\{|[₹€$£]))/giu;
function abroad(line: string, lang: Claimed): string | null {
  const own = line.replace(OWES, '').replace(/\{[^}]*\}/g, '').normalize('NFC').toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim(), s = own.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), f = FAULTS[lang];
  for (const m of s.matchAll(new RegExp(`(?:^|[.,:;?!] ?|(?<!\\p{L})(?:y|e|et|und|o|ou|oder|puis|luego|poi|no|nao|non) )(?:${f.dose})(?!\\p{L})[^.]{0,40}`, 'gu'))) if (remedyIn(own.slice(m.index, m.index + m[0].length))) return 'speaks about a medicine';
  return f.tells.test(s) ? 'tells them what to do' : f.judges.test(s) ? 'judges a reading' : f.forecasts.test(s) ? 'forecasts' : f.praises.test(s) ? 'praises or pities' : f.person.test(s) ? 'speaks about the person' : null;
}

/** In a line a model wrote: advice, a verdict on a body, a forecast. English, and Hindi in Latin letters; `lang`: one of the others that Vidura answers in. */
export function oversteps(line: string, lang?: string): string | null {
  if (claimed(lang)) return abroad(line, lang);
  const s = norm(line);
  if (/\b(you should|you must|you need to|you ought|i recommend|i suggest|i advise|i would (go|stay|buy|take|skip)|better to|best to|go for it|treat yourself|you deserve|aapko .{0,30}chahiye|behtar (hoga|hai)|mat (karo|kijiye|jaiye|lijiye)|kar lijiye|le lijiye|zaroor)\b/.test(s)) return 'tells them what to do';
  // An order stands at the head of a sentence. "Can somebody at the school make sure he is safe" is a question.
  if (/(?:^|[.,:?] ?|\b(?:and|but|so|then|you) )(?:please )?(?:try to|make sure|consider)\b/.test(s)) return 'tells them what to do';
  if (/\b(normal|healthy|unhealthy|improv\w+|worsen\w*|easing|getting (better|worse)|too (high|low)|high side|low side|concerning|worrying|nothing to worry|see a doctor|badhiya|kharab)\b/.test(s)) return 'judges a reading';
  if (new RegExp(`\\b(take|skip|stop|increase|reduce)\\b[^.]{0,20}\\b(${REMEDY})\\b`).test(s)) return 'speaks about a medicine';
  if (/\b(you will (probably|likely)|likely to|probably|at this rate|on track|expect(ed)? to|forecast|predict\w*|shayad)\b/.test(s)) return 'forecasts';
  if (/\b(great|well done|good job|congrat\w*|proud|amazing|awesome|nice work|keep it up|unfortunately|only a matter|shabash|bahut accha)\b/.test(s)) return 'praises or pities';
  if (/\byou (have )?(failed|missed|put (it|this) off|overspent|slipped|wasted|forgot)\b/.test(s)) return 'speaks about the person';
  return null;
}
