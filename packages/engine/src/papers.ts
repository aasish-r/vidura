// A paper that was handed over: read it, ask what it cannot say by itself, and write what it proves as one change. The reading is @vidura/money's.
import { type Day, isThing, type Happening, type Id, type Rec } from '@vidura/core';
import { type Answers, type Filing, type Need, type Paper, propose, readPaper, type ReadWith, type Secrets } from '@vidura/money';
import type { Asks, Done } from './api.ts';
import { spoken } from './format.ts';
import { L } from './lines.ts';
import { currencyOf, packOf } from './place.ts';
import { keep, type Statement } from './saved.ts';
import type { Ctx } from './views/types.ts';

/** `from`: the file it came from, if that is kept already. The paper takes its place. */
interface Handed { bytes: Uint8Array; type: string; name: string; from?: Id }
interface Waiting extends Handed { paper: Paper; answers: Answers }
export interface Reader {
  ctx(): Ctx; locale: string; zone: string;
  change<T>(work: () => T, more?: (out: T) => Statement[]): T;
  /** The other thread, one for each file, so that a file that never ends can be ended. */
  thread(): ReadWith['thread'];
  /** What banks make passwords of, from the lock. Asked for only when a file is locked, used and dropped. */
  secrets?(): Promise<Secrets | undefined>;
  /** There are sealed facts that could open it, and the finger was missing. */
  shut?(): boolean;
  /** Password shapes that opened a file before. A shape is not a secret. */
  shapes(): string[];
  /** Keep these bytes under this id, in the same transaction as the record. */
  stored(id: Id, bytes: Uint8Array): Statement[];
}

export const isPdf = (b: Uint8Array): boolean => String.fromCharCode(...b.subarray(0, 5)) === '%PDF-';

/** Two papers that print different balances for one day. The newer one must not win in silence, so she is asked. */
function clash(c: Ctx, paper: Id, records: Rec[], answers: Answers): { records: Rec[]; asks?: Omit<Asks, 'paper'> } {
  const n = (h: Happening) => h.effects[0]?.n ?? 0; let asks: Omit<Asks, 'paper'> | undefined;
  const out = records.map((r) => {
    if (isThing(r) || r.act !== 'reading') return r;
    const old = c.s.get(r.id); if (!old || isThing(old) || n(old) === n(r) || !old.from?.some((s) => s.as === 'statement' && s.id !== paper)) return r;
    const key = `balance:${r.id}`, unit = r.effects[0].unit ?? '', name = c.s.find(r.effects[0].thing)?.name ?? '';
    if (!answers[key]) asks ??= { key, text: L.paper.twoBalances(name, spoken(c.f, r.when.day, c.today)), options: [{ key: 'this', label: L.paper.thisPaper(c.f.amount(n(r), unit)) }, { key: 'earlier', label: L.paper.earlierPaper(c.f.amount(n(old), unit)) }] };
    return answers[key] === 'earlier' ? { ...r, effects: old.effects } : r;
  });
  return { records: out, ...(asks ? { asks } : {}) };
}

function asked(c: Ctx, n: Need): Omit<Asks, 'paper'> {
  const label = (o: Need['options'][number]) => o.name ?? (o.day ? c.f.day(o.day, { from: c.today }) : L.paper.option[o.key] ?? o.key), days = n.options.flatMap((o) => (o.day ? [c.f.day(o.day, { from: c.today })] : []));
  const text = n.about === 'damaged' ? L.paper.damaged : n.about === 'days' ? L.paper.days(days) : n.about === 'whose' ? L.paper.whose(n.kind, n.ends, n.holder) : L.paper.which(n.kind, n.ends);
  return { key: n.key, text, options: n.options.map((o) => ({ key: o.key, label: label(o) })) };
}

/** What was filed, and then only what she must know: a figure that was changed, days that no paper covers, lines that were left out. */
function told(c: Ctx, f: Filing): string {
  const { lines, added, unread } = f.counts, span = (a: Day, b: Day) => (a === b ? spoken(c.f, a, c.today) : `${c.f.day(a, { from: c.today })} ${L.paper.to} ${c.f.day(b, { from: c.today })}`), one = f.corrected[0];
  return [
    lines ? L.paper.filed(lines, added) : '', f.corrected.length === 1 ? L.paper.corrected(c.f.amount(Math.abs(one.was), one.unit), c.f.amount(Math.abs(one.now), one.unit)) : f.corrected.length ? L.paper.correctedMany(f.corrected.length) : '',
    f.gaps.length ? L.paper.gap(f.gaps.map((g) => span(g.from, g.to)).join(` ${L.paper.and} `)) : '', unread ? L.paper.unread(unread) : '',
  ].filter(Boolean).join(' ');
}

