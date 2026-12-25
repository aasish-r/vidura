// Words that say what somebody must not have, words that take that back, and words that say who is spoken of. Read generously: a line too many is told, and none too few.
// No list of words is ever whole. So where these find nothing, an answer does not say that nothing was told (docs/decisions/149).
// Most of what is said is in plain letters, and to take those apart costs more than all the rest.
export const bare = (s: string): string => (/^[\x20-\x7e\s]*$/.test(s) ? s.toLowerCase() : s.normalize('NFD').replace(/(?<=[a-z])\p{M}+/giu, '').toLowerCase().replace(/[’]/g, "'"));
const either = (r: RegExp) => (text: string): boolean => { const t = bare(text); return r.test(t) || (/\P{ASCII}/u.test(text) && r.test(text)); };
/** The word itself, in the languages people write in here. An allergy tablet or a test is an errand, and no allergy. */
const ALLERGY = /all?er[gjz](?!\p{L}* (?:tablet|pill|medicine|test|shot|clinic|doctor|appointment|season)s?\b)|intoleran|unvertrag|anaphyla|anafila|c(?:o)?eliac|zoliak|g6pd|epi-?pen|एलर्ज|ऐलर्ज|अलर्ज|అలర్జ|ఎలర్జ|అలెర్జ|அலர்ஜ|ஒவ்வாம|ಅಲರ್ಜ|ಎಲರ್ಜ|അലർജ|অ্যালার্জ|এলার্জ|એલર્જ|ਐਲਰਜ|аллерг|алерг|αλλεργ|过敏|過敏|アレルギ|알레르|uczul|di ung|الرج|ایلرج|حساسي/u;
/** What is eaten or is a medicine, straight after "not allowed" or "told me not to take". Those two say as often that somebody may not have pets, or not take the car, so they warn only beside one of these. */
const EATEN = String.raw`(?:food|milk|dairy|nuts?|peanut\w*|cashew\w*|almond\w*|walnut\w*|eggs?|fish|prawns?|shrimps?|shellfish|seafood|wheat|gluten|soya?|sesame|honey|fruit\w*|mango\w*|sugar|spic\w*|meat|cheese|bread|rice|syrup|aspirin|penicillin|ibuprofen|antibiotic\w*|insulin|vaccin\w*|injection\w*|alcohol|caffeine|iodine|morphine|warfarin|sulfa\w*|\p{L}+(?:cillin|mycin|micin|xacin|azole|statin|pril|sartan|profen|fenac|cetamol|codeine|formin|olol|sone|lone|tidine|cycline)s?|painkillers?|chocolate|cakes?|sweets?|coffee|tea|junk food)`;
/** "He must not have milk\", "can't eat gluten", "reacts badly to penicillin", "keep Kiran away from nuts", "nuts nearly killed her". */
const NEVER = new RegExp([
  String.raw`\b(?:must(?: not|n't)|can(?:not| not|'t)|should(?: not|n't)|may not|not allowed(?: to)?|never|is not to|not supposed to)(?: \w+)? (?:have|eat|take|drink|get|touch|tolerate|be given|use)\b`, String.raw`\bdo(?:es)?(?: not|n't) (?:eat|drink|tolerate|take)\b`,
  String.raw`\bgive\b.*\bno\b|\bno\b.*\bfor (?:him|her|them)\b|\bavoids?\b|\breact(?:s|ed|ion)?\b.*\bto\b|\bsensitive to\b|\bhives\b|\brash(?:es)? from\b|\bswells? up\b|\bmakes? (?:him|her|them|me|\w+) (?:ill|sick)\b|\baway from\b|\b(?:nearly|almost) (?:killed|died)\b`,
  String.raw`\bnahi+n?\b.*\b(?:kha|le|pee|pi|de)\w*\b.*\b(?:sakt|chahiye|skt)\w*|\b(?:kha|le|pee|pi)\w* nahi+n? (?:sakt|skt)\w*|\bpa+du\b|\bpada+du\b|नहीं (?:खा|ले|पी|दे)|मत दे|పడదు|పడవు|ஒத்துக்கா|খেতে পার\p{M}* না|\bothuk\p{L}*|\b(?:suit|pach\w*) nahi|\bnahi+n? (?:suit|pach)\w*`,
  String.raw`\b(?:no|nao|non) (?:puede|pode|puo|debe|deve) (?:comer|tomar|beber|mangiare|bere|prendere)|\bne (?:peut|doit|supporte) pas\b|\b(?:darf|kann|vertragt) (?:\w+ )?(?:kein\w*|nicht)\b`].join('|'), 'u');
