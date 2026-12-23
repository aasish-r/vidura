// Everything kept in words: notes, the words of a day, and the search over all of it.
import { listed } from '../called.ts';
import { type Happening, type Id, isThing, type Thing, livedOn, isDose } from '@vidura/core';
import type { Go, Row } from '../api.ts';
import { title } from '../commands.ts';
import { spoken, upper } from '../format.ts';
import { L } from '../lines.ts';
import { best, type Hit, search } from '../look.ts';
import { replyOf } from '../reply.ts';
import type { NoteViews } from '../views/notes.ts';
import type { Ctx, Impl } from '../views/types.ts';
import { asideWords } from './bell.ts';
import { shortDate } from './drawing.ts';
import { fromWhom, goTo, outsider } from './rows.ts';
import { onlyWords, stopped } from './said.ts';
import { factText, whence } from './known.ts';

const MOST = 300;
/** What a note is filed under: the goal or project it hangs on, and Health for whatever hangs on something of the body. */
function shelf(c: Ctx, n: Thing): { key: string; name: string } | undefined { const p = c.s.find(n.parent); return !p ? undefined : p.page === 'body' ? { key: 'body', name: L.health } : p.role === 'goal' || p.role === 'project' ? { key: p.id, name: p.name } : { key: 'tasks', name: L.onTasks }; }
const files = (c: Ctx, id: Id): Thing[] => c.s.things('file').filter((t) => t.parent === id);
/** The text after the title. A title that is only the first line is not said twice. */
const rest = (n: Thing): string => { const text = (n.text ?? '').trim(), first = text.split('\n')[0].trim(); return (first === n.name ? text.slice(first.length) : text).trim(); };

