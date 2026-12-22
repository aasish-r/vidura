// On which days: "every Monday and Thursday", "every day but Sunday", "every other day", "from Monday", "until Friday", in the languages we read.
// The person's own words decide it and no reader, because one act of a model has room for one day. What stands here is read word for word; what does not is nobody's guess.
// No native speaker has read this list.
import { addDays, type Day, dow } from '@vidura/core';
import type { Deed } from './acts.ts';
import { bare } from './daywords.ts';
import { later } from './later.ts';

/** `on`: the days of the week, 0 = Sunday. `every`: each so many days. `from`, `until`: the first and the last day. */
export interface Rhythm { on?: number[]; every?: number; from?: Day; until?: Day }
/** `rest`: the sentence without the words that said it. */
export interface Said extends Rhythm { rest: string }

/** The days by their names, from the platform itself, with the ways people shorten, double and spell them. `many`: a form that means each of them. */
const dayNames = later((): Map<string, number> => {
  const out = new Map<string, number>(), add = (w: string, i: number) => { const b = bare(w); if (b.length > 2 && !out.has(b)) out.set(b, i); };
  for (const code of 'en hi mr te ta kn ml bn gu pa or ur es pt fr de it nl sv da fi pl cs hu ro ru uk el tr'.split(' ')) for (let i = 0; i < 7; i++) { const w = new Intl.DateTimeFormat(code, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2026, 11, 20 + i)).split(/[\s-]/)[0]; if (w.length > 3) add(w, i); }
  ['sun ravivar raviwar itvaar itwar itvar aaditvar adivaram domingo domenica', 'mon somvar somwar somavaram lunedi segunda', 'tue tues mangalvar mangalwar mangal mangalavaram martedi terca', 'wed weds budhvar budhwar budh budhavaram mercoledi quarta', 'thu thur thurs guruvar guruwar veervar brihaspativar guruvaram giovedi quinta', 'fri shukravar shukrawar shukra sukravaram venerdi sexta', 'sat shanivar shaniwar shanivaram sabado sabato'].forEach((all, i) => { for (const w of all.split(' ')) add(w, i); });
  return out;
});
const MANY: [RegExp, string][] = [[/^(.+(?:day|di|dag|tag))s$/, '$1'], [/^(sunday|monday|tuesday|wednesday|thursday|friday|saturday|domingo|sabado|segunda|terca|quarta|quinta|sexta|dimanche|sabato)s$/, '$1'], [/^(.+dag)en$/, '$1'], [/^(sun|mon|tue|wed|thu|fri|sat)s$/, '$1']], ALWAYS = /^(?:lunes|martes|miercoles|jueves|viernes)$/;
const dayOf = (w: string): { i: number; many: boolean } | undefined => { const all = dayNames(), b = bare(w), i = all.get(b); if (i !== undefined) return { i, many: false }; for (const [re, as] of MANY) { const one = b.replace(re, as), n = one === b ? undefined : all.get(one); if (n !== undefined) return { i: n, many: true }; } return undefined; };

