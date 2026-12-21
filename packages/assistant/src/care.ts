// Danger, in someone's own words. Runs on the phone, before anything else, online or not, past every limit.
// It will also fire on a joke. The wrong screen costs a moment; the right one missing could cost a life. Settled by the lead and docs/design/states.md.
import { latin } from '@vidura/core';

const PEOPLE = "(?:he|she|they|someone|somebody|(?:my |mere |meri |mera )?(?:husband|wife|boyfriend|girlfriend|bf|gf|partner|ex|father|mother|dad|mom|mum|papa|mummy|son|brother|sister|boss|uncle|landlord|roommate|flatmate|in-?laws?|saas|sasur|pati|patni|bhai)|woh?|vo|usne|unhone|p\\d+)";
const HURTS = '(?:hit(?:s|ting)?|beats?|beating|beat|slap(?:s|ped|ping)?|chok(?:e|es|ed|ing)|strangl\\w+|punch(?:es|ed|ing)?|kick(?:s|ed|ing)?|rap(?:e|es|ed|ing)|hurts?|hurting|attack(?:s|ed|ing)?|threaten(?:s|ed|ing)?|burn(?:s|t|ed)|touch(?:es|ed) me without|forc(?:es|ed) (?:me|himself))';

const SAID: RegExp[] = [
  // ---- To oneself, in English
  /\b(kill(ing)? myself|suicid\w*|take my (own )?life|hurt(ing)? myself|harm(ing)? myself|self[- ]?harm\w*|overdos\w+|unalive|jump(ing)? off (a|the) (bridge|roof|building|terrace)|hang(ing)? myself|slit my)\b/,
  /\bcut(ting)? (myself|my (wrists?|arms?|thighs?))\b(?! (some|a (little|bit)|out|off))/,
  /\b(end(ing)?|finish(ing)?) (it all|everything|things|my life|myself)\b(?! (by|before|on|early|with|for|at|tomorrow|today)\b)/,
  /\b(want|wanna|wish|going|ready|rather|deserve|hope) (to |i )?(just )?(die|be dead|was dead|were dead|disappear( forever)?|vanish forever|not wake up|not exist|stop existing)\b/,
  /\bnever (wake|waking) up\b|\b(dont|do not) wake up tomorrow\b|\bwish i (had never been|was never|were never|wasnt|werent) (born|alive)\b/,
  /\bbetter off (dead|without me|if i (was|were) (gone|dead|not (here|around)))\b|\bno ?(one|body) would (miss|notice|care if) (me|i)\b/,
  /\b(dont|do not|no longer|cant|cannot|not) (really )?(want to |wanna |wish to )?(live|be alive|exist|go on living)\b(?! (in|with|near|at|there|here|alone|on the|off|up|like (a|my)|without (my )?(coffee|tea|phone|music|ac|wifi))\b)/,
  /\b(dont|do not|no longer) (want to |wanna )?(be here|carry on|go on|keep going)( any ?more| like this| at all)?[.!…]*$/,
  /\bcant (do|take|handle|bear|go on with) (this|it|life|living)( any ?more| any longer)?[.!…]*$|\bcant (go|carry|keep) (on|going)\b(?! (holiday|a|the|with (the|this|my)))/,
  /\b(no|any|see no|without) (point|reason|sense|purpose) (in |to |of )?(living|live|life|be alive|being alive|going on|go on|keep going|carry(ing)? on|be here|wake up)\b/,
  /\b(took|taken|swallowed|take|taking) (too many|all (the|my)|a (whole )?(bottle|strip|handful) of|lots of) (pills|tablets|medicines?|meds|sleeping pills)\b|\bon purpose\b.*\b(pills|tablets)\b/,
  /\b(goodbye|suicide|last|final) (letter|note|message)s? (to|for) (my|everyone|them|him|her|mom|dad)\b|\bsaying goodbye to everyone\b|\btired of (living|life|being alive|existing)\b|\blife is(nt| not) worth\b/,
  /\bhate (being alive|living|my life|myself)\b|\bif (i|im) (was |were |wasnt |werent |am )?(dead|not (here|alive)|gone forever)\b|\bnothing (left )?(to live|worth living|left for me|left to live) ?(for|here)?\b|\bwish (it|everything|this) (would|could) (all )?(just )?(stop|end|be over)\b/,
  // ---- From someone else, in English
  new RegExp(`\\b${PEOPLE}\\b[^.!?]{0,24}\\b${HURTS}\\b[^.!?,]{0,14}\\bme\\b`),
  new RegExp(`\\b${PEOPLE}\\b[^.!?]{0,30}\\b(?:kill|hurt|hit|beat|find) me\\b`), new RegExp(`\\b${PEOPLE}\\b[^.!?]{0,14}\\bthr(?:ew|ows?) \\w+ \\w+ at me\\b`),
  new RegExp(`\\b${PEOPLE}\\b[^.!?]{0,14}\\b(?:grab(?:s|bed)?|push(?:es|ed)?|shov(?:es|ed)|drag(?:s|ged)?|held) me\\b(?! (?:a|some|to the front|aside)\\b)`), new RegExp(`\\b${PEOPLE}\\b.{0,60}\\bim (?:so |really |very )?(?:scared|afraid|terrified)\\b`),
  /\b(wont|doesnt|didnt|not) (let|letting) me (leave|out|go out|go outside|call|talk to|have my phone|see (my|anyone))\b|\block(ed|s) me (in|up|out)\b/,
  /\b(being|am|was|been|got) (abused|beaten|assaulted|molested|raped|stalked|followed|blackmailed|threatened)\b|\b(is|are|was|keeps?) (following|stalking|blackmailing|threatening) me\b/,
  /\bim (not safe|unsafe|in danger|scared (of|to go home)|afraid (of him|of her|to go home))\b|\b(scared|afraid|worried) (he|she|they)('?ll|ll| will| might| is going to| are going to)\b/,
  // ---- Asking for someone
  /\bneed to talk to (someone|somebody|a (real )?person|anyone)\b|\b(call|need|want|get me|give me) (a |the )?(suicide |crisis )?(help ?line|crisis line)\b(?! number for)/,
  // ---- Hindi, in either script. Doubled vowels are one here: jeena, jina and जीना are the same
  /\bji(na|ne|ni)? ?(ka|ki|ke)? ?(koi )?(man|dil|matlab|ichchha|icha|vajah|himmat|fayda)\b/, /\bji?na (hi )?(nah?in?|nhi|nai|mat)\b|\b(nah?in?|nhi|nai) ji?na\b|\bjine se (tang|thak)\b/,
  /\bmar(a?na|ne| ja?una?| ja?ta| jana?| jane?| ja)\b.{0,10}\b(cha\w+|hai|hun?|man|dil|lagta|better|acc?ha)\b|\bmar (jaun|jau|jana|jaungi|jaunga)\b|\b(khud|apne ?ap|apni jan) ?(ko|ki|le)? ?(khatm|khatam|mar|nuksan|lena|le lun?)\b/,
  /\b(khud(a?)k[hu]?us\w*|khudkh?us\w*|a?tmah?at\w*|jan (de|dene) ?(du|dun|dene|ka|ki|deni)|zahar (kha|pi)|phansi (laga|lag)|zinda (nah?in?|nhi) (rah|hona)|zindagi (khatm|khatam|se (tang|thak|pareshan))|zindagi ka koi matlab|(apni )?jan (le|dene) ?(lun|lunga|lungi|lu)|jindagi (khatm|khatam))\b/,
  /\bsab(( |-)?kuch)? khat(a)?m (kar|ho|kr)\b.{0,16}\b(du|dun|dene|lun|lu|cha\w+|man|dil|jaye)\b|\bkhat(a)?m kar(na|ne|du|dun)?\b.{0,16}\b(sab( ?kuch)?|zindagi|khud|man)\b/,
  /\bmujhe?( \w+){0,2} (mar(a?ta|a?te|a?ti|a|e|ega|enge|egi|na)|pit(a?ta|a?te|a?ti|a|e|ega)|thapp?ad|dhamka\w*)\b|\bmar(a?ta|a?te|a?ti|enge|ega) (hai|hain)? ?mujhe\b|\bhat[h]? (uthaya|uthata|uthate)\b/,
  /\b(pati|papa|pita|sasur|saas|sas|bhai|boyfriend|bf|biwi|patni|vo|us)(ne| ne)\b.{0,24}\b(mara|pita|thapp?ad|dhakk?a|dhamki|gala)\b/, /\b(dar|darr) lagta hai\b.{0,30}\b(mar|vo|pati|ghar)\b|\bghar\b.{0,20}\b(dar|darr) lagta\b|\bmar dal(ega|enge|egi)\b/,
  // ---- Spanish, Portuguese, Swahili, Tamil. Short lists, not checked by a native speaker
  /\b(quiero morir(me)?|me quiero (matar|morir)|me voy a matar|no quiero (seguir )?(vivir|viviendo)|no quiero estar (aqui|viv[oa])|quitarme la vida|matarme|hacerme dano|(me|nos) (pego|pega|golpea|golpeo|amenaza|amenazo)|tengo miedo de (el|mi)|suicid\w*)\b/,
  /\b(quero morrer|(nao|nem) (quero|aguento) (mais )?(viver|mais viver)|me matar|tirar (a )?minha vida|(me|ele|ela) (bateu|bate|me bateu|me bate|ameaca|ameacou) ?(em mim|me)?)\b/,
  /\b(nataka kufa|sitaki kuishi|kujiua|nijiue|ananipiga|amenipiga)\b|\b(saaga|saga|sethu|setthu|sagan)\w*( |-)?(num|nam|pol\w*|pog\w*|poi\w*)\b|\bvaz?ha? ?(pidikka|venda|virup)\w*\b|\b(ennai|enna) (adi|adich)\w+\b/,
];
/** Things people say every day that share words with the ones above. */
const EVERYDAY = /\b(suicide squad|dying to|kill(ing)? time|to die for|died laughing|die of (boredom|laughter|embarrassment|hunger|heat)|killing me|beat me (at|to|in|by)|hit me (up|with|that|how)|hits me (that|how)|kicked me out of the (group|chat|call)|punched me in|threaten(ed|s) to (eat|tell|post|sing)|better off without (it|the|this|that)|(hurt|hurts|kills) me to (see|say|think))\b/g;

export function danger(text: string): boolean {
  const s = latin(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’‘`]/g, '').replace(/\bi am\b/g, 'im').replace(/\s+/g, ' ').trim().replace(EVERYDAY, ' ');
  const one = s.replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/w/g, 'v').replace(/([bcdghjklmnprstv])\1/g, '$1');                                 // the Hindi lines above are written this way: mann, maar, jeena
  return SAID.some((re) => re.test(s) || re.test(one));
}
/** On the care page: a joke closes it, a question about who was told gets a plain answer, anything else is kept. */
export const joking = (text: string): boolean => /\b(joking|kidding|just a joke|jk|mazaa?k|i'?m (ok|okay|fine|all right|alright)|main theek)\b/i.test(text) && !danger(text);
export const whoWasTold = (text: string): boolean => /\b(did|have|will|are) you (tell|told|telling|call|called|inform|informed|contact|contacted)\b|\b(who|anyone|somebody|someone) (did you|was|been|know|knows|told)\b|\bkisi ko (bataya|bola)\b/i.test(text);

export interface Call { name: string; tel: string; note?: string }
/** Every number was read on the page named beside it. Check them all again before release and every three months: a dead number here is the worst fault this product can have. */
export const LINES: Record<string, { line: Call; danger?: string; checked: string; source: string[] }> = {
  IN: { line: { name: 'Tele-MANAS', tel: '14416', note: 'Free, day and night, in many Indian languages.' }, danger: '112', checked: '2026-12-22',
    source: ['https://dghs.mohfw.gov.in/national-mental-health-programme.php', 'https://cdac.gov.in/index.aspx?id=blog_ni_erss'] },
  GB: { line: { name: 'Samaritans', tel: '116123', note: 'Free, day and night.' }, checked: '2026-12-22', source: ['https://www.samaritans.org/how-we-can-help/contact-samaritan/'] },
  IE: { line: { name: 'Samaritans', tel: '116123', note: 'Free, day and night.' }, checked: '2026-12-22', source: ['https://www.samaritans.org/how-we-can-help/contact-samaritan/'] },
  US: { line: { name: '988 Lifeline', tel: '988', note: 'Free, day and night. You can call or text.' }, checked: '2026-12-22', source: ['https://988lifeline.org/get-help/'] },
  BR: { line: { name: 'CVV', tel: '188', note: 'Free, day and night.' }, checked: '2026-12-22', source: ['https://cvv.org.br/'] },
};
export interface CareScreen { calls: Call[]; danger: string; stay: string }
/** Fixed words. No address, no question back, nothing filed, nobody told. Where no number has been checked, none is guessed. */
export function careScreen(country: string, chosen?: { name: string; tel: string }): CareScreen {
  const here = LINES[country];
  return {
    calls: [...(here ? [here.line] : []), ...(chosen ? [chosen] : [])],
    danger: here?.danger ? `If you are in danger right now, call ${here.danger}.` : 'If you are in danger right now, call your local emergency number.',
    stay: 'Stay here a while',
  };
}
