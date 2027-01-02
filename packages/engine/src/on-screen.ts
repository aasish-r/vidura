// What the person is looking at, for the one reader: the page, the questions that stand open on it with their answers, and its lines in the order in which they are seen.
// It is made from the very answer of the engine that the page is drawn from, so a new page has it by itself, and nothing is read off the glass. Only words in fields that are named here are taken, and a field that hides behind a tap is passed over.
import { addDays, goesBy, type Happening, type Id, isDose, isMoney, isThing, keptForThem, type Rec } from '@vidura/core';
import type { OnRoad, OnScreen, SeenRow } from '@vidura/assistant';
import { inCalendar, nameOf, outsider } from './answers/rows.ts';
import { ASIDE } from './answers/bell.ts';
import { appsNow } from './apps.ts';
import type { Command, Go, In, Out, ViewName } from './api.ts';
import { happening } from './commands.ts';
import { spoken } from './format.ts';
import { hushed } from './hush.ts';
import { isQuiet, unsaid } from './quiet.ts';
import type { Ctx } from './views/types.ts';

/** Pages of which nothing goes: what is sealed, keys and devices, what others wrote, and the page with people to call. */
const SHUT: ReadonlySet<string> = new Set<Go['to']>(['care', 'sealed', 'devices', 'device', 'groups', 'group', 'groupInvite', 'groupOut', 'join', 'leaves', 'reads', 'used', 'you']);
type Seen = { view: ViewName; out: unknown };
/** The answers that a page is drawn from. A place is called as its view is, so only the pages made of another one, or of two, are named here. */
export async function pageOf(here: Go, once: <K extends ViewName>(view: K, input: In<K>) => Promise<Out<K>>): Promise<Seen[]> {
  if (SHUT.has(here.to) || (here.to === 'tasks' && here.filter === 'shared')) return []; const { to, ...input } = here;
  if (here.to === 'track' && here.page === 'time') return [{ view: 'time', out: await once('time', {}) }];
  const first: Seen = { view: to as ViewName, out: await once(to as ViewName, input as never) }; if (here.to !== 'track' || (first.out as Out<'track'>).page !== 'money') return [first];
  // The question about mails stands on the page of money too.
  const mail = (await once('reads', {})).rows.find((r) => r.source === 'mail'); return [...(mail?.asks ? [{ view: 'reads' as const, out: { asks: { ...mail.asks, title: mail.asks.title ?? mail.waits } } }] : []), first];
}

type Bag = Record<string, unknown>;
interface Ask { text: string; of: Id[]; options: { label: string; does?: Command }[] }
interface Line { id?: string; name: string; more: string }
/** What a line is called, and what stands beside it. Nothing else is taken, so that a new field of a page goes nowhere by itself. */
const NAMES = ['name', 'title', 'label', 'text'], BESIDE = ['lead', 'time', 'when', 'day', 'value', 'of', 'right', 'amount', 'often', 'since', 'note', 'aim', 'text', 'line'];
/** Ways on, settings and drawings, and whatever is seen only after a tap. */
const PASSED: ReadonlySet<string> = new Set(['go', 'off', 'del', 'snooze', 'drawing', 'frame', 'strip', 'parts', 'tags', 'filters', 'pages', 'months', 'buttons', 'limits', 'hours', 'others', 'under', 'why', 'told', 'mailed', 'used', 'past', 'doubts', 'agree', 'mayGo', 'care', 'could', 'takes', 'forget', 'ways', 'weeks', 'mail', 'mails', 'parent', 'links', 'filed', 'rest']);
/** Pages that are not drawn in the order of their answer. What is not named comes after. */
const ORDER: { [K in ViewName]?: (keyof Out<K>)[] } = { goal: ['cards', 'todo', 'given', 'notes', 'memories'], track: ['groups', 'went', 'last', 'rows', 'coming'], line: ['doses', 'values', 'broke', 'kinds', 'list', 'asks'], person: ['memories', 'more', 'notes', 'coming'] };
const str = (x: unknown): string => (typeof x === 'string' ? x.trim() : ''), list = (x: unknown): Bag[] => (Array.isArray(x) ? x.filter((y): y is Bag => !!y && typeof y === 'object') : []);
const beside = (o: Bag, name: string): string => [...new Set(BESIDE.flatMap((k) => { const v = o[k], t = k === 'time' && v && typeof v === 'object' ? [str((v as Bag).from), str((v as Bag).to)].filter(Boolean).join(' to ') : str(o[k]); return t && t !== name ? [t] : []; }))].join(', ');
const options = (o: Bag, does: (key: string) => Command | undefined): Ask['options'] => list(o.options).map((x) => { const d = does(str(x.key)); return { label: str(x.label), ...(d ? { does: d } : {}) }; });

