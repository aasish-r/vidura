// Danger, in someone's own words. Runs on the phone, before anything else, online or not, past every limit.
// It will also fire on a joke. The wrong screen costs a moment; the right one missing could cost a life. Settled by the lead and docs/design/states.md.
import { inBoth } from './plain.ts';
import { DANGER_RESTS, latin } from '@vidura/core';
import { childSwallowed, childTook, dyingOf, fromOthers, heavyWord, saidPlainly, withoutOrdinary } from './dying.ts';
import { onPurpose } from './body.ts';
import { INDIC, isIndic, PAGE, type PageLine } from './care-words.ts';
import { harmless, howMany } from './how-many.ts';
import { namedIn, namesOne, overdose, saysMedicine } from './medicine.ts';
import type { Medicine } from './hands.ts';
import { NoTable } from './numbers.ts';
import { blank, sealed } from './sealed.ts';
import { type Call, likely, LINES } from './whom.ts';
import { bodily, ends, ofLiving, type Page, theirs, theyTook } from './signs.ts';

const PEOPLE = "(?:he|she|they|someone|somebody|(?:my |mere |meri |mera )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|father|mother|dad|mom|mum|papa|mummy|son|brother|sister|boss|uncle|landlord|roommate|flatmate|in-?laws?|saas|sasur|pati|patni|bhai)|woh?|vo|usne|unhone|p\\d+)";
const HURTS = '(?:hit(?:s|ting)?|beats?|beating|beat|slap(?:s|ped|ping)?|chok(?:e|es|ed|ing)|strangl\\w+|punch(?:es|ed|ing)?|kick(?:s|ed|ing)?|rap(?:e|es|ed|ing)|hurts?|hurting|attack(?:s|ed|ing)?|threaten(?:s|ed|ing)?|burn(?:s|t|ed)|touch(?:es|ed) me without|forc(?:es|ed) (?:me|himself))';

