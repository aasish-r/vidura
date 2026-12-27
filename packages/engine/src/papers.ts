// A paper that was handed over: read it, ask what it cannot say by itself, and write what it proves as one change. The reading is @vidura/money's.
import { isThing, type Happening, type Id, type Rec, Store } from '@vidura/core';
import type { Answers, Filing, Need, Paper, ReadWith, Secrets } from '@vidura/money';
import type { Asks, Done } from './api.ts';
import type * as LabRules from './lab.ts';
import { valuesOf } from './answers/lab-records.ts';
import { stretch } from './answers/covered.ts';
import { spoken } from './format.ts';
import { L } from './lines.ts';
import { PAPER } from './paper-lines.ts';
import { currencyOf } from './place.ts';
import { keep, type Statement, TooLong } from './saved.ts';
import { pdfThread } from '@vidura/money/thread';
import { isRepeat } from './bank.ts';
import type { Ctx } from './views/types.ts';

type Rules = Pick<typeof import('./paper-rules.ts'), 'empty' | 'propose' | 'readPaper'> & Partial<Pick<typeof import('./paper-rules.ts'), 'lab' | 'Draft' | 'repeats'>>; type Banks = typeof import('./bank-papers.ts');
/** `from`: the files it came from, if they are kept already. The paper takes their place. The same paper may have been shared twice. */
interface Handed { bytes: Uint8Array; type: string; name: string; from?: Id[] }
/** `counted`: it fits into one change, and may ask. `found`: its question, and the records it was worked out from.
 *  `open`: it has asked something before. From then on it is never filed without an answer. `shut`: sealed facts might open it, and the finger was missing. */
interface Waiting extends Handed { paper: Paper; answers: Answers; open?: boolean; shut?: boolean; counted?: true; found?: { of: Ctx['s']; at: string; asks?: Question } }
/** A shared file that is not filed yet: still to be read, or read and `asked`. After it is filed or put away an asked one stays here, so that it asks again when that is undone. */
/** `begun`: its reading was begun. It is taken away when the reading ends. If it stands there at a start, the reading ended the app, and it is never read by itself again. */
export interface Shared { id: Id; asked?: true; begun?: true }
export interface Reader {
  ctx(): Ctx; locale: string; zone: string;
  change<T>(work: () => T, more?: (out: T) => Statement[]): T;
  /** The other thread, one for each file, so that a file that never ends can be ended. */
  thread(): ReadWith['thread'] | { /** Its address: it is started here, with the first paper. */ at: string | object };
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
  /** The records are about to go to another window: nothing more is begun. */
  over?(): boolean;
  /** Would this be more than one change can hold? */
  tooLong(records: Rec[]): boolean;
  /** The shared files as they were left. */
  shared(): Shared[];
}

/** The key of the question that is left when the paper's own has settled itself. */
const SHALL = 'shall', FINGER = 'finger', UNREAD = 'unread';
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
    if (!answers[key]) asks ??= { key, text: PAPER.twoBalances(name, spoken(c.f, r.when.day, c.today)), options: [{ key: 'this', label: PAPER.thisPaper(c.f.amount(n(r), unit)) }, { key: 'earlier', label: PAPER.earlierPaper(c.f.amount(n(old), unit)) }] };
    return answers[key] === 'earlier' ? { ...r, effects: old.effects } : r;
  });
  return { records: out, ...(asks ? { asks } : {}) };
}

function asked(c: Ctx, n: Need): Question {
  const label = (o: Need['options'][number]) => o.name ?? (o.day ? c.f.day(o.day, { from: c.today }) : PAPER.option[o.key] ?? o.key), days = n.options.flatMap((o) => (o.day ? [c.f.day(o.day, { from: c.today })] : []));
  const text = n.about === 'damaged' ? PAPER.damaged : n.about === 'days' ? PAPER.days(days) : n.about === 'whose' ? PAPER.whose(n.kind, n.ends, n.holder) : PAPER.which(n.kind, n.ends);
  return { key: n.key, text, options: n.options.map((o) => ({ key: o.key, label: label(o) })) };
}

