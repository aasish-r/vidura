// "Give me everything", as two files made on this device. One is a page a person can read in any browser, years from now, without Vidura.
// The other holds the same records whole, for another program, with the files that were handed over.
import { addDays, type Happening, type Id, type Thing } from '@vidura/core';
import { cameTo, nameOf, ruleText } from './answers/rows.ts';
import { standingText } from './answers/standing.ts';
import type { Mistake } from './fault.ts';
import { replyOf } from './reply.ts';
import type { Ctx } from './views/types.ts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TITLES: [Thing['role'], string][] = [['goal', 'Goals'], ['project', 'Projects'], ['task', 'Tasks'], ['rhythm', 'What repeats'], ['line', 'Lines and accounts'], ['known', 'What Vidura knows'], ['person', 'People'], ['note', 'Notes'], ['question', 'Questions'], ['file', 'Files'], ['card', 'Cards kept on a page'], ['group', 'Groups'], ['helper', 'Helpers'], ['place', 'Places'], ['service', 'Services'], ['side', 'Sides']];

const NOT = 'could not be written here. The other file, for programs, holds it whole';

export function book(at: Ctx): string {
  // On a page of the app a record with a unit that is none is set aside (064). Here everything is asked for, so it is written as it stands, and never keeps the rest from being written.
  const money: Ctx['f']['money'] = (n, unit, o) => (/^[A-Z]{3}$/i.test(unit) ? at.f.money(n, unit, o) : `${n} ${unit}`), c: Ctx = { ...at, f: { ...at.f, money } };
  const things = [...c.s.things()].sort((a, b) => ((a.made ?? '') + a.name + a.id < (b.made ?? '') + b.name + b.id ? -1 : 1)), days = new Map<string, Happening[]>(), date = (d: string) => c.f.day(d, { long: true, from: addDays(d, -400) });
  for (const h of [...c.s.haps()].sort((a, b) => ((a.when.start ?? a.when.day) + a.id < (b.when.start ?? b.when.day) + b.id ? -1 : 1))) days.set(h.when.day, [...days.get(h.when.day) ?? [], h]);
  const facts = (t: Thing) => [t.state && t.state !== 'open' ? t.state : '', t.due ? `due ${date(t.due.day)}` : '', t.rule ? ruleText(c, t.rule) : '', t.line ? standingText(c, t) ?? '' : '', t.parent ? c.s.find(t.parent)?.name ?? '' : '', t.sealed ? 'sealed: the value is not in this file' : ''].filter(Boolean).join(' · ');
  // One record that no code of ours can put into words stands there with its name, and never keeps the rest from being written.
  const or = (make: () => string, name: string) => { try { return make(); } catch { return `<li>${esc([name, NOT].filter(Boolean).join(' · '))}</li>`; } };
  const known = new Set(TITLES.map(([r]) => r)), groups: [string, Thing[]][] = [...TITLES.map(([r, title]) => [title, things.filter((t) => t.role === r)] as [string, Thing[]]), ['Other', things.filter((t) => !known.has(t.role))]];
  // The whole line is escaped and not its parts, so that no part can be forgotten.
  const line = (h: Happening) => or(() => `<li>${esc([h.when.start ? c.f.clock(h.when.start) : '', h.act === 'said' ? `You said: “${h.text ?? ''}”` : nameOf(c.s, h) || h.act, h.state === 'done' ? cameTo(c, h) ?? '' : h.state, h.act === 'said' && replyOf(h)?.line ? `Vidura: ${replyOf(h)!.line!}` : ''].filter(Boolean).join(' · '))}</li>`, h.text ?? '');
  const row = (t: Thing) => or(() => `<li><b>${esc(t.name)}</b> <small>${esc(facts(t))}</small>${t.text && t.text !== t.name && !t.sealed ? `<p>${esc(t.text)}</p>` : ''}</li>`, t.name);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><meta name="viewport" content="width=device-width"><title>Everything Vidura keeps</title><style>body{font:16px/1.5 system-ui;max-width:44rem;margin:2rem auto;padding:0 1rem}small{color:#555}p{white-space:pre-wrap;margin:.2rem 0}</style>
<h1>Everything Vidura keeps</h1><p>Written on ${esc(date(c.today))}. Sealed values are not in this file. The files you handed over are in the other one, for programs, which holds every detail.</p>
${groups.filter(([, ts]) => ts.length).map(([title, ts]) => `<h2>${title}</h2><ul>${ts.map(row).join('\n')}</ul>`).join('\n')}
<h2>Day by day</h2>${[...days].map(([d, hs]) => `<h3>${esc(date(d))}</h3><ul>${hs.map(line).join('\n')}</ul>`).join('\n')}</html>`;
}

/** Files are text here, and text of this size still opens on a phone. */
const MOST = 60_000_000;
const base64 = (b: Uint8Array): string => { let out = ''; for (let i = 0; i < b.length; i += 24_576) out += btoa(String.fromCharCode(...b.subarray(i, i + 24_576))); return out; };
/** Every record as it is kept, and every file. `app`: which version wrote it. `mistakes`: our own last ones on this device, for whoever is asked to look. `left` names the files that did not fit, so that nothing is missing in silence. */
export function data(c: Ctx, bytes: (id: Id) => Uint8Array | undefined, ours: { made?: string; mistakes: Mistake[] }): string {
  let room = MOST; const files: { id: Id; name: string; type: string; base64: string }[] = [], left: string[] = [];
  for (const t of c.s.things('file')) { const b = bytes(t.id); if (!b) continue; if (b.length > room) { left.push(t.name); continue; } room -= b.length; files.push({ id: t.id, name: t.name, type: t.file?.type ?? '', base64: base64(b) }); }
  return JSON.stringify({ what: 'Everything Vidura keeps', written: c.now, version: 1, ...(ours.made ? { app: ours.made } : {}), ...(ours.mistakes.length ? { mistakes: ours.mistakes } : {}), sealed: 'Sealed values are not in this file.', records: [...c.s.recs.values()].filter((r) => !r.gone).map((r) => ('locked' in r ? { ...r, locked: undefined } : r)), files, ...(left.length ? { left } : {}) }, null, 1);
}