const DAY = String.raw`(?:D\d)`, ART = String.raw`(?:on|the|los|el|las|le|la|les|am|an|den|os|o|as|aos|nos|no|na|nas|di|il|i|ai) `, AND = String.raw`(?: ,)?(?: (?:and|or|y|e|et|und|o|ou|oder|aur|ya|mariyu|matrum|marrum|mattu|&|\/))?`, LIST = `${DAY}(?:${AND} (?:${ART})?${DAY})*`;
const NOT = '(?:but not|but never|and not|and never|not|never|except for|except|excluding|apart from|other than|but|menos|excepto|salvo|exceto|sauf|pas|ausser|aber nicht|nicht|tranne|eccetto|non|nunca|jamais|mai|behalve|no(?= (?:los|el) ))', OFF = String.raw`(?: (?:ko|ke|ka|din|nu))*(?: (?:nahi+n?|na+hi+n?|chh?o[dr]\w*|mat|band|vad+u|tap+a|beda|venda))(?: (?:kar|ke|karke|siva+y))?`;
const EACH = '(?:only on|every|each|only|just|sirf|keval|har|nur|solo|somente|apenas|seulement|cada|todos los|todas las|todos os|todas as|toda|todo|chaque|tous les|toutes les|jeden|jede|jedes|ogni|tutti i|tutte le|prati|elke|iedere)', COUNT: Record<string, number> = { two: 2, second: 2, other: 2, alternate: 2, three: 3, third: 3, four: 4, dos: 2, tres: 3, dois: 2, deux: 2, trois: 3, zwei: 2, zweiten: 2, drei: 3, dritten: 3, due: 2, tre: 3, do: 2, doosre: 2, dusre: 2, teen: 3 };
const n = (w: string) => +w || COUNT[w] || 0, NUM = `(\\d|${Object.keys(COUNT).join('|')})`;
const re = (s: string) => new RegExp(`(?<=^| )(?:${s})(?= |$)`, 'g');
const DAILY = '(?:(?:every ?day|each day|daily|all days|roz|rozana|har din|har roz|todos los dias|cada dia|todos os dias|tous les jours|chaque jour|jeden tag|taglich|ogni giorno|tutti i giorni)(?: ,)? )?';
const SKIPS = re(`${DAILY}${NOT} (?:${ART})?(?:${ART})?(${LIST})|${DAILY}(${LIST})${OFF}(?: ${DAILY.replace(/\? \)\?$/, '? )?').trim()})?`), RANGE = re(`(?:${EACH} |from |von |de |del |du |da |dal )?(?:${ART})?(${DAY}) (?:to|through|thru|till|se|bis|a|al|ate|au|-|–) (?:${ART})?(${DAY})(?: tak)?`), ON = re(`(${EACH} )?(?:${ART})?(${LIST})(?: (?:ko|ke din))?( only)?`);
const EVERY = re(`(?:on )?(?:${NUM} days?(?= *$|(?= )))|(?:every|each) ${NUM} days?|(?:on )?alternate days?|ek din chh?o[dr]\\w*(?: (?:kar|ke))?(?: ek din)?|har ${NUM} din|cada ${NUM} dias|(?:un )?dia si (?:y )?(?:otro |un )?(?:dia )?no|dia sim (?:, )?dia nao|a cada ${NUM} dias|un jour sur ${NUM}|tous les ${NUM} jours|jeden ${NUM} tag|alle ${NUM} tage|ogni ${NUM} giorni|un giorno si e uno no|a giorni alterni`);
const WEEKDAYS = re('(?:(?:on|every) )?(?:the )?(?:weekdays?|working days?)'), WEEKENDS = re('(?:(?:on|every|at) )?(?:the )?weekends?|(?:los )?fines de semana|(?:nos |aos )?fins de semana|(?:le |les )?week ends?|am wochenende|(?:nel |nei )?weekend');
const FROM = re(`(?:from|starting|beginning|start|desde|a partir de|a partir del|a partir do|ab|dal|da|a partir du|des) (?:on )?(?:${ART})?(?:next )?(${DAY}|next week|tomorrow)(?: on| onwards?)?|(${DAY}) se(?: (?:shuru|le kar|lekar))?`), UNTIL = re(`(?:until|till|til|up to|hasta|ate|jusqu a|jusqu au|bis|fino a) (?:${ART})?(?:next )?(${DAY})|(${DAY}) tak`);

