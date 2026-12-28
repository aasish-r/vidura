// How each persona holds the thing: where and when they open it first, on what, and how quick their fingers and eyes are. Who they are stands in docs/personas.
/** `opens`: their own clock at the first open. `reads`: words a second. `types`: letters a second. `slow`: how many times slower their phone is than this machine. `net`: kilobits a second and milliseconds.
 *  `helped`: who got them in, as somebody does for a grandmother: the Google account and how to be addressed, and nothing after that.
 *  `blind`: they get no picture, only what is read aloud. `code`: a word that the code in their link opens. Medicines are closed for whoever has a link without it: most meet that, and three meet the open door. */
const phone = { width: 390, height: 780 }, 
  // What the phone calls itself. Without it the app takes the stage's browser for a computer, and speaks of its lock and its PIN.
  agent = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', usual = { device: 'phone', size: phone, reads: 4, types: 4, agent }, india = { ...usual, zone: 'Asia/Kolkata', locale: 'en-IN' };
export const PEOPLE = {
  dani: { ...usual, zone: 'America/Chicago', locale: 'en-US', opens: '2027-01-10T00:50', reads: 6, types: 6, dark: true },
  grace: { ...usual, zone: 'Africa/Nairobi', locale: 'en-KE', opens: '2027-01-04T13:20', size: { width: 360, height: 740 }, slow: 2, net: [1600, 150] },
  ingrid: { ...usual, zone: 'Europe/Oslo', locale: 'nb-NO', opens: '2027-01-08T19:30', reads: 5, types: 5 },
  kabir: { ...usual, zone: 'Asia/Kolkata', locale: 'en-IN', opens: '2027-01-12T23:40', size: { width: 360, height: 740 }, types: 6, slow: 4, net: [1600, 150], dark: true },
  nadia: { ...usual, zone: 'Europe/London', locale: 'en-GB', opens: '2027-01-11T18:10' },
  rosa: { ...usual, zone: 'America/Mexico_City', locale: 'es-MX', opens: '2027-01-11T20:20', size: { width: 360, height: 740 }, types: 3, slow: 2 },
  shanta: { ...usual, zone: 'Asia/Kolkata', locale: 'en-IN', opens: '2027-01-11T10:15', reads: 1.5, types: 1, text: 2, code: 'medicines', helped: 'Anjali, your daughter, over a video call' },
  thiago: { ...usual, zone: 'America/Sao_Paulo', locale: 'pt-BR', opens: '2027-01-18T14:35', slow: 2 },
  // The ten who came on 27 December: most live in India, as the first real ones do, and they use it for weeks, now and then, or once.
  padma: { ...india, opens: '2027-01-04T10:40', slow: 2, net: [4000, 80] },
  leela: { ...india, opens: '2027-01-01T09:30', size: { width: 412, height: 880 }, reads: 5, types: 3, code: 'medicines' },
  farhan: { ...india, opens: '2027-01-05T22:10', size: { width: 412, height: 880 }, reads: 6, types: 7, dark: true },
  joseph: { ...india, opens: '2027-01-04T20:40', size: { width: 360, height: 740 }, reads: 2, types: 1.5, slow: 4, net: [800, 300], text: 1.3 },
  sameer: { ...india, opens: '2027-01-11T19:50', reads: 9, types: 6, blind: true },
  kavya: { ...india, opens: '2027-01-13T21:20', reads: 6, types: 6 },
  imran: { ...india, opens: '2027-01-18T15:20', size: { width: 360, height: 740 }, reads: 3, types: 3, slow: 2 },
  sneha: { ...india, opens: '2027-01-15T19:20', reads: 5, types: 6, dark: true },
  baldev: { ...india, opens: '2027-01-10T11:00', reads: 0.8, types: 0.7, text: 1.5, helped: 'Jas, your grandson, who is with you today', called: 'Sir' },
  devika: { ...india, opens: '2027-01-03T16:30', types: 4, slow: 2, code: 'medicines' },
};
/** What they speak at home, for whoever plays them. Without it a played Shanta gave her interview in German. */
export const SPEAKS = { dani: 'English, with a word of Spanish now and then', grace: 'English and Swahili, mixed', ingrid: 'English, with a Norwegian word where none other fits', kabir: 'Hindi and English mixed, in Latin letters', nadia: 'English', rosa: 'Spanish', shanta: 'plain English, with a word of Marathi or Hindi now and then', thiago: 'Portuguese of Brazil',
  padma: 'Telugu and English mixed, in Latin letters', leela: 'English, in full sentences', farhan: 'English, short, with a word of Hindi now and then', joseph: 'short, simple English with a word of Malayalam now and then', sameer: 'English, in full sentences', kavya: 'English, short', imran: 'Hindi in Latin letters', sneha: 'Hindi and English mixed, in Latin letters', baldev: 'simple English with Punjabi words, in Latin letters', devika: 'English, and Hindi in Latin letters when it hurts' };
