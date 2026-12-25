// A paper that was handed over: read it, ask what it cannot say by itself, and write what it proves as one change. The reading is @vidura/money's.
import { isThing, type Happening, type Id, type Rec } from '@vidura/core';
import type { Answers, Filing, Need, Paper, ReadWith, Secrets } from '@vidura/money';
import type { Asks, Done } from './api.ts';
import type * as LabRules from './lab.ts';
import { valuesOf } from './answers/lab.ts';
import { stretch } from './answers/covered.ts';
import { spoken } from './format.ts';
import { L } from './lines.ts';
import { currencyOf, packOf } from './place.ts';
import { keep, type Statement } from './saved.ts';
import type { Ctx } from './views/types.ts';

type Rules = Pick<typeof import('./paper-rules.ts'), 'propose' | 'readPaper'> & Partial<Pick<typeof import('./paper-rules.ts'), 'lab'>>;
/** `from`: the files it came from, if they are kept already. The paper takes their place. The same paper may have been shared twice. */
interface Handed { bytes: Uint8Array; type: string; name: string; from?: Id[] }
/** `open`: it has asked something before. From then on it is never filed without an answer. `shut`: sealed facts might open it, and the finger was missing. */
interface Waiting extends Handed { paper: Paper; answers: Answers; open?: boolean; shut?: boolean }
/** A shared file that is not filed yet: still to be read, or read and `asked`. After it is filed or put away an asked one stays here, so that it asks again when that is undone. */
export interface Shared { id: Id; asked?: true }
export interface Reader {
  ctx(): Ctx; locale: string; zone: string;
  change<T>(work: () => T, more?: (out: T) => Statement[]): T;
  /** The other thread, one for each file, so that a file that never ends can be ended. */
  thread(): ReadWith['thread'];
  /** The rules for reading one, if not the usual file that is fetched for it. */
  rules?(): Promise<Rules>;
  /** Whether what a lab measured is written down: see `Options`. */
  labs?: true;
  /** What banks make passwords of, from the lock. Asked for only when a file is locked, used and dropped. */
  secrets?(): Promise<Secrets | undefined>;
  /** There are sealed facts that could open it, and the finger was missing. */
  shut?(): boolean;
  /** Password shapes that opened a file before. A shape is not a secret. */
  shapes(): string[];
  /** Keep these bytes under this id, in the same transaction as the record. */
  stored(id: Id, bytes: Uint8Array): Statement[];
  bytes(id: Id): Uint8Array | undefined;
  /** The shared files as they were left. */
  shared(): Shared[];
}

/** The key of the question that is left when the paper's own has settled itself. */
const SHALL = 'shall', FINGER = 'finger';
/** Something about the paper itself was answered, and not only whether to unlock it. */
const settled = (a: Answers): boolean => Object.keys(a).some((k) => k !== FINGER);
export const isPdf = (b: Uint8Array): boolean => String.fromCharCode(...b.subarray(0, 5)) === '%PDF-';

type Question = Omit<Asks, 'paper'>;
/** Two papers that print different balances for one day. The newer one must not win in silence, so she is asked. */
function clash(c: Ctx, paper: Id, records: Rec[], answers: Answers): { records: Rec[]; asks?: Question } {
  const n = (h: Happening) => h.effects[0]?.n ?? 0; let asks: Question | undefined;
  const out = records.map((r) => {
    if (isThing(r) || r.act !== 'reading') return r;
    const old = c.s.get(r.id); if (!old || isThing(old) || n(old) === n(r) || !old.from?.some((s) => s.as === 'statement' && s.id !== paper)) return r;
    const key = `balance:${r.id}`, unit = r.effects[0].unit ?? '', name = c.s.find(r.effects[0].thing)?.name ?? '';
    if (!answers[key]) asks ??= { key, text: L.paper.twoBalances(name, spoken(c.f, r.when.day, c.today)), options: [{ key: 'this', label: L.paper.thisPaper(c.f.amount(n(r), unit)) }, { key: 'earlier', label: L.paper.earlierPaper(c.f.amount(n(old), unit)) }] };
    return answers[key] === 'earlier' ? { ...r, effects: old.effects } : r;
  });
  return { records: out, ...(asks ? { asks } : {}) };
}

