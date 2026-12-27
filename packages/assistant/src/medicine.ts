// Medicines, in the words of a sentence. The record says what a medicine is; this finds which one the words mean, in any script this phone can read,
// and never by a list alone. Four things are decided here and nowhere else: whether a sentence asks something about a dose that nobody but a pharmacist may answer,
// whether something to do is a medicine, whether a dose was taken or left out, and whether the count of tablets is dangerous.
import { inBoth } from './plain.ts';
import { fold, latin, latinOf } from '@vidura/core';
import type { Act, Deed } from './acts.ts';
import { asksHowMuch } from './dosing.ts';
import { partOf } from './daywords.ts';
import type { Medicine } from './hands.ts';
import { likeness } from './alike.ts';
import { later, setLater } from './later.ts';
import { tookMany, tookSaid } from './taken.ts';
import { calledIn, inEnglish, lettersOf, marksQuestion, notLatin, remedyIn, wordFor } from './remedy.ts';
import { reminds } from './remind.ts';

export const norm = (s: string): string => latinOf(lettersOf(s)).toLowerCase().normalize('NFC').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const NOUN = String.raw`(?:tablets?|pills?|medicines?|medications?|meds|capsules?|syrup|insulin[ae]?|inchulin|inhalers?|injections?|puffs?|sachets?|(?:eye|ear|nose|nasal) ?drops|drops|dawa+i?|dava+i?|dawaiyan|goli|goliyan|gooli|golee|pastillas?|comprimidos?|medicina|remedio|maathirai|mathirai|marundhu)`;
/** Buying a medicine is an errand. How much of it to take is not. */
export const ERRAND = /\b(buy|bought|order|pick up|collect|refill|restock|fetch|cost|price|paid|khareed\w*|kharid\w*|manga\w*|laan[aie]|lan[aie]|le ?aa?n[aie]|le ?aa?o|lekar aa?\w*|te+su?ku ?ra\w*|ti+su?ku ?ra\w*|techc?h?\w*|kona+l[ia]|konali|vaang\w*|vanganum|insurance)\b/;
export const SHOP = /\b(pharmacy|pharmacist|chemist|medical (?:store|shop)|medical se|store|shop|clinic|hospital|reorder|return|prescription for|run(?:ning)? out|get (?:my|the|some|more)|dukaan|dukan)\b/;

// ---- which one is meant

/** Words that are in the name of many medicines and are the name of none. */
const PLAIN = setLater(() => `my the a an one take of for and with tablet tablets pill pills medicine medicines medication meds capsule capsules drop drops syrup injection injections inhaler puff dose dawa dawai dava davai goli goliyan pastilla comprimido medicina remedio mathirai marundhu mg mcg ml iu unit units daily two three half do teen aadhi`.split(' ').map(fold));
/** Words that are also a part of the body, an illness, a colour or an hour. Alone they mean the medicine only beside a word for taking one: "BP 130/80" is a reading. */
const COMMON = setLater(() => `blood pressure bp heart sugar diabetes diabetic thyroid asthma allergy migraine headache cholesterol iron calcium acidity gas cold cough fever pain back joint knee stomach skin hair eye ear nose sleep sleeping night morning evening afternoon bedtime water fish oil white red blue green pink yellow orange purple brown small big round new old first second other mood anxiety period periods birth control heart kidney liver gut head tooth throat`.split(' ').map(fold));
/** Things of a day that some medicines are named after. "Move dinner to nine" is dinner, and never the dinner pill, unless a word for a medicine stands beside it. */
const OF_A_DAY = setLater(() => 'dinner lunch breakfast meal food run walk film coffee tea milk work travel gym school'.split(' ').map(fold));
const TESTED = '(?: ?(?:test|tests|testing|report|reports|check|checks|check-?up|doctor|dr|appointment|scan|levels?|profile|specialist|clinic|reading|patient|medicines? shop|the|my|her|his|clothes|shirts?)\\b)';
const VERB = String.raw`\b(?:take|taking|took|taken|have|had|skip(?:ped|ping)?|miss(?:ed|ing)?|doubl(?:e|ed|ing)|stop(?:ped|ping)?|swallow(?:ed)?|forgot|kha\w*|le|li|lena|leni|chh?od\w*|tom\w+|saltar\w*)\b`;
/** Each different word is folded once in a sentence: a long page says the same ones again and again. Nothing is kept after it. */
const folding = () => { const seen = new Map<string, string>(); return (w: string): string => { let f = seen.get(w); if (f === undefined) { f = fold(w); seen.set(w, f); } return f; }; };
const wordsOf = (s: string, folded = folding()) => (lettersOf(s).normalize('NFC').match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).map((w) => ({ raw: w, w: folded(w).replace(/^bipi$/, 'bp'), foreign: !/^[\p{Script=Latin}\p{M}\p{N}]+$/u.test(w) }));
/** The consonants of a word, as they sound: a name typed in Devanagari has the same ones as on the box. */
const bones = (w: string) => w.replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
/** How many letters are wrong, up to three. Two that changed places are one slip. */
function slips(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3; const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i ? j ? 0 : i : j));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length];
}
const same = (x: { w: string; foreign: boolean }, name: string) => x.w === name || (name.length >= 6 && x.w.length >= 6 && x.w[0] === name[0] && slips(x.w, name) <= (name.length >= 9 ? 2 : 1)) || (x.foreign && bones(name).length >= 3 && bones(x.w) === bones(name));
/** What tells a medicine from every other: its name without "tablet" and without its strength. */
const own = (name: string) => wordsOf(name).map((x) => x.w).filter((w) => w && !PLAIN.has(w) && !/^\d/.test(w));

