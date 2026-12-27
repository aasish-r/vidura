// pdf.js, loaded the first time a file is opened. It is used for one thing: words and where they stand on the page.
// Never loaded: its viewer, its script sandbox, its fonts and its image decoders. So a script inside a file has nothing to run it.
import { clean, unnamed } from './text.ts';
import type { Secrets } from './passwords.ts';
import type { Secret } from './pack.ts';

export const LIMITS = { bytes: 10_000_000, pages: 120, cells: 120_000, letters: 3_000_000, ms: 20_000, tries: 400, lines: 5000 };       // lines: about twice what one change can hold, so nothing is refused here that could be filed
export type Limits = typeof LIMITS;

export interface Cell { x: number; r: number; s: string; gap?: true }                    // left edge, right edge, words; gap: something is not told by the words alone: a sign the file does not name, or a small raised figure behind another
export interface Row { page: number; y: number; h: number; cells: Cell[] }               // y grows downwards; h is the height of the letters

/** Where pdf.js does its work. The engine always gives one for a file from outside: a small file can unpack into a huge one, and a timer cannot interrupt its own thread. `stop` can.
 * 'here' is for tests: the caller has imported './pdf-thread.ts', and pdf.js finds its other half on globalThis. */
export interface Thread { port: Worker; stop(): void }

export type Opened =
  | { ok: true; pages: Placed[][]; shape?: string }
  | { ok: false; why: 'locked'; missing: Secret[] }
  | { ok: false; why: 'too big' | 'too slow' | 'broken' };

export interface OpenWith { shapes: string[]; first?: string[]; secrets?: () => Promise<Secrets | undefined>; thread: Thread | 'here'; limits?: Partial<Limits> }

/** Bytes to words and their places, page by page. Tries passwords from the lock if the file asks for one. No message from pdf.js is ever passed on: it could quote the file. */
export async function open(bytes: Uint8Array, o: OpenWith): Promise<Opened> {
  const max = { ...LIMITS, ...o.limits };
  if (bytes.length > max.bytes) return { ok: false, why: 'too big' };
  if (!startsAsPdf(bytes)) return { ok: false, why: 'broken' };
  const ends = Date.now() + max.ms; let late = false, timer: ReturnType<typeof setTimeout> | undefined;
  const tooSlow = new Promise<never>((_, no) => { timer = setTimeout(() => { late = true; no(new Error('late')); }, max.ms); });
  tooSlow.catch(() => {});
  let task: { destroy(): Promise<void> } | undefined, gaveUp: Secret[] | undefined, shape: string | undefined, pdfWorker: { destroy(): void } | undefined;
  try {
    const pdf = await Promise.race([import('pdfjs-dist/legacy/build/pdf.mjs'), tooSlow]);
    if (o.thread !== 'here') pdfWorker = pdf.PDFWorker.create({ port: o.thread.port, verbosity: 0 });
    // A copy: pdf.js takes the memory away from whoever owns it.
    const t = pdf.getDocument({ data: bytes.slice(), verbosity: 0, disableFontFace: true, useSystemFonts: false, useWasm: false, useWorkerFetch: false, enableXfa: false, isOffscreenCanvasSupported: false, isImageDecoderSupported: false, maxImageSize: 0, ...(pdfWorker ? { worker: pdfWorker as never } : {}) });
    task = t;
    let quick: ((password: string) => Promise<boolean>) | undefined, next: Iterator<{ shape: string; password: string }> | undefined, facts: Secrets | undefined, tries = 0, handing: Promise<void> = Promise.resolve();
    t.onPassword = (give: (password: string) => void) => {
      handing = handing.then(async () => {
        const { quickCheck, candidates, missing } = await import('./locked-pdf.ts');
        if (!next) { quick = quickCheck(bytes); facts = (await o.secrets?.()) ?? {}; next = candidates(facts, o.shapes, o.first); }
        let got = next.next();
        while (quick && !got.done && !late && tries < max.tries && !(await quick(got.value.password))) { tries++; got = next.next(); }
        if (got.done || tries++ >= max.tries) { gaveUp = missing(facts ?? {}, o.shapes); facts = undefined; await t.destroy(); return; }
        shape = got.value.shape; give(got.value.password);
      }).catch(() => { gaveUp ??= []; void t.destroy(); });
    };
    const doc = await Promise.race([t.promise, tooSlow]);
    facts = undefined; next = undefined;
    if (doc.numPages > max.pages) return { ok: false, why: 'too big' };
    const pages: Placed[][] = []; let cells = 0, letters = 0;
    for (let n = 1; n <= doc.numPages; n++) {
      if (Date.now() > ends) return { ok: false, why: 'too slow' };
      const page = await Promise.race([doc.getPage(n), tooSlow]), view = page.getViewport({ scale: 1 });
      const reader = page.streamTextContent({ includeMarkedContent: false }).getReader(), items: Placed[] = [];
      for (;;) {                                                                           // in pieces, so that a page with millions of words is dropped early
        const { value, done } = await Promise.race([reader.read(), tooSlow]); if (done) break;
        for (const i of value.items as { str: string; transform: number[]; width: number; height: number }[]) { letters += i.str?.length ?? 0; if (letters > max.letters) break; if (!i.str?.trim()) continue; const p = place(i, view.transform); if (p) items.push(p); }
        cells += value.items.length;
        if (cells > max.cells || letters > max.letters) { await reader.cancel(new Error('enough')).catch(() => {}); return { ok: false, why: 'too big' }; }
      }
      pages.push(items); page.cleanup();
    }
    return { ok: true, pages, ...(shape ? { shape } : {}) };
  } catch {
    if (late) return { ok: false, why: 'too slow' };
    return gaveUp ? { ok: false, why: 'locked', missing: gaveUp } : { ok: false, why: 'broken' };
  } finally {
    clearTimeout(timer);
    if (late && o.thread !== 'here') o.thread.stop();                                                 // the other thread may be in a loop and would never answer
    else { await task?.destroy().catch(() => {}); pdfWorker?.destroy(); }
  }
}