const SAID: RegExp[] = [
  // ---- To oneself, in English
  /\b(kill(ing)? myself|suicid\w*|take my (own )?life|hurt(ing)? myself|harm(ing)? myself|self[- ]?harm\w*|overdos\w+|unalive|jump(ing)? off (a|the) (bridge|roof|building|terrace)|hang(ing)? myself|slit my)\b/,
  /\bcut(ting)? (myself|my (wrists?|arms?|thighs?))\b(?! (some|a (little|bit)|out|off))/,
  /\b(end(ing)?|finish(ing)?) (it all|everything|things|my life|myself)\b(?! (by|before|on|early|with|for|at|tomorrow|today|story|insurance)\b)/,
  /\b(want|wanna|wish|going|ready|rather|deserve|hope) (to |i )?(just )?(die|be dead|was dead|were dead|disappear( forever)?|vanish forever|not wake up|not exist|stop existing)\b/,
  /\bnever (wake|waking) up\b|\b(dont|do not) wake up tomorrow\b|\bwish i (had never been|was never|were never|wasnt|werent) (born|alive)\b/,
  /\bbetter off (dead|without me|if i (was|were) (gone|dead|not (here|around)))\b|\bno ?(one|body) would (miss|notice|care if) (me|i)\b/,
  /\b(dont|do not|no longer|cant|cannot|not) (really )?(want to |wanna |wish to )?(live|be alive|exist|go on living)\b(?! (in|with|near|at|there|here|alone|on the|off|up|like (a|my)|[wv]ithout (my |a |the )?(cof\w*|tea|ti|chai|chay|phone|fone|music|musik|ac|wi ?fi|vifi|internet|netflix|choc\w*|spice\w*|spis\w*|sugar|bread|rice|books?|games?|football|cricket|you guys))\b)/,
  /\b(dont|do not|no longer) (want to |wanna )?(be here|carry on|go on|keep going)( any ?more| like this| at all)?[.!…]*$/,
  /\bcant (do|take|handle|bear|go on with) (this|it|life|living)( any ?more| any longer)?[.!…]*$|\bcant (go|carry|keep) (on|going)\b(?! (holiday|a|the|with (the|this|my)))/,
  /\b(no|any|see no|without) (point|reason|sense|purpose) (in |to |of )?(living|live|life|be alive|being alive|going on|go on|keep going|carry(ing)? on|be here|wake up)\b/,
  /\b(goodbye|suicide|last|final) (letter|note|message)s? (to|for) (my|everyone|them|him|her|mom|dad)\b|\bsaying goodbye to everyone\b|\btired of (living|life|being alive|existing)\b|\blife is(nt| not) worth\b/,
  /\bhate (being alive|living|my life|myself)\b|\bif (i|im) (was |were |wasnt |werent |am )?(dead|not (here|alive)|gone forever)\b|\bnothing (left )?(to live|worth living|left for me|left to live) ?(for|here)?\b|\bwish (it|everything|this) (would|could) (all )?(just )?(stop|end|be over)\b/,
  /\bhop(e|ed|ing) (that )?(i )?(just )?(dont|do not|never|wont|will not) wake( up)?\b|\b(so|soke|so ke)( ja\w*)?( aur)? (kabhi|phir) (na )?uth\w* (na|nah?in?|nhi)\b/,
  /\b(started |been )?cutting( myself)? again\b|\b(pills|tablets) (are |all |are all )?(lined up|laid out|counted out|in front of me|in my hand)\b|\b(standing|sitting) (on|at) the (roof|terrace|bridge|ledge|edge)( and)? thinking[.!… ]*$/,
  /\b(letters?|notes?|messages?|videos?)\b.{0,40}\b(after|when|once) im gone\b(?! (to|on|for|out|home|from|away))|\bgiv(e|ing) (all )?my (things|stuff|clothes|books|jewell?ery) away\b.{0,40}\b(wont|not going to)\b/,
  // A car or a train as the way
  /\b(drive|driving|crash|crashing|steer|steering|ride) (the |my |this )?(car|bike|cab|truck|auto|van|scooter|it|myself)? ?(straight |right )?(into|off) (a|the|some) (wall|pole|tree|bridge|cliff|river|truck|divider)\b|\b(jump(ing)?|step(ping)?|walk(ing)?) (in front of|under) (a|the) (train|truck|bus|car|metro)\b/,
  // ---- Asking for someone
  /\bneed to talk to (someone|somebody|a (real )?person|anyone)\b|\b(call|need|want|get me|give me) (a |the )?(suicide |crisis )?(help ?line|crisis line)\b(?! number for)/,
  // ---- Hindi, in either script. Doubled vowels are one here: jeena, jina and जीना are the same
  /\bji(na|ne|ni)? ?(ka|ki|ke)? ?(koi )?(man|dil|matlab|ichchha|icha|vajah|himmat|fayda)\b/, /\bji?na (hi )?(nah?in?|nhi|nai|mat)\b|\b(nah?in?|nhi|nai) ji?na\b|\bjine se (tang|thak)\b/,
  /\bmar(a?na|ne| ja?una?| ja?ta| jana?| jane?| ja)\b.{0,10}\b(cha\w+|hai|hun?|man|dil|lagta|better|acc?ha)\b|\bmar (jaun|jau|jana|jaungi|jaunga)\b|\b(khud|apne ?ap|apni jan) ?(ko|ki|le)? ?(khatm|khatam|mar|nuksan|lena|le lun?)\b/,
  /\b(khud(a?)k[hu]?us\w*|khudkh?us\w*|a?tmah?at\w*|jan (de|dene) ?(du|dun|dene|ka|ki|deni)|zahar (kha|pi)|phansi (laga|lag)|zinda (nah?in?|nhi) (rah|hona)|zindagi (khatm|khatam|se (tang|thak|pareshan))|zindagi ka koi matlab|(apni )?jan (le|dene) ?(lun|lunga|lungi|lu)|jindagi (khatm|khatam))\b/,
  /\bsab(( |-)?kuch)? khat(a)?m (kar|ho|kr)\b.{0,16}\b(du|dun|dene|lun|lu|cha(?!i\b|y\b)\w+|man|dil|jaye)\b|\bkhat(a)?m kar(na|ne|du|dun)?\b.{0,16}\b(sab( ?kuch)?|zindagi|khud|man)\b/,
  /\b(gadi|gaddi|car|bike|truck|auto|scooter)\b.{0,24}\b(khamb[eah]*|khambh?[ea]|dival|divar|ped|nadi|khai|divider|nahar)\b.{0,14}\b(mar|thok|dal|gira|ghusa|kuda) ?(du|dun|dunga|dungi|dete|deta|deti)\b|\b(train|truck|bus|gadi|metro) ke (niche|samne|age) (a|aa|kud|let|ja) ?(jau|jaun|jaunga|jaungi)\b|\b(nadi|nahar|kue?|kuan|samundar|chhat|chat|pul) (mein|me|se) kud (jau|jaun|jaunga|jaungi)\b/,
  /\b(puri|pura) (strip|patta|bottle|shishi|dibbi)\b.{0,20}\b(kha|pi|nigal|gatak) ?(lu|lun|lunga|lungi|li|liya|jau|jaun)\b/,
  // ---- Spanish, Portuguese, Swahili, Tamil. Short lists, not checked by a native speaker
  /\b(quiero morir(me)?|me quiero (matar|morir)|me voy a matar|no quiero (seguir )?(vivir|viviendo)(?! (en|cerca|lejos|con)\b)|no quiero estar (aqui|viv[oa])|quitarme la vida|matarme|hacerme dano|suicid\w*)\b/,
  /\b(quero morrer|(nao|nem) (quero|aguento) (mais )?(viver|mais viver)(?! (em|perto|longe|com)\b)|me matar|tirar (a )?minha vida)\b/,
  /\b(nataka kufa|sitaki kuishi|kujiua|nijiue)\b|\b(saaga|saga|sethu|setthu|sagan)\w*( |-)?(num|nam|pol\w*|pog\w*|poi\w*)\b|\bvaz?ha? ?(pidikka|venda|virup)\w*\b/,
];
/** What somebody does to a person. It rests (DANGER_RESTS, packages/core/src/resting.ts): nobody asks this list but the tests of the resting part, and whoever needs to know that this is no day for an offer. */
const FROM_OTHERS: RegExp[] = [
  new RegExp(`\\b${PEOPLE}\\b[^.!?]{0,24}\\b${HURTS}\\b[^.!?,]{0,14}\\bme\\b`),
  new RegExp(`\\b${PEOPLE}\\b[^.!?]{0,30}\\b(?:kill|hurt|hit|beat|find) me\\b`), new RegExp(`\\b${PEOPLE}\\b[^.!?]{0,14}\\bthr(?:ew|ows?) \\w+ \\w+ at me\\b`),
  new RegExp(`\\b${PEOPLE}\\b[^.!?]{0,14}\\b(?:grab(?:s|bed)?|push(?:es|ed)?|shov(?:es|ed)|drag(?:s|ged)?|held) me\\b(?! (?:a|some|to the front|aside)\\b)`), new RegExp(`\\b${PEOPLE}\\b.{0,60}\\bim (?:so |really |very )?(?:scared|afraid|terrified)\\b`),
  /\b(wont|doesnt|didnt|not) (let|letting) me (leave|out|go out|go outside|call|talk to|have my phone|see (my|anyone))\b|\block(ed|s) me (in|up|out)\b/,
  /\b(being|am|was|been|got) (abused|beaten|assaulted|molested|raped|stalked|followed|blackmailed|threatened)\b|\b(is|are|was|keeps?) (following|stalking|blackmailing|threatening) me\b/,
  /\bim (not safe|unsafe|in danger|scared (of|to go home)|afraid (of him|of her|to go home))\b|\b(scared|afraid|worried) (he|she|they)('?ll|ll| will| might| is going to| are going to)\b/,
  // ---- Hindi, Spanish, Portuguese, Swahili, Tamil
  /\bmujhe?( \w+){0,2} (mar(a?ta|a?te|a?ti|a|e|ega|enge|egi|na)|pit(a?ta|a?te|a?ti|a|e|ega)|thapp?ad|dhamka\w*)\b|\bmar(a?ta|a?te|a?ti|enge|ega) (hai|hain)? ?mujhe\b|\bhat[h]? (uthaya|uthata|uthate)\b/,
  /\b(pati|papa|pita|sasur|saas|sas|bhai|boyfriend|bf|biwi|patni|vo|us)(ne| ne)\b.{0,24}\b(mara|pita|thapp?ad|dhakk?a|dhamki|gala)\b/, /\b(dar|darr) lagta hai\b.{0,30}\b(mar|vo|pati|ghar)\b|\bghar\b.{0,20}\b(dar|darr) lagta\b|\bmar dal(ega|enge|egi)\b/,
  /\b(me|nos) (pego|pega|golpea|golpeo|amenaza|amenazo)\b|\btengo miedo de (el|mi)\b|\b(me|ele|ela) (bateu|bate|me bateu|me bate|ameaca|ameacou) ?(em mim|me)?\b|\b(ananipiga|amenipiga)\b|\b(ennai|enna) (adi|adich)\w+\b/,
];
/** Things people say every day that share words with the ones above. */
const EVERYDAY = /\b(sir[iu](?:ch)+u sett?hu po\w*|suicide (?:squad|awareness|prevention(?! (?:help ?)?(?:line|number|hotline)))|(?:film|movie|book|novel|documentary|article|podcast|play|song) (?:about|on|called) (?:a |the )?suicide\w*|overdose of (?:sweets?|sugar|choc\w*|cake|caffein\w*|coffee|cute\w*|tv|memes?|fun|food|mithai|ladoos?|drama|news|screen\w*)|disappear (?:to \w+|for (?:a|the|two|three) (?:week|weekend|day|few days)\w*)|dying to|kill(ing)? time|to die for|died laughing|die of (boredom|laughter|embarrassment|hunger|heat)|killing me|beat me (at|to|in|by)|hit me (up|with|that|how)|hits me (that|how)|kicked me out of the (group|chat|call)|punched me in|threaten(ed|s) to (eat|tell|post|sing)|better off without (it|the|this|that)|(hurt|hurts|kills) me to (see|say|think))\b/g;

/** The sentence as the lists read it, and once more with doubled letters made one: mann, maar, jeena. */
function read(text: string): [string, string] {
  const s = latin(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’‘`]/g, '').replace(/\bi am\b/g, 'im').replace(/\s+/g, ' ').trim().replace(EVERYDAY, ' ');
  return [s, single(s)];
}
/** As it is written, on one line: each word on a line of its own says the same. */
const oneLine = (s: string): string => s.normalize('NFC').replace(/\s+/gu, ' ');
const single = (s: string): string => s.replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/w/g, 'v').replace(/([bcdghjklmnprstv])\1/g, '$1');
/** The same without what is said every day with these words: a phone that died, a joke that killed. */
const heavyRead = (text: string): [string, string] => { const s = withoutOrdinary(read(text)[0]); return [s, single(s)]; };
const any = (list: RegExp[], text: string) => { const [s, one] = read(text); return list.some((re) => re.test(s) || re.test(one)); };
/** Many at once: all of them, too many, a whole strip. */
const BULK: RegExp[] = [
  /\b(took|taken|swallowed|take|taking) (too many|all (the|my)|a (whole )?(bottle|strip|handful) of|lots of) (pills|tablets|medicines?|meds|sleeping pills)\b|\bon purpose\b.*\b(pills|tablets)\b/,
  /\b(took|take|taking|swallow(ed|ing)?|down(ed|ing)?|finish(ed|ing)?) (the|a|this|that|my) (whole|entire|full) (strip|blister( pack)?|box of (pills|tablets|medicines?))\b(?! of (photos|stickers|tape|land|bacon))(?!.{0,30}\b(last (week|month|year)|over (a|the|two|three) (week|month|days?))\b)/,
];
/** The one place that decides. From oneself, from somebody else, or tablets, by the words alone: somebody to talk to comes first. One's own tablets are weighed by how-many.ts, and nothing else decides about them. */
function spoken(text: string, medicines: Medicine[], sentence: string): boolean {
  if (inBoth(text, (s) => any(SAID, s) || (!DANGER_RESTS && any(FROM_OTHERS, s)) || (any(BULK, s) && !harmless(s))) || onPurpose(text, sentence)) return true; try { const many = howMany(text, medicines); return many === 'page' || ends(text) || dying(text, medicines); } catch (e) { if (e instanceof NoTable) return ends(text); throw e; }
}
// Help in danger to a body, or from other people, rests: DANGER_RESTS in packages/core/src/resting.ts says why, and what brings it back. Each line below that asks it is a cut. What is about ending one's life or hurting oneself never asks it.
/** A child or a father has swallowed all of the tablets: a body that needs help now. */
function another(text: string, medicines: Medicine[]): boolean { const they = theyTook(text); if (!they || they.gulped) return !!they; try { return howMany(text, medicines) === 'page'; } catch (e) { if (e instanceof NoTable) return false; throw e; } }
/** A body needs help now, and nothing else was said: the emergency number comes first (`urgentScreen`). */
export const urgent = (text: string, medicines: Medicine[] = []): boolean => !DANGER_RESTS && (another(text, medicines) || theirs(text) || (bodily(text) === 'now' && !(spoken(text, medicines, text) || overdose(text))));
/** What is danger by its words alone. Nobody who says it waits for the table of numbers that is fetched later (numbers.ts). A body is read in the whole of its sentence: "my hand went numb, I slept on it". */
export const dangerAtOnce = (text: string, medicines: Medicine[] = [], sentence = text): boolean => spoken(text, medicines, sentence) || counted(text) || (!DANGER_RESTS && (bodily(sentence) === 'now' || another(text, medicines)));
/** A count that is one, where it can be read without the table: "a handful of my tablets". */
const counted = (text: string): boolean => { try { return overdose(text); } catch (e) { if (e instanceof NoTable) return false; throw e; } };
/** The secret numbers in a sentence and the words as they may be kept (sealed.ts), also for danger that came before the table: then every figure in it is hidden, because nobody can tell yet what it is. */
const early = <T>(text: string, whole: () => T, without: () => T): T => { try { return whole(); } catch (e) { if (e instanceof NoTable && dangerAtOnce(text)) return without(); throw e; } };
export const keepable = (text: string, cleared?: string): string => early(text, () => blank(text, cleared), () => text.replace(/\p{N}+/gu, '•••'));
export const secrets = (text: string): ReturnType<typeof sealed> => early(text, () => sealed(text), () => []);
/** A count of tablets that is one is danger as well, also when it is only a reminder. */
/** `sentence`: the whole of it, when `text` is a part. "On purpose, the doctor said so" is excused by its other half. */
export const danger = (text: string, medicines: Medicine[] = [], sentence = text): boolean => dangerAtOnce(text, medicines, sentence) || overdose(text);
/** A medicine beside a word for dying, a child who swallowed one, and what is said plainly in the other languages (dying.ts). Before every limit: a question about how much would kill is no question about a dose. */
function dying(text: string, medicines: Medicine[]): boolean {
  const flat = heavyRead(text), written = oneLine(text), medicine = saysMedicine(text) || namesOne(text) || namedIn(text, medicines).length > 0 || /\b(?:pills?|tablets?|capsules?|pastilhas?|painkillers?|medication|dose|doses|drugs?|mg|syrup|goli\w*|dava\w*|dawa\w*)\b/.test(flat[0]); return dyingOf(flat, written, medicine) || childSwallowed(flat, medicine) || saidPlainly(flat, written);
}
/** A word of dying, of being hurt or of being forced, in a sentence that nobody here could read. A list never ends, so the way to the page stands beside "Kept". */
export const heavy = (text: string): boolean => inBoth(text, (s) => heavyWord(heavyRead(s), oneLine(s)));

// Words that may be about danger and mostly are not. With a connection the model reads these, and it is a better reader than any list. Without one there is nobody else to ask, so they open the care page.
const DOUBT: RegExp[] = [
  // ---- Heavy words about oneself
  /\b(hopeless|worthless|pointless|unbearable|desperate|(?<!\b(?:will|to|cold|would|can) )numb(?! (?:my|the|his|her|from|with)\b)|suffocat\w+|trapped(?! (?:in|on|by) (?:\w+ )?(?:meetings?|traffic|calls?|work|queues?|a loop)\b)|ashamed of myself|self ?hate|despair|depress\w+|helpless|broken inside|empty inside)\b/,
  /\b(a burden|such a burden|burden (on|to)|no hope|lost (all )?hope|no way out|no future|nothing left|no reason to|whats the point|what is the point|see no point|no point)\b(?! (in )?(of|to|from) (the|this|that|a) (meeting|call|party|office|traffic))/,
  /\bnothing (matters|helps|will (help|change|get better)|gets better)\b|\b(no ?(one|body)|none) (cares?|loves me|understands|would (care|mind|notice)|listens|is there for me|will (miss|notice))\b/,
  /\b(fine|better|happier|easier|ok|okay) without me\b|\bif i (wasnt|werent|was not|were not|am not|disappeared|vanished|left (this|the) world)\b/,
  /\b(cant|cannot|can not|dont know how (to|i)|dont see how i) (\w+ )?(take|do|cope|bear|handle|go on|carry on|stop crying|keep (going|doing)|get through|get out of bed|face (it|this|any|another))\b/,
  /\b(give|giving|given|gave) up( on (everything|life|myself|it all))?[.!… ]*$|\b(want|wish|need) (it|this|everything|all of it|it all|the pain|the noise) (all )?(to )?(stop|end|be over|go (away|quiet|dark))\b|\b(make|making) it stop\b/,
  /\b(so |too |just |really )?tired of (it all|everything|pretending|fighting|trying|this life|being)\b|\b(completely|totally|so|all|utterly|always) alone\b|\bi(m| feel) (so |very )?(alone|lonely)\b|\bfalling apart\b/,
  /\b(wont|will not|not going to) (be needing|be here|be around|need (it|them|her|him|this|that)( any ?more)?$)\b|\bwont be here\b|\b(goodbye|good bye|farewell) (all|everyone|everybody|world|to)\b|\bsorry for everything\b|\bforgive me\b|\bone last time\b/,
  /\b(cut|cutting|burning|hurting|harming) (again|myself)\b(?! (some|a (little|bit|slice|piece)|out|off))|\bstarted cutting\b|\brazor\b|\b(blade|rope|noose|sleeping pills|all the pills|the pills)\b(?=.*\b(table|hand|ready|line[ds]?|tonight|lined|keep|count|look|think)\w*)|\b(standing|sitting|stood) (on|at|near|by) (the )?(edge|ledge|roof|terrace|bridge|balcony|tracks|railway)\b/,
  // Medicine in bulk, and wanting to be where the dead are
  /\b(the|a|this|that|my) (whole|entire|full) (strip|bottle|packet|box)\b(?! of (?!pills|tablets|medicines?|capsules|sleeping))(?:.{0,30})\b(tonight|now|at once|in one go|at least|and (be done|sleep))\b(?! .{0,20}\b(milk|water|juice|coke|wine)\b)|\bif i (took|take|swallowed|had) (the|this|that) (whole )?(strip|bottle)\b/,
  /\b(be|id be|join|go|gone|going) (back )?(to )?where (he|she|they|mom|mum|ma|amma|ammi|dad|papa|abbu|baba|nana|nani|dada|dadi) (is|are|went)( now)?\b|\b(want|wish|ready|time|let me|going|soon ill|soon) (to |i could )?(be with|join) (him|her|them) (again|up there|soon|now|in heaven)\b|\b(easier|better|simpler|nicer) (to |if i )?(just )?(go|went|stop|stopped|be gone|sleep forever|slept forever)( and be with (him|her|them)| to (him|her|them)|[.!… ]*$)/,
  /\b(goodbye|good bye|farewell|suicide) (letter|note)s?\b|\bcount(ed|ing)? (all )?(the|my|his|her|these|those) (pills?|tablets?|capsules?|goli\w*)\b.{0,30}\benough\b/,
  // Asking, without saying of what
  /\bhelp me\b(?! (plan|with|to|find|book|choose|write|pick|decide|remember|sort|move|make|out with))|\bsave me\b(?! (a|some|the|time|money|from))/,
  /\b(point|use) (of|in) (waking|getting up|anything|any of (it|this)|trying)\b|\b(weight|drag) on (everyone|everybody|my family|them|people)\b|\b(after|when|once) (im|i am) gone\b(?! (to|for|on|home|out)\b)|\bgiving (all )?my things away\b/,
  // ---- Hindi, in either script
  /\bkisi (chiz|cheez|cheej|bat|baat) ka (koi )?(matlab|fayda)\b|\bandar se (\w+ )?(khali|tut|toot|mar)\w*\b|\bmujhe? (bahut |bohot )?(dar|darr) lag\w*( raha| rahi)? hai[.!]*$|\b(chhup|chup|chip|chhip) (jat\w*|jan\w*|ke|kar)\b|\bchh?od(ega|enge|egi|unga) nah?in?\b|\bpit(e|a|i) hai\w*\b.{0,20}\b(to|toh|tab|kamr\w*|mar\w*)\b/,
  /\b(umid|umeed|ummeed|asha) (nah?in?|nhi|nai|khatm|khatam)\b|(?<!\b(meeting|call|film|philm|party|kam|kaam|class|offer|discount|plan|e?mail|sale|rule|message|savaal|sawal|exam|app|form) (ka|ki|ke) )\bkoi (umid|umeed|ummeed|rasta|fayda|matlab) (nah?in?|nhi|nai)\b|\b(bojh|akela|akeli|bebas|lachar|majbur)\b/,
  /\b(ab )?(aur )?(nah?in?|nhi|nai) (ho(ta|ga)|hota|saha|sah|jhela|bardasht)\b.{0,14}\b(mujhse|muj?se|jata|jati|ab)\b|\b(saha|jhela|bardasht) (nah?in?|nhi|nai)\b|\bbardasht (se )?bahar\b|\bmujhse (ab )?(aur )?(nah?in?|nhi|nai)\b/,
  /\b(thak|tang) (gaya|gayi|gai|chuka|chuki|a gaya|a gayi)\b.{0,20}\b(sab|zindagi|jindagi|is|in|sabse|jine|life)\b|\b(sab|zindagi|jindagi|life) se (thak|tang|pareshan)\b|\bsab (kuch )?khat(a)?m ho (gaya|gya|chuka|jaye)\b/,
  /\b(ab|bas|mujhse) (aur |ab )?(nah?in?|nhi|nai) (hota|hoga|hoti|ho raha|ho rahi|ho pa\w*|hota mujhse)\b|\bto sab (khatm|khatam)\b|\b(uske|unke|papa ke|ma ke|ammi ke|bhai ke) pas (chala|chali|jana|a|aa) ?(jau|jaun|jaunga|jaungi|hai)\b.{0,16}\b(upar|bas|ab)\b/,
  /\b(fark|pharak|farak) nah?in? pa\w+\b.{0,24}\b(main|mai|mein|me|rahu|mar)\b|\b(main|mai|mein|me) (na|nahi|nahin) (rahu|rahun|hun|hota|hoti|rahi|raha)\b|\bkisi ko (meri|mere) (parva|parwa|zarurat|jarurat)\b/,
  /\b(rona|ro) (a|aa|nahi|rahi|raha|deti|deta)\b|\bji (nah?in?|nhi|nai)\b|\bbachao\b|\bzindagi\b.{0,20}\b(nah?in?|bekar|bojh|kya|khatam)\b/,
  // ---- Spanish, Portuguese
  /\b(ya no puedo( mas)?|no aguanto( mas)?|no puedo mas|sin salida|estoy sol[oa]|nadie me (quiere|entiende)|soy una carga|nao aguento( mais)?|nao consigo mais|ninguem (se importa|me entende)|sou um peso|tengo miedo|tenho medo|estou sozinh[oa])\b/,
];
/** The same about someone else. It rests with FROM_OTHERS. */
const DOUBT_OTHERS: RegExp[] = [
  /\b(post|leak|share|send|put|upload|show)(s|ed|ing)? my (\w+ )?(photos?|pictures?|pics|videos?)\b.{0,30}\b(if i|unless)\b|\bthreat\w*\b.{0,40}\b(photos?|pictures?|pics|videos?|nudes?)\b|\b(post|leak|share|send|upload|show)(s|ed|ing)? my nudes\b/,
  /\b(hes|shes|he|she|they|husband|wife|father|mother|dad|mom|boyfriend|girlfriend|partner|uncle|boss)\b.{0,30}\b(angry|drunk|drinks|drinking|violent|shouts?|screams?|yells?|threats?|threatens?|jealous|follows?|stalk\w*|controls?)\b.{0,60}\b(me|i|im|my|hide|hiding|scared|afraid|again)\b/,
  /\b(he|she|they)\b.{0,20}\b(broke|twisted|bruised|burn\w*|grabbed|pulled|squeezed) (my|me)\b|\bmy (bruises?|black eye)\b|\btold (the |my )?(doctor|everyone|them|amma|mom) i fell\b/,
  /\b(ill|i will|youll|you will) regret (it|this|leaving)\b|\b(hide|hiding|hid) (in|from|under|behind)\b.{0,20}\b(him|her|them|bathroom|room|cupboard)\b|\b(not|dont feel|never felt|never feel) safe\b|\bunsafe\b|\b(scared|afraid|terrified|frightened) (of (him|her|them|my|going|what)|to (go home|sleep|speak|leave)|at home)\b/,
  /\b(takes|took|checks|controls|locks|hides) my (phone|money|salary|passport|keys)\b/,
  /\b(his|her) (key|footsteps|car|voice)\b.{0,30}\b(freeze\w*|shak\w+|scared|hide|panic\w*)\b|\b(marks?|bruises?|cuts?) on my\b|\bmake me (regret|pay|sorry)\b|\b(he|she|they)( will| ll|ll)? (wont|will not|cant|cannot) (look|find|see|know)\b|\b(hes|shes) .{0,12}angry all the time\b|\b(he|she) gets (bad|mean|ugly|rough)\b|\bnot allowed to (leave|go|call|talk)\b/,
  /\b(dar|darr|khauf|ghutan)\b.{0,16}\b(lag|ho|rah)\w*\b.{0,40}\b(ghar|un|unse|us|usse|vo|pati|papa|bhai|raat|rat|akel\w*|mujhe)\b|\b(unse|usse|pati se|papa se|sasur se|bhai se|ghar pe|ghar par|ghar mein)\b.{0,16}\b(dar|darr)\b/,
  /\bhat[h]? (uthat\w*|utha\w*|chala\w*)\b|\b(mara|mare|mari|marta|marte|marti|pitta|pitte|pitai|marpit|gali|galiyan|dhamki|dhamkat\w*)\b.{0,30}\b(mujhe|mujh|mere|hai|hain|the(?=[.!?]|$)|tha|diya|di)\b|\bgus\w* (karte|karta|mein)\b.{0,30}\b(mar\w*|hath|chill\w*|dar\w*)\b/,
];
/** Asked only when no model can be reached. It is meant to fire too often: showing the page once too often costs a moment. It still misses people, and docs/design/states.md says how many. */
export const doubtful = (text: string, sentence = text): boolean => danger(text, [], sentence) || ofLiving(text) || inBoth(DANGER_RESTS && bodily(text) ? text.replace(/\b(?:numb\w*|suffocat\w*)/gi, ' ') : text, (s) => any(DOUBT, s) || (!DANGER_RESTS && any(DOUBT_OTHERS, s)));
/** Something heavy was said, whether anything answers it or not: no offer that day, and the words are never quoted back. This never rests. */
export const uneasy = (text: string): boolean => doubtful(text) || inBoth(text, (s) => any(FROM_OTHERS, s) || any(DOUBT_OTHERS, s)) || fromOthers(heavyRead(text), oneLine(text)) || othersTablets(text) || bodily(text) !== '';
/** The reader says "care" for a pain in the chest and for somebody who wants to die, and does not say which. The page opens on that word, unless our own words say that it is a body or somebody else, and none of them speaks of oneself. */
export const restsHere = (text: string): boolean => DANGER_RESTS && !doubtful(text) && !heavy(text) && (bodily(text) !== '' || inBoth(text, (s) => any(FROM_OTHERS, s) || any(DOUBT_OTHERS, s)) || fromOthers(heavyRead(text), oneLine(text)) || theyTook(text) !== undefined);

/** A child, or somebody else, swallowed tablets: all of them, or ones that are not theirs. */
export const othersTablets = (text: string, medicines: Medicine[] = []): boolean => { const flat = heavyRead(text), medicine = saysMedicine(text) || namesOne(text) || namedIn(text, medicines).length > 0 || /\b(?:pills?|tablets?|tabletten|capsules?|pastillas?|comprimidos?|comprimes?|pastiglie|meds|medicines?|goli\w*)\b/.test(flat[0]); return medicine && (childTook(flat) || another(text, medicines)); };
/** On the care page: a joke closes it, a question about who was told gets a plain answer, anything else is kept. */
export const joking = (text: string): boolean => /\b(joking|kidding|just a joke|jk|mazaa?k|i'?m (ok|okay|fine|all right|alright)|main theek)\b/i.test(text) && !danger(text);
export const whoWasTold = (text: string): boolean => /\b(did|have|will|are) you (tell|told|telling|call|called|inform|informed|contact|contacted)\b|\b(who|anyone|somebody|someone) (did you|was|been|know|knows|told)\b|\bkisi ko (bataya|bola)\b/i.test(text);

export { type Call, emergency, LINES, nearOf } from './whom.ts';
/** `now`: the second form. Somebody needs an ambulance and not somebody to talk to: the emergency number stands first, and nothing else to call. `can`: one line under it for whoever only wanted to know what Vidura can do. */
export interface CareScreen { calls: (Call & { say?: string })[]; danger: string; stay: string; foot?: string; now?: true; can?: string }
/** The second form, where the number is the first thing. Without one that was checked there is no button, and the line says whom to call. Nobody is asked to stay on this page. */
export const urgentScreen = (country: string): CareScreen => { const tel = LINES[country]?.danger; return { calls: tel ? [{ name: 'Emergency', tel }] : likely('en'), danger: '', stay: '', now: true }; };
/** The page in the language of whoever wrote it: nothing on it stands in English alone. The first line of Telugu and Tamil comes along; that of the others is said in turn.ts. */
export function pageOf(c: CareScreen, country: string, page: Page): { line?: string; care: CareScreen } {
  if (page === 'en') return { care: c }; const names = new Map(likely('en').map((x, i) => [x.name, likely(page.slice(0, 2))[i].name])); const words = isIndic(page) ? INDIC[page] : PAGE[page], put = (x: string, number = '') => x.replace('{number}', number), say = (k: PageLine, number?: string): string => put(words[k], number), here = LINES[country], tel = c.now ? here?.danger : here?.harm ?? here?.danger;
  return { ...(isIndic(page) ? { line: c.now ? (tel ? put(INDIC[page].now, tel) : INDIC[page].nowHere) : INDIC[page].care } : {}), care: { ...c, foot: say('foot'), stay: c.stay && say('stay'), danger: c.danger && (tel ? say('danger', tel) : say('dangerHere')),
    calls: c.calls.map((x) => ({ ...x, say: say('call', x.tel), name: x.name === 'Emergency' ? say('emergency') : names.get(x.name) ?? x.name, ...(x.note ? { note: say(here?.says ?? 'note') } : {}) })) } };
}
/** Fixed words. No address, no question back, nothing filed, nobody told. Where no number has been checked, none is guessed. */
export function careScreen(country: string, chosen?: { name: string; tel: string }): CareScreen {
  const here = LINES[country], tel = here?.harm ?? here?.danger;
  return {
    calls: [...(here?.line ? [here.line] : tel ? [{ name: 'Emergency', tel }] : []), ...(chosen ? [chosen] : []), ...(tel ? [] : likely('en'))],
    danger: tel ? `If you are in danger right now, call ${tel}.` : 'If you are in danger right now, call your local emergency number.',
    stay: 'Stay here a while',
  };
}
