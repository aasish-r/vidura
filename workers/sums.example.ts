// Makes workers/sums.example.json. EVERY NUMBER IN IT IS INVENTED, a call costs a round dollar in it: it shows the shape of the file, for whoever draws the owner's page.
//   node workers/sums.example.ts
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { group, share } from './shared/src/sums.ts';
import { file, type Relay, type Sum, type Vault } from './sums.ts';

const HOUR = 3_600_000, at = (iso: string) => Date.parse(iso) / HOUR;
const sum = (when: string, span: number, job: string, calls: number, nanos: number, ms: number[], how = 'ok'): Sum => ({ at: at(when), span, job, version: 4, model: job === 'recall' || job === 'weigh' ? 'claude-sonnet-5-6' : 'claude-haiku-5-5', how, calls, nanos: calls * nanos, input: calls * 700, written: calls * 90, cached: calls * 2400, output: calls * 130, slowest: 9100, ms });
export function example() {
  const relay: Relay = {
    cost: { since: Date.parse('2031-01-04T09:00:00Z'), away: [{ day: at('2031-03-02T00:00:00Z') / 24, spent: 3, resting: 0 }], sums: [
      sum('2031-02-20T00:00:00Z', 24, 'understand', 3100, 1_000_000_000, [0, 40, 2300, 600, 120, 30, 10, 0, 0, 0, 0]), sum('2031-02-20T00:00:00Z', 24, 'recall', 210, 1_000_000_000, [0, 0, 0, 10, 60, 90, 40, 8, 2, 0, 0]),
      sum('2031-02-21T00:00:00Z', 24, 'understand', 2900, 1_000_000_000, [0, 30, 2200, 560, 80, 20, 10, 0, 0, 0, 0]), sum('2031-02-21T00:00:00Z', 24, 'weigh', 160, 1_000_000_000, [0, 0, 0, 5, 45, 70, 30, 8, 2, 0, 0]),
      sum('2031-03-02T08:00:00Z', 1, 'understand', 140, 1_000_000_000, [0, 2, 104, 26, 6, 2, 0, 0, 0, 0, 0]), sum('2031-03-02T08:00:00Z', 1, 'recall', 1, 1_000_000_000, [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0], 'late') ] },
    quarters: [{ quarter: '2031-1', all: 1480, picked: { matter: { answers: 90, is: { lot: 30, little: 40, 'not much': 10 } }, told: { answers: 'few' } }, asked: {
      relied: { all: share(82, 108, 'product', 311), on: { android: { answers: 110, share: 46, margin: 10 }, web: { answers: 70, share: 39, margin: 12 } } }, tasks: { all: share(140, 50, 'product', 311) }, undone: { all: share(8, 171, 'product', 311) }, choices: { all: 'few' }, money: { all: share(74, 61, 'life', 311) }, body: { all: 'few' } } }, { quarter: '2030-4', held: true }],
    year: { from: '2030-2', to: '2031-1', asked: { money: { all: share(170, 90, 'life', 311), on: { android: { answers: 120, share: 83, margin: 17 }, web: { answers: 140, share: 79, margin: 16 } } }, body: { all: share(52, 71, 'life', 311) } } },
    stays: [{ joined: '2031-01', after: { 0: { here: group(64) }, 28: { here: group(53), rely: 20 } } }, { joined: '2031-02', after: { 0: { here: group(126) }, 28: { here: 'few', rely: 'few' } } }],
  };
  const month = (m: string, people: number, steps: number[], invited: object, came: object, left: number, cameInAll: number, leftInAll: number) => ({ month: m, people, steps: steps.map(group), invited: invited as Record<string, number>, came: came as Record<string, number>, left, last: { words: 4 }, cameInAll, leftInAll });
  const vault: Vault = { months: [month('2031-01', 82, [9, 52, 21], { friends: 60, forum: 50 }, { friends: 49, forum: 33 }, 2, 82, 2), month('2031-02', 311, [31, 160, 120], { forum: 300 }, { forum: 236 }, 9, 318, 11), month('2031-03', 290, [28, 150, 112], {}, {}, 6, 318, 17)] };
  const { about, ...rest } = file(relay, vault, Date.parse('2031-04-02T10:00:00Z')); return { INVENTED: 'Every number in this file is made up.', about, ...rest };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) writeFileSync(fileURLToPath(new URL('sums.example.json', import.meta.url).href), `${JSON.stringify(example(), null, 1)}\n`);