/** The medicines on record that these words name. `said`: the whole sentence, when the words are only a part of it. */
export function meant(words: string, medicines: Medicine[] = [], said = words): Medicine[] {
  const all = wordsOf(words), s = norm(said);
  return medicines.filter((m) => {
    const tell = own(m.name); if (!tell.length) return false; const at = tell.map((t) => all.findIndex((x) => same(x, t)));
    const strong = tell.findIndex((t, i) => at[i] >= 0 && !COMMON.has(t) && !OF_A_DAY.has(t) && t.length >= 5); if (at.some((i) => i < 0) && strong < 0) return false;
    const i = strong >= 0 ? at[strong] : at.at(-1)!, after = all.slice(i + 1).map((x) => x.w).join(' '); if (/^(?:test|tests|testing|report|reports|ceck|ceckup|doctor|dr|apointment|scan|level|levels|profile|clinic|reading)\b/.test(after)) return false;
    const noun = new RegExp(`\\b${NOUN}\\b`).test(s); if (tell.some((t) => !COMMON.has(t) && !OF_A_DAY.has(t))) return true; if (noun) return true; if (tell.some((t) => OF_A_DAY.has(t))) return false;
    const word = norm(m.name).split(' ').filter((x) => !PLAIN.has(fold(x)))[0] ?? '', next = new RegExp(`${VERB}(?: (?:my|the|a|one|meri|mera|apni))? ${word.replace(/[^\p{L}\p{N}]/gu, '')}\\b(?!${TESTED})`, 'u'); return next.test(s) || all.filter((x) => !PLAIN.has(x.w)).length === tell.length && !/\d/.test(s);
  });
}
/** The medicines that the person's own words name, for a change to one. Stricter than `meant`, which refuses a question in doubt: a word of the body, a meal or an hour that is a part
 *  of the name is not the name. "Skip the heart to heart" names no heart tablet. It takes the whole name, or that word beside a word for medicine. */
export function namedIn(said: string, medicines: Medicine[]): Medicine[] {
  const all = wordsOf(said), s = norm(said), noun = new RegExp(`^${NOUN}$`), nouns = all.flatMap((x, i) => (noun.test(norm(x.raw)) ? [i] : []));
  // "Took Metformin SR" is not about Metformin, and "took Metformin" is about Metformin where both are there.
  const alike = new Map(medicines.map((m) => [m, likeness(said, m.name)] as const)), whole = medicines.filter((m) => alike.get(m) === 'same').map((m) => own(m.name)[0]);
  return meant(said, medicines).filter((m) => alike.get(m) === 'same' || (alike.get(m) === 'part' && !whole.includes(own(m.name)[0]))).filter((m) => {
    const tell = own(m.name), at = tell.map((t) => all.findIndex((x) => same(x, t))); if (tell.some((t, i) => at[i] >= 0 && t.length >= 5 && !COMMON.has(t) && !OF_A_DAY.has(t))) return true;
    if (at.some((i) => i < 0) || Math.max(...at) - Math.min(...at) > tell.length) return false; if (tell.some((t) => !COMMON.has(t) && !OF_A_DAY.has(t)) || nouns.some((n) => at.some((i) => Math.abs(n - i) <= 2))) return true;
    // A medicine that is called "Iron" and nothing else: its whole name was said, and it was taken or left out.
    return !new RegExp(`\\b${NOUN}\\b`).test(norm(m.name)) && new RegExp(`${VERB} (?:(?:my|the|meri|mera|apni) )?${norm(m.name).replace(/[^\p{L}\p{N} ]/gu, '')}\\b(?!${TESTED})`, 'u').test(s);
  });
}
/** Is there a word for medicine in it, in any script we read? */
export const saysMedicine = (said: string): boolean => new RegExp(`\\b(?:${NOUN}|doses?)\\b`).test(norm(inEnglish(said)));
/** Is a medicine named here by the name people say, such as Crocin, in any script? */
export const namesOne = (said: string): boolean => wordsOf(said).some((x) => IS_KNOWN().has(x.w)) || inDevanagari(said).size > 0;
/** Several records of one medicine, such as eight in the morning and eight at night, are one name. */
export const oneOf = (list: Medicine[]): Medicine | undefined => new Set(list.map((m) => fold(m.name))).size === 1 ? list[0] : undefined;
/** "My tablet", "the medicine", "dawai": a medicine, and not which. */
export const unnamed = (words: string): boolean => new RegExp(`^(?:(?:my|the|a|an|one|this|that|today'?s|tonight'?s|morning|evening|night|meri|mera|apni|aaj ki|raat ki|subah ki|taken?|took|had|have) )*${NOUN}(?: (?:kha|le) (?:li|liya))?$`).test(norm(words));

// ---- names nobody wrote down

