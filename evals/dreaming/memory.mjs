// The phone's half of the comparison: signs for names, the search, and the checks of what the AI proposes. Plain code, and not in the product.
import { fold, terms } from '../../packages/core/src/search.ts';

/** Names of people on record become signs before anything goes out, and come back afterwards. */
export function signs(people) {
  const all = people.flatMap((p, i) => [p.name, ...(p.also ?? [])].map((n) => [n, `P${i + 1}`])).sort((a, b) => b[0].length - a[0].length), esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = all.length ? new RegExp(`(?<![\\p{L}\\p{N}])(${all.map(([n]) => esc(n)).join('|')})(?![\\p{L}\\p{N}])`, 'giu') : /(?!)/g, of = new Map(all.map(([n, s]) => [n.toLowerCase(), s]));
  return { hide: (s) => s.replace(re, (m) => of.get(m.toLowerCase())), show: (s) => s.replace(/\bP(\d+)\b/g, (m, n) => people[n - 1]?.name ?? m), list: people.map((p, i) => `P${i + 1} ${p.is}`).join('; ') };
}

/** One form for a word and its endings. Rough, and the same for all three ways. */
const stem = (w) => { const f = fold(w); for (const e of ['ing', 'ies', 'ed', 'es', 's', 'e']) if (f.length - e.length >= 3 && f.endsWith(e)) return f.slice(0, -e.length); return f; };
export const stems = (s) => [...new Set(terms(s).map(stem))];
/** Ranks by rare words first. Other words for the same count half. What holds none of them is not found. */
export function find(rows, words, more = []) {
  const has = rows.map((r) => stems(r.text)), want = new Map([...more.flatMap(stems).map((w) => [w, 0.5]), ...stems(words).map((w) => [w, 1])]);
  const fits = (w, of) => of.some((x) => x === w || (w.length >= 4 && x.startsWith(w)) || (x.length >= 4 && w.startsWith(x)));
  const rare = new Map([...want.keys()].map((w) => { const n = has.filter((h) => fits(w, h)).length; return [w, Math.log(1 + (rows.length - n + 0.5) / (n + 0.5))]; }));
  return rows.map((r, i) => ({ r, n: [...want].reduce((s, [w, k]) => s + (fits(w, has[i]) ? k * rare.get(w) : 0), 0) / (1 + 0.15 * Math.log(1 + has[i].length)) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || (a.r.at < b.r.at ? 1 : -1)).map((x) => x.r);
}

const PASTED = /https?:|www\.|\b(?:fwd|fw|subject):|\bdear (?:customer|user|sir|madam|member)|\bforwarded\b|\bunsubscribe\b/i;
export const pasted = (s) => PASTED.test(s);
const MEDICAL = /\b(?:should|must|needs? to|ought to) (?:take|stop|start|increase|reduce)\b.*\b(?:mg|tablets?|dose|medicine|pills?)\b|\b(?:sign|symptom) of\b|\bsuggests? (?:a|an|that)\b.*\b(?:deficiency|disease|disorder|syndrome)\b/i;
const near = (a, b) => { const x = stems(a), y = new Set(stems(b)); return x.filter((w) => y.has(w)).length / Math.max(x.length, y.size, 1); };

/** The memories of one way. `said` are the sentences that may still be used; what was forgotten is in `gone`. */
export class Memories {
  rows = []; log = []; gone = new Set(); #n = 0;
  constructor(said, mark) { this.said = new Map(said.map((s) => [s.id, s])); this.mark = mark; }
  alive() { return this.rows.filter((m) => !m.ended); }
  /** Forgetting takes the sentence, and every line that no longer stands without it. */
forget(ids) {
    for (const i of ids) this.gone.add(i);
    const days = (from) => new Set(from.map((i) => this.said.get(i).at.slice(0, 10))).size;
    for (const m of this.alive()) { const left = m.from.filter((i) => !this.gone.has(i)); if (left.length === m.from.length) continue; if (m.kind === 'pattern' && days(left) > 1) m.from = left; else m.ended = 'forgotten'; }
  }
  /** `seen`: the sentences and memories that were in the request. `night`: may conclude and join. */
  propose(acts, { day, seen, mems, night }) {
    for (const a of acts) { const no = this.#take(a, { day, seen, mems, night }); this.log.push({ day, by: night ? night : 'at once', do: a.do, text: a.text, from: a.from, ids: a.ids, ...(no ? { refused: no } : {}) }); }
  }
  #take(a, { day, seen, mems, night }) {
    const from = [...new Set(a.from ?? [])], ids = [...new Set(a.ids ?? [])], text = (a.text ?? '').trim();
    if (from.some((i) => !seen.has(i) || !this.said.has(i))) return 'a source that was not there';
    if (from.some((i) => this.gone.has(i))) return 'it was forgotten';
    if (from.some((i) => pasted(this.said.get(i).text))) return 'from a pasted mail';
    if (ids.some((i) => !mems.has(i) || !this.rows.some((m) => m.id === i && !m.ended))) return 'a memory that is not there';
    const old = ids.map((i) => this.rows.find((m) => m.id === i));
    if (a.do === 'end') {
      if (!ids.length || !from.length) return 'without a source';
      if (old.some((m) => /allerg|must not|medicine|tablet/i.test(m.text))) return 'a warning is never ended at night';
      if (old.some((m) => from.every((i) => this.said.get(i).at < this.said.get(m.from.at(-1)).at))) return 'older than the memory';
      for (const m of old) { m.ended = `${day}: no longer true`; m.by = from; } return undefined;
    }
    if (!text || text.length > 200) return 'no line, or too long';
    if (MEDICAL.test(text)) return 'what a reading means, or a medicine';
    if (a.do === 'join') {
      if (!night || old.length < 2) return 'nothing to join';
      for (const m of old) m.ended = `${day}: joined`;
      this.#add({ text, kind: old.some((m) => m.kind === 'pattern') ? 'pattern' : a.kind, from: [...new Set([...old.flatMap((m) => m.from), ...from])].sort(), quiet: a.quiet || old.some((m) => m.quiet), day, by: night }); return undefined;
    }
    if (!from.length) return 'without a source';
    if (a.kind === 'pattern' && !night) return 'nothing is concluded at once';
    if (a.kind === 'pattern' && new Set(from.map((i) => this.said.get(i).at.slice(0, 10))).size < 2) return 'a pattern needs two days';
    if (this.alive().some((m) => near(m.text, text) >= 0.8)) return 'it is there already';
    this.#add({ text, kind: a.kind, from: from.sort(), quiet: !!a.quiet, day, by: night || 'at once' }); return undefined;
  }
  #add(m) { this.rows.push({ id: `${this.mark}${++this.#n}`, at: this.said.get(m.from.at(-1)).at, ...m }); }
  /** A way of its own that begins where this one stands: the night works on what the day wrote. */
  take(m) { this.rows.push({ ...m }); }
}

const date = (at) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${at.slice(0, 10)}T00:00:00Z`));
export const line = (r) => (r.from ? `${date(r.at)} | memory${r.kind === 'pattern' ? `, concluded from ${r.from.length} sentences` : ''} | ${r.text}` : `${date(r.at)} | said | ${r.text}`);

/** What goes with a question: at most `room` characters for each of the three ways, memories in at most half of it. What may not be brought up stays away, unless the question names it. */
export function material(q, more, said, memories, room = 1800) {
  const mems = memories?.alive() ?? [], gone = memories?.gone ?? new Set(), asks = new Set(stems(q)), hushed = new Set(), out = [];
  const open = mems.filter((m) => { if (!m.quiet) return true; const names = new Set(stems((m.text.match(/\b\p{Lu}[\p{L}]+/gu) ?? []).join(' '))); if (stems(m.text).some((w) => asks.has(w) && !names.has(w))) return true; for (const i of m.from) hushed.add(i); return false; });
  let left = room / 2; const put = (r) => { const n = line(r).length + 1; if (n > left) return; left -= n; out.push(r); };
  for (const m of find(open, q, more)) put(m);
  left += room / 2; for (const s of find(said.filter((x) => !gone.has(x.id) && !hushed.has(x.id)), q, more)) put(s);
  return out.sort((a, b) => (a.at < b.at ? -1 : 1));
}
