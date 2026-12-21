// One full invented month for Meera, 18 November to 17 December 2026, as her bank and her card would print it. Every figure comes from @vidura/core/demo,
// so the papers and the records cannot disagree. `whole`: one line for each entry in the demo. Without it, the demo's "Food, earlier" and its like are
// broken into the smaller payments they stand for, as a real paper would show them.
import type { Day, Happening } from '@vidura/core';
import { meera } from '@vidura/core/demo';
import type { Account, Card, Tx } from './banks.ts';

const FROM = '2026-11-18', TO = '2026-12-17';
const PRINTED: Record<string, string> = { Swiggy: 'UPI-SWIGGY-swiggy@okbank', Uber: 'UPI-UBER INDIA-uber@okbank', Zara: 'POS ZARA BENGALURU', BigBasket: 'UPI-BIGBASKET-bigbasket@okbank', Airtel: 'UPI-AIRTEL-airtel@okbank', 'Blue Tokai': 'POS BLUE TOKAI COFFEE ROASTERS', 'Lunch with the team': 'POS THIRD WAVE COFFEE', Groceries: 'POS DMART KORAMANGALA', 'Hold on the Goa stay': 'UPI-PALOLEM BEACH HUTS-huts@okbank', 'Metro card': 'UPI-NAMMA METRO CARD-metro@okbank', 'Mutual fund, monthly': 'ACH D- INDIAN CLEARING CORP MUTUAL FUND-9000000201', 'Goa deposit': 'IMPS-600000000199-GOA FUND-SMPL-XXXXXXXX7777-DEPOSIT' };
/** What the lumps are made of: a shop, a day, and how many parts in a hundred. The last one takes what is left. */
const PARTS: Record<string, [string, Day, number][]> = {
  'Food, earlier': [['UPI-ZEPTO-zepto@okbank', '2026-12-02', 14], ['UPI-SWIGGY-swiggy@okbank', '2026-12-04', 9], ['POS DMART KORAMANGALA', '2026-12-05', 36], ['UPI-ZOMATO-zomato@okbank', '2026-12-10', 11], ['UPI-BIGBASKET-bigbasket@okbank', '2026-12-12', 0]],
  'Travel, earlier': [['UPI-IRCTC-irctc@okbank', '2026-12-03', 60], ['UPI-RAPIDO-rapido@okbank', '2026-12-09', 8], ['UPI-UBER INDIA-uber@okbank', '2026-12-11', 0]],
  'Bills, earlier': [['UPI-BESCOM-bescom@okbank', '2026-12-05', 16], ['UPI-ACT FIBERNET-act@okbank', '2026-12-05', 9], ['ACH D- TATA POWER-9000000455', '2026-12-07', 0]],
  'Shopping, earlier': [['POS MYNTRA DESIGNS', '2026-12-06', 55], ['POS DECATHLON', '2026-12-06', 0]],
};
const parts = (h: Happening, n: number, whole: boolean): Omit<Tx, 'ref'>[] => {
  const p = PARTS[h.text ?? '']; if (whole || !p) return [{ day: h.when.day, n, words: PRINTED[h.text ?? ''] ?? `UPI-${(h.text ?? 'PAYMENT').toUpperCase()}-pay@okbank` }];
  let left = n; return p.map(([words, day, share], i) => { const x = i === p.length - 1 ? left : Math.round((n * share) / 10_000) * 100; left -= x; return { day, n: x, words }; });
};

export function month(whole = false): { account: Account; card: Card } {
  const s = meera(), sums = { account: 0, card: 0 }, txs: { account: Tx[]; card: Tx[] } = { account: [], card: [] }; let ref = 600_000_000_200;
  for (const h of s.haps()) for (const on of ['account', 'card'] as const) {
    const n = h.state === 'done' ? h.effects.filter((e) => e.thing === on && e.kind === 'moves').reduce((t, e) => t + e.n!, 0) : 0; if (!n) continue;
    if (h.when.day < FROM) sums[on] += n; else if (h.when.day <= TO) txs[on].push(...parts(h, n, whole).map((t) => ({ ...t, ref: String(ref++) })));
  }
  const byDay = (a: Tx, b: Tx) => a.day.localeCompare(b.day);
  return {
    account: { opening: sums.account, ends: '1234', holder: 'MEERA SAMPLE', from: FROM, to: TO, txs: txs.account.sort(byDay) },
    card: { previous: -sums.card || 0, ends: '4321', holder: 'MEERA SAMPLE', from: FROM, to: TO, by: '2027-01-05', txs: txs.card.sort(byDay) },
  };
}
/** Her sealed facts, invented. The birth date is the one on the Sealed screen's shape, the rest belong to nobody. */
export const SECRETS = { born: ['1991-03-07'], name: ['Meera Sample'], pan: ['ZZZZZ1234F'], card: ['4321'], customer: ['99008802'], mobile: ['9000043210'], account: ['00000000001234'] };