export const noteViews: Impl<NoteViews> = {
  notes(c, { filter }) {
    const all = c.s.things('note').filter((t) => !t.with), shelves = new Map(all.map((n) => shelf(c, n)).filter((x) => !!x).map((x) => [x.key, x.name]));
    // What brought up the care page stays on its day, and is not put in front of anyone here.
    const words = [...c.s.haps()].filter((h) => h.act === 'said' && h.by === c.w.me && !!h.text?.trim() && onlyWords(c, h) && replyOf(h)?.state !== 'care');
    const noted = (n: Thing) => {
      const p = c.s.find(n.parent), s = shelf(c, n), fs = files(c, n.id), photos = fs.filter((x) => x.file?.type.startsWith('image/')).length, text = rest(n), task = p?.role === 'task' ? L.onTask(p.name) : undefined;
      return { id: n.id, day: n.made ? shortDate(c, livedOn(c.w, n.made)) : '', title: n.name, ...(text ? { text: text.length > 160 ? `${text.slice(0, text.lastIndexOf(' ', 160))}…` : text } : {}), mark: [s && s.key !== 'tasks' ? s.name : undefined, task, !fs.length ? undefined : photos === fs.length ? c.f.count(photos, 'photo', 'photos') : c.f.count(fs.length, 'file', 'files')].filter(Boolean).join(', ') || (outsider(c, n) ? L.sharedWithYou : L.aNote), own: false, go: { to: 'note' as const, id: n.id } };
    };
    const own = (h: Happening) => ({ id: h.id, day: shortDate(c, h.when.day), title: h.text!, mark: L.yourWords, own: true, go: { to: 'said' as const, id: h.id } });
    // Sorted first and drawn afterwards, so that ten years of notes cost no more than the ones that are shown.
    const list = [...(filter === 'words' ? [] : all.filter((n) => !filter || filter === shelf(c, n)?.key)).map((n) => ({ at: n.made ?? '', id: n.id, draw: () => noted(n) })), ...(filter && filter !== 'words' ? [] : words).map((h) => ({ at: h.when.start ?? h.when.day, id: h.id, draw: () => own(h) }))];
    return {
      filters: all.length || words.length ? [{ key: '', name: L.all }, ...(words.length ? [{ key: 'words', name: L.yourWordsTab }] : []), ...[...shelves].map(([key, name]) => ({ key, name })).sort((a, b) => (a.name < b.name ? -1 : 1))] : [],
      items: list.sort((a, b) => (a.at + a.id < b.at + b.id ? 1 : -1)).slice(0, MOST).map((x) => x.draw()),
    };
  },

  note(c, { id }) {
    const n = c.s.find(id); if (n?.role !== 'note') return { title: '', text: '', when: '', files: [] };
    const p = c.s.find(n.parent), go = goTo(c, p), other = c.s.versions(id, 'text')[0], from = c.s.witnessedBy(id).filter((r): r is Thing => isThing(r) && r.role === 'known' && r.state !== 'dropped' && !r.sealed);
    // Everything a note can hang on that is still going on, and what it hangs on now.
    const places = c.s.things().filter((t) => (t.role === 'goal' || t.role === 'project') && !t.with && (t.id === n.parent || (t.state !== 'done' && t.state !== 'dropped'))).sort((a, b) => (a.name < b.name ? -1 : 1));
    return {
      title: n.name, text: rest(n), words: title(n.text ?? '') === n.name ? n.text! : [n.name, n.text].filter(Boolean).join('\n\n'), when: n.made ? c.f.day(livedOn(c.w, n.made), { long: true, from: c.today }).replace(/^\S+ /, '') : '', ...(p && go ? { goal: { name: p.name, go, kind: L.hangsOn(L.kinds[p.role] ?? p.role) } } : {}), ...(from.length ? { links: { title: L.fromThisNote, rows: from.map((t) => ({ id: t.id, name: factText(c, t), go: { to: 'fact' as const, id: t.id } })) } } : {}), ...(places.length ? { tags: places.map((t) => ({ id: t.id, name: t.name, on: t.id === n.parent })) } : {}), ask: L.forgetNote, files: files(c, id).map((x) => ({ id: x.id, name: x.name, type: x.file!.type })),
      ...(typeof other?.v === 'string' ? { other: { text: other.v, from: L.otherVersion, buttons: [{ key: 'this', label: L.useThis }, { key: 'both', label: L.keepBoth }] } } : {}),
    };
  },

  find(c, { words, within }) {
    if (!words.trim()) return { line: within ? L.searchKnown : L.searchAll, groups: [] };
    const theirs = (h: Hit) => !!outsider(c, h.r), hits = best(words, search(c, words, within ? { from: ['known'] } : {})).slice(0, 60), of = (from: Hit['from'] | 'shared') => hits.filter((h) => (from === 'shared' ? theirs(h) : h.from === from && !theirs(h))).sort((a, b) => (a.at + a.r.id < b.at + b.r.id ? -1 : 1));
    const row = (h: Hit): Row => {
      const go: Go | undefined = goTo(c, h.r), day = h.at === c.today ? 'today' : shortDate(c, h.at); if (h.from !== 'known') return { id: h.r.id, name: 'name' in h.r ? h.r.name : h.r.text ?? '', lead: day, ...(isDose(c.s, h.r) ? { dose: true as const } : {}), ...fromWhom(c, h.r), ...(go ? { go } : {}) };
      const t = h.r as Thing, was = c.s.find(t.replaces); const note = [whence(c, t), was ? L.beforeThat(was.name) : ''].filter(Boolean).map(stopped).join(' '); return { id: t.id, name: listed(c, t), ...(note ? { note } : {}), ...(go ? { go } : {}) };
    };
    const odd = within ? [] : c.s.aside().filter((r) => !r.sealed && asideWords(c, r).toLowerCase().includes(words.trim().toLowerCase())).map((r): Row => ({ id: r.id, name: asideWords(c, r), go: { to: 'bell' } })); const groups = ([['said', L.youSaid], ['note', of('note').length === 1 ? L.aNoteGroup : L.notesGroup], ['shared', L.sharedWithYou], ['known', L.iKnow], ['record', L.inRecords]] as const).map(([from, title]) => ({ title, rows: of(from).map(row) })).concat({ title: L.notShown, rows: odd }).filter((g) => g.rows.length);
    return { line: hits.length + odd.length ? upper(L.foundIn(hits.length + odd.length)) : within ? L.foundNoneKnown(words.trim()) : L.foundNone(words.trim()), groups };
  },
};