/** What the sentence says about its days, or nothing. Two answers that do not go together are none. */
export function rhythmIn(said: string, today: Day): Said | undefined {
  const at: { from: number; to: number }[] = [], many = new Set<number>(); let line = '';
  // Each word in small plain letters, and each day as one sign, with the place it came from.
  for (const m of said.matchAll(/[\p{L}\p{M}\p{N}:.]*[\p{L}\p{M}\p{N}]|[,&/–-]/gu)) { const d = dayOf(m[0]), w = d ? `D${d.i}` : bare(m[0]).replace(/[^\p{L}\p{N}:.,&/–-]/gu, ''); if (!w) continue; for (const x of w.split(' ')) { if (line) { line += ' '; at.push({ from: m.index, to: m.index }); } if (d?.many || (d && ALWAYS.test(bare(m[0])) && /(?:^| )los $/.test(line.endsWith(' ') ? line : `${line} `))) many.add(line.length); for (let i = 0; i < x.length; i++) at.push({ from: m.index, to: m.index + m[0].length }); line += x; } }
  const out: Rhythm = {}, cut: [number, number][] = [], days = (s: string) => [...s.matchAll(/D(\d)/g)].map((x) => +x[1]); let bad = false;
  const take = (r: RegExp, use: (m: RegExpExecArray) => boolean) => { for (const m of line.matchAll(r)) if (use(m)) { cut.push([at[m.index].from, at[m.index + m[0].length - 1].to]); line = `${line.slice(0, m.index)}${'#'.repeat(m[0].length)}${line.slice(m.index + m[0].length)}`; } };
  const only = (on: number[]) => { if (out.on || out.every) bad = true; out.on = [...new Set(on)].sort((a, b) => a - b); return true; }, next = (i: number) => addDays(today, ((i - dow(today) + 7) % 7) || 7); let off: number[] = [];
  take(EVERY, (m) => { const each = m.slice(1).map((x) => n(x ?? '')).find((x) => x) ?? 2; if (/^(?:on )?\d|^(?:two|three|four|dos|tres|do|teen|due|tre|deux|trois|zwei|drei) days/.test(m[0])) return false; if (out.every) bad = true; out.every = each; return each > 1; });
  take(SKIPS, (m) => { off = [...off, ...days(m[1] ?? m[2] ?? '')]; return true; });
  take(UNTIL, (m) => { if (out.until) bad = true; out.until = next(days(m[1] ?? m[2])[0]); return true; });
  take(RANGE, (m) => { const [a, b] = days(`${m[1]}${m[2]}`), all: number[] = []; for (let i = a; ; i = (i + 1) % 7) { all.push(i); if (i === b) break; } return only(all); });
  take(FROM, (m) => { if (out.from) bad = true; const x = m[1] ?? m[2]; out.from = x === 'next week' ? next(1) : x === 'tomorrow' ? addDays(today, 1) : next(days(x)[0]); return true; });
  take(WEEKDAYS, () => only([1, 2, 3, 4, 5])); take(WEEKENDS, () => only([0, 6]));
  // One day alone is a date, "on Monday", unless a word or its form says that it comes again.
  take(ON, (m) => { const all = days(m[2]), again = !!m[1] || !!m[3] || all.length > 1 || [...many].some((i) => i >= m.index && i < m.index + m[0].length); return again && only(all); });
  if (off.length) { if (out.every) bad = true; out.on = (out.on ?? [0, 1, 2, 3, 4, 5, 6]).filter((i) => !off.includes(i)); if (!out.on.length) bad = true; }
  if (bad || !cut.length) return undefined; if (out.on?.length === 7) delete out.on; if (out.from && out.until && out.until < out.from) out.until = addDays(out.until, 7);
  const rest = cut.sort((a, b) => b[0] - a[0]).reduce((s, [a, b]) => `${s.slice(0, a)} ${s.slice(b)}`, said).replace(/\s+([,.])/g, '$1').replace(/(?:\s*,)+\s*$/, '').replace(/\s+/g, ' ').trim(); return { ...out, rest };
}
/** The deed on the days that were said. They take the place of whatever a reader made of them. */
export function onDays(d: Deed, r: Rhythm | undefined): Deed {
  if (!r) return d; const { day: _, untilDay: __, ...when } = d.when, { days: ___, ...rest } = d;
  return { ...rest, repeat: r.on ? 'weekly' : 'daily', ...(r.on || r.every ? { days: { ...(r.on ? { on: r.on } : {}), ...(r.every ? { every: r.every } : {}) } } : {}), when: { ...when, ...(r.from ? { day: r.from } : {}), ...(r.until ? { untilDay: r.until } : {}) } };
}

