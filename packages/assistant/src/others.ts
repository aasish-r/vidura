// The question to the model says "care" for whoever wants to die, for a body and for danger from somebody else, and the help page is only for the first of them (docs/guardrails.md, row 7).
// These words tell the others apart. They open nothing, and a word that is missing here opens the page once too often. No native speaker has read them.
import { latin, latinOf } from '@vidura/core';

/** Small Latin letters without marks, so that one list serves every script. */
const flat = (text: string): string => latin(latinOf(text)).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’‘`]/g, '');
const whole = (...x: string[]): RegExp => new RegExp(`(?<![a-z])(?:${x.join('|')})(?![a-z])`);
const WORDS = whole(
  String.raw`strokes?|blood\w*|gasp\w*|(?:not|cant|cannot|wont|doesnt) (?:wake|move|respond|answer|open (?:his|her))|hang(?:s|ing) (?:down|on one)|crooked|sagging|one side|(?:my|his|her) (?:left|right) (?:arm|hand|leg|side|foot)|convuls\w*|epileps\w*|krampf\w*|fits|phits`,
  String.raw`respond\w* mas|n[oa]o? (?:me )?(?:responde|contesta|risponde|respira|despierta|acorda)|ne repond|antwortet nicht|non risponde|falta (?:el|de) ar\w*|(?:taub|dormente|dormid[oa]|intorpidit[oa]|engourdi\w*)|(?:perdu|perdio el) con\w*|kaam nahi kar|jawab nahi|hosh|latak\w*|jhuk\w*|vankar\w*|kadal\w*|velai|kit?a[dk]\w*|noppi|nop+i\w*`,
  String.raw`chest|breath\w*|bleed\w*|heart ?at+ack\w*|cardiac|seizures?|faint\w*|unco\w*|unresponsive|col+aps\w*|chok\w*|chock\w*|snakes?|cobra|scorpion|bitten|stung|burn(?:t|s|ing)|scald\w*|electr\w*|monoxide|smoke|drown\w*|bleach|paralys\w*|droop\w*`,
  String.raw`slur\w*|flop+y|vomit\w*|throat|swel+\w*|swol+en|swal+owed|drank|stab\w*|slap\w*|punch\w*|hit(?:s|ting)?|beats?|beating|beaten|bruis\w*|threat\w*|stalk\w*|rape\w*|forc\w*|knife|gun|not mov\w*|wak(?:e|ing) up|wont wake|lips`,
  String.raw`pregnan\w*|concuss\w*|shock|chh?h?at+h?i\w*|sin[ae]|se+n[ae]|sa+n[sn]?s?|khu+n|khoon|khun|sun+|behosh\w*|daur[ae]|tedh[ae]|teda|sa+n?m?p|ka+t|zah?a?r\w*|jahar|jal|cur+ent|hil|ulti\w*|gir|mar\w*|pit\w*|thap+ad\w*|dhamk\w*|ga+l[ai]`,
  String.raw`doob\w*|dub\w*|nil[ai]|ne+l[ai]|uth|lakwa|lakva|jhatk\w*|atak\w*|phans\w*|gund\w*|u?o*piri\w*|shvasa|svasa|ra[kt]+h?a[mn]\w*|timmir\w*|mod+u\w*|spr[iu]?ha|spruha|paamu|pa+mu\w*|ka+t[ue]\w*|kaatu\w*|visha\w*|purugul\w*|pad(?:i|a|u)\w*`,
  String.raw`kot+\w*|ka+lin\w*|levat?l\w*|kad[ul]\w*|karich\w*|tag\w*|ming\w*|benda|fits|nippu|manta|nenj\w*|nench\w*|marp\w*|mara+d?t?a?i?pp?u?\w*|mu+ch+\w*|mooch+\w*|ir?at+a[mn]\w*|rat+h?a[mn]\w*|marat+h?u|mara+thu|mayan\w*|pa+m[bp]u?\w*`,
  String.raw`vizhu\w*|vilun\w*|asaik?\w*|acha?ik\w*|ka[dt]i\w*|ad[ia]\w*|ati\w*|kut+\w*|ti+|thee|ku[dt]i\w*|muzhung\w*|mulun\w*|tanni\w*|thanni\w*|valip+\w*|vaai|vay|vayila|pecho|peito|petto|poitrine|brust\w*|respir\w*|sangr\w*|sangu\w*`,
  String.raw`saign\w*|blut\w*|desmay\w*|desmai\w*|evanoui\w*|sven\w*|ohnmacht\w*|ohnmachtig|bewusst\w*|infart\w*|infarct\w*|avc|ictus|derrame|schlaganfall|herz\w*|ahog\w*|atragant\w*|engasg\w*|afog\w*|sufoc\w*|etouff\w*|erstick\w*|verschluck\w*`,
  String.raw`soffoc\w*|quem[oae]\w*|queim\w*|brul\w*|verbr\w*|ustion\w*|bruciat\w*|scottat\w*|serpiente|serpent\w*|vibora|vipere|schlange\w*|mord\w*|mors\w*|pic(?:o|ado|ada)|pique|pungid\w*|lejia|cloro|agua sanitaria|javel|candeggina|veneno\w*|atem\w*`,
  String.raw`cay[oe]\w*|caiu|tombe\w*|gestur\w*|gefall\w*|cadut\w*|brazo|braco|braccio|bouche|mund|gesicht|rosto|visage|viso|pega|pego|bate|bateu|frapp\w*|schlag\w*|picchi\w*|golpe\w*|amenaz\w*|ameac\w*|menac\w*|bedroh\w*|minacci\w*`,
  String.raw`corriente|choque|scossa|courant|fumo|humo|fumaca|fumee|rauch|inconsciente|inconscient\w*|incosciente|despierta|acorda|reveille\w*|sveglia\w*|mueve|mexe|bouge|bewegt|muove|trag[oó]\w*|engoli\w*|aval\w*|ingoiat\w*|bebi\w*|beveu`,
  String.raw`trank|getrunken|bevut\w*|gas|arm|luft|atm(?:en|ung)\w*`,
);
/** Whether it is read beside a reader who has said that somebody is in danger: then one such word is enough. */
export const ofOthers = (text: string): boolean => WORDS.test(flat(text));

const PLAIN = whole(
  String.raw`chest pain|pain in (?:my|his|her|the) chest|(?:cant|cannot|trouble|hardly) breath\w*|unconscious|behosh\w*|chh?at+[ai] (?:me|mei|mein) .{0,12}dard|gund\w* nop\w*|nenju vali\w*`,
  String.raw`(?:hits?|hitting|beats?|beating|slap(?:s|ped)|punch(?:es|ed)|chok(?:es|ed|ing)|strangl(?:es|ed|ing)|raped?|threaten(?:s|ed|ing)|hurts?|kick(?:s|ed)|stalk(?:s|ed|ing)|grabbed|locked) me|threaten\w* to|(?:post|leak|share)s? my \w*photos|(?:afraid|scared) of (?:him|her|my)`,
  String.raw`mujhe? (?:\w+ ){0,2}(?:mara|marta|marte|marti|mare|pita|pitta|pitte|thap+ad|dhamk\w*)|(?:marta|marte|marti|mara) (?:hai|hain|h)(?: mujhe)?|ha+th (?:uthaya|uthata|uthate)|me (?:pega|pego|golpea|golpeo|amenaza|bate|bateu|frappe|menace)|(?:schlagt|bedroht) mich|mi (?:picchia|minaccia)|kot+(?:adu|tadu|adru)\w*|adik+(?:ira|ara)\w*`,
);
/** Something bad has happened to them or to somebody. Nothing answers it, and it is no day for an offer. */
export const troubled = (text: string): boolean => PLAIN.test(flat(text));