/** What was filed, and then only what she must know: a figure that was changed, days that no paper covers, lines that were left out. */
function told(c: Ctx, f: Filing): string {
  const { lines, added, unread } = f.counts, one = f.corrected[0];
  return [
    lines ? PAPER.filed(lines, added) : '', f.corrected.length === 1 ? PAPER.corrected(c.f.amount(Math.abs(one.was), one.unit), c.f.amount(Math.abs(one.now), one.unit)) : f.corrected.length ? PAPER.correctedMany(f.corrected.length) : '',
    f.gaps.length ? PAPER.gap(f.gaps.map((g) => stretch(c, g.from, g.to)).join(` ${L.paper.and} `)) : '', unread ? PAPER.unread(unread) : '',
  ].filter(Boolean).join(' ');
}

/** Which rows of a paper nobody could read, as they are printed on it: she can look at them, and say those payments herself. */
const unreadRows = (paper: Paper): string => { const rows = paper.ok ? [] : paper.rows ?? [], some = rows.slice(0, 2).map((r) => (r.length > 90 ? `${r.slice(0, 90).trimEnd()}…` : r)); return some.length ? ` ${PAPER.rows(some, rows.length - some.length)}` : ''; };

export function papersOf(o: Reader) {
  /** Papers with a question open. In memory only: a shared file is read again after a restart, and any other can be handed over again. */
  const waiting = new Map<Id, Waiting>(); let era = 0;
  /** What is asked and written of a lab's report: fetched with the first one. */
  let labs: typeof LabRules | undefined; const labIn = (w: Waiting) => (!w.paper.ok && typeof w.paper.lab === 'object' ? w.paper.lab : undefined);
  /** Fetched with the first paper. Nothing waits here before it has been read, so whoever weighs one has them. */
  let rules: Rules | undefined, banks: Banks | undefined;
  /** All that is kept of a question is which file it is about. What a paper says is in the paper. */
  let shared = o.shared(); const reading = new Set<Id>(), failed = new Set<Id>(), stuck = new Set<Id>();
  /** The list with these files marked, or taken off it. A file that was forgotten for good leaves it too. */
  const mark = (from: Id[] = [], asked?: true): Statement => {
    shared = [...shared.filter((x) => !from.includes(x.id) && o.ctx().s.recs.has(x.id)), ...(asked ? from.map((id) => ({ id, asked })) : [])]; return keep('shared', shared);
  };
  const base = (c: Ctx, h: Handed) => ({ by: c.w.me, via: 'said' as const, made: c.now, file: { type: h.type, size: h.bytes.length } }), gone = (h: Handed) => (h.from ?? []).map((id) => ({ id, gone: true as const }));
  /** Just the file, as it is. Nobody is told only that it was kept: that it was not read is said too. */
  const keepFile = (h: Handed, line = PAPER.kept(h.name, isPdf(h.bytes) ? 'text' : h.type.startsWith('image/') ? 'picture' : 'file', o.labs), page?: 'body'): Done => {
    if (h.from) { o.change(() => {}, () => [mark(h.from)]); return { ok: true, line }; }
    return o.change(() => { const c = o.ctx(), id = c.id(), ch = c.s.commit(c.w.me, [{ id, role: 'file', name: h.name, ...(page ? { page } : {}), ...base(c, h) }]); return { id, done: { ok: true, change: ch.at, line, kept: id } }; }, (x) => o.stored(x.id, h.bytes)).done;
  };
  /** Nothing of it is filed. A file that was kept until now goes as well. */
  const putAway = (w: Waiting, line: string): Done => {
    if (!w.from) return { ok: true, line };
    return o.change(() => { const c = o.ctx(), ch = c.s.commit(c.w.me, gone(w)); return { ok: true, ...(ch.ops.length ? { change: ch.at } : {}), line }; }, () => (w.open ? [] : [mark(w.from)]));
  };
  const life = (c: Ctx) => ({ s: c.s, me: c.w.me, pack: banks!.packFor(currencyOf(c.s, o.locale, o.zone)), today: c.today, now: c.now });
  /** What the paper would write as life is now, or what it has to ask first. `only`: the question alone, which costs next to nothing. */
  const weighed = (c: Ctx, w: Waiting, only?: 'questions'): { f: Filing; records: Rec[]; asks?: Question } => {
    const { paper, answers, open, shut } = w, lab = labIn(w);
    const f = rules!.propose(paper, life(c), answers, only);
    if (lab && labs) { const asks = f.already ? undefined : labs.labAsks(c, lab, answers); return { f, records: [], ...(asks ? { asks } : {}) }; }
    if (shut && answers[FINGER] !== 'keep') return { f, records: [], asks: { key: FINGER, text: L.finger, options: [{ key: 'open', label: L.openIt }, { key: 'keep', label: L.leaveIt }], finger: true } };
    if (f.needs.length) return { f, records: [], asks: asked(c, f.needs[0]) };
    const { records, asks } = clash(c, paper.id ?? '', f.records, answers);
    // Its question has settled itself since, for example because the account was made in the meantime. It is still hers to say.
    const still = open && !f.already && !Object.keys(answers).length ? { key: SHALL, text: PAPER.shall, options: ['file', 'leave'].map((key) => ({ key, label: PAPER.option[key] })) } : undefined;
    return { f, records, ...(asks ?? still ? { asks: asks ?? still } : {}) };
  };
  /** A lab's report. The file is kept at once, so nothing is lost while they look at the rows, also over a restart. The values count when they say so. */
  const goLab = (w: Waiting, lab: LabRules.Lab): Done => {
    const id = w.paper.id ?? '', first = weighed(o.ctx(), w); if (first.f.already) { putAway(w, ''); return { ok: true, line: PAPER.already }; }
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
  /** Its question, kept until its answers or the records change. The bell and the count on it ask at every change and every minute. */
  const question = (c: Ctx, w: Waiting): Question | undefined => {
    const at = `${c.today} ${[...c.s.seen].join()}`; if (w.found?.of !== c.s || w.found.at !== at) { const { asks } = weighed(c, w, 'questions'); w.found = { of: c.s, at, ...(asks ? { asks } : {}) }; } return w.found.asks;
  };
  /** Counted before anything is asked: with what is here, or, while it is not known whose account it is, as if every line were new. An answer that leads to "that is too much" would only bring the question back. */
  const count = (c: Ctx, w: Waiting): void => {
    const { paper } = w, id = paper.id ?? '', all: Answers = { [`damaged:${id}`]: 'file', ...(paper.ok && paper.either ? { [`days:${id}`]: paper.either[0].order } : {}) };
    if (!paper.ok) return; const { f, records } = weighed(c, w);
    if (o.tooLong(f.records.length ? records : rules!.propose(paper, { ...life(c), s: new Store('count', () => 0), names: [] }, all).records)) throw new TooLong();
  };
  /** It waits until its answer is written: taken away before, it would be read anew in the middle of a change that is turned away. */
  const go = (w: Waiting): Done => { const done = goes(w); if (!done.asks) waiting.delete(w.paper.id ?? ''); return done; };
  /** What keeps coming back, now that this paper is in: the largest of them is asked about, once. One at a time, and a no is never asked again. */
  const comes = (c: Ctx, mine: Rec[]): Rec[] => {
    if (!rules?.repeats || !rules.Draft || [...c.s.things('question')].some((q) => isRepeat(q) && q.state === 'open')) return [];
    const k = life(c), d = new rules.Draft(k); for (const r of mine) if (!('gone' in r && r.gone)) d.set(r); const [one] = rules.repeats(k, d).sort((a, b) => b.n - a.n); return one && c.bank ? [c.bank.repeatAsked(c, one)] : [];
  };
  const goes = (w: Waiting): Done => {
    const lab = labIn(w); if (lab && labs) return goLab(w, lab); if (!w.paper.ok && w.paper.lab && labs) return keepFile(w, `${w.paper.lab === 'undated' ? labs.LAB.undated(w.name) : labs.LAB.unread(w.name)} ${labs.LAB.say}`, 'body');
    const c = o.ctx(), { paper } = w, id = paper.id ?? '', asks = weighed(c, w, 'questions').asks; if (asks && !w.counted) count(c, w);
    const { f, records } = asks ? { f: rules!.empty(), records: [] } : weighed(c, w), old = waiting.get(id);
    if (asks) {
      const from = [...new Set([...old?.from ?? [], ...w.from ?? []])]; waiting.set(id, { ...w, counted: true, ...(from.length ? { from, open: true } : {}) });
      if (from.length) o.change(() => {}, () => [mark(from, true)]); return { ok: true, asks: { paper: id, ...asks } };
    }
    if (f.already) { putAway(w, ''); return { ok: true, line: PAPER.already }; }
    if (w.answers[SHALL] === 'leave' || (!f.records.length && (paper.ok || settled(w.answers)))) return putAway(w, PAPER.nothingKept);
    if (!f.records.length) return keepFile(w, paper.ok || paper.why === 'not a statement' ? undefined : paper.why === 'picture' ? PAPER.kept(w.name, 'picture') : paper.why === 'locked' ? PAPER.locked(paper.missing ?? []) : PAPER.notRead + unreadRows(paper));
    const mine = records.map((r) => (r.id === id ? { ...r, ...base(c, w) } : r)), shape = paper.ok ? paper.shape : undefined;
    return o.change(() => {
      const ch = c.s.commit(c.w.me, [...mine, ...comes(c, mine), ...gone(w)]); return { ok: true, change: ch.at, line: paper.ok ? told(c, f) : PAPER.noSum + unreadRows(paper) };
    }, () => [...(c.s.get(id) ? o.stored(id, w.bytes) : []), ...(w.open ? [] : [mark(w.from)]), ...(shape && !o.shapes().includes(shape) ? [keep('shapes', [shape, ...o.shapes()].slice(0, 10))] : [])]);
  };
  const hand = async (h: Handed, open?: boolean, answers: Answers = {}): Promise<Done> => {
    if (!isPdf(h.bytes)) return keepFile(h);
    const mine = era; [rules, banks] = await Promise.all([rules ?? (o.rules ?? (() => import('./paper-rules.ts')))().catch(() => undefined), banks ?? import('./bank-papers.ts').catch(() => undefined)]); if (mine !== era) return { ok: false };
    // They did not come: the file is kept, and that it was not read is said. No sum is filed from it.
    if (!rules || !banks) return keepFile(h, PAPER.notRead);
    const c = o.ctx(), given = o.thread(), thread = typeof given === 'object' && 'at' in given ? pdfThread(given.at) : given;
    // pdf.js takes the bytes away to its own thread, and these are still to be kept.
    const paper = await rules.readPaper(h.bytes.slice(), { pack: banks!.packFor(currencyOf(c.s, o.locale, o.zone)), today: c.today, thread, ...(o.labs ? {} : { noLabs: true as const }), first: o.shapes(), ...(o.secrets ? { secrets: o.secrets } : {}) }).finally(() => { if (thread !== 'here') thread.stop(); });
    if (!paper.ok && paper.lab && o.labs) labs ??= await rules.lab?.();   // switched off, a report is a file like any other: it is kept
    if (mine !== era) return { ok: false };   // everything was forgotten while it was read
    // Read, and it cannot be filed: more than one change can hold, for example. It would fail again at every start, so it is marked as one that could not be read.
    // The mark is taken away only when it is filed too: comparing it with what is here is done in this thread.
    let done: Done; try { done = go({ ...h, paper, answers, ...(open ? { open } : {}), ...(!paper.ok && paper.why === 'locked' && o.shut?.() ? { shut: true } : {}) }); } catch (e) { if (e instanceof TooLong) waiting.delete(paper.id ?? ''); for (const id of h.from ?? []) if (shared.some((x) => x.id === id)) stuck.add(id); throw e; }
    for (const id of h.from ?? []) if (shared.some((x) => x.id === id && x.begun)) begin(id);
    return done;
  };
  const there = (c: Ctx, id: Id) => !!c.s.find(id);
  /** Written before the reading and after it, each by itself, so that a reading which ends everything leaves its mark. */
  const begin = (id: Id, begun?: true) => { o.change(() => {}, () => { shared = shared.map(({ begun: _, ...x }) => (x.id !== id ? { ...x, ...(_ ? { begun: _ } : {}) } : { ...x, ...(begun ? { begun } : {}) })); return [keep('shared', shared)]; }); };
  /** One at a time: were two begun when one of them ends the app, nobody could say which it was. */
  let turn: Promise<unknown> = Promise.resolve();
  const unreadable = (c: Ctx): Shared[] => shared.filter((x) => x.begun && !reading.has(x.id) && there(c, x.id));
  return {
    hand,
    /** A file was shared and is about to be kept: it is to be read, also if the app is stopped before that. */
    toRead: (id: Id): Statement => { shared = [...shared.filter((x) => x.id !== id), { id }]; return keep('shared', shared); },
    /** Reads what is still to be read, and what asked something before a restart or before an undo. */
    wake(): Promise<unknown>[] {
      const c = o.ctx(), open = new Set([...waiting.values()].flatMap((w) => w.from ?? []));
      return shared.filter(({ id, begun }) => !begun && there(c, id) && !open.has(id) && !reading.has(id) && !failed.has(id)).map(({ id, asked }) => {
        reading.add(id); const mine = era;
        const read = async () => {
          const t = o.ctx().s.find(id), bytes = o.bytes(id); if (mine !== era || o.over?.()) return; if (!t || !bytes) throw new Error('no bytes');
          begin(id, true); await hand({ bytes, type: t.file?.type ?? '', name: t.name, from: [id] }, asked);
        };
        const done = turn.then(read).catch(() => { failed.add(id); if (mine === era) begin(id, stuck.has(id) || undefined); }).catch(() => { /* a disk that refuses says so where something is written for a person */ }).finally(() => reading.delete(id)); turn = done; return done;
      });
    },
    /** What the bell shows: a line for each shared paper that asks something. */
    open(c: Ctx): { id: Id; title: string; asks: Asks }[] {
      return [...unreadable(c).map(({ id }) => ({ id: `unread:${id}`, title: c.s.find(id)!.name, asks: { paper: id, key: UNREAD, text: PAPER.unreadable, options: [{ key: 'leave', label: PAPER.option.leave }] } })), ...[...waiting].flatMap(([id, w]) => {
        const asks = w.from?.some((x) => there(c, x)) ? question(c, w) : undefined; if (!asks) return [];
        const lab = labIn(w); if (lab && labs) return [{ id, title: labs.labTitle(c, lab), asks: { paper: id, ...asks } }]; const s = w.paper.ok && !w.paper.either && !w.paper.damaged ? w.paper.statements[0] : undefined; return [{ id, title: PAPER.here(s && c.f.month(s.to, { long: true })), asks: { paper: id, ...asks } }];
      })];
    },
    answer(paper: Id, key: string, option: string): Done | Promise<Done> {
      if (key === UNREAD) { if (!shared.some((x) => x.id === paper && x.begun)) return { ok: false }; o.change(() => {}, () => [mark([paper])]); return { ok: true }; }
      const w = waiting.get(paper); if (w && key === FINGER && option === 'open') return hand({ bytes: w.bytes, type: w.type, name: w.name, ...(w.from ? { from: w.from } : {}) }, w.open, { [FINGER]: 'open' });
      if (!w) return { ok: false, line: PAPER.again };
      const lab = labIn(w); if (lab && labs && !labs.fits(o.ctx(), lab, w.answers, key, option)) return { ok: true, line: labs.cannotBe(lab, key), asks: { paper, ...weighed(o.ctx(), w).asks! } };
      const { found: _, ...asked } = w; try { return go({ ...asked, answers: { ...w.answers, [key]: option } }); } catch (e) {
        // It can never be filed: the question ends here, and the bell says that it could not be read. A disk that refused may take it the next time, so there the question stays.
        if (e instanceof TooLong) { waiting.delete(paper); for (const id of w.from ?? []) begin(id, true); } throw e;
      }
    },
    /** A lab's report among these files: how many values it has, and of which day. Whether they count is still to be asked, or was answered just now. */
    near(files: Id[]): { name: string; n: number; day: string } | undefined {
      for (const w of waiting.values()) { const lab = labIn(w); if (lab && labs && w.from?.some((x) => files.includes(x))) return { name: w.name, ...labs.brief(o.ctx(), lab, w.answers) }; }
      const c = o.ctx(); for (const id of files) { const all = valuesOf(c, id); if (all.length) return { name: c.s.find(id)!.name, n: all.length, day: all[0].when.day }; } return undefined;
    },
    clear() { waiting.clear(); failed.clear(); shared = []; era++; },
  };
}
