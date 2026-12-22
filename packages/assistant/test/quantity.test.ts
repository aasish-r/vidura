// When a number is a quantity, and may be read as one (src/numbers.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Mask } from '../src/mask.ts';
import { SCALE, worth } from '../src/numbers.ts';

const hide = (s: string) => new Mask({ people: [], places: [] }).hide(s);
/** Hundreds and thousands in every language the sums know, whether they stand in SCALE or not. */
const MORE = 'velu vela vanda vandalu noota nuta noru veyyi laksha lakshalu noothi nootri aayiram latcham mil mille cien shambhar eksho savira வேலு వేలు వంద লাখ हजार ಸಾವಿರ'.split(' ');
test('four digits or more are no quantity by the word before or behind them, and money and units stay', () => {
  assert.ok(SCALE.size > 60);
  // "Cents" are money, and money stays as it is.
  for (const w of new Set([...SCALE, ...MORE])) if (!/^cents?$/.test(w)) for (const n of ['482193', '4821', '482,193', '482.193']) for (const s of [`${n} ${w}`, `${w} ${n}`, `${n} ${w[0].toUpperCase()}${w.slice(1)}`, `note ${n} ${w} tomorrow`]) assert.ok(!hide(s).includes(n), `${s} => ${hide(s)}`);
  for (const s of ['482193 €', '₹4821', '4821 rupees', '500 thousand', '12.75 lakh', '3 crore', '48 lakh 20 thousand', '1200 steps', '750 mille']) assert.equal(hide(s), s);
  assert.equal(worth('iruvathu aayiram')?.n, 20_000);
});
test('what was hidden so comes back as it was typed', () => { const m = new Mask({ people: [], places: [] }), s = 'saw 1500 million stars'; assert.equal(m.show(m.hide(s)).text, s); });