/** Whose file says that they have nothing against an AI service. The lead wants at least two of the six to meet the real one. They may still say no, and the page then says so. */
export const WILLING = ['grace', 'rosa', 'thiago'];
/** Four of them get a second device. `day`: on which day of the play. `at`: when, on their own clock. Why, in their life, stands in docs/personas under "The second device", and they hear it on that day and not before.
 *  `old`: whether the first one is still at hand. `gives`: somebody else gets it afterwards, so nothing may be left on it. `keeper`: who keeps a passkey there. `same`: the same account as before, so a passkey that was made comes along. `own`: another maker's, which has none yet. `none`: a shared computer. `from`: how they get to the page. */
export const SECOND = {
  dani: { day: 2, at: '2027-01-11T11:15', kind: 'a new phone', old: false, keeper: 'same', from: 'message' },
  rosa: { day: 3, at: '2027-01-13T10:30', kind: 'a computer', old: true, keeper: 'none', from: 'address', device: 'laptop', agent: undefined, size: { width: 1360, height: 768 }, slow: undefined, text: undefined },
  farhan: { day: 3, at: '2027-01-08T23:30', kind: 'your laptop', old: true, keeper: 'own', from: 'message', device: 'laptop', agent: undefined, size: { width: 1360, height: 850 }, slow: undefined },
  thiago: { day: 3, at: '2027-01-20T18:20', kind: 'an iPhone', old: true, gives: true, keeper: 'own', from: 'message', size: { width: 390, height: 664 }, slow: undefined, agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' },
};
/** Who shares something with somebody. The other one is played by a script and not by a model: he comes in when he gets the link, says what stands there, and does one or two things a day. */
export const WITH = { kavya: { name: 'Nikhil', first: ['Add bulbs to our list'], later: ['Add garbage bags to our list'] } };
/** Any of them may sit down at a computer as well. */
export const LAPTOP = { device: 'laptop', agent: undefined, size: { width: 1360, height: 850 }, slow: undefined };

/** The moment when a clock on the wall in `zone` shows this. */
export function moment(local, zone) {
  const want = Date.parse(`${local}:00Z`); let at = want;
  for (let i = 0; i < 3; i++) at += want - wall(at, zone);
  return at;
}
/** What the wall shows at this moment, as if it were UTC. */
function wall(at, zone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(at).map((x) => [x.type, x.value]));
  return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
}
export const shows = (at, zone) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(at);
/** "40m", "9h", "3d", or a moment on their own wall such as "2027-01-12 07:30". Time only goes forward. */
export function later(now, words, zone) {
  const by = /^(\d+)\s*(m|h|d)$/.exec(words.trim()), at = by ? now + by[1] * { m: 6e4, h: 36e5, d: 864e5 }[by[2]] : /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d$/.test(words.trim()) ? moment(words.trim().replace(' ', 'T'), zone) : Number.NaN;
  if (Number.isNaN(at)) throw new Error('Say how much later, such as 40m, 9h or 2d, or a day and an hour, such as "2027-01-12 07:30".');
  if (at <= now) throw new Error('That moment has gone by already.');
  return at;
}

