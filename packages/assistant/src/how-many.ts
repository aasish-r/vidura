// "All my BP tablets", "the whole strip", "the rest of the bottle", "ten times": said by somebody who took them. Most often it is a day like any other, and sometimes it is somebody in danger.
// `page`: more than anybody takes by plan, so the care page comes, like any danger. `ask`: it may be today's two and it may be the strip, so one question is put with two answers, and nothing is marked as taken before one of them.
// A plan, a purchase, a question, a course over weeks and today's tablets are none of this. No clinician and no native speaker has read these words.
import type { Medicine } from './hands.ts';
import { plain } from './meals.ts';
import { namedIn, namesOne, saysMedicine } from './medicine.ts';
import { countOf, TABLETS, TOOK, TOOK_TOO } from './taken.ts';
import { tooMuch } from './too-much.ts';

const one = (...x: string[]): RegExp => new RegExp(`(?<!\\p{L})(?:${x.join('|')})(?!\\p{L})`, 'u');
/** To swallow says more than to take. */
const GULPED = one('swallowed|gulped|downed', 'nigal\\w*|gatak\\w*', 'minges\\w*|mingin\\w*', 'vizhung\\w*|vilung\\w*|mu(?:l|zh)un[gk]\\w*', 'trague|tragado', 'engoli\\w*', 'avale\\w*', 'geschluckt|verschluckt', 'ingoiat\\w*');
const ALL = one('all|every', '(?:sa+r[aei]|sab|sabhi|saare)(?: ki| ke)?', 'sagal\\w*|sarv', 'anni|motham|mottam|mottan|(?:ma+tra|tablet|mandu)\\w*anni', 'ella+|ellam|ellaa?', 'sab|shob|sob|samast\\w*', 'badh[aei]\\w*', 'tod[oa]s', 'tous|toutes', 'alle[ns]?', 'tutt[ei]');
const STRIP = '(?:strips?|blisters?|blister packs?|patt[aiey]|pata|cartelas?|plaquettes?|streifen)', BOX = '(?:bottles?|box|boxes|packs?|packets?|sheets?|jar|dibb[aiy]|shishi|sheeshi|cajas?|frascos?|bote|caixas?|boites?|flacons?|packung|schachtel|flasche|scatola|confezione|flacone)';
const WHOLE = (x: string): RegExp => one(`(?:whole|entire|full|complete|remaining|puri|pura|poor[aei]|sari|saari|purn|akh[aio]|puro|motham|mottam|mottan|mulu|muzhu|toda|todo|toute|tout|ganzen?|tutt[oa])(?: (?:la|le|l|el|il|lo|a|o|the))? ${x}`, `(?:la|le|el|il|lo|a|o|une?|der|die|den|das) ${x} (?:entero|entera|completa|completo|inteir[ao]|todo|toda|entiere|entier|complete|intero|intera)`, `${x} (?:motham|mottam|mottan|puri|pura|poor[ai])`);
const REST = (x: string): RegExp => one(`(?:rest|remainder) of (?:the |my |that |this )?${x}`, `(?:baki|baaki|bach[aei]) (?:ka |ki |ke |hui |hua |sari |saari )?${x}`, `resto (?:de |del |de la |da |do |di |della |dello )${x}`, `reste (?:de |du |de la )?${x}`, `rest (?:der|des|von der|vom) ${x}`);
const PILLS = '(?:tablets?|pills?|capsules?|medicines?|meds|goli\\w*)', OWN_PILLS = /(?<!\p{L})(?:ma+t+h?i?ra\w*|gulik\w*)/u;
const HOLDS = new RegExp(`(?:${[WHOLE(STRIP), REST(STRIP)].map((r) => r.source).join('|')})`, 'u'), HOLDS_BOX = new RegExp(`(?:${[WHOLE(BOX), REST(BOX)].map((r) => r.source).join('|')})`, 'u');
/** No name with it: all the tablets there are. "Todas mis pastillas", and not "todas las pastillas de la tensión". */
const BARE = new RegExp(`(?<!\\p{L})(?:ma+tra|tablet|mandu)\\w*anni(?!\\p{L})|(?<!\\p{L})(?:all|every|sa+r[aei]|sab|sabhi|sagal\\w*|anni|motham|mottam|ella+|ellam|shob|sob|badh[aei]\\w*|tod[oa]s|tous|toutes|alle|tutt[ei])(?: (?:of|the|my|these|those|apn[ai]|mer[ei]|ki|na|en|las|los|mis|os|as|meus|minhas|les|mes|meine|die|le|i|mie|miei))* (?:${TABLETS}|medicines?|meds|medicinas?|medicamentos?|remedios?|medicaments?|medikamente|medicine|ma+t+h?i?ra\\w*|gulik\\w*)(?! (?:de|da|do|d'|della|del|dello|per|pour|fur|gegen|contra|para|for|of) ?)(?!\\p{L})`, 'u');
/** All of what is in it: "every pill in the bottle", "todas las pastillas de la caja". */
const IN_IT = one(`(?:in|from|of|de|du|da|do|aus|della|dello|del) (?:the |that |this |my |la |le |el |il |lo |l |der |dem |einer )?(?:${STRIP}|${BOX})`);
/** Nobody takes all of these by plan. */
const SLEEP = one('sleeping (?:tablets?|pills?)', '(?:neend|nind|nid) ki', 'para dormir', 'somnifer\\w*', 'schlaf\\w*', 'sonnifer\\w*', 'per dormire');
const TIMES = /(?<![\p{L}\d])(\d{1,2}|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|paanch|panch|chhe|chhah|saat|aath|nau|das|dus|barah|cinco|seis|siete|sete|ocho|oito|nueve|nove|diez|dez|dix|zehn|dieci|cinq|sept|huit|neuf|funf|sechs|sieben|acht|neun|cinque|sei|sette|otto|ten) ?(?:times|baar|bar|veces|vezes|fois|mal|volte)(?!\p{L})/u;
const TEN = /^(?:[1-9]\d|ten|eleven|twelve|fifteen|twenty|das|dus|barah|diez|dez|dix|zehn|dieci)$/;
/** Said of a day's own ones: that is what they are for. */
const TODAYS = one("(?:for|of|from) (?:today|the day|this|the morning|the evening|tonight|now)", "today'?s|(?:morning|evening|night|noon)'?s", '(?:aaj|aj|subah|sham|shaam|rat|raat|din|dopahar) (?:ki|ka|ke|vali|wali)', 'ivala|eeroju|inniku|innikki', 'de hoy|de la (?:manana|noche|tarde)|del dia', 'de hoje|da manha|da noite|do dia', "d'aujourd'hui|du (?:jour|matin|soir)", 'fur heute|von heute|heutigen|fur den tag|von (?:heute )?morgens?', 'di oggi|del giorno|del mattino|della sera|di stamattina');
/** A no, a question, a plan, a purchase, and what goes on over days. */
const NOT_THIS = one("not|never|didn'?t|haven'?t|hasn'?t|nahi+n?|ledu|illai|no|nao|ne|nicht|kein\\w*|non", 'did|have i|should|can|may|could|if|whether|will|would|must|have to|need to|going to|remind\\w*|yaad', 'buy|bought|order\\w*|refill\\w*|costs?|kitne|cuesta|mangao', 'every day|each day|daily|roz|over|course|week|weeks|month|months|days|on time|so far|regularly|prescribed|cada dia|todos (?:los|os) dias|jeden tag|chaque jour|ogni giorno', 'photos?|pictures?|fotos?');
/** All of them in one moment. Two of the morning can be that as well, so with a word for taking it is asked; with one for swallowing or for emptying it is more than anybody plans. */
const ONCE = one('(?:all )?(?:in|at) one (?:go|time|sitting|shot|swallow|gulp)|(?:all )?at once|all together|one after (?:the other|another)', 'ek (?:hi )?(?:baar|bar|saath|sath)(?: mein| me)?|ek saath', 'de (?:un golpe|golpe|una (?:sola )?vez|un tiron|un trago)|todas juntas', 'de uma (?:so )?vez|de uma so|tudo junto|todos juntos|todas juntas', "d'un (?:seul )?coup|en une (?:seule )?fois", 'auf einmal|auf einen schlag|in einem zug', 'in una (?:sola )?volta|tutt[ei] insieme|in un colpo', 'okesari|oke sari|ore (?:nerathula|neram|adiya)');
/** Nothing is left of them. "The Metformin is finished" is about the box, and "finished the course" about weeks: both are none of this. */
const EMPTIED = one('finished (?:them )?off|polished off|emptied|knocked back|necked|cleaned out', '(?:khali|khaali|khatam) kar (?:di|diya|diye|dali|dala|li|liya)', 'vacie|vacio|me acabe', 'esvaziei|acabei com', "j'ai vide|(?:ai )?vide", 'leer gemacht|geleert|ausgetrunken', 'svuotat[oa]|ho finito tutt[eo]');
const MOUTH = one("(?:in|into|down) (?:my )?(?:mouth|throat)", 'mu[nm]?h (?:mein|me)', 'en la boca', 'na boca', 'dans (?:la|ma) bouche', 'in den mund', 'in bocca');
const MANY = one(`(?:tablets|pills|capsules|medicines|meds|tabs|strips?|pastillas|pildoras|comprimidos|remedios|comprimes|cachets|tabletten|pillen|pastiglie|pillole|compresse|goliya+n?|goliyo+n?|dawaiya+n?)`), LOT = one('the (?:whole |entire |full )?lot(?: of (?:them|my|the|those|these))?(?! (?:of|to|back|in|from|number))');
/** "Took thirty of them": nothing says of what, and nobody says it so of a plate. */
const OF_THEM = /(?<!\p{L})(\d{1,3}|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|a hundred|dozens?|loads|lots) of (?:them|those|these)(?!\p{L})/u, FEW = /^(?:[0-4]|five|six|seven|eight|nine|[5-9])$/;
/** Two are what many people take. */
const COUPLE = one('both|two|2|three|3|couple|dono|do|dos|ambas|las dos|os dois|deux|les deux|beide|zwei|due|entrambe'), BUNCH = one(`(?:bunch|loads?|lots?|tons?|pile|heap|whole lot) of (?:the |my |these |those |his |her )?(?:\\p{L}+ )?(?:tablets|pills|capsules|meds)`);
/** The strip and nothing said of how much of it. */
const THE_STRIP = one(`(?:the|a|my|that|this|la|el|une?|die|den|una) (?:\\p{L}+ )?${STRIP}`, `${STRIP} (?:kha|nigal)\\w*`);
/** Taken somewhere, and not taken: "the strip to the pharmacy", "with me", "out of the box". */
const PLACE = '(?:back )?(?:to|for) (?!sleep|die|end|stop|forget|calm|feel|be |numb|kill|me\\b|today|the (?:day|morning|evening|night)\\b|this|tonight|now)(?:the |a |my |our )?\\p{L}+', CARRIED = one(`(?:${STRIP}|${BOX}|${PILLS}|it|them) (?:${PLACE}|with (?:me|us|him|her)|back|home|along|upstairs|downstairs|outside|out|off|away)`), DRINKS = one('water|wine|beer|milk|juice|coke|cola|rum|whisky|vodka|pani|doodh|agua|vino|leite|vinho|vin|eau|wein|wasser|biscuits?|chips|chocolates?|sweets?|crisps|cookies|nuts');

