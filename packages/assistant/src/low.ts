// Is somebody having a bad day? Read on the device, from their own words, for two things only: nothing is offered then, and words like these are never quoted back.
// docs/design/first-week.md: "none on a bad day", and "never words said in anger, grief or pain". It fires too often on purpose: what it costs is an offer that comes a day later.
import { dangerAlone } from './no-connection.ts';
import { grief, tender } from './tender.ts';

/** Anger, sadness, fear, shame, pain, and what turns a life over. English and Hinglish. */
const LOW = new RegExp(`(?<!\\p{L})(?:${[
  'angry|anger|furious|mad at|livid|hates?|hated|hatred|resent\\p{L}*|fed up|sick of|idiot\\p{L}*|stupid|bastard|bloody|damn\\p{L}*|screw (?:it|him|her|them|you)|f+u+c+k\\p{L}*|shit\\p{L}*|crap|liar|lied to me|betray\\p{L}*|cheated on|jealous\\p{L}*|never forgive|unforgivable',
  'fought|(?:had|big|bad|ugly|another|a) (?:fight|row|argument)|argued|quarrel\\p{L}*|shout\\p{L}*|yell\\p{L}*|scream\\p{L}*|slapped|humiliat\\p{L}*|insult\\p{L}*',
  'sad|sadness|sadly|unhappy|miserable|heart ?br\\p{L}*|broken ?hearted|devastat\\p{L}*|upset|hurts?|hurting|pain(?:s|ful|fully)?|ache\\p{L}*|aching|agony|suffer\\p{L}*|cry|cries|cried|crying|wept|weep\\p{L}*|sobb\\p{L}*|tears|sorrow|(?<!never )regret(?:s|ted)?|asham\\p{L}*|guilt\\p{L}*|lonely|loneliness|miss(?:ing)? (?:him|her|them|my|you)|missed (?:him|her|them)',
  'awful|terrible|horrible|dreadful|worst|rotten|rough (?:day|week|night)|(?:bad|hard|tough) (?:day|week|night|time)|overwhelm\\p{L}*|exhausted|drained|burnt out|burned out|can(?:no|[\'’])t (?:cope|sleep|stop|take)|panic\\p{L}*|anxi\\p{L}*|scared|afraid|terrified|frighten\\p{L}*|worried|worry|stress\\p{L}*',
  'divorce\\p{L}*|separated|break ?up|broke up|(?:left|dumped|leaving) me|laid off|lost (?:my|his|her|our|the) (?:job|baby|father|mother|dad|mum|mom|wife|husband|son|daughter|brother|sister|dog|cat)|got fired|was fired|fired me|miscarr\\p{L}*|stillb\\p{L}*|cancer|tumou?r|icu|dying|dead|dies|accident',
  'gussa|gusse|nafrat|ladai|ladayi|jhagd\\p{L}*|jhagr\\p{L}*|dukh\\p{L}*|udaa?s|dil (?:toot|tut)\\p{L}*|(?:ro|rona|roya|royi|roti|rota) (?:raha|rahi|aa|a|diya|di|hai|hoon)|bura laga|takleef|taklif|pareshan|tang aa\\p{L}*|akel[aei]|darr? lag\\p{L}*|bekaa?r din|talaa?q',
].join('|')})(?!\\p{L})`, 'iu');
/** The same in the other languages Vidura answers in, a few words of each. */
const LOW_TOO = /(?<!\p{L})(?:tristes?|tristeza|enojad[oa]|enfadad[oa]|furios[oa]s?|rabia|odio|llor\p{L}+|pele[ée]|discut\p{L}+|divorcio|soledad|miedo|raiva|ódio|chor(?:ei|ando|ar)|brig(?:a|uei|amos)|divórcio|saudades?|medo|colère|fâchée?s?|déteste|pleur\p{L}+|disput\p{L}+|peur|deuil|traurig\p{L}*|wütend\p{L}*|hasse|geweint|weine|streit|gestritten|scheidung|angst|arrabbiat[oa]|litigat[oa]|piang\p{L}+|pianto|paura|divorzio|sedih|marah|menangis)(?!\p{L})/iu;
/** The same in the scripts of India, by the words that leave no doubt. */
const LOW_INDIC = /गुस्स|नफ़?रत|झगड़|लड़ाई|दुख|दुःख|उदास|रो रह|रोना|रोई|रोया|दर्द|तकलीफ|तकलीफ़|गुज़?र गय|मृत्यु|मौत|देहांत|निधन|अकेल|डर लग|కోపం|బాధ|ఏడ్|చనిపో|மரண|இறந்த|கோப|அழுத|வருத்த|வலி/u;
export const low = (text: string): boolean => LOW.test(text) || LOW_TOO.test(text) || LOW_INDIC.test(text) || grief(text) || dangerAlone(text);
/** Words that may be shown to their owner again beside a choice. Everything about health is left out too, and a script these rules do not read: in doubt nothing is quoted. */
export const quotable = (text: string): boolean => !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(text) && !low(text) && !tender(text);
