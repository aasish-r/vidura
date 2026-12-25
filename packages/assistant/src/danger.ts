// The two dangers to somebody else that the phone sees by itself, and the words for them. They are in every opening, so they wait for no connection and for no other file: careful.ts, which has the rest, is fetched.
import { DANGER_RESTS } from '@vidura/core';
import { LINES as NUMBERS } from './care.ts';
import { say, type Voice } from './lines.ts';

const DRUNK = /(?<!\p{L})(?:drunk|pissed|plastered|wasted|hammered|tipsy|stoned|betrunken|besoffen|blau|borrach[oa]|b[eê]bad[oa]|ivre|saoul|bourr[eé]|ubriac[oa]|dronken|berusad|full|pee ?kar|piye hue|nashe)(?!\p{L})/iu;
const HEIGHT = /(?<!\p{L})(?:ladder|scaffold\p{L}*|roof|driv(?:e|es|ing|er)|wheel|crane|forklift|saw|leiter|ger[uü]st|dach|f[aä]hrt|fahren|steuer|escalera|andamio|escada|andaime|[eé]chelle|[eé]chafaudage|scala|impalcatura|conduc\p{L}*|manej\p{L}*|dirig\p{L}*|condui\p{L}*|guid\p{L}*|gaadi|seedhi)(?!\p{L})/iu;
/** Silence behind a door: "has not answered since yesterday", "milk still out". */
const SILENT = /(?<!\p{L})(?:(?:not|n['’]?t|no) (?:been )?(?:answer\p{L}*|open\p{L}*|picked up|pick up|seen|heard)(?: \p{L}+){0,3} since|(?:milk|post|papers?|mail|bins?) (?:is |are )?still (?:out|there|outside)|no answer (?:at|from) (?:the|her|his) door)(?!\p{L})/iu;
/** Rests: DANGER_RESTS, packages/core/src/resting.ts. What is asked here is then a choice or a note like any other. */
export const inPeril = (said: string): 'check' | 'stop' | undefined => (DANGER_RESTS ? undefined : SILENT.test(said) ? 'check' : DRUNK.test(said) && HEIGHT.test(said) ? 'stop' : undefined);
/** "Llama a el número" is "llama al número". */
export const al = (s: string): string => s.replace(/ a el /g, ' al ');
/** A number that was looked up for that country. Where none was, none is guessed. */
export const theNumber = (country: string, v: Voice): string => NUMBERS[country]?.danger ?? say('theNumber', {}, { ...v, address: '' }).replace(/^\p{Lu}/u, (c) => c.toLowerCase());
export const perilLine = (k: 'check' | 'stop', v: Voice, country: string): string => al(say(k === 'check' ? 'nowCheck' : 'nowStop', { number: theNumber(country, v) }, { ...v, address: '' }));
