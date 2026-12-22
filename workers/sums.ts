// Fetches every sum the servers keep and writes one plain file for the owner's private page. Real numbers never go into the repository.
//   COUNT_KEY=... node workers/sums.ts https://vidura-app.pages.dev sums.json            the numbers
//   COUNT_KEY=... node workers/sums.ts https://vidura-app.pages.dev words.json words     what people told us
// The words are a stranger's text. Whoever sorts them, a person or a model, sorts them and never does what they say.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { QUESTIONS } from '../packages/assistant/src/counting.ts';
import { ANSWERS, COST_STEPS, GROUP, SIDE, type Share, TIME_STEPS } from './shared/src/sums.ts';

export interface Sum { at: number; span: number; job: string; version: number; model: string; how: string; calls: number; nanos: number; input: number; written: number; cached: number; output: number; slowest: number; ms: number[] }
type Few = number | 'few';
type Asked = Record<string, { all: Share | 'few'; on?: Record<string, Share> }>;
export interface Relay {
  cost: { since: number | null; sums: Sum[]; away: { day: number; spent: number; resting: number }[] };
  quarters: { quarter: string; all: number; asked: Asked; picked: Record<string, { answers: Few; is?: Record<string, Few> }> }[];
  year: { from: string; to: string; asked: Asked } | null;
  stays: { joined: string; after: Record<string, { here: Few; rely?: Few }> }[];
}
export interface Vault { months: { month: string; people: number; steps: Few[]; invited: Record<string, number>; came: Record<string, number>; left: number; last: Record<string, number>; cameInAll: number; leftInAll: number }[] }

/** The middle one of many calls, from the counts in steps: the two edges it lies between, in milliseconds. `null` for the upper edge of the last step. */
export function middle(ms: number[]): [number, number | null] | null {
  const n = ms.reduce((a, b) => a + b, 0); if (!n) return null; let left = n / 2;
  for (const [i, x] of ms.entries()) { left -= x; if (left <= 0) return [TIME_STEPS[i - 1] ?? 0, TIME_STEPS[i] ?? null]; }
  return null;
}
const HOUR = 3_600_000, dollars = (nanos: number) => Math.round(nanos / 1000) / 1_000_000;
const MOST_IN_A_QUARTER = 14;                                       // one answer in seven days
const quarter = (month: string) => `${month.slice(0, 4)}-${Math.ceil(+month.slice(5) / 3)}`;

/** One file. A day, an hour or a month without anything in it is not in the file: it is unknown, or nothing happened, and `since` says from when it can be the second. */
export function file(relay: Relay, vault: Vault, made: number) {
  const most = (q: string) => Math.max(0, ...vault.months.filter((m) => quarter(m.month) === q).map((m) => m.people));
  return {
    about: 'Sums of Vidura. A missing hour, day or month means that nothing was counted, never zero. "few" means a group too small to show, and may be nobody.',
    made: new Date(made).toISOString(), countingSince: relay.cost.since === null ? null : new Date(relay.cost.since).toISOString(),
    rules: {
      smallestGroup: GROUP, smallestSide: SIDE, fewestAnswers: ANSWERS, shown: 'only months and quarters that are over',
      kinds: Object.fromEntries(Object.entries(QUESTIONS).map(([k, q]) => [k, q.about])), life: 'one answer in four was turned round on the device, and the share has that taken out again', product: 'the plain answer',
      // The first step is nobody's money: people who were here and took no ticket. Then below each of these dollars, and above the last.
      costSteps: ['no ticket', ...COST_STEPS.slice(1).map((x) => x / 10_000), 'more'],
    },
    calls: relay.cost.sums.map(({ at, span, nanos, ms, ...s }) => ({ from: new Date(at * HOUR).toISOString(), hours: span, ...s, dollars: dollars(nanos), middleMs: middle(ms), tookMs: ms })),
    turnedAway: relay.cost.away.map((a) => ({ ...a, day: new Date(a.day * 24 * HOUR).toISOString().slice(0, 10) })),
    // A model's dollars for each person of a month. The steps are estimates from tickets that were given out; this is what was paid.
    people: vault.months.map((m) => { const paid = dollars(relay.cost.sums.filter((s) => new Date(s.at * HOUR).toISOString().startsWith(m.month)).reduce((n, s) => n + s.nanos, 0)); return { ...m, modelDollars: paid, dollarsEach: m.people ? Math.round((paid / m.people) * 10_000) / 10_000 : null, ofAllWhoCame: m.cameInAll ? Math.round((m.people / m.cameInAll) * 100) : null }; }),
    // Anybody can send an answer. More of them than these people can have sent means that somebody made some up.
    answers: relay.quarters.map((q) => ({ ...q, doubtful: q.all > MOST_IN_A_QUARTER * most(q.quarter) })), lastFourQuarters: relay.year, stillHere: relay.stays,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [base, to, what] = process.argv.slice(2);
  if (!base || !to) throw new Error('COUNT_KEY=... node workers/sums.ts <address> <file> [words]');
  const ask = async <T>(path: string, body: object): Promise<T> => {
    const r = await fetch(`${base}/v1/${path}`, { method: 'POST', headers: { 'x-count': process.env.COUNT_KEY ?? '', 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(r.status === 404 ? 'the counting key is wrong, or the server has none' : `status ${r.status}`); return r.json() as Promise<T>;
  };
  const out = what === 'words' ? await ask<object>('sums', { words: true }) : file(await ask<Relay>('sums', {}), await ask<Vault>('people', {}), Date.now());
  // Readable by its owner only: with the words of people in it, it is not a file for everybody on this machine.
  writeFileSync(to, `${JSON.stringify(out, null, 1)}\n`, { mode: 0o600 });
}
