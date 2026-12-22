// "Before breakfast", "nashte ke baad", "రాత్రి భోజనం తర్వాత": a meal with the word that stands before or after it says which half of the day is meant.
// A meal by itself does not: "and dinner at 9" is no hour of a tablet. And a word that means a meal at one hour here and at another there says only that there is a meal.
// The words of the scripts of India stand as they come out in Latin letters (`norm`), so that both ways of writing are read. What decides an hour is in two sources at least, and what is not is asked (docs/decisions/136). No native speaker has read them.
import { later } from './later.ts';
import type { DayPart } from './daywords.ts';
import { norm } from './medicine.ts';

/** Small letters, no accents. */
export const plain = (s: string): string => norm(s).normalize('NFD').replace(/\p{M}/gu, '').replace(/ı/g, 'i');
const NEAR = '(?:just |right |juste |kurz )?(?:before|after|with|during|at|antes d(?:a|o|el?)|despues del?|depois d(?:a|e|o)|con|com|avant|apres|pendant|avec|au|apos|vor|nach|zum|beim|mit|prima d(?:i|el)|dopo) (?:my |the |having |eating |el |la |o |a |le |mon |il |dem |das |meinem )*';
const FOOD = '(?:kha+n[ae]|bhojan\\p{L}*|khabar\\p{L}*|jevan\\p{L}*|uta\\p{L}*|utakke|unav\\p{L}*|chappattu\\p{L}*|sappattu\\p{L}*)';
/** The Hindi of it, and the seven others. "Jevananantar" is one word. */
const THEN = '(?: kha+n[ae])?(?:(?: (?:se|ke|ki|ko))? ?(?:pahl[ea]|pahal[ea]|pahel[ea]n?|peh?l[ea]|bad|baad|sa+th|mein|me|time|samay|mundu|tarvata|tarwata|taruvata|tharuvatha|tharvatha|mun|munpu|munnal|pin|pinpu|piraku|piragu|pirahu|age|aage|par|pare|por|adhi|aadhi|purvi|agodar|nantar\\p{L}*|pachhi|pachi|modalu|modlu|munche|mele|mump|munp|sheshan|shesham))';
/** What is eaten in the morning here and at five in the afternoon there: tiffin, tindi, nasto. By itself it decides nothing. With a word for the morning before it, it is breakfast. */
const SNACK = '(?:na+st[ae]\\p{L}*|alpahar\\p{L}*|upahar\\p{L}*|ti(?:ph|ff|f)in\\p{L}*|tipan\\p{L}*|tindi\\p{L}*|chirrunti\\p{L}*)', NASHTA = '(?:na+sha?t[aey]\\p{L}*|nastar)';
const LANDS = {
  breakfast: ['breakfast|desayuno|cafe da manha|pequeno[ -]almoco|petit[ -]dejeuner|fruhstuck|colazione', `(?:(?:subah|sakaler|sakalcha|savarn[aio]|savarana|belagina|udayan|kalai) (?:ke |ka )?)(?:${SNACK}|${NASHTA})|${NASHTA}|nyahari\\p{L}*|kaleva|pratarash\\p{L}*|shiraman\\p{L}*|prabhata ?bhaksh\\p{L}*|pratal\\p{L}*|kalai ?unav\\p{L}*`],
  lunch: ['lunch|almuerzo|almoco|dejeuner|mittagessen|pranzo', `lanch\\p{L}*|(?:dopahar|dupurer|duparach\\p{L}*|duparch\\p{L}*|baporan\\p{L}*|madhyahn\\p{L}*|matiy\\p{L}*|mathiya\\p{L}*) (?:ke |ka )?${FOOD}|uchchabhaksh\\p{L}*`],
  dinner: ['dinner|supper|cena|jantar|diner|souper|abendessen|abendbrot', `(?:ra+t|rater|ratri\\p{L}*|ratan\\p{L}*|ratn\\p{L}*|iravu) (?:ke |ka )?${FOOD}|ratribh(?:ojan|aksh)\\p{L}*|byalu|attal\\p{L}*`],
  any: ['food|meals?|eating|comer|comida|comidas|refeicao|refeicoes|manger|repas|essen|mangiare|pasto|pasti', `${FOOD}|${SNACK}|khaoyar\\p{L}*|chappitt|sappitta|bhakshan\\p{L}*|ahar\\p{L}*`],
} as const;
const RULES = later(() => (Object.keys(LANDS) as (keyof typeof LANDS)[]).map((k) => [k, new RegExp(`(?<!\\p{L})(?:${NEAR}(?:${LANDS[k][0]}|${LANDS[k][1]})${THEN}?|(?:${LANDS[k][0]}|${LANDS[k][1]})${THEN})(?!\\p{L})`, 'gu')] as const));
const EMPTY = /(?<!\p{L})(?:(?:on )?(?:an )?empty stomach|khali pet|en ayunas|em jejum|a jeun|(?:auf )?nuchtern(?:en magen)?|a digiuno|a stomaco vuoto)(?!\p{L})/gu, IN_THE = /(?<!\p{L})no (?=(?:almoco|jantar|cafe da manha)(?!\p{L}))/gu;   // "no almoço" is "at lunch" in Portuguese, and no no
/** "Shaam ka nashta" is no breakfast. */
const LATER = later(() => new RegExp(`(?<!\\p{L})(shaam|sham|sanj\\p{L}*|sandhya\\p{L}*|sayantra\\p{L}*|malai) (?:ke |ka )?(?:${SNACK}|${NASHTA})${THEN}?(?!\\p{L})`, 'gu'));
/** Meals as one word each: `mealbreakfast`, `meallunch`, `mealdinner`, or `mealany`, which says nothing about the hour. For words from `plain`. */
export const mealed = (s: string): string => RULES().reduce((t, [k, re]) => t.replace(re, `meal${k}`), s.replace(IN_THE, 'com o ').replace(EMPTY, 'mealany').replace(LATER(), '$1 mealany'));
const HOURS = { mealbreakfast: ['morning', 4, 12], meallunch: ['afternoon', 10, 17], mealdinner: ['evening', 17, 24] } as const;
const of = (s: string) => { const all = [...new Set(s.match(/meal(?:breakfast|lunch|dinner)/g) ?? [])] as (keyof typeof HOURS)[]; return all.length === 1 ? HOURS[all[0]] : undefined; };
/** Of the two hours that a number can be, the one that fits the meal. Neither or both: it is asked. "12 after dinner" fits neither. */
export const byMeal = (near: string, hour: number): number | undefined => { const m = of(near), fit = m ? [hour % 12, hour % 12 + 12].filter((x) => x >= m[1] && x < m[2]) : []; return fit.length === 1 ? fit[0] : undefined; };
/** The part of the day a meal is in, to ask "At what time each morning?". It gives no hour by itself. */
export const mealPart = (said: string): DayPart | undefined => of(mealed(plain(said)))?.[0];