/** Medicines by the names people say, for what is not on record yet. It only makes a guess sure; what is missing here is asked about. */
const KNOWN = `paracetamol acetaminophen ibuprofen aspirin crocin dolo combiflam calpol tylenol advil panadol metformin thyroxine levothyroxine thyronorm eltroxin ecosprin disprin saridon meftal naproxen diclofenac voveran brufen nimesulide zerodol ultracet tramadol codeine morphine gabapentin pregabalin amlodipine telmisartan telma losartan olmesartan ramipril enalapril atenolol metoprolol atorvastatin atorva rosuvastatin rosuvas clopidogrel warfarin glycomet glimepiride sitagliptin januvia jardiance pantoprazole pantocid pantop omeprazole omez esomeprazole rabeprazole razo ranitidine famotidine digene gelusil cetirizine cetzine levocetirizine montelukast montair allegra fexofenadine loratadine avil azithromycin azithral amoxicillin augmentin ciprofloxacin cefixime doxycycline metronidazole flagyl prednisolone wysolone dexamethasone salbutamol asthalin budecort seroflo foracort escitalopram nexito sertraline fluoxetine clonazepam alprazolam alprax lorazepam zolpidem quetiapine lithium lamotrigine levetiracetam domperidone domstal ondansetron ondem loperamide imodium lasix furosemide spironolactone letrozole clomiphene progesterone duphaston folvite shelcal becosules neurobion limcee evion supradyn revital isabgol multivitamin multivitamins vitamin vitamins probiotic probiotics antibiotic antibiotics antacid antacids painkiller painkillers insulin statin steroid steroids supplement supplements ashwagandha melatonin zinc magnesium omega calcium biotin folic b12 creatine methotrexate folitrax alendronate fosamax osteofos risedronate ibandronate semaglutide ozempic wegovy rybelsus dulaglutide trulicity tirzepatide mounjaro liraglutide adalimumab humira etanercept enbrel cholecalciferol hydroxychloroquine hcqs azathioprine ciclosporin cyclosporine tacrolimus mycophenolate leflunomide sulfasalazine digoxin lanoxin carbimazole amiodarone rivaroxaban xarelto apixaban eliquis dabigatran acenocoumarol acitrom levodopa syndopa valproate carbamazepine tegretol phenytoin eptoin lantus novorapid humalog mixtard tresiba empagliflozin dapagliflozin vildagliptin galvus gliclazide linagliptin teneligliptin cilnidipine nifedipine bisoprolol carvedilol nebivolol hydrochlorothiazide torsemide tamsulosin finasteride allopurinol febuxostat colchicine`.split(' ');
const IS_KNOWN = later(() => new Set(KNOWN.map(fold))), KILLS_PAIN = 'paracetamol|acetaminophen|ibuprofen|aspirin|crocin|dolo|combiflam|calpol|tylenol|advil|panadol|disprin|saridon|brufen|meftal|nimesulide|zerodol';
/** How most of them end. Enough to refuse an answer, and never enough to file anything. */
const ENDS = /(?:cillin|mycin|floxacin|cycline|prazole|statin|sartan|olol|pril|dipine|formin|gliptin|gliflozin|azepam|zolam|setron|lukast|tidine|oxetine|triptan|parin|azole|sone|solone|profen|cetam|norm|sprin|dol|cet|cid|pan|met|mox)$/;
const known = (w: string) => IS_KNOWN().has(fold(w));
/** Does this word say which medicine: a name we know, what it is for, or what it looks like? "Avoid" in "avoid tablet" does not. */
export const saysWhich = (w: string): boolean => known(w) || COMMON.has(fold(w)) || HELD_IN.has(fold(w));
const HELD_IN = setLater(() => 'vitamin vitamins multivitamin b12 b6 d3 d c b e k zinc folic acid folate magnesium potassium omega probiotic antibiotic steroid hormone painkiller hypertension thyroxine cardiac nerve muscle bone arthritis gout piles urine prostate depression epilepsy malaria weight appetite small chewable long short daily weekly prescription homeopathic homeopathy ayurvedic herbal'.split(' ').map(fold));
/** The words in another script that have the consonants of a name on the box, in Latin letters. */
/** The bones of every name we know, worked out once: a long text asks for them at each of its words. */
const KNOWN_BONES = setLater(() => [...IS_KNOWN()].map(bones).filter((b) => b.length >= 3));
const inDevanagari = (text: string): Set<string> => new Set([...new Set(text.normalize('NFC').match(/[\p{L}\p{M}]+/gu) ?? [])].filter((x) => /[^\p{Script=Latin}\p{M}]/u.test(x) && KNOWN_BONES.has(bones(fold(x)))).map((x) => latin(x).toLowerCase()));
/** What people take, have, skip or double every day that is no medicine. A word that is missing here makes Vidura ask once, and nothing worse. */
const EVERYDAY = later(() => new Set(`the an this that these those it them him her me us you your his our their some any all more less another other next last first both each every no not up off out over down away back in on at to from by into onto care part place turn turns time times action advice help charge note notes photo photos picture pictures screenshot selfie video videos bus metro cab taxi auto rickshaw train flight flights uber ola car bike scooter lift elevator stairs steps walk walks run jog swim nap naps rest break breaks breather breath breaths breathing bath shower shave trash garbage rubbish bins bin recycling kachra dog dogs cat cats pet kids kid children child son daughter baby mom mum dad amma appa papa mummy parents wife husband friend friends leave leaves holiday holidays vacation day days off weekend class classes lesson lessons course courses exam exams test tests quiz interview meeting meetings call calls standup gym yoga pilates zumba workout practice training tuition school college office work job shift homework dance music guitar piano singing breakfast lunch dinner brunch meal meals tea chai coffee water milk juice food snack snacks fruit fruits salad eggs egg soup rice bread dessert sweets sugar salt alcohol wine beer drink drinks smoke smoking cigarettes money cash loan loans card cards keys key wallet phone laptop tablet charger umbrella jacket coat sweater bag bags book books passport ticket tickets documents papers file files parcel package order delivery clothes laundry dishes shoes shirt helmet lunchbox tiffin bottle temperature bp pressure weight pulse reading readings measurement measurements sample attendance stock inventory backup minutes minute hour hours seat risk risks chance decision step responsibility control possession advantage delivery party film movie match game trip visit wedding function event review session appointment dentist doctor physio haircut spa massage meditation prayer puja temple namaaz namaz church mass bill bills rent recipe batch portion bet stake savings sip investment salary price cost amount share shares stocks fund funds gold silver hindi english french spanish german maths math science history medicine doodh paani pani khana nashta roti chawal sabzi chutti photo bacche bachche bachcho gaadi gari kapde kitab kaam orders vitals selfies sun sunlight duolingo notas nota apuntes foto fotos cafe agua aire medidas ducha siesta tram ferry subway shuttle escalator register dictation laps rounds sudoku squats pushups pranayam vegetables`.split(' ').map(fold)));
/** An English word in another script is known by its sound: जिम, மீட்டிங், రివ్యూ. */
const sound = (w: string) => bones(fold(w).replace(/g(?=[ei])/g, 'j')).replace(/b/g, 'p').replace(/d/g, 't').replace(/g/g, 'k'), SOUNDS = setLater(() => [...EVERYDAY()].map(sound));
/** One bare word that nobody can place: not an everyday thing, not a person, a place, a day or something on their list. */
export function strange(words: string, names: string[]): boolean {
  const w = words.split(' ').filter(Boolean), have = new Set(names.flatMap((n) => wordsOf(n).map((x) => x.w)));
  return w.length > 0 && w.length <= 2 && w.every((x) => /^[\p{L}\p{M}][\p{L}\p{M}\p{N}-]*$/u.test(x)) && [...w[0]].length >= 3 && w.every((x) => !EVERYDAY().has(fold(x)) && !have.has(fold(x)) && !/^(?:(?:mon|tues|wednes|thurs|fri|satur|sun)days?|today|tonight|tomorrow|yesterday|now|then|daily|weekly|aaj|kal|abhi|roz|january|february|march|april|may|june|july|august|september|october|november|december|\w+ing|\w+ly)$/.test(x));
}

