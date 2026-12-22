// Makes workers/sums.example.json. EVERY NUMBER IN IT IS INVENTED: it shows the shape of the file, for whoever draws the owner's page.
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
      sum('2031-02-20T00:00:00Z', 24, 'understand', 3100, 400_000, [0, 40, 2300, 600, 120, 30, 10, 0, 0, 0, 0]), sum('2031-02-20T00:00:00Z', 24, 'recall', 210, 11_000_000, [0, 0, 0, 10, 60, 90, 40, 8, 2, 0, 0]),
      sum('2031-02-21T00:00:00Z', 24, 'understand', 2900, 400_000, [0, 30, 2200, 560, 80, 20, 10, 0, 0, 0, 0]), sum('2031-02-21T00:00:00Z', 24, 'weigh', 160, 12_000_000, [0, 0, 0, 5, 45, 70, 30, 8, 2, 0, 0]),
      sum('2031-03-02T08:00:00Z', 1, 'understand', 140, 400_000, [0, 2, 104, 26, 6, 2, 0, 0, 0, 0, 0]), sum('2031-03-02T08:00:00Z', 1, 'recall', 1, 42_000_000, [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0], 'late') ] },
    months: [{ month: '2031-01', yes: group(38), all: 61, asked: { notes: 'few', money: 'few' } }, { month: '2031-02', yes: group(152), all: 910, asked: { notes: share(71, 63), money: share(88, 40), body: 'few' } }],
    year: { from: '2030-03', to: '2031-02', asked: { notes: { all: share(80, 71) }, money: { all: share(170, 90), on: { android: { answers: 120, share: 83, margin: 17 }, web: { answers: 140, share: 79, margin: 16 } } }, body: { all: 'few' } } },
    stays: [{ joined: '2031-01', after: { 0: group(64), 28: group(41) } }, { joined: '2031-02', after: { 0: group(126) } }],
  };
  const vault: Vault = { months: [{ month: '2031-01', people: 82, steps: [61, 12, 6, 2, 1, 0, 0].map(group), invited: { friends: 60, forum: 50 }, came: { friends: 49, forum: 33 }, left: 2 }, { month: '2031-02', people: 311, steps: [190, 63, 31, 15, 8, 3, 1].map(group), invited: { forum: 300 }, came: { forum: 236 }, left: 9 }] };
  const { about, ...rest } = file(relay, vault, Date.parse('2031-03-02T10:00:00Z')); return { INVENTED: 'Every number in this file is made up.', about, ...rest };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) writeFileSync(fileURLToPath(new URL('sums.example.json', import.meta.url).href), `${JSON.stringify(example(), null, 1)}\n`);
