// A file and a sentence that come in one breath belong together, whichever comes first: the report, and "I was tired, so I had some tests done".
// The file names the sentence among its witnesses. That is the whole link, so forgetting either, an Undo and every other device need nothing new.
import { type Id, isThing, type Thing } from '@vidura/core';
import { say, voiceFor } from '@vidura/assistant/lines';
import type { Done, Turn } from './api.ts';
import type { Reply } from './reply.ts';
import type { Ctx } from './views/types.ts';

/** One breath, in milliseconds: long enough to type a sentence after the file was picked. */
export const BREATH = 180_000;
/** How long an answer that stands there already waits for the file beside it to be read. */
const READ = 25_000;
/** A sentence is about the file only when it says so, whichever came first: by a word for a paper or a test, or by "this" and "here it is". "Lunch 400" is not, and the report would stand as the witness of a lunch. */
const NAMES = /\b(?:this(?! (?:morning|afternoon|evening|week|weekend|month|year|time|saturday|sunday|monday|tuesday|wednesday|thursday|friday)\b)|these|here (?:it is|they are|you go|is)|yeh|ye rah[aei]|isko|ise|reports?|papers?|files?|pdf|scans?|photos?|pictures?|bills?|receipts?|letters?|statements?|prescriptions?|results?|tests?|attach\w*|documents?|kagaz|parcha|parchi|raseed|jaanch|janch)\b|रिपोर्ट|टेस्ट|यह |ये |इसे |जांच|जाँच|काग़?ज|पर्ची|రిపోర్ట్|పరీక్ష/iu;

export interface Beside { clock(): number; ctx(): Ctx; change<T>(work: () => T): T }
export function besideOf(o: Beside) {
  let files: { id: Id; at: number }[] = [], last: { id: Id; at: number } | undefined; const coming = new Set<Promise<unknown>>(), near = (x: { at: number }) => Math.abs(o.clock() - x.at) <= BREATH;
  const tie = (said: Id, ids: Id[]): boolean => {
    const { s } = o.ctx(), words = s.get(said), all = ids.map((id) => s.find(id)).filter((t): t is Thing => !!t && !t.from?.some((x) => x.id === said)); if (!words || isThing(words) || !all.length) return false;
    o.change(() => s.commit(o.ctx().w.me, all.map((t) => ({ ...t, from: [...t.from ?? [], { id: said, as: 'said' as const }] })))); return true;
  };
  const read = async () => { if (coming.size) { let stop: ReturnType<typeof setTimeout> | undefined; await Promise.race([Promise.allSettled(coming), new Promise((yes) => { stop = setTimeout(yes, READ); })]); clearTimeout(stop); } };
  return {
    /** A file is being taken in. What was kept of it goes to the sentence just before it, or waits for the next one. */
    async file(work: Promise<Done>): Promise<Done> {
      coming.add(work); try { const d = await work; if (d.kept && !(last && near(last) && tie(last.id, [d.kept]))) files.push({ id: d.kept, at: o.clock() }); return d; } finally { coming.delete(work); }
    },
    /** The files of this breath, once they are read. */
    async near(): Promise<Id[]> { await read(); return files.filter(near).map((x) => x.id); },
    /** A sentence has its answer. True: a file belongs to it, and the answer is to be drawn again. */
    async said(t: Turn): Promise<boolean> {
      last = undefined; if (t.state === 'care' || t.state === 'stopped') { files = []; return false; }
      // An answer that names the report speaks of it already: "I was tired", beside a report that was just read.
      const said = o.clock(), names = (id: Id) => { const t0 = o.ctx().s.find(id)?.name; return !!t0 && !!t.line?.includes(t0); }, about = NAMES.test(t.said) || files.some((x) => names(x.id)); if (!about) return false;
      await read();
      const mine = files.filter(near).map((x) => x.id); files = []; last = { id: t.id, at: said }; return tie(t.id, mine);
    },
    clear() { files = []; last = undefined; },
  };
}

/** What an answer adds about a file that was handed over with the sentence. Drawn from the records each time, so that a sentence that is read again later still speaks of both. */
export function aboutFile(c: Ctx, said: Id, words: string, r: Reply): string {
  if (!['done', 'kept', 'asking'].includes(r.state)) return ''; const files = c.s.witnessedBy(said).filter((x): x is Thing => isThing(x) && x.role === 'file' && x.page !== 'body'); if (!files.length) return '';
  return say('fileBeside', { thing: files.map((x) => x.name).join(', ') }, voiceFor('', words));
}
/** "Kept." says nothing more once the other sentence is there. */
export const joined = (line: string | undefined, more: string): string => !line || /^(?:Kept|Noted|Rakh liya|Likh liya)\.$/.test(line) ? more : `${line.replace(/([^.!?…])$/u, '$1.')} ${more}`;
