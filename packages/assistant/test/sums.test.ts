// Sums said in words, in the languages whose hundreds and thousands have their worth in the one table of numbers.ts. The numbers are spelled out here by another hand, and every one of them has to come back.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { amountsIn, parseAmount } from '../src/amounts.ts';
import { worth } from '../src/numbers.ts';

const l = (s: string) => s.split(' ');
const ES = { low: l('_ uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'), ten: l('_ _ _ treinta cuarenta cincuenta sesenta setenta ochenta noventa'), hun: l('_ ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos') };
const es = (n: number): string => n >= 1000 ? `${n >= 2000 ? `${es(Math.floor(n / 1000)).replace(/uno$/, 'un')} ` : ''}mil${n % 1000 ? ` ${es(n % 1000)}` : ''}` : n === 100 ? 'cien' : n > 100 ? `${ES.hun[Math.floor(n / 100)]}${n % 100 ? ` ${es(n % 100)}` : ''}` : n < 30 ? ES.low[n] : `${ES.ten[Math.floor(n / 10)]}${n % 10 ? ` y ${ES.low[n % 10]}` : ''}`;
const PT = { low: l('_ um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'), ten: l('_ _ vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'), hun: l('_ cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos') };
const pt = (n: number): string => n >= 1000 ? `${n >= 2000 ? `${pt(Math.floor(n / 1000))} ` : ''}mil${n % 1000 ? `${n % 1000 < 100 || n % 100 === 0 ? ' e' : ''} ${pt(n % 1000)}` : ''}` : n === 100 ? 'cem' : n > 100 ? `${PT.hun[Math.floor(n / 100)]}${n % 100 ? ` e ${pt(n % 100)}` : ''}` : n < 20 ? PT.low[n] : `${PT.ten[Math.floor(n / 10)]}${n % 10 ? ` e ${PT.low[n % 10]}` : ''}`;
const FR = l('_ un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize dix-sept dix-huit dix-neuf'), TEN = l('_ _ vingt trente quarante cinquante soixante');
const fr = (n: number): string => n >= 1000 ? `${n >= 2000 ? `${fr(Math.floor(n / 1000))} ` : ''}mille${n % 1000 ? ` ${fr(n % 1000)}` : ''}` : n >= 100 ? `${n >= 200 ? `${FR[Math.floor(n / 100)]} ` : ''}cent${n >= 200 && n % 100 === 0 ? 's' : ''}${n % 100 ? ` ${fr(n % 100)}` : ''}` : n < 20 ? FR[n] : n < 60 || (n < 70 && n >= 60) ? `${TEN[Math.floor(n / 10)]}${n % 10 === 1 ? ' et un' : n % 10 ? `-${FR[n % 10]}` : ''}` : n < 80 ? n === 71 ? 'soixante et onze' : `soixante-${FR[n - 60]}` : n === 80 ? 'quatre-vingts' : `quatre-vingt-${FR[n - 80]}`;
const TE = { low: l('_ ఒకటి రెండు మూడు నాలుగు ఐదు ఆరు ఏడు ఎనిమిది తొమ్మిది పది పదకొండు పన్నెండు పదమూడు పద్నాలుగు పదిహేను పదహారు పదిహేడు పద్దెనిమిది పంతొమ్మిది'), ten: l('_ _ ఇరవై ముప్పై నలభై యాభై అరవై డెబ్బై ఎనభై తొంభై') };
const te = (n: number): string => n >= 1000 ? `${n >= 2000 ? `${te(Math.floor(n / 1000))} ` : ''}${n >= 2000 ? 'వేల' : 'వెయ్యి'}${n % 1000 ? ` ${te(n % 1000)}` : ''}` : n >= 100 ? `${n >= 200 ? `${TE.low[Math.floor(n / 100)]} వందల` : 'నూట'}${n % 100 ? ` ${te(n % 100)}` : ''}` : n < 20 ? TE.low[n] : `${TE.ten[Math.floor(n / 10)]}${n % 10 ? ` ${TE.low[n % 10]}` : ''}`;

test('every sum up to ten thousand, and some above, comes back from its words', () => {
  for (const [lang, say] of [['es', es], ['pt', pt], ['fr', fr], ['te', te]] as const) for (let n = 1; n < 99_999; n += n < 10_000 ? 1 : 97) assert.equal(worth(say(n))?.n, n, `${lang} ${n}: ${say(n)}`);
});
test('Telugu and Tamil as they are typed in Latin letters, and with the word for rupees', () => {
  const said: [string, number][] = [['aaru vandalu', 600], ['aru vandalu', 600], ['rendu vela aidu vandalu', 2500], ['aravai rupayalu', 60], ['అరవై రూపాయలు', 60], ['noota yabhai', 150], ['arubadhu rubaai', 60], ['அறுபது ரூபாய்', 60], ['ainooru', 500], ['ஐநூறு', 500], ['rendu aayiram', 2000], ['noothi ambadhu', 150], ['நூத்தி அம்பது', 150], ['irubathi anju', 25]];
  for (const [w, n] of said) assert.deepEqual(parseAmount(w), { minor: n * 100, currency: 'INR' }, w);
  assert.deepEqual([worth('aidu')?.n, worth('edu')?.n], [5, 7], 'they sound alike, and are two sums apart');
});
test('what nobody says as one number is no sum, and a word of another language spoils it', () => {
  for (const w of ['cinco tres', 'veinte treinta', 'mil mil', 'deux trois', 'cien mil dos mil', 'y cinco', 'cuarenta y', 'dos cinque cento', 'tre cento', 'aaru sau', 'dos vandalu', 'trecientos', '']) assert.equal(worth(w), null, w);
  assert.equal(parseAmount('dos mil trecientos'), null, 'the part that can be read is not taken for the whole');
});
test('in a sentence: hundreds and thousands are sure, a small word alone is not, and Hindi keeps its own', () => {
  const sure = (s: string, c = 'INR') => amountsIn(s, c).filter((x) => x.sure).map((x) => x.minor / 100);
  assert.deepEqual(sure('pagué dos mil trescientos por el alquiler', 'EUR'), [2300]); assert.deepEqual(sure('auto ki aaru vandalu ichanu'), [600]); assert.deepEqual(sure('dix pour cent de remise', 'EUR'), []);
  assert.deepEqual(sure('un café y dos panes', 'EUR'), []); assert.deepEqual(sure('500 mil gaye'), [500]); assert.deepEqual(sure('dhai hazaar diye'), [2500]); assert.deepEqual(sure('paune do sau'), [175]);
});