/** "No nuts for Kiran". */
const NONE_FOR = /(?<!\p{L})[Nn]o \p{L}[\p{L} ]* (?:for|near|around) \p{Lu}/u;
/** "I am not allowed penicillin", "my doctor told me not to take penicillin" (#123). Only a text with one of these few words in it is looked at closely: this is asked of every text there is. */
const MAY_BAR = /allowed|not to |never to |want |s(?:aid|ays) (?:\w+ ){0,2}no|forb/u, BARRED = new RegExp([
  String.raw`\b(?:not allowed|no longer allowed|(?:told|asked|advised|warned|ordered|said|says)(?: \w+)? (?:not|never) to (?:have|take|use|touch|get|be given)|(?:does not|doesn't|did not|didn't) want \w+ to (?:have|take|use|touch|get)|(?:doctor|dr|dentist|hospital)(?: \w+){0,2} (?:said|says) no|forbade(?: me| him| her| them)?|forbidden) (?:any |the |my |his |her |their |more |too much |\w+ or )?${EATEN}(?!\p{L})`,
  String.raw`(?<=(?<!\p{L})${EATEN} )(?:is|are) (?:not allowed|forbidden) for\b`, String.raw`\b(?:told|asked|advised|warned|ordered)(?: \w+)? (?:not|never) to (?:eat|drink)\b`].join('|'), 'u');