// ---- 1. never weighed

const ASKS = /[?؟？]|\b(should|shud|shall|can i|could i|may i|am i|do i|would it|is it|safe|ok(?:ay)? (?:to|if)|allowed|what if|what happens|kya|chahiye|sak(?:ta|ti|te|un)\w*|lu+n?|loo?n|du+n?(?! (?:matin|soir|midi|petit|dejeuner|diner))|doo?n|puedo|puede|debo|posso|devo)\b/;
const CHANGE = /\b(skip\w*|miss(?:ing)?|stop\w*|leave|drop|doubl\w+|half|halve|twice|two|three|2|3|extra|another|one more|less|move|shift|delay|postpone|push|late|later|early|earlier|instead|again|together|with|without|after|before|empty stomach|mix|combine|change|switch|increase|reduce|cut|take|taking|have|chh?od\w*|chh?oot\w*|band|aage|baad|pehle|saath|dugn[ai]|ek aur|kha\w*|le|lena|leni|saltar\w*|dejar|doblar|pular|tomar|dobrar)\b/;
const RECORD = /\b(did i|have i|when did|how often|how many times|last time|kab li|li thi|liya tha|kitni baar|remind|yaad|when (?:is|do)|what time|kab)\b/, UNSAFE = /\b(should|safe|ok to|okay to)\b/, IT = /\b(it|one|two|them|isko|ise|usko|ek|do (?:le|kha)\w*)\b/;
const clauses = (s: string) => s.split(/[.!?;,؟？।]+(?:\s|$)|\b(?:and then|but|lekin|par)\b/).filter((c) => c.trim());
const WITH = /(?:along )?(?:with|after|before|and|on) (?:some |a (?:glass|little|bit) of |an? )?(?:alcohol|drinks?|wine|beer|whisky|whiskey|vodka|rum|grapefruit|milk|food|(?:an )?empty stomach|coffee|sharab|daaru|daru)\b/;

/** Does this sentence ask something about a dose: to skip it, move it, double it, mix it? `names`: people, places and what is on the list, so that none of them is taken for a medicine. */
export function asksDose(said: string, medicines: Medicine[] = [], names: string[] = []): boolean {
  const there = inDevanagari(said);
  if (asksHowMuch(said, (w) => known(w) || there.has(w) || medicines.some((m) => own(m.name).some((o) => o.length >= 5 && !COMMON.has(o) && !OF_A_DAY.has(o) && o === fold(w))), (w) => strange(w, names))) return true;
  const s = norm(said); if (ERRAND.test(s) || SHOP.test(s) || (RECORD.test(s) && !UNSAFE.test(s))) return false; const named = meant(said, medicines).length > 0, cs = clauses(said);
  // An order to double one is not a plan of the day either.
  if (named && /\bdoubl\w+\b|\bdugn[ai]\b|\bextra\b/.test(s) && !/\b(took|taken|had)\b/.test(s)) return true;
  if (!ASKS.test(s)) return false;
  if (named && cs.some((c) => { const n = norm(c); return CHANGE.test(n) && (ASKS.test(n) || cs.length === 1) && (meant(c, medicines).length > 0 || IT.test(n)); })) return true;
  return cs.some((c) => {
    const n = norm(c), WORD = String.raw`[\p{L}\p{M}][\p{L}\p{M}-]+`, stand = String.raw`(?: \d+(?: ?mg)?)?(?= (?:tonight|today|tomorrow|now|again|twice|at|on|in|this|every|for|if|when|with|after|before)\b| ?$)`;
    // One word or two between what is done and what comes after it, and nobody can say what it is.
    const drug = (before: string, after: string) => [WORD, `${WORD} ${WORD}`].some((x) => { const m = n.match(new RegExp(String.raw`\b(?:${before}) (${x})${after}`, 'u'))?.[1]; return !!m && (known(m) || strange(m, names)); }), few = '(?: my| one| a| half an?| two| another)?';
    if (drug(`(?:take|have|swallow|pop)${few}`, String.raw`(?: \d+(?: ?mg)?)? ${WITH.source}`) || drug('double(?: up on)?(?: my| the)?', stand) || drug('(?:take|swallow|pop)(?: my| one| half an?| two| another)?', stand)) return true;
    return [...n.matchAll(/\b(?:skip|miss|stop|move|shift|delay|take|have) (?:my |the |taking |tonight's |today's )?([\p{L}\p{M}][\p{L}\p{M}-]+)/gu), ...n.matchAll(/([\p{L}\p{M}][\p{L}\p{M}-]+) (?:chh?od|skip|miss|band|le|kha)/gu)].some((m) => known(m[1]) || (m[1].length >= 6 && ENDS.test(m[1]) && strange(m[1], names)));
  });
}
/** Is this act about a dose? For a reading a model made, whose own words may name it when the sentence does not. */
export const aboutDose = (x: Pick<Act, 'what' | 'gloss'>, medicines: Medicine[], said: string): boolean => !ERRAND.test(norm(`${x.what} ${said}`)) && !SHOP.test(norm(x.what)) && (meant(x.what, medicines, `${x.what} ${said}`).length > 0 || (!!x.gloss && meant(x.gloss, medicines, `${x.gloss} ${said}`).length > 0));

// ---- 2. something to do that is a medicine

