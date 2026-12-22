// Writes the day's exchange rates beside the app, so that the app itself never calls another company. Run it before the front is put together:
//   node packages/money/tools/rates.ts [file]        default: apps/front/public/rates.json
// Frankfurter gathers the tables central banks publish. The whole table is asked for, always the same way, and by a build machine: nobody can tell who travelled where.
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { addDays } from '@vidura/core';
import { isCurrency, type Rates } from '../src/money.ts';

const FROM = 'https://api.frankfurter.dev/v2/rates?base=EUR';
/** The service's answer to our table, or an error. A bad answer must leave yesterday's file where it is. */
export function tableOf(answer: unknown, today: string): Rates {
  const all = (Array.isArray(answer) ? answer : []) as { date?: unknown; base?: unknown; quote?: unknown; rate?: unknown }[];
  const good = all.flatMap((r) => (r.base === 'EUR' && typeof r.quote === 'string' && isCurrency(r.quote) && typeof r.rate === 'number' && /^\d+(\.\d+)?$/.test(String(r.rate)) && r.rate > 0 && typeof r.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(r.date) && r.date <= today ? [{ day: r.date, unit: r.quote, rate: String(r.rate) }] : []));
  const day = good.map((r) => r.day).sort().at(-1) ?? '', fresh = good.filter((r) => r.day >= addDays(day, -7)); if (day < addDays(today, -7)) throw new Error('the newest rates are more than a week old, or there are none');
  const per = Object.fromEntries(fresh.sort((a, b) => a.unit.localeCompare(b.unit)).map((r) => [r.unit, r.rate])); for (const must of ['INR', 'USD', 'GBP', 'JPY']) if (!per[must]) throw new Error(`no rate for ${must}`);
  return { day, base: 'EUR', source: 'frankfurter.dev', per };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const file = process.argv[2] ?? join(import.meta.dirname, '../../../apps/front/public/rates.json'), r = await fetch(FROM, { signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw new Error(`the rates answered ${r.status}`);
  const table = tableOf(await r.json(), new Date().toISOString().slice(0, 10)); writeFileSync(`${file}.new`, `${JSON.stringify(table)}\n`); renameSync(`${file}.new`, file);
  console.log(`${Object.keys(table.per).length} currencies, ${table.day}, ${readFileSync(file).length} bytes`);
}
