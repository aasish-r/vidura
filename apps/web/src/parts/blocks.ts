// Where a block of the timetable is drawn. Pure: minutes in, minutes out.
export interface Placed<B> { block: B; at: number; tall: number; lane: number; lanes: number; named: boolean; /** How many lines of its name it holds. */ lines: number }

/** A block shorter than this cannot hold its own name well, so it is drawn a little taller where there is room: 26 px, as the drawing has it. */
export const READABLE = 60;
/** A night has no edge and no space round its words, so its length is written from here on. */
export const NIGHT_LINE = 35;
/** A block this short is a mark and not a word, and stays one. */
const NAMELESS = 20;
/** Under this a line of words does not fit whole. The block is drawn, and its name is heard and stands on the day. Half a line is never drawn. */
const ONE_LINE = 45;
/** 26 px for an hour, a line of 14 px, and 10 px of edge: the same figures as `.timetable` and `.block`. */
const linesIn = (tall: number) => Math.max(1, Math.floor(((tall * 26) / 60 - 10) / 14));

/** Blocks that share time stand side by side. */
export function layOut<B extends { at: number; minutes: number }>(blocks: B[]): Placed<B>[] {
  const sorted = [...blocks].sort((a, b) => a.at - b.at || b.minutes - a.minutes), out: Placed<B>[] = [];
  let clash: Placed<B>[] = [], end = Number.NEGATIVE_INFINITY;
  const close = () => { const lanes = Math.max(0, ...clash.map((c) => c.lane)) + 1; for (const c of clash) c.lanes = lanes; };
  for (const block of sorted) {
    if (block.at >= end) { close(); clash = []; end = Number.NEGATIVE_INFINITY; }
    const taken = new Set(clash.filter((c) => c.block.at + c.block.minutes > block.at).map((c) => c.lane));
    let lane = 0;
    while (taken.has(lane)) lane++;
    const p = { block, at: block.at, tall: block.minutes, lane, lanes: 1, named: block.minutes >= NAMELESS, lines: 1 };
    clash.push(p); out.push(p);
    end = Math.max(end, block.at + block.minutes);
  }
  close();
  for (const p of out) {
    if (p.named && p.tall < READABLE) {
      const after = Math.min(...out.filter((o) => o.at >= p.at + p.block.minutes && o.lane / o.lanes < (p.lane + 1) / p.lanes && p.lane / p.lanes < (o.lane + 1) / o.lanes).map((o) => o.at));
      p.tall = Math.max(p.tall, Math.min(READABLE, after - p.at));
    }
    p.named = p.tall >= ONE_LINE; p.lines = linesIn(p.tall);
  }
  return out;
}

/** Where a block that is being dragged would land: on a quarter of an hour, inside the week that is drawn. */
export function landing(block: { at: number; minutes: number }, by: { days: number; minutes: number }, room: { before: number; after: number; end: number }) {
  const between = (low: number, n: number, high: number) => Math.min(Math.max(low, n), high) + 0;
  return {
    days: between(-room.before, Math.round(by.days), room.after),
    at: between(0, Math.round((block.at + by.minutes) / 15) * 15, Math.max(0, Math.floor((room.end - block.minutes) / 15) * 15)),
  };
}
/** Minutes after the first hour drawn, as a clock. */
export function clockAt(from: string, at: number) {
  const [h, m] = from.split(':').map(Number), all = h * 60 + m + at;
  return `${String(Math.floor(all / 60)).padStart(2, '0')}:${String(all % 60).padStart(2, '0')}`;
}
