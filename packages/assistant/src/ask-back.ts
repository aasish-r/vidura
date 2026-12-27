// Which short question is asked back when nothing was named, and whether a sentence could be such a question at all. It comes with every opening; the words that name nothing do not (nameless.ts).
import { latin } from '@vidura/core';

export const split = (s: string) => latin(s).normalize('NFC').replace(/[’‘]/g, "'").match(/[\p{L}\p{M}\p{N}½¼¾⅓⅔][\p{L}\p{M}\p{N}'½¼¾⅓⅔]*(?:[/.,-]\d+)*/gu) ?? [];
/** Does it speak of an amount? Then the question is "Of what?", and otherwise "What is it about?" */
export const counts = (said: string): boolean => split(said).some((x) => /\d|[½¼¾⅓⅔]/.test(x) && !/^[PN]\d/.test(x)) || /(?<!\p{L})(one|two|three|four|five|half|halves|double|twice|both|more|another|these|those|them|some|many|ek|do(?= (?:le|de|kha|aur|hi|ek|saath|sath|khila)\b)|teen|tin|chaar|aadh[aei]|dono|aur|inko|dos|tres|media|medio|mitad|dois|duas|três|meia|metade|deux|trois|demi|moitié|zwei|drei|halbe?n?|hälfte|due|tre|mezz[oa]|metà|prender\w+|twee|drie|halve|dua|tiga|setengah|mbili|tatu|nusu|dalawa\w*|tatlo\w*|kalahati\w*|iki|üç|yarı\p{L}*)(?!\p{L})/iu.test(latin(said));

/** Two of them, and neither has a name: "the first one or the other one", "eta nebo na ota". */
const PAIR = /(?<!\p{L})(?:first|second|other|former|latter|which|both|dono|pehl[aei]|doosr[aei]|dusr[aei])(?!\p{L})|(?<!\p{L})(?:this|yeh|ye|eta|ithu|idhu|idi|idu|eh)(?!\p{L}).+(?<!\p{L})(?:that|woh|wo|ota|athu|adhu|adi|adu|oh)(?!\p{L})|এটা.*ওটা|இது.*அது|ఇది.*అది|ಇದು.*ಅದು|ഇത.*അത/iu;
const YES = /(?<!\p{L})(?:say yes|yes|haan|haa|decir que sí|dizer sim|dire oui|ja sagen|dire di sì)(?!\p{L})/iu;
/** Which short question is asked back when nothing was named. */
/** They ask about doing it. "Bring it up or keep quiet", and whatever no word here is known of, is asked what it is about: that fits every one of them. */
const DOING = /(?<!\p{L})(?:do|go for|kar(?:un|oon|u|na|na|ein|en|lu|loon)?|hacer\p{L}*|hago|fazer|fa[cç]o|faire|fais|mach\p{L}*|tun|fare|faccio|pann\p{L}*|cheyy\p{L}*|maad\p{L}*|korbo)(?!\p{L})|செய்|చేయ|ಮಾಡ|করব|कर/iu, SPEAKS_UP = /(?<!\p{L})(?:bring|say|tell|mention|speak|talk|quiet|silent)(?!\p{L})/iu;
export const askBack = (said: string): 'whichTwo' | 'yesToWhat' | 'ofWhat' | 'doWhat' | 'whatAbout' => (PAIR.test(said) ? 'whichTwo' : YES.test(said) && !/(?<!\p{L})(?:no|nahi|na)(?!\p{L})/iu.test(said) ? 'yesToWhat' : counts(said) ? 'ofWhat' : DOING.test(said) && !SPEAKS_UP.test(said) ? 'doWhat' : 'whatAbout');