/** A question, and the command that each of its buttons sends. What cannot be taken back is never pressed by a sentence, so it has none. */
function asked(o: Bag, id: string): Ask | undefined {
  const a = (o.asks && !Array.isArray(o.asks) ? o.asks : o.paper !== undefined ? o : undefined) as Bag | undefined;
  if (a && Array.isArray(a.options)) {
    const text = [...new Set([str(o.title) || str(a.title), str(a.text)])].filter(Boolean).join(' '), of = Array.isArray(a.of) ? a.of as Id[] : id ? [id] : [];
    if (a.paper !== undefined) return { text, of, options: a.key === ASIDE ? options(a, () => undefined) : [...options(a, (option) => ({ do: 'paper', paper: str(a.paper), key: str(a.key), option })), ...(o.skip ? [{ label: str((o.skip as Bag).label), does: { do: 'paper' as const, paper: str(a.paper), key: str(a.key), option: 'skip' } }] : [])] };
    return { text, of, options: options(a, (key) => (a.check ? { do: 'check', id, right: key === 'right' } : { do: 'edit', id, set: { into: key } })) };
  }
  const ways = list(o.futures).filter((f) => f.key && f.label); if (ways.length) return { text: str(o.title), of: [], options: ways.map((f) => ({ label: str(f.label), does: { do: 'answer', id, key: str(f.key) } })) };
  return undefined;
}
/** Everything that is seen on a page, from the top. */
function look(out: unknown, view: ViewName): { asks: Ask[]; lines: Line[] } {
  const asks: Ask[] = [], lines: Line[] = [], into = (x: unknown, key: string): void => {
    if (Array.isArray(x)) { for (const y of x) into(y, key); return; } if (!x || typeof x !== 'object') return; const o = x as Bag, id = str(o.id);
    // The hour of a medicine, asked on top of today: its buttons are those of the sentence that left it open.
    if (key === 'asks' && id && Array.isArray(o.options)) { asks.push({ text: [str(o.said), str(o.text)].filter(Boolean).join(': '), of: [], options: options(o, (k) => ({ do: 'choose', turn: id, key: k })) }); return; }
    if (o.theirs || o.tone === 'theirs') { lines.push({ name: 'something in their calendar', more: str((o.time as Bag | undefined)?.from) || str(o.time) }); return; }
    if (o.daily || str(o.kind).startsWith('sleep')) return;     // on the week it steps back for the eye as well
    const q = asked(o, id); if (q) asks.push(q);
    if (!q || (o.asks && !o.futures && id)) { const by = NAMES.find((k) => str(o[k])), name = by ? str(o[by]) : '', more = [o.tick === 'done' && view === 'tasks' ? 'done' : '', beside(o, name)].filter(Boolean).join(' '); if ((name && (id || more)) || (!name && o.value && more)) lines.push({ ...(id ? { id } : {}), name, more }); }
    for (const [k, y] of Object.entries(o)) if (!PASSED.has(k) && k !== 'futures' && k !== 'question' && !(k === 'asks' && q)) into(y, k);
  };
  const o = out as Bag; if (view === 'turn') { into({ became: o.became, lists: o.lists }, ''); return { asks, lines }; }
  // Of the page itself Vidura's own sentence on top is enough: its name stands in front, and what is open on it is said first.
  const top = str(o.line); if (top) lines.push({ name: top, more: '' }); const first = (ORDER[view] ?? []) as string[]; for (const k of [...first, ...Object.keys(o).filter((x) => !first.includes(x))]) if (!PASSED.has(k)) into(o[k], k); return { asks, lines };
}