export function papersOf(o: Reader) {
  /** Papers with a question open. In memory only: until it is answered nothing is kept, and the file can be handed over again. */
  const waiting = new Map<Id, Waiting>(); let era = 0;
  const base = (c: Ctx, h: Handed) => ({ by: c.w.me, via: 'said' as const, made: c.now, file: { type: h.type, size: h.bytes.length } });
  /** Just the file, as it is. */
  const keepFile = (h: Handed, line?: string): Done => {
    if (h.from) return { ok: true, ...(line ? { line } : {}) };
    return o.change(() => { const c = o.ctx(), id = c.id(), ch = c.s.commit(c.w.me, [{ id, role: 'file', name: h.name, ...base(c, h) }]); return { id, done: { ok: true, change: ch.at, ...(line ? { line } : {}) } }; }, (x) => o.stored(x.id, h.bytes)).done;
  };
  const go = (w: Waiting): Done => {
    const c = o.ctx(), { paper } = w, id = paper.id ?? '', f = propose(paper, { s: c.s, me: c.w.me, pack: packOf(currencyOf(c.s, o.locale, o.zone)), today: c.today }, w.answers); waiting.delete(id);
    const ask = (a: Omit<Asks, 'paper'>): Done => { waiting.set(id, w); return { ok: true, asks: { paper: id, ...a } }; };
    if (!paper.ok && paper.why === 'locked' && w.answers.finger !== 'keep' && o.shut?.()) return ask({ key: 'finger', text: L.finger, options: [{ key: 'open', label: L.openIt }, { key: 'keep', label: L.leaveIt }], finger: true });
    if (f.already) return { ok: true, line: L.paper.already };
    if (f.needs.length) return ask(asked(c, f.needs[0]));
    if (!f.records.length) return paper.ok ? { ok: true, line: L.paper.nothingKept } : keepFile(w, paper.why === 'not a statement' ? undefined : paper.why === 'locked' ? L.paper.locked(paper.missing ?? []) : L.paper.notRead);
    const { records, asks } = clash(c, id, f.records, w.answers); if (asks) return ask(asks);
    const mine = records.map((r) => (r.id === id ? { ...r, ...base(c, w) } : r)), shape = paper.ok ? paper.shape : undefined;
    return o.change(() => {
      const ch = c.s.commit(c.w.me, [...mine, ...(w.from ? [{ id: w.from, gone: true as const }] : [])]); return { ok: true, change: ch.at, line: paper.ok ? told(c, f) : L.paper.noSum };
    }, () => [...(c.s.get(id) ? o.stored(id, w.bytes) : []), ...(shape && !o.shapes().includes(shape) ? [keep('shapes', [shape, ...o.shapes()].slice(0, 10))] : [])]);
  };
  return {

    async hand(h: Handed): Promise<Done> {
      if (!isPdf(h.bytes)) return keepFile(h);
      const c = o.ctx(), mine = era, thread = o.thread();
      // pdf.js takes the bytes away to its own thread, and these are still to be kept.
      const paper = await readPaper(h.bytes.slice(), { pack: packOf(currencyOf(c.s, o.locale, o.zone)), today: c.today, thread, first: o.shapes(), ...(o.secrets ? { secrets: o.secrets } : {}) }).finally(() => { if (thread !== 'here') thread.stop(); });
      return mine === era ? go({ ...h, paper, answers: {} }) : { ok: false };            // everything was forgotten while it was read
    },
    answer(paper: Id, key: string, option: string): Done | Promise<Done> {
      const w = waiting.get(paper); if (w && key === 'finger' && option === 'open') return this.hand(w);
      return w ? go({ ...w, answers: { ...w.answers, [key]: option } }) : { ok: false, line: L.paper.again };
    },
    clear() { waiting.clear(); era++; },
  };
}