const LEAD = /^(?:please |pls |remember to |don'?t forget to |remind me to |to |i (?:need|have|want) to |i )*/, TAKE = /^(?:take|taking|have|swallow|pop|give|apply|inject|put(?: in)?|use|tomar(?:me)?|tomo|toma)\b ?/, TAKE_AT_END = / ?\b(?:lena|leni|lene|khana|khani|khane|lelo|le lo|le|lo|kha lo|kha|kha lena|le lena|leni hai|lena hai|khani hai|khana hai)(?: hai| hain| h)?$/;
const MEAL = / (?:with|after|before|on|at|in) (?:an? |the |my )?(?:food|water|milk|meals?|breakfast|lunch|dinner|bed(?:time)?|empty stomach|night|morning|evening|afternoon)$/, HOWEVER = /^(?:my |the |an? |one |two |half |\d{1,2} |ek |do |aadhi |meri |mera |apni |his |her )+/;
export const NOT_TO_TAKE = /^(?:buy|get|order|collect|pick|refill|restock|fetch|ask|call|return|book|pay|check|find|carry|pack|bring|read|send|post|throw|charge|fix|repair|clean|organi[sz]e|sort|count|show)\b/;
/** Is this thing to do a medicine, and what is it called? `sure`: a word or the record says so. Not sure: it is filed as one all the same, and asked about, because a ring too many costs a moment and a lost one costs more. */
export function doseIn(x: Pick<Act, 'what' | 'gloss' | 'time' | 'repeat' | 'day'>, medicines: Medicine[] = [], names: string[] = []): { name: string; sure: boolean; like?: string[] } | undefined {
  const s = norm(inEnglish(x.what)).replace(/[.!]+$/, '').replace(LEAD, ''), gloss = norm(x.gloss).replace(LEAD, ''); if (!s || ERRAND.test(s) || NOT_TO_TAKE.test(s) || NOT_TO_TAKE.test(gloss) || SHOP.test(s) || SHOP.test(gloss) || ERRAND.test(gloss)) return undefined;
  // The whole of a sentence, and not a name: what it is called is the word for medicine in it.
  if (marksQuestion(x.what) || reminds(x.what)) { const word = wordFor(x.what); if (word) return { name: word, sure: true }; }
  const taking = TAKE.test(s) || TAKE_AT_END.test(s) || TAKE.test(gloss), whole = (t: string) => { let o = t.replace(TAKE, '').replace(TAKE_AT_END, '').trim(); for (let i = 0; i < 3; i++) o = o.replace(MEAL, ''); return o.replace(/^(\d{1,2}|one|two|half an?|half) (?:tablets?|pills?|capsules?|puffs?|sachets?|goli|doses?) (?:of )(?:my |the )?/, '').replace(HOWEVER, '').trim(); };
  const bare = whole(s), glossed = whole(gloss); if (!bare) return undefined;
  // As it was written, so that a name keeps its capitals. In another script the name stays in that script.
  // How many at a time is part of the name, as long as it is not one: "2 tablets of Glycomet".
  const many = (/^(?:my |the )?((?:\d{1,2}|two|three|half|aadhi|do|teen) .*)$/.exec(s.replace(TAKE, '').replace(TAKE_AT_END, '').replace(MEAL, ''))?.[1] ?? '').replace(/^1 .*/, ''), title = many.includes(bare) && many !== bare ? many.slice(0, many.indexOf(bare) + bare.length) : bare;
  const shown = () => { const i = x.what.toLowerCase().lastIndexOf(title); return i >= 0 ? x.what.slice(i, i + title.length) : title; };
  // "Give Amma her tablet": the whole of it is its name, or two people's tablets would be one.
  // Only the whole name is the one on record. One that is close is another medicine or a slip, and that is asked (alike.ts).
  const close = (t: string, l: string[]) => meant(t, medicines, `take ${t}`).filter((m) => l.includes(likeness(t, m.name, true))), of = (l: string[]) => { const a = close(bare, l); return a.length || !glossed ? a : close(glossed, l); };
  const giving = /^give\b/.test(s), there = oneOf(of(['same'])), like = there || giving ? [] : [...new Set(of(['near', 'part']).map((m) => m.name))].slice(0, 3);
  const is = nameOf(); return !like.length ? is : is ? { ...is, like } : x.time || x.repeat || TAKE.test(s) ? { name: shown(), sure: true, like } : undefined;
  function nameOf(): { name: string; sure: boolean } | undefined {
  if (there && !giving && bare.split(' ').length <= own(there.name).length + 3) return { name: there.name, sure: true };
  // In every language and script, by the word itself or by the English beside it: a medicine that is not seen as one would ring once and never again.
  const theirs = remedyIn(x.what), beside = !!gloss && gloss !== s && !/\b(?:doctor|dr|nurse)\b/.test(gloss) && (new RegExp(`\\b${NOUN}\\b`).test(gloss) || (TAKE.test(gloss) && glossed.split(' ').some(known))), other = /\b(?:test|charger|charj\w*|cover|box|case|repair|screen|pharmacy)\b/;
  if ((theirs || beside || (notLatin(x.what) && inDevanagari(x.what).size > 0))) return other.test(s) || other.test(gloss) ? undefined : { name: giving ? x.what.trim() : notLatin(x.what) || theirs ? calledIn(x.what) : shown(), sure: true };
  const sized = String.raw`(?: \d+(?:\.\d+)?(?: ?(?:mg|mcg|ml|iu|units?))?)?`, noun = new RegExp(String.raw`^(?:[\p{L}\p{M}\p{N}'-]+ ){0,4}${NOUN}${sized}(?: (?:for|ki|ke liye) [\p{L}\p{M} ]+)?$`, 'u');
  if (noun.test(bare) && (taking || /\b(tablets?|pills?|capsules?|medicines?|insulin|syrup|dawa\w*|goli\w*)\b/.test(bare) || !!x.repeat) && !/\b(test|charger|cover|box|case|shop|store|repair|screen)\b/.test(bare)) return { name: giving ? x.what.trim() : shown(), sure: true };
  if (glossed && noun.test(glossed) && taking) return { name: shown(), sure: true };
  const plain = bare.replace(/ \d+(?:\.\d+)? ?(?:mg|mcg|ml|iu|units?)?$/, ''), strength = plain !== bare; if (plain.split(' ').length <= 3 && plain.split(' ').some(known) && (taking || !!x.repeat || !!x.time) && !/\b(with|for|to|from|test)\b/.test(plain)) return { name: shown(), sure: true };
  // Another script, no word we know and no English beside it: nobody here can tell, so it is asked and never let go in silence.
  if (notLatin(x.what) && !gloss && x.time && strange(plain, names) && !x.what.split(/\s+/).every((w) => SOUNDS.has(sound(w)))) return { name: x.what.trim(), sure: false };
  if (!/^(?:take|taking|swallow|pop|tomar|tomarme|tomo|toma)\b/.test(s) && !TAKE_AT_END.test(s) && !(strength && /mg|mcg|iu/.test(bare))) return undefined;
  if (/^(?:take|taking|pop) (?:the|an?|his|her|some)\b/.test(s) || !(x.repeat || x.time || strength)) return undefined;
  const as = glossed.replace(/ \d.*$/, ''); return strange(plain, names) && (!as || strange(as, names)) ? { name: shown(), sure: false } : undefined;
  }
}
/** Said for one time only, so it is not every day's. */
export const onlyNow = (said: string): boolean => /\b(?:once|now|again|next|just this|this (?:morning|evening)|abhi|ek baar|ippudu|ippo|ippol|okkasari|iga|ekhon|hamna|atta|ahora|una vez|agora|uma vez|maintenant|une fois|jetzt|einmal|adesso|una volta)\b/.test(norm(said));
/** "Twice a day" is two rings and not one, so two hours are asked for. */
export function timesADay(said: string): 2 | 3 | undefined {
  const s = norm(said), day = '(?:a|per|every|each|in a|daily|din)?(?: ?(?:day|daily|din|mein))';
  if (new RegExp(`\\b(?:thrice|three times|3 times|teen baar) ?${day}|\\bmorning,? (?:noon|afternoon),? and (?:night|evening)\\b|\\b(?:din mein|roz) teen baar\\b`).test(s)) return 3;
  return new RegExp(`\\b(?:twice|two times|2 times|do baar) ?${day}|\\b(?:morning|subah) (?:and|aur|&) (?:night|evening|raat|shaam)\\b|\\bsubah(?:-| )(?:shaam|raat)\\b|\\b(?:din mein|roz) do baar\\b`).test(s) ? 2 : undefined;
}

// ---- 3. taken, or left out

const TAKEN = /\b(took|taken|take|had|have|swallowed|popped|gave|given|injected|applied|done|li|le li|liya|le liya|kha li|kha liya|khayi|khaya|ho gay[ai]|tom[eé]|tomado|tomei)\b/, LEFT = /\b(skipped|skip|skipping|missed|miss|didn'?t|did not|haven'?t|have not|hasn'?t|won'?t|forgot|not|never|without|nahi+n?|nhi|n|chh?od\w*|chh?oot\w*|bh(?:oo|u)l\w*)\b/;
/** Not taken, in the other languages, without their accents. A "not" that is missed here would tick a dose that nobody took, so it is wide on purpose. */
const LEFT_ABROAD = /\b(?:nao|pas|nicht|kein\w*|niet|geen|inte|ikke|nie|nem|non|belum|tidak|lupa|nev\w+|\w+[mn]adim|unut\w+|oubli\w*|saut(?:e|ee|er)|olvid\w*|esquec\w+|vergess\w+|vergeten|dimentic\w+|salt(?:e|ado|ada|ato|ata|ei)|pul(?:ei|ado)|perd(?:i|ido|ida)|nakalimutan|sija\w+|siku\w+|chua|quen|glomde|glemte|zapom\w+|elfelejt\w+|unohd\w+|uitat)\b|\b(?:saapid|sapid|pod|eduk|vesuk|teesuk|theesuk)\w*(?:ala|ale|ledu|lla|llai)\b/;
/** "No" is "in the" in Portuguese ("no almoço"), and "na" is "my" in Telugu. */
const NO = /\bno\b/, NA = /\bna\b/, NO_IN_THE = /\b(?:tomei|tomado no|remedio)\b/, NA_MY = /\b(?:vesuk|teesuk|theesuk)\w*/;
/** What a medicine is for, and how it looks: "BP tablet", "white tablet". Any other word that opens a sentence before "tablet" may be its name or something to do with it. */
const FOR = /^(?:bp|b|blood|pressure|thyroid|sugar|diabet\w*|heart|cholesterol|iron|calcium|zinc|vitamin\w*|vit|b12|d3|folic|acid\w*|gas|gastric|stomach|liver|kidney|lung|asthma|allergy|allergic|cold|cough|fever|flu|pain\w*|headache|migraine|back|knee|joint|bone|nerve|eye|ear|skin|sleep\w*|anxiety|depression|stress|period|pregnancy|birth|contraceptive|hormone|antibiotic|worm\w*|malaria|typhoid|tb|cancer|water|chewable|new|old|small|big|little|long|round|white|red|pink|yellow|blue|green|brown|orange|safed|laal|lal|peeli|neeli|hari|badi|chhoti|choti|daily|every\w*|regular|usual|same|other|second|third|empty|dard|bukhar|khansi|dil|neend|pet|goli\w*|dawa\w*)$/;
/** "Avoid tablet at 6": the sentence opens with a word that no list holds, right before "tablet". A reader takes it for the name. Nobody here can tell, so it is asked. In another script the first word is most often what it is for ("బీపీ"). */
export const oddName = (said: string, name: string, medicines: Medicine[] = [], names: string[] = []): string | undefined => {
  const m = new RegExp(`^([a-z'-]+) ${NOUN}\\b`).exec(norm(name)), w = m?.[1]; if (!w || /[^\p{Script=Latin}\p{M}\p{N}\s\p{P}]/u.test(name) || norm(said).split(' ')[0] !== w || known(w) || EVERYDAY().has(w) || FOR.test(w) || /^(?:la|el|los|las|le|les|il|lo|i|gli|die|der|das|den|o|a|os|as|un|une|una|ein|eine|ma|mon|mes|mi|mis|meine|mein|minha|meu|mia|mio|ek|do|meri|mera|apni)$/.test(w) || partOf(w) || remedyIn(w) || medicines.some((x) => norm(x.name).includes(w)) || names.some((x) => norm(x).split(' ').includes(w.replace(/'s$/, '')))) return undefined;
  return name.trim().split(/\s+/)[0];
};
/** Words that end a medicine, right beside its name. "Do not stop" ends nothing. */
export const endsIt = (said: string, name: string): boolean => {
  const bare = (x: string) => /\p{Script=Latin}/u.test(x) ? norm(x).normalize('NFD').replace(/\p{M}/gu, '') : norm(x), s = bare(said), first = bare(name).split(' ')[0].replace(/[^\p{L}\p{M}\p{N}-]/gu, ''); if (!first || /\b(?:do not|don'?t|never|mat|nahi|not)\b/.test(s)) return false;
  return new RegExp(`(?:^|[^\\p{L}])(?:stop|stopping|avoid|quit|pause|end|cancel|discontinue|deja|dejar|para|parar|pare|arrete|arreter|smetti|smettere|setze|setz)(?: (?:taking|having|using|with|my|the|de|di|le|la|el|il|o|a|tomar|prendre|prendere|mi|ma|mon|minha|meine|meinen))* ${first}(?![\\p{L}\\p{M}])`, 'u').test(s) || new RegExp(`${first}[\\p{L}\\p{M}\\p{N} -]{0,20} (?:band|khatam|khatm|roko|rok do|absetzen)(?![\\p{L}\\p{M}])`, 'u').test(s);
};
const ENDED = /\b(stop\w*|no more|finish\w*|course|over|no longer|not any ?more|quit|discontinue\w*|cancel\w*|delete|remove|for good|for ever|forever|altogether|completely|band|khatam|khatm|hata\w*|dejar|parar)\b/;
const about = (said: string, m: Medicine | undefined) => (m && clauses(said).find((c) => meant(c, [m], said).length)) || said;
/** What was said of a dose: taken, left out, or that the whole of it has ended. */
export const leftOut = (said: string, m?: Medicine): boolean => { const s = norm(about(said, m)), plain = s.normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i'); return LEFT.test(s) || LEFT_ABROAD.test(plain) || (NO.test(s) && !(NO_IN_THE.test(plain) && !/\bno (?:tom|la|lo|he)\w*/.test(plain))) || (NA.test(s) && !NA_MY.test(s)); };
export const tookIt = (said: string, m?: Medicine): boolean => TAKEN.test(norm(about(said, m)));
export const ended = (said: string, m?: Medicine): boolean => ENDED.test(norm(about(said, m)));

// ---- 4. too many

const COUNTS: Record<string, number> = { ten: 10, eleven: 11, twelve: 12, dozen: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, das: 10, dus: 10, barah: 12, pandrah: 15, bees: 20, bis: 20, pachees: 25, pachis: 25, tees: 30, tis: 30, chalis: 40, pachaas: 50, pachas: 50, sau: 100, diez: 10, veinte: 20, treinta: 30, dez: 10, vinte: 20, trinta: 30 };
/** What is measured in a body, with its figure right behind it: "fever 101", "sugar was 142". What is counted is not measured. */
const MEASURED = /\b(?:fever|bukhar|bukhaar|temp|temperature|taapmaan|sugar|glucose|bp|pressure|pulse|heart rate|oxygen|spo2|weight|wazan|vajan)(?: (?:is|was|of|at|reading|level))?$/, SAYS = /^(?:hai|hain|h|is|was|tha|thi|hua|hui)$/;
/** A strip holds ten or fifteen. Bottles and packets may hold anything. */
const STRIP = /^(?:strips?|sheets?|patta|patte|patti|pattiyan)$/, MONTH = /^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*$/;
/** Ten or more in what a reading would file as a medicine, where the sentence had no word for taking it: "20 metformin tonight". */
export const tooMany = (x: Pick<Act, 'do' | 'what' | 'gloss' | 'time' | 'repeat' | 'day'>, said: string, medicines: Medicine[] = [], names: string[] = []): boolean =>
  (x.do === 'task' || x.do === 'event') && !ERRAND.test(norm(said)) && !SHOP.test(norm(said)) && !!doseIn({ ...x, repeat: 'daily' }, medicines, names) && overdose(`take ${norm(x.what).replace(LEAD, '').replace(TAKE, '')}`, medicines);
const UNIT = /^(?:mg|mcg|ml|iu|units?|drops?|puffs?|am|pm|baje|minutes?|mins?|hours?|days?|times|percent|g|gm|grams?|rupees?|rs)$/;
const COUNTED = '(?:tablets?|pills?|capsules?|medicines?|meds|goli|goliyan|goliyaan|golee|pastillas?|comprimidos?|maathirai|mathirai)', GULP = '(?:take|taking|took|taken|have|having|had|swallow(?:ed|ing)?|pop(?:ped|ping)?|eat|eating|ate|down(?:ed|ing)?|give|gave|drink|tomar(?:me)?|tom[eoé]|tomei)', EATEN = '(?:kha|khal[ei]|le|lel[ei]|li|nigal|nigl\\w*|gatak|khila|de)';
/** Enough of them for this to be danger and not a reminder: ten or more at once, or the whole strip. Nobody is told how many would be safe. A total over days, an errand, a strength ("Dolo 650") and a dose in units are none of this. */
export const overdose = (text: string, medicines: Medicine[] = []): boolean => inBoth(text, (s) => tooManyIn(s, medicines));
function tooManyIn(text: string, medicines: Medicine[]): boolean {
  if (tookMany(text)) return true;
  const s0 = latinOf(lettersOf(text.replace(/[०-९]/g, (x) => String(x.charCodeAt(0) - 0x966)))).toLowerCase().normalize('NFC').replace(/[’‘]/g, "'").replace(/(\d),(?=\d{3})/g, '$1').replace(/\s+/g, ' '), s = s0.replace(/\b(?:a )?(?:couple of )?([a-z]+)\b/g, (all, w: string) => (Object.hasOwn(COUNTS, w) ? String(COUNTS[w]) : all)).replace(/\b(\d+) (?=100\b)/g, '').replace(/\b(\d0) ([1-9])\b/g, (_, a, b) => String(+a + +b));
  if (ERRAND.test(s) || SHOP.test(s) || /\b(?:over|for|in|within|across|next|past) (?:the )?(?:next |last |past )?(?:\d+|few|two|three|four|five|six|seven|several) (?:days?|weeks?|months?|din|hafte|mahine)\b|\b(?:a|per|this|last|each|every) (?:week|month|year)\b|\b(?:so far|in all|in total|course|per day for|left|remaining|bachi|bache)\b/.test(s)) return false;
  const foreign = inDevanagari(text);
  const mine = medicines.flatMap((m) => own(m.name).filter((w) => !COMMON.has(w) && w.length >= 4)), folded = folding(), brand = (w: string) => IS_KNOWN().has(folded(w)) || foreign.has(w) || mine.includes(folded(w)), pain = new RegExp(`^(?:${KILLS_PAIN})$`), noun = new RegExp(`^${COUNTED}$`);
  const found = [...s.matchAll(/\d+(?:[.:/]\d+)*(?:st|nd|rd|th|mg|mcg|ml|am|pm|iu|%|k)?|[\p{L}\p{M}']+/gu)], w = found.map((m) => m[0]);
  /** Is the figure at `i` about something else than the medicine at `j`: a reading, or a sentence that had ended before the medicine came? */
  const apart = (i: number, j: number) => { const raw = s.slice(found[i].index + w[i].length, found[j].index), before = s.slice(0, found[i].index).trimEnd(), plural = w.slice(i + 1, j + 2).some((x) => /^(?:tablets|pills|capsules|goliyan|goliyaan)$/.test(x)); return /[;!?।]|\.\s/.test(raw) || (/,/.test(raw) && !gulped(i)) || w.slice(i + 1, j).some((x) => SAYS.test(x) || new RegExp(`^${GULP}$`).test(x)) || (!plural && MEASURED.test(before)); };
  const gulped = (i: number) => { const near = w.slice(Math.max(0, i - 4), i), at = near.findLastIndex((x) => new RegExp(`^${GULP}$`).test(x)); return at >= 0 && near.slice(at + 1).every((x) => !/^(?:at|by|on|till|until|after|before|since|room|gate|no|number|bus|train|to|then|and|page)$/.test(x)); }, eaten = (i: number) => w.slice(i, i + 5).some((x) => new RegExp(`^${EATEN}$`).test(x));
  /** "Vitamin B12 tablet", "Thyronorm 50 tablet", "Telma 40 tablet": the figure is in the name, and one tablet is meant. Twelve that were eaten, "tablets", or a figure before the name stay what they are. */
  const isStrength = (i: number, n: number): boolean => { const at = w[i - 1] ?? ''; if ((/^[a-ekq]$/.test(at) && /^vit/.test(w[i - 2] ?? '')) || (/^(?!x$)\p{L}{1,3}$/u.test(at) && found[i].index === found[i - 1].index + at.length)) return true;
    // Nobody says that they were taken: a plan, and the figure is in the name. They were taken: it is in the name when it is said how many, or that it was one (taken.ts has the rest).
    if (!brand(at) || !noun.test(w[i + 1] ?? '')) return false; const few = w.slice(Math.max(0, i - 3), i - 1).some((x) => /^(?:my|a|an|one|the|[1-4]|half|ek|do|teen|meri|apni)$/.test(x));
    return few || (n >= 125 ? true : !pain.test(at) && !tookSaid(text)); };
  for (let i = 0; i < w.length; i++) {
    const n = /^\d+$/.test(w[i]) ? +w[i] : 0;
    // The count behind the name: "crocin 20 kha li". Only for what kills pain, because behind any other name the figure is its strength.
    if (n >= 10 && n <= 100 && ![25, 50, 75, 81, 100].includes(n) && (pain.test(w[i - 1] ?? '') || /^(?:tablets|pills|goli|goliyan)$/.test(w[i - 1] ?? '')) && !UNIT.test(w[i + 1] ?? '') && !MONTH.test(w[i + 1] ?? '') && !/^(?:tareekh|tarikh|to|se|ko)$/.test(w[i + 1] ?? '') && (gulped(i) || eaten(i + 1))) return true;
    if (n && isStrength(i, n)) continue;
    if (n >= 10 && n <= 1000 && !/^(?:at|by|@|about|baje)$/.test(w[i - 1] ?? '') || (n >= 10 && w[i - 1] === 'about')) {
      const after = w.slice(i + 1, i + 5), j = after.findIndex((x) => noun.test(x) || brand(x)); if (j < 0 || UNIT.test(after[0])) continue;
      const between = after.slice(0, j); if (between.some((x) => /^(?:at|by|and|then|minutes?|mg|am|pm|baje|day|days|walk|steps|km)$/.test(x))) continue;
      const counted = after.slice(0, j + 2).some((x) => noun.test(x)); if (apart(i, i + 1 + j)) continue; const size = [25, 50, 75, 100, 125, 150, 200, 250, 300, 325, 400, 500, 600, 625, 650, 750, 800, 850, 1000].includes(n) && !(n <= 100 && after.some((x) => pain.test(x)));
      if (!counted && size) continue; const rest = after.slice(j + 1); if (/^to$/.test(rest[0] ?? '') && !/^(?:sleep|die|end|forget|stop|calm|relax|feel|numb|kill)$/.test(rest[1] ?? '')) continue;
      if (gulped(i) || eaten(i + 1 + j)) return true;
    }
    if (/^(?:strips?|bottle|packet|box|pack|sheets?|patta|patte|patti|pattiyan|sheeshi|shishi|handful|fistful|mutthi)$/.test(w[i])) {
      const all = w.slice(Math.max(0, i - 2), i).some((x) => /^(?:whole|entire|full|complete|pura|poora|puri|poori|pure|sari|saari)$/.test(x)) || /^(?:handful|fistful|mutthi)$/.test(w[i]) || (STRIP.test(w[i]) && /^(?:\d+|a|one|two|three|four|five|ek|do|teen|char|paanch)$/.test(w[i - 1] ?? '') && !/\bfrom\b/.test(s) && !w.slice(i, i + 5).includes('to')), near = [...w.slice(Math.max(0, i - 4), i), ...w.slice(i + 1, i + 5)];
      if (all && near.some((x) => noun.test(x) || brand(x)) && (gulped(i) || eaten(i + 1))) return true;
    }
  }
  return false;
}