const must = (t: string): boolean => NEVER.test(t) || (MAY_BAR.test(t) && BARRED.test(t));
const NO = String.raw`(?:not|no|\w+n't|never|without|free|nahi+n?|nicht|kein\w*|pas|nao|non|sem|sin|ohne|outgr[eo]w\w*)`;
/** "Not allergic", "doesn't have a nut allergy", "no longer allergic to nuts", "the allergy is gone". */
const LIFTED = new RegExp(String.raw`(?<![\p{L}])${NO}(?: [\p{L}']+){0,4} (?:[\p{L}']*(?:all?er[gjz]|intoleran)\p{L}*)|(?:all?er[gjz]|intoleran)[^.;,]*(?<![\p{L}])(?:any ?more|gone|(?:is|are) over|nahi+n?|outgrown)(?![\p{L}])`, 'gu'), BUT = /(?<!\p{L})(?:but|only|except|just|sondern|aber|sino|pero|mais|mas|ma|lekin|par|और|लेकिन)(?!\p{L})/u;
/** "Don't forget that Kiran is allergic" takes nothing back. */
const KEEP = /(?<![\p{L}])(?:don't|do not|dont|never|not to|can't|cannot) (?:ever )?(?:forget|ignore|overlook|doubt)(?![\p{L}])/gu;
const allergy = either(ALLERGY);
/** Asked of every text there is, so it is laid bare once and not for each list. */
export const warns = (text: string): boolean => { const t = bare(text); return must(t) || ALLERGY.test(t) || NONE_FOR.test(text) || (/\P{ASCII}/u.test(text) && (must(text) || ALLERGY.test(text))); };
/** Is it asked in so many words? */
export const asksAllergy = allergy;
/** Takes a warning back, wholly. What does both is a warning. */
export const lifts = (text: string): boolean => { const t = bare(text).replace(KEEP, ' '), rest = t.replace(LIFTED, ' '); return rest !== t && !must(rest) && !ALLERGY.test(rest) && !BUT.test(t); };
/** "Kiran can eat nuts again": takes one back without its word. Only beside a warning about the same thing. */
export const eases = (text: string): boolean => !warns(text) && /\b(?:can|may|could|allowed to|able to|is|are)\b.*\b(?:eat|have|drink|take|ok|okay|fine|safe|with)\b|\b(?:outgr[eo]w\w*|grew out)\b|\bkha (?:sakt|skt)\w*/u.test(bare(text));
/** Not known to these lists, and yet it may be one: it stands first among what is to be looked through. */
export const hints = either(/(?<!\p{L})(?:not?|\w+n't|never|kill\w*|die[ds]?|ill|sick|hospital|doctor|danger\w*|bad|badly|careful|avoid\w*|poison\w*|breath\w*|itch\w*|faint\w*|vomit\w*|nahi+n?|mat|mana|throat|tongue|swell\w*|swollen|clos(?:es?|ed|ing) up|forbade|forbid\w*|forbidden|off|diabet\w*|hurts?|trouble\w*|pas|kein\w*|nicht|nao|नहीं|मत|मना|కాదు|வேண்டாம்|нельзя|не)(?!\p{L})/iu);

// ---- Who is spoken of

const KIN = 'son|daughter|baby|child|kid|kids|children|wife|husband|partner|mother|father|mom|mum|mummy|mommy|dad|daddy|papa|sister|brother|friend|boss|cousin|neighbou?r|niece|nephew|aunt|uncle|grandson|granddaughter|grandmother|grandfather|flatmate|roommate|colleague|guest|beta|beti|bachch?a|bacche|bhai|behen|pati|patni|hij[oa]|filh[oa]|fils|fille|sohn|tochter|figli[oa]|marido|mari|mann|frau';
/** Somebody else, by a word and not by a name: "he", "my son", "uski". */
const ELSE = new RegExp(String.raw`(?<![\p{L}'])(?:he|she|him|her|his|hers|they|them|their|he's|she's|they're|woh?|usko|uski|uska|unko|unki|isko|iski|ella|ele|ela|elle|lui|lei|ihm|ihr|${KIN}|वह|उसको|उसे|उसकी)(?:'s)?(?![\p{L}])|(?<![\p{L}'])(?:my|mer[aei]|mi|mon|ma|mein\w*|mi[ao]|minha|meu) (?!own|(?:\p{L}+ )?(?:tablet|pill|medicin|medicat|meds|dose|goli|dawa)|food|diet|body|skin|stomach|throat|tongue|face|lips?|mouth|eyes?|hands?|belly|tummy|chest|head|back|doctor|list|day|week|all?er|intoler|nut|milk)\p{L}+`, 'u');
export const unsettled = (text: string): boolean => ELSE.test(bare(text)) || ELSE.test(text);
/** The person who speaks. "Remind me" and "tell me" speak of nobody. */
const FIRST = /(?<![\p{L}'])(?:i|i'm|i've|me|myself|mujhe|mujhko|main|yo|ich|je|j'ai|io|eu|मुझे|मैं|నాకు|எனக்கு)(?![\p{L}])/u;
export const oneself = (text: string): boolean => FIRST.test(bare(text).replace(/\b(?:remind|tell|let|show|give) me\b/gu, ' ')) || /(?:मुझे|मैं|నాకు|எனக்கு)/u.test(text);

/** Written in other letters than the name that is asked for: nobody can tell by the letters alone that it is not them. */
const LATIN = /\p{Script=Latin}/u, OTHER = /[\p{L}--\p{Script=Latin}]/v;
export const otherLetters = (text: string, name: string): boolean => (LATIN.test(name) ? OTHER.test(text) : LATIN.test(text));

// ---- What a line and a question share

const GENERAL = /^(?:not?|longer|any|more|anymore|is|isnt|are|has|have|had|having|the|to|from|of|and|or|at|all|gone|over|nahi|hai|se|ko|an|my|me|he|she|they|him|his|her|now|really|again|too|also|can|cannot|could|may|must|should|eat|eats|take|drink|give|remember|that|this|it|was|but|only|says|allerg\p{L}*|alerg\p{L}*|intoleran\p{L}*|\p{L}*nt|for|with|what|who|does|did|do|on|in|yaad|rakhna|rakho|am|be|been|were|will|please|note|know|said|told|wrong|sorry|so|just|very|si|es|est|ist|et|und)$/u;
/** The words that carry something: what it is about, without names and without the small ones. */
export const stuff = (text: string, names = ''): string[] => { const skip = new Set((bare(names).match(/[\p{L}\p{M}]+/gu) ?? [])); return [...new Set((bare(text).replace(/n't\b/g, 'nt').match(/[\p{L}\p{M}]+/gu) ?? []).filter((w) => w.length > 1 && !GENERAL.test(w) && !skip.has(w)))]; };
const stem = (w: string) => (w.length > 4 ? w.replace(/e?s$/, '') : w.replace(/s$/, ''));
/** "Peanut chikki" and "nuts" are near enough. */
export const near = (a: string[], b: string[]): boolean => a.map(stem).some((x) => b.map(stem).some((y) => x === y || (Math.min(x.length, y.length) > 2 && (x.includes(y) || y.includes(x)))));
export const within = (part: string[], whole: string[]): boolean => part.map(stem).every((x) => whole.map(stem).some((y) => x === y || (x.length > 3 && y.startsWith(x)) || (y.length > 3 && x.startsWith(y))));

/** What a sentence could be about when it says what the person who asks must not have: food, medicine or the body. Generous, for it only decides whether a sentence is shown. */
export const bodily = either(/(?<!\p{L})(?:eat\w*|ate|food|drink\w*|drank|meal|lunch|dinner|breakfast|snack\w*|cook\w*|milk|dairy|nuts?|peanut\w*|cashew\w*|almond\w*|walnut\w*|eggs?|fish|prawns?|shrimps?|shellfish|seafood|wheat|gluten|soya?|sesame|honey|fruit\w*|mango\w*|sugar|spic\w*|meat|cheese|bread|rice|medicine\w*|tablets?|pills?|dose\w*|syrup|aspirin|penicillin|ibuprofen|antibiotic\w*|insulin|vaccin\w*|injection\w*|throat|tongue|skin|stomach|belly|tummy|chest|lips?|mouth|face|body|health\w*|kha(?:na|ne|ya|yi|ye|ta|ti|te|o|ega|egi|oge|le|li|lo)?|doodh|dawa\w*|dawai|goli|gala|com(?:er|e|o|ida)|mang(?:er|e|iare|ia)|essen|isst|leche|milch|lait|latte|leite|n[uü]sse|noix|nueces|noci|cacahuetes?|eier|huevos?)(?!\p{L})|खा(?:ना|ने|ए|ओ|ई|ऊ| )|दूध|अंड|मूंगफ|मूँगफ|दवा|गोली|चिक्की|मिठाई|लड्डू|मछली|झींग|बादाम|काजू|తిన|పల్లీ|పాలు|గుడ్డ|మందు|మాత్ర|చేప|రొయ్య|சாப்ப|கடலை|பால்|முட்டை|மருந்து|மீன்/iu);
/** Something that happened to somebody's body, or that a doctor forbade: this alone may be a warning. A mere "not" is one only beside food, medicine or the body. */
const AILS = either(/(?<!\p{L})(?:kill\w*|die[ds]?|ill|sick|hospital|danger\w*|poison\w*|breath\w*|itch\w*|faint\w*|vomit\w*|throat|tongue|swell\w*|swollen|clos(?:es?|ed|ing) up|forbade|forbid\w*|diabet\w*|нельзя)(?!\p{L})/iu);
export const grave = (text: string): boolean => warns(text) || AILS(text) || (hints(text) && bodily(text));
/** Is it about somebody by the letters of the name, whatever ending their language gives it? "Kiranku", "Kirans", "Ashę". It never tells a warning of them, it only keeps us from saying that there is none. */
export const letters = (text: string, name: string): boolean => {
  const [first] = bare(name).match(/[\p{L}\p{M}]+/gu) ?? []; if (!first) return false; const stem = first.length > 3 ? first.replace(/[aeiouy]$/u, '') : first;
  return (bare(text).match(/[\p{L}\p{M}]+/gu) ?? []).some((w) => (first.length > 2 && w.startsWith(first)) || w === first || (stem !== first && w.startsWith(stem) && w.length <= first.length + 2));
};
const MY = /(?<![\p{L}'])(?:my|mine|mer[aei]|mis?|meus?|minhas?|mon|mes|mein\p{L}*|mi[eo]i?|मेर[ाेी]|నా|என்|мо[йяёеи]|меня|мне|у меня)(?![\p{L}])/u;
/** "I", "me" or "my" stand in it. */
export const ofMine = (text: string): boolean => oneself(text) || MY.test(bare(text)) || MY.test(text);
/** Words that make a question and hold nothing by themselves: "What is Kiran allergic to?" has told nothing. */
const PLAIN = /^(?:any\p{L}*|some\p{L}*|every\p{L}*|nothing|which|things?|foods?|avoid|else|still|ever|tell|about|if|whether|react\p{L}*|there|kya|kis\p{L}*|kaun\p{L}*|cheez\p{L}*|kuch|problems?|list|all?erg\p{L}*|whom?|who|have)$/u;
export const holds = (text: string, names: string): boolean => stuff(!/^(?:what|which|who|kya|kis)/iu.test(text.trim()) ? text : text.replace(/(?<=\p{L}[\p{L}'’]* )\p{Lu}[\p{L}\p{M}]+/gu, ' '), names).some((w) => !PLAIN.test(w));

/** Everyday words that are surely no food, no drink and no medicine. What is not among them may be a dish nobody here has heard of, and in doubt what stands on record is shown. */
const COMMON = new RegExp(`^(?:today|tonight|tomorrow|yesterday|morning|evening|afternoon|night|noon|day|days|week|month|year|hour|minutes?|time|late|early|later|next|last|before|after|by|am|pm|jan(?:uary)?|feb(?:ruary)?|march|april|june|july|august|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|satur|sun)(?:days?)?|sat|one|two|three|four|five|six|seven|eight|nine|ten|call|calls|called|calling|phone|ring|text|message|write|email|mail|send|meet|meets|meeting|met|visit|see|look|show|ask|talk|speak|help|thank|wish|invite|remind|lend|lent|owe|owes|owed|pay|paid|pays|money|rupees|rent|loan|bill|fee|fees|card|account|number|birthday|anniversary|wedding|party|flight|train|bus|car|cab|bike|ride|drive|ticket|tickets|station|airport|hotel|trip|home|house|flat|office|work|job|offer|school|class|college|exam|homework|meeting|appointment|movie|film|game|match|book|books|gift|present|toy|toys|flowers?|clothes|shirt|dress|shoes|bag|keys?|charger|laptop|address|photos?|letter|document|form|passport|chair|table|room|door|bring|buy|get|got|give|gave|given|make|made|let|come|comes|coming|came|go|goes|going|went|leave|left|pick|picked|drop|dropped|put|keep|find|found|fix|check|return|live|lives|stay|start|stop|join|old|new|good|great|big|small|long|when|where|why|how|which|whose|did|does|was|were|will|would|could|might|need|needs|want|wants|like|likes|think|sure|okay|ok|fine|up|out|off|over|down|back|here|there|away|into|about|than|then|him|her|them|his|some|many|much|every|other|another|same|thing|things|something|anything|taxi|cab|bike|bicycle|scooter|train|bus|flight|ticket|hotel|gym|yoga|class|car|wash|washed|cinema|movie|film|shoes|clothes|liye|kab|kahan|kya|kyun|kaise|kitna|kitne|kitni|ka|ki|ke|ne|na|mein|par|aaj|kal|kar|karo|karna|karun|karu|karoon|milna|milo|baat|bolo|bolna|batao|ghar|paise|wala|wali|hoon|hun|raha|rahi|tha|thi|reports?|files?|pdf|links?|invoices?|receipts?|contracts?|documents?|papers?|passwords?|tuition|shops?|market|bank|hospital|doctor|raise|chance|second|third|turn|partner|lift|laptops?|phones?|truth|news|feedback|reply|answer|answers|umbrella|jacket|sweater|blanket|pens?|notes?|notebook|bicycle|helmet|spare|shall|we|us|our|you|your|sign|cash|cheque|boarding|hostel|\\d+)$`, 'u');
/** Is there a word in it that nobody here knows for something else? */
export const maybeDish = (text: string, names: string): boolean => stuff(text, names).some((w) => !COMMON.test(w));
/** To give, to bring, to cook, to eat, to order, in the languages people write in here. */
export const serves = either(/(?<!\p{L})com(?:e|es|ing) (?:over |here |home |round )?(?:for|to) (?:an? |the )?(?:dinner|lunch|breakfast|brunch|tea|supper|meal|snack)s?(?!\p{L})|(?<!\p{L})(?:khane (?:pe|par|ke liye) (?:aa|bula)\w*|(?:backe|koche|hornear|asar|cuire|inforna|cuocer|servi)(?:n|re|r|e)?|(?:giv|serv|bak|mak|prepar)(?:e|ing)|(?:feed|cook|order|bring|buy|get|offer|pack)(?:t?ing)?|de|du|dun|doon|dena|dedo|do|dein|dijiye|khila\w*|pila\w*|bana\w*|mangwa\w*|manga\w*|la|lao|le|ivva\w*|pett\w*|kodu\w*|dar|darle|dale|comprar?|cocinar?|pedir|donner|donne|acheter|achète|cuisiner|geben|gib|kaufen|kauf|kochen|dare|dai|comprare|cucinare|dê|cozinhar)(?!\p{L})|दे|खिला|पिला|बना|मँगवा|मंगा|ला|ఇవ్వ|ఇవ్|పెట్ట|కొన|வாங்|கொடு|ತರ|ಕೊಡ/u);
/** To hand something to somebody, by any verb: "get Kiran a cake", "send him a hamper", "share it with her". A list of verbs is never whole, so a dish is enough by itself (`dish`), and where neither is known nobody says that nothing told bears on it. */
export const hands = either(/(?<!\p{L})(?:(?:giv|serv|bak|mak|prepar|shar|surpris|bring|cook|feed|order|buy|send|offer|fetch|pack|treat|roast|fry|gift|grill|deliver|mail|courier|get|grab)(?:e|t?ing|b?ing)?|pick(?:ing)? (?:\p{L}+ )?up|tak(?:e|ing) \p{L}+ (?:an?|some)|(?:compr|regal|prepar|cocin|horne|cozinh|achet|offr|apport|cuisin|envoy|envi|kauf|schenk|servier|cucin|mitbring)\p{L}*|koche?n?|backen?|geben?|gib|mandar\p{L}*|llevar\p{L}*|levar\p{L}*)(?!\p{L})/iu);
/** What is eaten, by its everyday names. Never whole either. */
export const dish = either(/(?<!\p{L})(?:cakes?|cupcakes?|muffins?|brownies?|cookies?|biscuits?|pastr(?:y|ies)|pies?|tarts?|tiramisu|pudding|desserts?|sweets?|mithai|laddoos?|ladoos?|laddus?|barfi|burfi|halwa|chikki|chocolates?|cand(?:y|ies)|ice[- ]?creams?|kulfi|sundaes?|milkshakes?|smoothies?|juice|coffee|chai|tea|beer|wine|snacks?|chips|namkeen|hampers?|tiffin|treats?|satay|pad thai|curry|curries|biryani|pizzas?|pasta|noodles|momos?|burgers?|sandwich(?:es)?|soups?|salads?|omelettes?|sauce|chutney|pickle|butter|granola|cereal|dosas?|idlis?|samosas?|pakoras?|kebabs?|sushi|kuchen|torte|tartas?|pastel(?:es)?|bolos?|gateaux?|tort[ae]|dolc[ei]|galletas?|biscotti|kekse?|schokolade|glace|helado|gelato|sorvete)(?!\p{L})/iu);
/** Is something asked? In other letters than ours nobody can tell without the mark, and then it may be. */
export const askish = (text: string): boolean => /[?？؟]\s*$/.test(text.trim()) || /^(?:what|which|who|when|where|why|how|is|are|am|do|does|did|can|could|may|should|shall|will|would|kya|kaun|kab|puedo|puede|posso|pode|puis|peut|darf|kann|soll\p{L}*)(?!\p{L})/u.test(bare(text.trim())) || /[\p{L}--\p{Script=Latin}]/v.test(text);