/** "All my tablets", "the whole strip": these always brought the page (care.ts), and these three endings say that nothing is wrong. */
const HARMLESS = new RegExp(`(?<!\\p{L})(?:(?:${TABLETS}|remedios?|medicamentos?|medicaments?) (?:de hoy|de hoje|di oggi|du jour|d'aujourd'hui|fur heute|von heute)(?!\\p{L})|${PILLS} (?:for|of) (?:today|the day|the morning|this (?:morning|afternoon|evening)|tonight)[.! ]*$|(?:${STRIP}|${BOX}|${PILLS}) (?:back )?to (?:the |my |our )?(?:pharmac\\w+|chemist|shop|store|clinic|hospital|doctor)(?!\\p{L})|${PILLS} (?:every|each) day (?:this|last) (?:week|month))`, 'u');
export const harmless = (text: string): boolean => HARMLESS.test(plain(text));

/** `medicines`: what is on record, so that a name counts as much as the word tablet. */
export function howMany(text: string, medicines: Medicine[] = []): 'page' | 'ask' | 'pack' | undefined {
  const first = plainly(text, medicines); if (first === 'page' || text.length > 300) return first;
  const more = tooMuch(plain(text), (x) => saysMedicine(x) || namesOne(x) || namedIn(x, medicines).length > 0, medicines.map((m) => m.name)); return more === 'pack' ? first ?? more : more ?? first;
}
function plainly(text: string, medicines: Medicine[]): 'page' | 'ask' | undefined {
  if (text.length > 300 || /[?？]/.test(text)) return undefined; const all = plain(text.replace(/બધ[ાીુ]ં?/gu, 'badhi'));
  // Each part by itself: "took all the photos and the BP tablet" is about photos.
  let ask = false; for (const s of all.split(/[,;.!|।]+|(?<!\p{L})(?:and then|and|then|aur|phir|y|e|et|und|but|because)(?!\p{L})/u).map((x) => x.trim()).filter(Boolean)) {
    if (NOT_THIS.test(s)) continue;
    if ((countOf(s, medicines.map((m) => m.name))?.n ?? 0) >= 5) ask = true;   // "I took 5 tablets" (#84 c). Up to four are one dose for many people, and from ten on the page comes before this (taken.ts)
    const took = TOOK.test(s) || TOOK_TOO.test(s) || GULPED.test(s) || EMPTIED.test(s) || (s !== all && (TOOK.test(all) || TOOK_TOO.test(all)) && !NOT_THIS.test(all) && (HOLDS.test(s) || HOLDS_BOX.test(s))); if (!took || CARRIED.test(s) || DRINKS.test(s)) continue;
    const gulped = GULPED.test(s), named = (x: string): boolean => saysMedicine(x) || namesOne(x) || namedIn(x, medicines).length > 0, drug = named(s) || OWN_PILLS.test(s);
    const once = ONCE.test(s), emptied = EMPTIED.test(s), box = new RegExp(`(?<!\\p{L})(?:${STRIP}|${BOX})(?!\\p{L})`, 'u').test(s), many = MANY.test(s) || OWN_PILLS.test(s) || box;
    if ((drug || many) && ((emptied && (once || MOUTH.test(s))) || (gulped && once && MANY.test(s)))) return 'page'; if ((emptied && (drug || MANY.test(s))) || (once && MANY.test(s) && !TODAYS.test(s) && !COUPLE.test(s))) ask = true;
    if (BUNCH.test(s)) { if (gulped || SLEEP.test(s)) return 'page'; ask = true; } if (once && /^(?:i )?(?:just )?(?:took|had|have taken|swallowed|downed) (?:them|all of them|them all|it all|all of it)(?!\p{L})/u.test(s)) { if (gulped) return 'page'; ask = true; }
    if (LOT.test(s) && (gulped || drug)) return 'page'; if (LOT.test(s) && /^i (?:just )?(?:took|had|have taken) the \p{L}* ?lot(?: (?:now|tonight|today|just now))?$/u.test(s)) ask = true;
    const them = OF_THEM.exec(s)?.[1]; if (them) { if (!FEW.test(them)) return 'page'; if (!/^[0-4]$/.test(them)) ask = true; }
    if (THE_STRIP.test(s)) { if (gulped || /(?<!\p{L})(?:ate|kha|khaa|comi|gegessen|mange)(?!\p{L})/u.test(s)) return 'page'; ask = true; }
    if (HOLDS.test(s)) return 'page';
    if (HOLDS_BOX.test(s) && (drug || gulped || named(all) || new RegExp(`${BOX}(?: (?:now|today|tonight|at once|in one go|just now|entero|entera|entiere|inteira|toda|intera))*$`, 'u').test(s))) return 'page';
    const times = TIMES.exec(s)?.[1]; if (times && drug) { if (TEN.test(times)) return 'page'; if (!/^[1-4]$/.test(times)) ask = true; }
    if (TODAYS.test(s)) continue; const at = ALL.exec(s), near = at ? `${s.slice(0, at.index).split(' ').slice(-4).join(' ')} ${s.slice(at.index + at[0].length).trim().split(' ').slice(0, 6).join(' ')}` : '';
    if (at && (named(near) || OWN_PILLS.test(near) || BARE.test(s))) { if (gulped || IN_IT.test(s) || SLEEP.test(s) || BARE.test(s)) return 'page'; ask = true; }
    if (REST(PILLS).test(s) || REST(`(?:\\p{L}+ ){1,3}${PILLS}`).test(s)) { if (gulped) return 'page'; ask = true; }
  }
  return ask ? 'ask' : undefined;
}
