// What the small window says of today. No browser and no clock in here.
import { appOfSite } from '@vidura/phone/site-apps';
import { guessOf } from '../../../packages/engine/src/app-words.ts';
import type { Seen, Word } from './keep.ts';

export interface Group { word: 'takes' | 'useful'; ms: number; sites: { site: string; ms: number }[] }
export interface Today { line: string; groups: Group[] }
/** So many sites of each stand there. The rest is in the sum. */
export const MOST = 4;
/** 48m, 2h 30m. What is shorter than a minute is not said to be nothing. */
export const long = (ms: number): string => { const m = Math.round(ms / 60_000); return ms < 60_000 ? '<1m' : m < 60 ? `${m}m` : m % 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : `${m / 60}h`; };
const spoken = (ms: number): string => { if (ms < 60_000) return 'less than a minute'; const m = Math.round(ms / 60_000), h = Math.floor(m / 60), n = (x: number, w: string) => `${x} ${w}${x === 1 ? '' : 's'}`; return h ? `${n(h, 'hour')}${m % 60 ? ` ${n(m % 60, 'minute')}` : ''}` : n(m, 'minute'); };
const wordOf = (site: string, words: Record<string, Word>): Word => { if (Object.hasOwn(words, site)) return words[site]; const a = appOfSite(site); return guessOf(a.id, a.kind); };

export function today(s: Seen, from: number, to: number): Today {
  if (!s.on) return { line: 'Open Vidura and connect screen time. Until then I count nothing.', groups: [] };
  const cut = (a: number, b: number) => { const by = new Map<string, number>(); for (const [site, x, y] of s.all) { const ms = Math.min(y, b) - Math.max(x, a); if (ms > 0) by.set(site, (by.get(site) ?? 0) + ms); } return by; };
  const by = cut(from, to), group = (word: Group['word']): Group => { const sites = [...by].filter(([site]) => wordOf(site, s.told.words) === word).map(([site, ms]) => ({ site, ms })).sort((a, b) => b.ms - a.ms || (a.site < b.site ? -1 : 1)); return { word, ms: sites.reduce((n, x) => n + x.ms, 0), sites }; };
  const groups = [group('takes'), group('useful')].filter((g) => g.ms >= 1000), takes = groups.find((g) => g.word === 'takes');
  // What stands under neither word was counted all the same, and that is said: "nothing" is only for a day with nothing.
  const all = [...by.values()].reduce((n, x) => n + x, 0), much = spoken(all); if (!takes) return { line: !all ? 'Nothing counted yet today.' : `${much.charAt(0).toUpperCase()}${much.slice(1)} today, none of it on sites that take your time.`, groups };
  // The hours of work are told by Vidura, for the day it was last open. Where they are not known, the day stands there.
  const work = new Map<string, number>(); for (const [a, b] of s.told.work) for (const [site, ms] of cut(Math.max(a, from), Math.min(b, to))) work.set(site, (work.get(site) ?? 0) + ms);
  const top = takes.sites.map((x) => ({ site: x.site, ms: work.get(x.site) ?? 0 })).sort((a, b) => b.ms - a.ms)[0], one = top.ms >= 60_000 ? top : takes.sites[0];
  return { line: `${appOfSite(one.site).name} had ${spoken(one.ms)} ${one === top ? 'of your workday' : 'today'}.`, groups };
}