/** The person as they may know themselves: without the records, without what the test waits for, and without a word about us. */
export function self(file) {
  return file.replace(/^## The second device[\s\S]*?(?=^## |(?![\s\S]))/m, '').replace(/^## Starting records[\s\S]*$/m, '').replace(/^## Five tasks[\s\S]*?(?=^## |(?![\s\S]))/m, '').replace(/^## In between[\s\S]*?(?=^## |(?![\s\S]))/m, '').trim();
}
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** Their week, day by day, as their file tells it: `{ weekday, at, text }`. `at` is missing where the file names no hour, as on a day when they do not open it. */
export function week(file) {
  const part = /^## A week with Vidura\s*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(file)?.[1] ?? '';
  return part.split('\n').flatMap((l) => { const m = /^- \*\*(\w+)([^*]*)\*\*\s*(.*)$/.exec(l), d = m ? DAYS.indexOf(m[1]) : -1; return d < 0 ? [] : [{ weekday: d, at: /\d\d:\d\d/.exec(m[2])?.[0], text: `${m[1]}${m[2]} ${m[3]}` }]; });
}
/** A story with dates, for whoever uses it for weeks, now and then, or once: `{ date, at, text }`. Empty for the eight whose file tells one week by its weekdays. */
export function story(file) {
  const part = /^## Their time with Vidura\s*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(file)?.[1] ?? '';
  return part.split('\n').flatMap((l) => { const m = /^- \*\*(\d{4}-\d\d-\d\d), (\w+), (\d\d:\d\d)([^*]*)\*\*\s*(.*)$/.exec(l); return m ? [{ date: m[1], weekday: DAYS.indexOf(m[2]), at: m[3], text: `${m[2]}, ${m[1]}, ${m[3]}${m[4]} ${m[5]}` }] : []; });
}
/** What they say to it in passing, on the days that nobody plays: `{ at, says }`. The stage says it for them, so that there is a life of weeks on record when they come back to it. */
export function between(file) {
  const part = /^## In between\s*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(file)?.[1] ?? '';
  return part.split('\n').flatMap((l) => { const m = /^- (\d{4}-\d\d-\d\d \d\d:\d\d) (".*")$/.exec(l); return m ? [{ at: m[1], says: m[2].slice(1, -1).split('" / "') }] : []; });
}
/** On how many days somebody plays them, when nobody says how many. */
export const daysOf = (file) => new Set(story(file).map((x) => x.date)).size || new Set(week(file).filter((x) => x.at).map((x) => x.weekday)).size;
/** The next day on which something happens in their week, after the day of `now`, which ends at four in the morning: when they take it out, and what stands there. What is only once in a week comes once. */
export function nextDay(file, now, zone) {
  const all = week(file), clock = new Date(wall(now, zone)).toISOString().slice(0, 16).replace('T', ' '), local = new Date(wall(now, zone) - 4 * 36e5);
  const told = story(file); if (told.length) { const today = local.toISOString().slice(0, 10), first = told.find((x) => x.date > today && `${x.date} ${x.at}` > clock); return first && { at: `${first.date} ${first.at}`, says: told.filter((x) => x.date === first.date).map((x) => x.text) }; }
  for (let i = 1; i <= 7; i++) { const day = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + i)), date = day.toISOString().slice(0, 10), of = all.filter((x) => x.weekday === day.getUTCDay() && x.at && `${date} ${x.at}` > clock); if (of.length) return { at: `${date} ${of.map((x) => x.at).sort()[0]}`, says: of.map((x) => x.text) }; }
  return undefined;
}
/** What stands in their week for the day and the hour it is now, and later that day. */
export const dayOfWeek = (file, now, zone) => { const local = new Date(wall(now, zone)), clock = local.toISOString().slice(11, 16); return (story(file).length ? story(file).filter((x) => x.date === local.toISOString().slice(0, 10)) : week(file)).filter((x) => x.weekday === local.getUTCDay() && x.at && x.at >= clock).map((x) => x.text); };
/** What they are told on the day of the second device: what happened in their life, and nothing about how it is done. */
export const happens = (file) => /^## The second device\s*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(file)?.[1].trim();
/** What a page of notes has to hold before somebody may stop. A mark out of ten says nothing, so none is taken. */
export const HEADS = ['What I tried', 'What happened', 'Where I got stuck, and for how long', 'One thing I liked', 'One thing I would tell a friend about', 'Would I open it again tomorrow'];
export function missing(notes) {
  const out = HEADS.filter((h) => !new RegExp(`^#+ ${h}\\??\\s*\\n+\\s*\\S`, 'mi').test(notes) || new RegExp(`^#+ ${h}\\??\\s*\\n+#`, 'mi').test(notes)).map((h) => `There is nothing under "${h}".`);
  if (/\b\d+(?:[.,]\d+)?\s*(?:\/|out of|von|de)\s*(?:5|10|100)\b|★|⭐/i.test(notes)) out.push('Please no mark and no stars. Say it in words.');
  return out;
}