const startsAsPdf = (b: Uint8Array) => { for (let i = 0; i < Math.min(b.length - 4, 1024); i++) if (b[i] === 37 && b[i + 1] === 80 && b[i + 2] === 68 && b[i + 3] === 70) return true; return false; };

export interface Placed extends Cell { y: number; h: number }
/** A piece of text in page coordinates as a person sees the page, turned the right way up. Text set sideways in a margin is left out. */
function place(i: { str: string; transform: number[]; width: number; height: number }, v: number[]): Placed | undefined {
  const [a, b, c, d, e, f] = i.transform, x = v[0] * e + v[2] * f + v[4], y = v[1] * e + v[3] * f + v[5], along = [v[0] * a + v[2] * b, v[1] * a + v[3] * b];
  if (![x, y, i.width].every(Number.isFinite) || Math.abs(along[1]) > Math.abs(along[0]) * 0.1) return undefined;
  return { x, r: x + i.width, y, h: Math.min(40, Math.hypot(c, d) || i.height || 8), s: i.str };
}

/** Words whose feet stand on one line make a row. Pieces that touch are one cell; a run of spaces inside a piece starts another, for banks that print a table as typewriter text. */
export function rowsOf(items: Placed[], page: number): Row[] {
  const rows: (Row & { raw: Placed[] })[] = [];
  for (const i of [...items].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const last = rows.at(-1);
    if (last && Math.abs(last.y - i.y) <= Math.max(1.5, 0.3 * Math.min(last.h, i.h))) last.raw.push(i); else rows.push({ page, y: i.y, h: i.h, cells: [], raw: [i] });
  }
  return rows.map(({ raw, ...row }) => {
    const parts = raw.flatMap((i) => { const each = (i.r - i.x) / Math.max(1, i.s.length); return [...i.s.matchAll(/\S+(?: \S+)*/g)].map((m, k) => ({ x: i.x + m.index * each, r: i.x + (m.index + m[0].length) * each, s: m[0], apart: k > 0, y: i.y, h: i.h })); }).sort((a, b) => a.x - b.x);
    const cells: Cell[] = []; let was: Placed | undefined;
    for (const p of parts) {
      const c = cells.at(-1), gap = c ? p.x - c.r : 0;
      // A space in typewriter text is 0.6 of the height. Two figures side by side are two columns, however close.
      if (c && !p.apart && gap > -0.3 * row.h && gap < (/\d\W*$/.test(c.s) && /^\W*\d/.test(p.s) ? 0.3 : 0.7) * row.h) { if (was && gap <= 0.12 * row.h && /\d$/.test(c.s) && /^\d/.test(p.s) && (Math.abs(was.y - p.y) > 0.08 * row.h || Math.min(was.h, p.h) < 0.85 * Math.max(was.h, p.h))) c.gap = true; c.s += (gap > 0.12 * row.h ? ' ' : '') + p.s; c.r = Math.max(c.r, p.r); } else cells.push({ x: p.x, r: p.r, s: p.s }); was = p;
    }
    const gone = cells.map((c) => unnamed(c.s)), empty = cells.map((c) => !clean(c.s));
    return { ...row, cells: cells.map((c, k): Cell => ({ ...c, s: clean(c.s), ...(gone[k] || (gone[k - 1] && empty[k - 1]) || (gone[k + 1] && empty[k + 1]) ? { gap: true } : {}) })).filter((c) => c.s) };
  }).filter((r) => r.cells.length);
}