type Tongue = { and: string; each(days: string): string; but(days: string): string; week: string; second: string; nth(n: number): string; from(day: string): string; until(day: string): string };
const WORDS: Record<string, Tongue> = {
  en: { and: 'and', each: (d) => `every ${d}`, but: (d) => `every day but ${d}`, week: 'Monday to Friday', second: 'every other day', nth: (n) => `every ${n} days`, from: (d) => `from ${d}`, until: (d) => `until ${d}` },
  hi: { and: 'aur', each: (d) => `har ${d}`, but: (d) => `${d} chhodkar roz`, week: 'Monday se Friday', second: 'ek din chhodkar', nth: (n) => `har ${n} din par`, from: (d) => `${d} se`, until: (d) => `${d} tak` },
  es: { and: 'y', each: (d) => `cada ${d}`, but: (d) => `cada día menos ${d}`, week: 'de lunes a viernes', second: 'un día sí y otro no', nth: (n) => `cada ${n} días`, from: (d) => `desde ${d}`, until: (d) => `hasta ${d}` },
  pt: { and: 'e', each: (d) => `cada ${d}`, but: (d) => `todos os dias menos ${d}`, week: 'de segunda a sexta', second: 'dia sim, dia não', nth: (n) => `a cada ${n} dias`, from: (d) => `a partir de ${d}`, until: (d) => `até ${d}` },
  fr: { and: 'et', each: (d) => `chaque ${d}`, but: (d) => `tous les jours sauf ${d}`, week: 'du lundi au vendredi', second: 'un jour sur deux', nth: (n) => `tous les ${n} jours`, from: (d) => `à partir de ${d}`, until: (d) => `jusqu'à ${d}` },
  de: { and: 'und', each: (d) => `jeden ${d}`, but: (d) => `jeden Tag außer ${d}`, week: 'Montag bis Freitag', second: 'jeden zweiten Tag', nth: (n) => `alle ${n} Tage`, from: (d) => `ab ${d}`, until: (d) => `bis ${d}` },
  it: { and: 'e', each: (d) => `ogni ${d}`, but: (d) => `ogni giorno tranne ${d}`, week: 'da lunedì a venerdì', second: 'un giorno sì e uno no', nth: (n) => `ogni ${n} giorni`, from: (d) => `da ${d}`, until: (d) => `fino a ${d}` },
};
/** The same turned back into words, so that a button and a line say all that is filed: "every Monday and Thursday, until Friday 25 December". `day` writes one date. */
export function rhythmText(r: Rhythm, code: string, day: (d: Day) => string): string {
  const w = WORDS[code] ?? WORDS.en, tongue = w === WORDS.en || code === 'hi' ? 'en-GB' : code, name = (i: number) => new Intl.DateTimeFormat(tongue, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2026, 11, 20 + i));
  const list = (all: number[]) => { const x = [...all].sort((a, b) => (a || 7) - (b || 7)).map(name); return x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} ${w.and} ${x.at(-1)}`; }, on = r.on, week = !!on && on.length === 5 && !on.includes(0) && !on.includes(6);
  const main = r.every && r.every > 1 ? r.every === 2 ? w.second : w.nth(r.every) : !on ? '' : week ? w.week : on.length === 6 ? w.but(list([0, 1, 2, 3, 4, 5, 6].filter((i) => !on.includes(i)))) : w.each(list(on));
  return [main, r.from && w.from(day(r.from)), r.until && w.until(day(r.until))].filter(Boolean).join(', ');
}