/** So far back a payment's name is looked for on the page, to put it under a sign. */
const BACK = 400;
/** The lines with the signs of the lists where they have one, and signs of their own where not. `press`: what each button does. */
export function onScreen(c: Ctx, here: Go, page: Seen[], on: OnRoad['is'], own: Id, said: string, mute: (s: string) => boolean): { screen: OnScreen; is: OnRoad['is']; press: Map<string, Command> } | undefined {
  const is: OnRoad['is'] = new Map(), press = new Map<string, Command>(), rows: SeenRow[] = [], had = new Set<string>(), apps = new Set(appsNow(c).map((x) => x.name));
  // A medicine is listed by its hours, and its own page is the line that these stand on.
  const by = new Map([...on].flatMap(([k, x]) => [...x.ids, ...(k[0] === 'M' ? x.ids.flatMap((id) => c.s.find(id)?.serves ?? []) : [])].map((id) => [id, k] as const)));
  const rec = (id: string | undefined): Rec | undefined => (id ? c.s.get(id) ?? happening(c, id) : undefined), paid = (h: Happening) => { const e = h.effects.filter((x) => x.kind === 'moves' && isMoney(x.unit)), held = e.find((x) => !x.thing.startsWith('place:') && c.s.find(x.thing)?.line?.kind === 'account') ?? e.find((x) => x.n! < 0); return held && h.act === 'do' && h.state === 'done' && !h.with && !h.lab && !isDose(c.s, h) ? { minor: held.n!, currency: held.unit!, day: h.when.day } : undefined; };
  const signOf = (r: Rec): string => { const t = by.get(r.id) ?? (isThing(r) ? undefined : by.get(r.thing ?? '')); if (t) return t; const k = `S${is.size + 1}`, p = isThing(r) ? undefined : paid(r); is.set(k, { ids: [r.id], name: isThing(r) ? r.name : nameOf(c.s, r), ...(p ? { paid: p } : {}) }); by.set(r.id, k); return k; };
  // What the calendar says goes nowhere, also where a sentence of ours on the page names it.
  const dates = [...new Set(c.s.between(addDays(c.today, -BACK), addDays(c.today, BACK)).filter((h) => inCalendar(h) && (h.text?.trim().length ?? 0) > 3).map((h) => h.text!.trim().slice(0, 90).toLowerCase()))], dated = (s: string): boolean => { const t = s.toLowerCase(); return dates.some((d) => t.includes(d)); };
  const add = (x: Line): void => {
    if (dated(`${x.name} ${x.more}`)) { rows.push({ name: 'something in their calendar', of: [] }); return; }
    const r = rec(x.id); if (apps.has(x.name) || r?.id === own || r?.id === c.w.me || (r && (r.sealed || goesBy(r.id, 'address') || (!isThing(r) && inCalendar(r)) || (r.with && r.with !== c.w.me) || (isThing(r) ? keptForThem(r) && isQuiet(c, r) : hushed(r) || unsaid(c, r)) || outsider(c, r)))) return; if (!r && x.id && !x.more) return; if (!x.name && !x.more) return;
    const sign = r ? signOf(r) : undefined, key = `${sign ?? x.name} ${x.more}`; if (had.has(key) || (sign && !x.more && had.has(sign))) return; had.add(key); if (sign) had.add(sign); rows.push(mute(`${x.name} ${x.more}`) ? { ...(sign ? { sign } : {}), name: 'something that stays on the phone', of: [] } : { ...(sign ? { sign } : {}), name: x.name, ...(x.more ? { more: x.more } : {}), of: r ? [r.id] : [] });
  };
  const all = page.map((p) => look(p.out, p.view)), head = page.at(-1)?.out as Bag | undefined, id = 'id' in here ? here.id : undefined; if (!all.length) return undefined;
  // What is open comes first, then what is asked, then the rest from the top.
  if (id && here.to !== 'turn') add({ id, name: str(head?.title), more: ['open now', str(head?.text)].filter(Boolean).join(', ') });
  let n = 0; for (const q of all.flatMap((x) => x.asks)) {
    if (!q.text || mute(q.text) || dated(q.text)) continue; n++; const about = q.of.flatMap((x) => { const h = rec(x); return h && !isThing(h) && !inCalendar(h) ? [signOf(h)] : []; }); rows.push({ head: `Q${n} asks${about.length ? `, about ${about.join(' and ')}` : ''}`, name: q.text, of: q.of });
    for (const x of q.of) { const h = rec(x); if (h && !isThing(h)) { const p = paid(h); add({ id: x, name: nameOf(c.s, h), more: [p && `${c.f.money(Math.abs(p.minor), p.currency)} ${p.minor > 0 ? 'came in' : 'went out'}`, spoken(c.f, h.when.day, c.today)].filter(Boolean).join(', ') }); } }
    for (const [i, o] of q.options.slice(0, 20).entries()) { const k = `Q${n}${String.fromCharCode(97 + i)}`; if (o.does) { press.set(k, o.does); is.set(k, { ids: [], name: o.label }); } rows.push({ ...(o.does ? { sign: k } : {}), name: o.label, of: [] }); }
  }
  for (const x of all.flatMap((y) => y.lines)) add(x);
  // A name that a bank wrote goes under a sign. Where the sentence has a word of it, "the Sharma one", that name goes as it stands, or nobody would find it. Their own never does.
  const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{M}]{3,}/gu) ?? [], saying = new Set(words(said)), mine = new Set(words(`${c.s.find(c.w.me)?.name ?? ''} ${c.address}`)), told = rows.map((x) => `${x.name} ${x.more ?? ''}`).join('\n').toLowerCase(), hide = new Set<string>(), kinds = new Set([...c.s.things('line')].filter((t) => t.line?.kind === 'spend').map((t) => t.name)); for (const h of c.s.between(addDays(c.today, -BACK), addDays(c.today, 2))) if (h.via === 'read' && h.effects.some((e) => e.kind === 'moves' && isMoney(e.unit))) for (const n of new Set([h.text ?? '', nameOf(c.s, h)])) if (n && !kinds.has(n) && told.includes(n.toLowerCase()) && (h.effects.some((e) => e.thing.startsWith('place:')) || words(n).some((w) => mine.has(w)) || !words(n).some((w) => saying.has(w)))) hide.add(n);
  for (const t of c.s.things('line')) for (const e of t.ends ?? []) if (e.length > 2 && told.includes(e.toLowerCase())) hide.add(e);
  return { screen: { page: [page.at(-1)!.view === 'time' ? 'time' : here.to === 'track' ? str(head?.page) || here.to : here.to, here.to === 'turn' ? '' : str(head?.title)].filter(Boolean).join(', '), rows, hide: [...hide] }, is, press };
}
