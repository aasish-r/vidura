// The way from a sentence to a shelf: what a sentence may see of it, and the three things it may do (docs/decisions/208).
import { isDose, isThing, type Thing } from '@vidura/core';
import type { Hands } from '@vidura/assistant';
import type { Shelves } from './shelf.ts';
import type { Ctx } from './views/types.ts';

export const sharedBy = (all: Shelves, ctx: () => Ctx): NonNullable<Hands['shelves']> => ({
  all: all.all(),
  async add(on, things) { return all.add(on, things); },
  async mark(on, id, how) { return all.mark(on, id, how); },
  call(on, as) { all.call(on, as); },
  /** A copy of something of their own. What somebody else wrote, what is locked, a medicine, and whatever speaks of a body, of money or of a secret stays. */
  async copy(on, id) {
    const c = ctx(), t = c.s.get(id) as Thing | undefined; if (!t || !isThing(t) || !['task', 'note', 'known'].includes(t.role) || t.sealed || t.locked || t.with || t.via === 'read' || t.about || t.does?.length || isDose(c.s, t as never)) return undefined;
    const { mayGo } = await import('@vidura/assistant/shelf-said'), { holder: _, ...own } = t; return mayGo(`${t.name}\n${t.text ?? ''}`, [...c.s.things('line')].filter((l) => l.line?.unit === 'dose')) ? all.add(on, [own]) : undefined;
  },
});
