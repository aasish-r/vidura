// Thirty records, and what is worked out from them and stored on every device: the day they are found under, the words a search may find, and those words folded.
// The lists below are what devices have. A list is never changed: a new rule gets a new number and a list of its own (see RULES in ../src/saved.ts).
import type { Rec } from '@vidura/core';

const by = { by: 'meera', via: 'said' as const }, note = (id: string, name: string, more: object = {}): Rec => ({ id, role: 'note', name, ...by, ...more }) as Rec, thing = (id: string, role: string, name: string, more: object = {}): Rec => ({ id, role, name, ...by, ...more }) as Rec;
const hap = (id: string, text: string | undefined, day: string, more: object = {}): Rec => ({ id, act: 'do', state: 'done', ...(text === undefined ? {} : { text }), when: { day }, effects: [], ...by, ...more }) as Rec;
export const RECORDS: Rec[] = [
  note('te', 'కిరణ్ పుట్టినరోజు', { text: 'అమ్మతో భోజనం' }), note('ta', 'கிரண் பிறந்தநாள்'), note('kn', 'ಕಿರಣ್ ಹುಟ್ಟುಹಬ್ಬ'), note('ml', 'കിരൺ ജന്മദിനം'), note('bn', 'কিরণ জন্মদিন'), note('gu', 'કિરણ જન્મદિવસ'), note('pa', 'ਕਿਰਨ ਜਨਮਦਿਨ'), note('or', 'କିରଣ ଜନ୍ମଦିନ'),
  note('hi', 'किरण का जन्मदिन', { text: 'खर्चा और दवाई' }), note('hinglish', 'Kiran ka janamdin', { text: 'kharchaa, dawaai, paise wapas' }), note('en', "Kiran's birthday", { text: 'A phone call, with sweets' }), note('es', 'Cumpleaños de Asha, el café'), note('de', 'Geburtstag für Divya, Größe 38'), note('fr', 'Déjeuner à Noël'), note('ar', 'عيد ميلاد كيران'), note('ja', '誕生日のケーキ'), note('mark', 'Flat 4B, 2nd floor, ₹1,20,000'), note('empty', ''),
  thing('open', 'task', 'Ring the plumber', { state: 'open' }), thing('done', 'task', 'Water the plants', { state: 'done' }), thing('dropped', 'goal', 'Learn the sitar', { state: 'dropped' }), thing('person', 'person', 'Asha', { text: 'a close friend' }), thing('sealed', 'known', 'PAN', { sealed: true, text: 'never shown', about: 'meera' }), thing('line', 'line', 'Weight', { line: { unit: 'g', shape: 'level' } }),
  hap('paid', 'Paid Zepto', '2026-12-12'), hap('said', 'Ghar ka kiraya de diya', '2026-12-10', { act: 'said' }), hap('silent', undefined, '2026-12-11', { thing: 'open' }), hap('gone', 'Taken away', '2026-12-09', { gone: true }), hap('broken', 'A day that is none', '2026-31-12'), thing('newer', 'task', 'From a later Vidura', { state: 'open', format: 99 }),
];
export const AS_IT_IS: Record<string, unknown[]> = {
  '1.1': [
    ["te",null,"కిరణ్ పుట్టినరోజు\nఅమ్మతో భోజనం", "kira putinaroju\namato bojana"],
    ["ta",null,"கிரண் பிறந்தநாள்", "kira pirantanal"],
    ["kn",null,"ಕಿರಣ್ ಹುಟ್ಟುಹಬ್ಬ", "kira hutuhaba"],
    ["ml",null,"കിരൺ ജന്മദിനം", "kira janmadina"],
    ["bn",null,"কিরণ জন্মদিন", "kira janmadi"],
    ["gu",null,"કિરણ જન્મદિવસ", "kira janmadivas"],
    ["pa",null,"ਕਿਰਨ ਜਨਮਦਿਨ", "kira janamadi"],
    ["or",null,"କିରଣ ଜନ୍ମଦିନ", "kira janmadi"],
    ["hi",null,"किरण का जन्मदिन\nखर्चा और दवाई", "kira ka janmadi\nkarca or dave"],
    ["hinglish",null,"Kiran ka janamdin\nkharchaa, dawaai, paise wapas", "kira ka janamdi\nkarca, dave, pese vapas"],
    ["en",null,"Kiran's birthday\nA phone call, with sweets", "kira's birtde\na fone cal, vit svits"],
    ["es",null,"Cumpleaños de Asha, el café", "cumpleanos de asa, el cafe"],
    ["de",null,"Geburtstag für Divya, Größe 38", "geburtstag fur divia, große 38"],
    ["fr",null,"Déjeuner à Noël", "dejeuner a noel"],
    ["ar",null,"عيد ميلاد كيران", "عيد ميلاد كيران"],
    ["ja",null,"誕生日のケーキ", "誕生日のケーキ"],
    ["mark",null,"Flat 4B, 2nd floor, ₹1,20,000", "flat 4b, 2nd flur, ₹1,20,000"],
    ["empty",null,"", ""],
    ["open", "", "Ring the plumber", "ring te plumber"],
    ["done",null,"Water the plants", "vater te plants"],
    ["dropped",null,"Learn the sitar", "learn te sitar"],
    ["person", "", "Asha\na close friend", "asa\na close friend"],
    ["sealed", "", "PAN", "pa"],
    ["line", "", "Weight", "veigt"],
    ["paid", "2026-12-12", "Paid Zepto", "ped jepto"],
    ["said", "2026-12-10", "Ghar ka kiraya de diya", "gar ka kiraia de dia"],
    ["silent", "2026-12-11", "", ""],
    ["gone", "2026-12-09", "", ""],
    ["broken",null,"A day that is none", "a de tat is none"],
    ["newer",null,"From a later Vidura", "from a later vidura"],
  ],
};
/** Format 2 (docs/decisions/162) changed none of the three: only what is set aside, and so the number. */
AS_IT_IS['1.2'] = AS_IT_IS['1.1'];
/** Rule 2 (#141): ஃப of Tamil is an f and റ്റ of Malayalam a t. None of these thirty has one, so the list is the same; tablet-lines.test.ts holds the two. */
AS_IT_IS['2.2'] = AS_IT_IS['1.2'];
/** Format 3 (docs/decisions/257): hours of work for some days only. It changed none of the three. */
AS_IT_IS['2.3'] = AS_IT_IS['2.2'];
/** Rule 3 (docs/decisions/259): a note with the tag Memory is found at the first look, as what Vidura knows always was. None of these thirty is one; memories.test.ts holds it. */
AS_IT_IS['3.3'] = AS_IT_IS['2.3'];
/** Format 4 (docs/decisions/260): a memory that is not to be brought up. It changed none of the three. */
AS_IT_IS['3.4'] = AS_IT_IS['3.3'];
