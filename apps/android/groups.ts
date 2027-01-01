// The checks on the simulated phone, in groups. Each group begins on an emptied app and needs nothing that another one left behind, so any phone may play it.
// PART=3/8 plays the share of the third of eight phones: dealt out by the minutes that each group took (tools/safe/times.json), so that all phones end at about the same time.
//   node apps/android/groups.ts 3/8 kotlin     is this group on the third phone? For emulator.sh
import { dealt } from '../../tools/safe/deal.ts';

/** In the order in which they are played. `kotlin` and `release` are played by emulator.sh, and all others stand in device.ts. A test holds the two lists together. */
export const GROUPS = ['kotlin', 'first', 'keys', 'ringing', 'gentle alarm', 'group link', 'rings behind', 'rings ended', 'gone', 'two tablets', 'whose tablet', 'not signed in', 'restart', 'papers', 'other device', 'closed phone', 'look at the ring', 'lab', 'hearing', 'tile', 'screen', 'focus', 'focus care', 'no room', 'phone safe', 'new', 'forget', 'release'] as const;
/** Played only when they are asked for by name or with a file, so they stand in no share. */
export const ASKED_FOR = ['update', 'night', 'focus restart', 'newer', 'move'] as const;
export type Group = (typeof GROUPS)[number] | (typeof ASKED_FOR)[number];
export const share = (part: string): Set<string> => new Set(dealt('phone', [...GROUPS], part));

if (import.meta.main) { const [part, name] = process.argv.slice(2); if (!part || !GROUPS.includes(name as never)) { process.stderr.write('node groups.ts <part>/<of> <group>\n'); process.exit(2); } process.exit(share(part).has(name) ? 0 : 1); }
