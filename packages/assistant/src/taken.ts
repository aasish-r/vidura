// "Took Telma 40 tablets": forty tablets, or a tablet that is called Telma 40? When somebody says that they were taken and the figure can be a count, the page with the numbers comes. One page too many costs a tap.
// A wish or a plan ("every day", "remind me") keeps the figure in the name (medicine.ts). Decided by the lead. No clinician and no native speaker has read these words.
import { plain } from './meals.ts';

const TABLETS = '(?:tablets?|tabs|pills?|capsules?|goli\\w*|gooli\\w*|golee\\w*|tabletlu|tabletulu|tabletalu|tabletllu|matra\\w*|maatra\\w*|billa\\w*|mathira\\w*|maathira\\w*|pastillas?|comprimidos?|capsulas?|comprimes?|pilules?|cachets?|gelules?|tabletten?|pillen?|kapseln?|compress[ae]|pillol[ae]|pasticc?hi?[ae]|tabletas?)', MANY = /^(?:tablets|tabs|pills|capsules|goliy\w+|golee?yan\w*|tabletlu|tabletulu|tabletalu|tabletllu|matralu|maatralu|billalu|pastillas|comprimidos|capsulas|comprimes|pilules|cachets|gelules|tabletten|pillen|kapseln|compresse|pillole|pastiglie|tabletas)$/;
const TOOK = new RegExp(`(?<!\\p{L})(?:${['took|taken|had|ate|eaten|swallowed|popped|downed', '(?:kha|khaa|nigal|gatak|le|kha k?e) (?:li|lee|liya|liye|liy[ae] hai|chuk[aei]|gay[aei]|dal[aei]|daal[aei])|khal[ie]|khaliya|khai|khayi|khaa?yi hai', 've+su?ku\\w*|ves(?:uk|k)unn\\w*|vesesuk\\w*|te*i*suk?unn\\w*|tisesuk\\w*|minges\\w*|mingin\\w*|ming(?:a|aa)nu', 'he tomado|me (?:he )?tom\\w+|tome|trague|tomado|tomei|engoli\\w*|tomou', 'pris(?:e|es)?|avale\\w*', 'genommen|geschluckt|nahm', 'pres[oaie]|ingoiat\\w+|ho mandato giu', 'sa+ppitt\\w*|sa+ppitu\\w*|po+tt\\w*|kazhich\\w*|kalicc\\w*'].join('|')})(?!\\p{L})`, 'u');
/** A plan, somebody's rule, a course over days, or something else that is done with them. */
const PLAN = /(?<!\p{L})(?:every|daily|each|remind\w*|should|will|would|have to|need to|roz|rozana|har|yaad|prati|rojoo?|cada|todos|todas|chaque|tous|toutes|jeden|jede|taglich|ogni|not|never|didn'?t|haven'?t|nahi+n?|ledu|no|nao|pas|nicht|kein\w*|non|bought|buy|ordered|order|left|remaining|in all|total|week|weeks|month|months|days|din|kinds|refill\w*|strip of|box of|pack of)(?!\p{L})/u, FEW = /^(?:a|an|one|my|the|this|that|his|her|1|2|3|4|two|three|half|ek|do|teen|ok|oka|okati|rendu|mera|meri|apni|na|naa|un|una|uno|mi|dos|um|uma|minha|meu|dois|duas|une|ma|mon|deux|le|la|il|lo|ein|eine|einen|meine|zwei|due|mia)$/;

/** Does somebody say that something was taken? */
export const tookSaid = (text: string): boolean => TOOK.test(plain(text));
export function tookMany(text: string): boolean {
  const s = plain(text), found = [...s.matchAll(/\d+(?:[.:/]\d+)*(?:mg|mcg|ml|iu)?|[\p{L}']+/gu)], w = found.map((m) => m[0]), tablet = new RegExp(`^${TABLETS}$`), at = TOOK.exec(s); if (!at || PLAN.test(s)) return false;
  return w.some((x, i) => {
    if (!/^\d{2,3}$/.test(x) || +x < 10 || +x > 200) return false; const j = [i + 1, i + 2].find((k) => tablet.test(w[k] ?? '') && !/[,;.!?]/.test(s.slice(found[i].index + x.length, found[k].index)) && !/^(?:hai|tha|thi|is|was|and|aur|es|est|ist|y|e|et|und)$/.test(k > i + 1 ? w[i + 1] : '')), before = tablet.test(w[i - 1] ?? '') && !/[,;.!?]/.test(s.slice(found[i - 1].index, found[i].index)) && (!w[i + 1] || TOOK.test(s.slice(found[i + 1].index).split(/\s+/).slice(0, 2).join(' '))); if (j === undefined && !before) return false;
    if (/^(?:mg|mcg|ml|iu|g|units?|am|pm|baje|o'?clock|uhr|heures?|gantala\w*)$/.test(w[i + 1] ?? '') || /^(?:at|um|alle|las|a|as|b|d|k|q|bi|di|vitamin)$/.test(w[i - 1] ?? '') || new RegExp(`(?:^|[^\\p{L}])\\p{L}{1,3}${x}(?!\\d)`, 'u').test(s)) return false;
    // "My Telma 40 tablet", "2 Telma 40 tablets": how many was said, or it is one.
    const own = w.slice(Math.max(0, i - 3), i), few = own.findLast((y) => FEW.test(y)); if (few && /^(?:[1-4]|two|three|do|teen|rendu|dos|dois|duas|deux|zwei|due)$/.test(few) && own.indexOf(few) < own.length) return own.at(-1) === few; if (few && own.at(-1) !== few && !MANY.test(w[j ?? i - 1] ?? '')) return false; return true;
  });
}
