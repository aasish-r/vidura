// How often do a day's questions find the instructions in the cache? Drawn days, not measured ones. No key, no net: calls and tokens only.
// People speak between 7 and 23 in their own zone, in bursts of two on average, a minute apart, and all of them in one zone, which is the hard case: at night nobody asks.
// node evals/assistant/warmth.mjs [--tokens 3764]
import { due } from '../../packages/assistant/src/relay.ts';

const args = process.argv.slice(2), TOKENS = +(args[args.indexOf('--tokens') + 1] ?? 3764) || 3764, MIN = 60_000, DAYS = 60;
let seed = 11; const next = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** The minutes of every question of all people, over all days. */
const asked = (people, a) => { const all = []; for (let d = 0; d < DAYS; d++) for (let i = 0; i < people * a / 2; i++) { let at = d * 1440 + 420 + next() * 960; do { all.push(at * MIN); at += 0.3 + next() * 1.4; } while (next() < 0.5); } return all.sort((x, y) => x - y); };
/** `life`: minutes in the cache. `keeping`: with the relay's own rule, looked at every ten minutes. */
export function day(calls, life, keeping) {
  let warm = -1e15, last = 0, kept = 0, reads = 0, writes = 0, keeps = 0, i = 0; const touch = (t) => { const hit = t - warm < life * MIN; warm = t; return hit; };
  for (let t = 10 * MIN; t <= (DAYS + 1) * 1440 * MIN; t += 10 * MIN) { for (; i < calls.length && calls[i] < t; i++) { if (touch(calls[i])) reads++; else writes++; last = calls[i]; } if (keeping && due(t, last, kept)) { keeps++; kept = t; if (!touch(t)) writes++; } }
  return { found: reads / calls.length, written: Math.round(writes * TOKENS / DAYS), keeps: keeps / DAYS };
}
if (process.argv[1]?.endsWith('warmth.mjs')) for (const people of [1, 5, 20, 100, 1000]) for (const a of [25, 50, 100]) {
  const calls = asked(people, a), say = (r) => `${(100 * r.found).toFixed(0).padStart(3)}% find them, ${String(r.written).padStart(7)} tokens written a day${r.keeps ? `, ${r.keeps.toFixed(1)} keeping calls` : ''}`;
  console.log(`${String(people).padStart(4)} people, ${String(a).padStart(3)} each: five minutes ${say(day(calls, 5, false))} | an hour ${say(day(calls, 60, false))} | an hour, kept ${say(day(calls, 60, true))}`);
}
