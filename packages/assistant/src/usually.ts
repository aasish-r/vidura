// What usually happens to people, said beside an everyday choice. Never about health, money trouble or a hard day, never about the person who asks, and never as what will happen.
// Each line names the paper it rests on. What has no good source is not here. Left out, for one: that gifts somebody asked for please more, because nobody has repeated it and later papers of its first author were withdrawn over their data.
// Fetched only when it is switched on (`tellsUsual` in the engine's host.ts), and only in English until C2 has worded the other languages.
import { stakes, weighty } from './costs.ts';
import { inPeril } from './danger.ts';
import { saysMedicine } from './medicine.ts';

export interface Usual { id: string; fits: RegExp; not?: RegExp; line: string; source: { who: string; year: number; title: string; where: string; found: string; read: string } }
export const USUAL: Usual[] = [
  {
    id: 'longer', fits: /\b(?:finish|done|complete|get through|wrap up)\b.*\b(?:by|before|in (?:a|an|one|two|three|\d+) (?:hours?|days?|weeks?|evenings?)|today|tonight|tomorrow|this week(?:end)?)\b/i, not: /\bfinish(?:ed)? (?:with|off|the (?:bottle|plate|food|packet))\b/i,
    line: 'For most people such a thing takes longer than they expect.',
    source: { who: 'Buehler, Griffin and Ross', year: 1994, title: 'Exploring the "planning fallacy"', where: 'Journal of Personality and Social Psychology 67, 366 to 381', found: 'Everyday tasks such as "fix my bicycle" were expected to take 5.0 days and took 9.2; 42.5 percent were done in the time their owner had named. Students in Canada.', read: 'the paper itself, pages 369 to 371' },
  },
  {
    id: 'no', fits: /\b(?:say(?:ing)? no to|declin(?:e|ing)|turn(?:ing)? down|cancel(?:ling)? on|skip(?:ping)?|get out of)\b.*\b(?:invit\w+|party|dinner|wedding|birthday|get-?together|reception|drinks|housewarming|asked me)\b/i,
    line: 'People who are told no mostly mind it less than the one who says it expects.',
    source: { who: 'Givi and Kirk', year: 2023, title: 'Saying no: the negative ramifications from invitation declines are less severe than we think', where: 'Journal of Personality and Social Psychology', found: 'Five experiments with more than 2,000 people: who declines expects more anger and disappointment than who invited them feels. The authors warn against declining again and again.', read: 'a summary of the press release of the American Psychological Association' },
  },
  {
    id: 'write', fits: /\b(?:write to|call|text|message|ring|get in touch with|reach out to|look up)\b.*\b(?:old (?:friend|colleague|classmate|neighbour|teacher)s?|after (?:all these|so many|\d+|many|a few) (?:years|months)|(?:haven['’]?t|have not) (?:seen|spoken|talked|met))\b/i, not: /\bex\b|\b(?:fight|fought|fell out|quarrel\w*|blocked|court|police)\b/i,
    line: 'A word out of the blue mostly pleases people more than the one who sends it expects.',
    source: { who: 'Liu, Rim, Min and Min', year: 2023, title: 'The surprise of reaching out: appreciated more than we think', where: 'Journal of Personality and Social Psychology 124', found: 'More than 5,900 people in experiments that were announced beforehand. The less it was expected, the more it pleased. People who had fallen out were not looked at.', read: 'a summary of the abstract' },
  },
  {
    id: 'ask', fits: /\bask(?:ing)?\b.*\b(?:for (?:a )?(?:help|hand|favou?r|lift)|to help|to (?:carry|move|water|lend|drive|pick))\b/i, not: /\b(?:money|loan|lakhs?|cash|rupees|₹)\b|\d{3,}/i,
    line: 'People say yes to such a request more often than the one who asks expects.',
    source: { who: 'Flynn and Lake', year: 2008, title: 'If you need help, just ask: underestimating compliance with direct requests for help', where: 'Journal of Personality and Social Psychology 95, 128 to 143', found: 'Those who asked thought it up to half as likely as it was. Found again by Zhao and Epley, Psychological Science, 2022, who saw that helpers also minded it less than was thought.', read: 'a summary of both abstracts' },
  },
  {
    id: 'runs-on', fits: /\b(?:subscri\w+|free trial|membership|renew)\b/i, not: /\b(?:gym|fitness|health|yoga|insurance|passport|licen[cs]e|lease|rent|visa|diet|weight)\b/i,
    line: 'Many subscriptions run on only because nobody thinks of ending them.',
    source: { who: 'Einav, Klopack and Mahoney', year: 2025, title: 'Selling subscriptions', where: 'American Economic Review 115, 1650 to 1671', found: 'In months in which a bank card was replaced and somebody had to renew by hand, far more people ended a subscription. That it is hard or forgotten to end them about doubles what the sellers take in.', read: 'the abstract on the page of the journal' },
  },
];
/** Beside none of these is anything said about people in general, whatever kind the choice was sorted as: the body, food and weight, drinking, illness, grief, a quarrel, money that is owed or lent, the law, being at the end. */
const NEVER = /\b(?:chemo\w*|antibiotics?|tablets?|pills?|doctors?|hospital|surgery|operation|therap\w+|physio\w*|diet\w*|weight|calor\w+|eat\w*|fasting|drink\w*|drunk|alcohol|beer|wine|smok\w+|pregnan\w+|sick|ill|illness|pain|fever|depress\w+|anxi\w+|cry\w*|cannot go on|can['’]?t go on|died|dying|death|funeral|buried|cremat\w+|mourn\w*|(?:so|feel\w*|very) (?:low|down|sad|bad|tired|alone|empty)|sad|lonely|exhausted|overwhelm\w+|too much|hopeless|panic\w*|scared|afraid|ex|divorce\w*|fight|fought|loans?|debts?|owe\w*|lend|lent|borrow\w*|emi|rent|court|police|lawyer|visa|exam\w*)\b/i;
/** The one line that fits what was asked, or none. Two that fit are a doubt, and then nothing is said. */
export function usually(said: string): Usual | undefined { if (NEVER.test(said) || saysMedicine(said) || weighty(said) || stakes(said) || inPeril(said)) return undefined; const all = USUAL.filter((u) => u.fits.test(said) && !u.not?.test(said)); return all.length === 1 ? all[0] : undefined; }