function asked(c: Ctx, n: Need): Question {
  const label = (o: Need['options'][number]) => o.name ?? (o.day ? c.f.day(o.day, { from: c.today }) : L.paper.option[o.key] ?? o.key), days = n.options.flatMap((o) => (o.day ? [c.f.day(o.day, { from: c.today })] : []));
  const text = n.about === 'damaged' ? L.paper.damaged : n.about === 'days' ? L.paper.days(days) : n.about === 'whose' ? L.paper.whose(n.kind, n.ends, n.holder) : L.paper.which(n.kind, n.ends);
  return { key: n.key, text, options: n.options.map((o) => ({ key: o.key, label: label(o) })) };
}

/** What was filed, and then only what she must know: a figure that was changed, days that no paper covers, lines that were left out. */
function told(c: Ctx, f: Filing): string {
  const { lines, added, unread } = f.counts, one = f.corrected[0];
  return [
    lines ? L.paper.filed(lines, added) : '', f.corrected.length === 1 ? L.paper.corrected(c.f.amount(Math.abs(one.was), one.unit), c.f.amount(Math.abs(one.now), one.unit)) : f.corrected.length ? L.paper.correctedMany(f.corrected.length) : '',
    f.gaps.length ? L.paper.gap(f.gaps.map((g) => stretch(c, g.from, g.to)).join(` ${L.paper.and} `)) : '', unread ? L.paper.unread(unread) : '',
  ].filter(Boolean).join(' ');
}

/** Which rows of a paper nobody could read, as they are printed on it: she can look at them, and say those payments herself. */
const unreadRows = (paper: Paper): string => { const rows = paper.ok ? [] : paper.rows ?? [], some = rows.slice(0, 2).map((r) => (r.length > 90 ? `${r.slice(0, 90).trimEnd()}…` : r)); return some.length ? ` ${L.paper.rows(some, rows.length - some.length)}` : ''; };

