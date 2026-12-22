// "Export": everything Vidura keeps, as one page a person can read in any browser, years from now, without Vidura.
// The same records are at the end of the file as data, so that another program can read them too.
import { addDays, type Happening, type Thing } from '@vidura/core';
import { cameTo, nameOf, ruleText } from './answers/rows.ts';
import { standingText } from './answers/track.ts';
import type { Ctx } from './views/types.ts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TITLES: [Thing['role'], string][] = [['goal', 'Goals'], ['project', 'Projects'], ['task', 'Tasks'], ['rhythm', 'What repeats'], ['line', 'Lines and accounts'], ['known', 'What Vidura knows'], ['person', 'People'], ['note', 'Notes'], ['question', 'Questions'], ['file', 'Files'], ['card', 'Cards kept on a page'], ['group', 'Groups'], ['helper', 'Helpers'], ['place', 'Places'], ['service', 'Services'], ['side', 'Sides']];

export function book(c: Ctx): string {
  const things = [...c.s.things()].sort((a, b) => ((a.made ?? '') + a.name + a.id < (b.made ?? '') + b.name + b.id ? -1 : 1)), days = new Map<string, Happening[]>(), date = (d: string) => c.f.day(d, { long: true, from: addDays(d, -400) });
  for (const h of [...c.s.haps()].sort((a, b) => ((a.when.start ?? a.when.day) + a.id < (b.when.start ?? b.when.day) + b.id ? -1 : 1))) days.set(h.when.day, [...days.get(h.when.day) ?? [], h]);
  const facts = (t: Thing) => [t.state && t.state !== 'open' ? t.state : '', t.due ? `due ${date(t.due.day)}` : '', t.rule ? ruleText(c, t.rule) : '', t.line ? standingText(c, t) ?? '' : '', t.parent ? c.s.find(t.parent)?.name ?? '' : '', t.sealed ? 'sealed: the value is not in this file' : ''].filter(Boolean).join(' · ');
  const known = new Set(TITLES.map(([r]) => r)), groups: [string, Thing[]][] = [...TITLES.map(([r, title]) => [title, things.filter((t) => t.role === r)] as [string, Thing[]]), ['Other', things.filter((t) => !known.has(t.role))]];
  const line = (h: Happening) => `<li>${[h.when.start ? c.f.clock(h.when.start) : '', h.act === 'said' ? `You said: “${esc(h.text ?? '')}”` : esc(nameOf(c.s, h) || h.act), h.state === 'done' ? cameTo(c, h) ?? '' : h.state].filter(Boolean).join(' · ')}</li>`;
  const data = JSON.stringify([...c.s.recs.values()].filter((r) => !r.gone).map((r) => ('locked' in r ? { ...r, locked: undefined } : r))).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Everything Vidura keeps</title><style>body{font:16px/1.5 system-ui;max-width:44rem;margin:2rem auto;padding:0 1rem}small{color:#555}p{white-space:pre-wrap;margin:.2rem 0}</style>
<h1>Everything Vidura keeps</h1><p>Written on ${esc(date(c.today))}. Sealed values are not in this file, and neither are the files you handed over.</p>
${groups.filter(([, ts]) => ts.length).map(([title, ts]) => `<h2>${title}</h2><ul>${ts.map((t) => `<li><b>${esc(t.name)}</b> <small>${esc(facts(t))}</small>${t.text && t.text !== t.name && !t.sealed ? `<p>${esc(t.text)}</p>` : ''}</li>`).join('\n')}</ul>`).join('\n')}
<h2>Day by day</h2>${[...days].map(([d, hs]) => `<h3>${esc(date(d))}</h3><ul>${hs.map(line).join('\n')}</ul>`).join('\n')}
<script type="application/json" id="records">${data}</script></html>`;
}
