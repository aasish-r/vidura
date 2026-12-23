// How each persona holds the thing: where and when they open it first, on what, and how quick their fingers and eyes are. Who they are stands in docs/personas.
/** `opens`: their own clock at the first open. `reads`: words a second. `types`: letters a second. `slow`: how many times slower their phone is than this machine. `net`: kilobits a second and milliseconds. */
const phone = { width: 390, height: 780 }, 
  // What the phone calls itself. Without it the app takes the stage's browser for a computer, and speaks of its lock and its PIN.
  agent = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', usual = { device: 'phone', size: phone, reads: 4, types: 4, agent };
export const PEOPLE = {
  dani: { ...usual, zone: 'America/Chicago', locale: 'en-US', opens: '2027-01-10T00:50', reads: 6, types: 6, dark: true },
  grace: { ...usual, zone: 'Africa/Nairobi', locale: 'en-KE', opens: '2027-01-04T13:20', size: { width: 360, height: 740 }, slow: 2, net: [1600, 150] },
  ingrid: { ...usual, zone: 'Europe/Oslo', locale: 'nb-NO', opens: '2027-01-08T19:30', reads: 5, types: 5 },
  kabir: { ...usual, zone: 'Asia/Kolkata', locale: 'en-IN', opens: '2027-01-12T23:40', size: { width: 360, height: 740 }, types: 6, slow: 4, net: [1600, 150], dark: true },
  nadia: { ...usual, zone: 'Europe/London', locale: 'en-GB', opens: '2027-01-11T18:10' },
  rosa: { ...usual, zone: 'America/Mexico_City', locale: 'es-MX', opens: '2027-01-11T20:20', size: { width: 360, height: 740 }, types: 3, slow: 2 },
  shanta: { ...usual, zone: 'Asia/Kolkata', locale: 'en-IN', opens: '2027-01-11T10:15', reads: 1.5, types: 1, text: 2 },
  thiago: { ...usual, zone: 'America/Sao_Paulo', locale: 'pt-BR', opens: '2027-01-18T14:35', slow: 2 },
};
/** Three of them get a second device. `day`: on which day of the play. `at`: when, on their own clock. Why, in their life, stands in docs/personas under "The second device", and they hear it on that day and not before.
 *  `old`: whether the first one is still at hand. `gives`: somebody else gets it afterwards, so nothing may be left on it. `keeper`: who keeps a passkey there. `same`: the same account as before, so a passkey that was made comes along. `own`: another maker's, which has none yet. `none`: a shared computer. `from`: how they get to the page. */
export const SECOND = {
  dani: { day: 2, at: '2027-01-11T11:15', kind: 'a new phone', old: false, keeper: 'same', from: 'message' },
  rosa: { day: 3, at: '2027-01-13T10:30', kind: 'a computer', old: true, keeper: 'none', from: 'address', device: 'laptop', agent: undefined, size: { width: 1360, height: 768 }, slow: undefined, text: undefined },
  thiago: { day: 3, at: '2027-01-20T18:20', kind: 'an iPhone', old: true, gives: true, keeper: 'own', from: 'message', size: { width: 390, height: 664 }, slow: undefined, agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' },
};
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
  return file.replace(/^## The second device[\s\S]*?(?=^## |(?![\s\S]))/m, '').replace(/^## Starting records[\s\S]*$/m, '').replace(/^## Five tasks[\s\S]*?(?=^## |(?![\s\S]))/m, '').trim();
}
/** What they are told on the day of the second device: what happened in their life, and nothing about how it is done. */
export const happens = (file) => /^## The second device\s*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(file)?.[1].trim();
/** What a page of notes has to hold before somebody may stop. A mark out of ten says nothing, so none is taken. */
export const HEADS = ['What I tried', 'What happened', 'Where I got stuck, and for how long', 'One thing I liked', 'One thing I would tell a friend about', 'Would I open it again tomorrow'];
export function missing(notes) {
  const out = HEADS.filter((h) => !new RegExp(`^#+ ${h}\\??\\s*\\n+\\s*\\S`, 'mi').test(notes) || new RegExp(`^#+ ${h}\\??\\s*\\n+#`, 'mi').test(notes)).map((h) => `There is nothing under "${h}".`);
  if (/\b\d+(?:[.,]\d+)?\s*(?:\/|out of|von|de)\s*(?:5|10|100)\b|★|⭐/i.test(notes)) out.push('Please no mark and no stars. Say it in words.');
  return out;
}