export function papersOf(o: Reader) {
  /** Papers with a question open. In memory only: a shared file is read again after a restart, and any other can be handed over again. */
  const waiting = new Map<Id, Waiting>(); let era = 0;
  /** What is asked and written of a lab's report: fetched with the first one. */
  let labs: typeof LabRules | undefined; const labIn = (w: Waiting) => (!w.paper.ok && typeof w.paper.lab === 'object' ? w.paper.lab : undefined);
  /** Fetched with the first paper. Nothing waits here before it has been read, so whoever weighs one has them. */
  let rules: Rules | undefined;
  /** All that is kept of a question is which file it is about. What a paper says is in the paper. */
  let shared = o.shared(); const reading = new Set<Id>(), failed = new Set<Id>();
  /** The list with these files marked, or taken off it. A file that was forgotten for good leaves it too. */
  const mark = (from: Id[] = [], asked?: true): Statement => {
    shared = [...shared.filter((x) => !from.includes(x.id) && o.ctx().s.recs.has(x.id)), ...(asked ? from.map((id) => ({ id, asked })) : [])]; return keep('shared', shared);
  };
  const base = (c: Ctx, h: Handed) => ({ by: c.w.me, via: 'said' as const, made: c.now, file: { type: h.type, size: h.bytes.length } }), gone = (h: Handed) => (h.from ?? []).map((id) => ({ id, gone: true as const }));
  /** Just the file, as it is. Nobody is told only that it was kept: that it was not read is said too. */
  const keepFile = (h: Handed, line = L.paper.kept(h.name, isPdf(h.bytes) ? 'text' : h.type.startsWith('image/') ? 'picture' : 'file', o.labs), page?: 'body'): Done => {
    if (h.from) { o.change(() => {}, () => [mark(h.from)]); return { ok: true, line }; }
    return o.change(() => { const c = o.ctx(), id = c.id(), ch = c.s.commit(c.w.me, [{ id, role: 'file', name: h.name, ...(page ? { page } : {}), ...base(c, h) }]); return { id, done: { ok: true, change: ch.at, line, kept: id } }; }, (x) => o.stored(x.id, h.bytes)).done;
  };
  /** Nothing of it is filed. A file that was kept until now goes as well. */
  const putAway = (w: Waiting, line: string): Done => {
    if (!w.from) return { ok: true, line };
    return o.change(() => { const c = o.ctx(), ch = c.s.commit(c.w.me, gone(w)); return { ok: true, ...(ch.ops.length ? { change: ch.at } : {}), line }; }, () => (w.open ? [] : [mark(w.from)]));
  };
  /** What the paper would write as life is now, or what it has to ask first. */
  const weighed = (c: Ctx, w: Waiting): { f: Filing; records: Rec[]; asks?: Question } => {
    const { paper, answers, open, shut } = w, lab = labIn(w);
    const f = rules!.propose(paper, { s: c.s, me: c.w.me, pack: packOf(currencyOf(c.s, o.locale, o.zone)), today: c.today, now: c.now }, answers);
    if (lab && labs) { const asks = f.already ? undefined : labs.labAsks(c, lab, answers); return { f, records: [], ...(asks ? { asks } : {}) }; }
    if (shut && answers[FINGER] !== 'keep') return { f, records: [], asks: { key: FINGER, text: L.finger, options: [{ key: 'open', label: L.openIt }, { key: 'keep', label: L.leaveIt }], finger: true } };
    if (f.needs.length) return { f, records: [], asks: asked(c, f.needs[0]) };
    const { records, asks } = clash(c, paper.id ?? '', f.records, answers);
    // Its question has settled itself since, for example because the account was made in the meantime. It is still hers to say.
    const still = open && !f.already && !Object.keys(answers).length ? { key: SHALL, text: L.paper.shall, options: ['file', 'leave'].map((key) => ({ key, label: L.paper.option[key] })) } : undefined;
    return { f, records, ...(asks ?? still ? { asks: asks ?? still } : {}) };
  };
  /** A lab's report. The file is kept at once, so nothing is lost while they look at the rows, also over a restart. The values count when they say so. */
  const goLab = (w: Waiting, lab: LabRules.Lab): Done => {
    const id = w.paper.id ?? '', first = weighed(o.ctx(), w); waiting.delete(id); if (first.f.already) { putAway(w, ''); return { ok: true, line: L.paper.already }; }
    if (first.asks) {
      const kept = w.from ? undefined : keepFile(w, '', 'body'), from = w.from ?? [kept!.kept!]; waiting.set(id, { ...w, from, open: true }); o.change(() => {}, () => [mark(from, true)]);
      return { ok: true, asks: { paper: id, ...first.asks }, ...(kept ? { kept: kept.kept!, change: kept.change! } : {}) };
    }
    if (labs!.onlyFile(w.answers)) { o.change(() => {}, () => [mark(w.from)]); return { ok: true, line: labs!.LAB.justFile }; }
    return o.change(() => {
      const c = o.ctx(), files = (w.from ?? []).map((x) => c.s.find(x)), said = files.flatMap((t) => t?.from ?? []), all = labs!.labRecords(c, lab, w.answers, { id, role: 'file', name: w.name, ...base(c, w), ...(said.length ? { from: said } : {}) });
      const ch = c.s.commit(c.w.me, [...all, ...gone(w)]); return { ok: true, change: ch.at, kept: id, line: labs!.LAB.kept(all.filter((r) => 'lab' in r).length) };
    }, () => o.stored(id, w.bytes));
  };
  const go = (w: Waiting): Done => {
    const lab = labIn(w); if (lab && labs) return goLab(w, lab); if (!w.paper.ok && w.paper.lab && labs) return keepFile(w, `${w.paper.lab === 'undated' ? labs.LAB.undated(w.name) : labs.LAB.unread(w.name)} ${labs.LAB.say}`, 'body');
    const c = o.ctx(), { paper } = w, id = paper.id ?? '', { f, records, asks } = weighed(c, w), old = waiting.get(id); waiting.delete(id);
    if (asks) {
      const from = [...new Set([...old?.from ?? [], ...w.from ?? []])]; waiting.set(id, { ...w, ...(from.length ? { from, open: true } : {}) });
      if (from.length) o.change(() => {}, () => [mark(from, true)]); return { ok: true, asks: { paper: id, ...asks } };
    }
    if (f.already) { putAway(w, ''); return { ok: true, line: L.paper.already }; }
    if (w.answers[SHALL] === 'leave' || (!f.records.length && (paper.ok || settled(w.answers)))) return putAway(w, L.paper.nothingKept);
    if (!f.records.length) return keepFile(w, paper.ok || paper.why === 'not a statement' ? undefined : paper.why === 'picture' ? L.paper.kept(w.name, 'picture') : paper.why === 'locked' ? L.paper.locked(paper.missing ?? []) : L.paper.notRead + unreadRows(paper));
    const mine = records.map((r) => (r.id === id ? { ...r, ...base(c, w) } : r)), shape = paper.ok ? paper.shape : undefined;
    return o.change(() => {
      const ch = c.s.commit(c.w.me, [...mine, ...gone(w)]); return { ok: true, change: ch.at, line: paper.ok ? told(c, f) : L.paper.noSum + unreadRows(paper) };
    }, () => [...(c.s.get(id) ? o.stored(id, w.bytes) : []), ...(w.open ? [] : [mark(w.from)]), ...(shape && !o.shapes().includes(shape) ? [keep('shapes', [shape, ...o.shapes()].slice(0, 10))] : [])]);
  };
  const hand = async (h: Handed, open?: boolean, answers: Answers = {}): Promise<Done> => {
    if (!isPdf(h.bytes)) return keepFile(h);
    const mine = era; rules ??= await (o.rules ?? (() => import('./paper-rules.ts')))().catch(() => undefined); if (mine !== era) return { ok: false };
    // They did not come: the file is kept, and that it was not read is said. No sum is filed from it.
    if (!rules) return keepFile(h, L.paper.notRead);
    const c = o.ctx(), thread = o.thread();
    // pdf.js takes the bytes away to its own thread, and these are still to be kept.
    const paper = await rules.readPaper(h.bytes.slice(), { pack: packOf(currencyOf(c.s, o.locale, o.zone)), today: c.today, thread, first: o.shapes(), ...(o.secrets ? { secrets: o.secrets } : {}) }).finally(() => { if (thread !== 'here') thread.stop(); });
    if (!paper.ok && paper.lab && o.labs) labs ??= await rules.lab?.();   // switched off, a report is a file like any other: it is kept
    if (mine !== era) return { ok: false };
    return mine === era ? go({ ...h, paper, answers, ...(open ? { open } : {}), ...(!paper.ok && paper.why === 'locked' && o.shut?.() ? { shut: true } : {}) }) : { ok: false };   // everything was forgotten while it was read
  };
  const there = (c: Ctx, id: Id) => !!c.s.find(id);
  return {
    hand,
    /** A file was shared and is about to be kept: it is to be read, also if the app is stopped before that. */
    toRead: (id: Id): Statement => { shared = [...shared.filter((x) => x.id !== id), { id }]; return keep('shared', shared); },
    /** Reads what is still to be read, and what asked something before a restart or before an undo. */
    wake(): Promise<unknown>[] {
      const c = o.ctx(), open = new Set([...waiting.values()].flatMap((w) => w.from ?? []));
      return shared.filter(({ id }) => there(c, id) && !open.has(id) && !reading.has(id) && !failed.has(id)).map(({ id, asked }) => {
        const t = c.s.find(id), bytes = o.bytes(id); reading.add(id);
        return (t && bytes ? hand({ bytes, type: t.file?.type ?? '', name: t.name, from: [id] }, asked) : Promise.reject(new Error('no bytes'))).catch(() => { failed.add(id); }).finally(() => reading.delete(id));
      });
    },
    /** What the bell shows: a line for each shared paper that asks something. */
    open(c: Ctx): { id: Id; title: string; asks: Asks }[] {
      return [...waiting].flatMap(([id, w]) => {
        const asks = w.from?.some((x) => there(c, x)) ? weighed(c, w).asks : undefined; if (!asks) return [];
        const lab = labIn(w); if (lab && labs) return [{ id, title: labs.labTitle(c, lab), asks: { paper: id, ...asks } }]; const s = w.paper.ok && !w.paper.either && !w.paper.damaged ? w.paper.statements[0] : undefined; return [{ id, title: L.paper.here(s && c.f.month(s.to, { long: true })), asks: { paper: id, ...asks } }];
      });
    },
    answer(paper: Id, key: string, option: string): Done | Promise<Done> {
      const w = waiting.get(paper); if (w && key === FINGER && option === 'open') return hand({ bytes: w.bytes, type: w.type, name: w.name, ...(w.from ? { from: w.from } : {}) }, w.open, { [FINGER]: 'open' });
      const lab = w && labIn(w); if (w && lab && labs && !labs.fits(o.ctx(), lab, w.answers, key, option)) return { ok: true, line: labs.cannotBe(lab, key), asks: { paper, ...weighed(o.ctx(), w).asks! } };
      return w ? go({ ...w, answers: { ...w.answers, [key]: option } }) : { ok: false, line: L.paper.again };
    },
    /** A lab's report among these files: how many values it has, and of which day. Whether they count is still to be asked, or was answered just now. */
    near(files: Id[]): { name: string; n: number; day: string } | undefined {
      for (const w of waiting.values()) { const lab = labIn(w); if (lab && labs && w.from?.some((x) => files.includes(x))) return { name: w.name, ...labs.brief(o.ctx(), lab, w.answers) }; }
      const c = o.ctx(); for (const id of files) { const all = valuesOf(c, id); if (all.length) return { name: c.s.find(id)!.name, n: all.length, day: all[0].when.day }; } return undefined;
    },
    clear() { waiting.clear(); failed.clear(); shared = []; era++; },
  };
}
