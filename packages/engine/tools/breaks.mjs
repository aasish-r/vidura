// Tests of the tests: breaks one promise of the engine at a time and expects the test that guards it to fail. `node packages/engine/tools/breaks.mjs [words]`
// No file is changed: the fault is put in while Node loads the code, so several run side by side (team L1's way, .claude/skills/deliberate-breaks).
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

if (process.env.BREAK_ONE) {                                      // inside the test's own process: the one file is handed over broken, and this script goes no further
  const { url, from, to, seen } = JSON.parse(process.env.BREAK_ONE);
  registerHooks({ load: (u, context, next) => { const got = next(u, context); if (u.split('?')[0] !== url) return got; appendFileSync(seen, 'x'); return { ...got, source: String(got.source).replace(from, () => to) }; } });
} else {
  await main(process.argv[2] ?? '');
}

async function main(only) {
const root = path.resolve(import.meta.dirname, '../../..'), home = mkdtempSync(path.join(tmpdir(), 'breaks-')); process.on('exit', () => rmSync(home, { recursive: true, force: true }));
/** What is broken, in which file, what is replaced by what, and the test (its file, a part of its name) that must notice. */
const BREAKS = [
  ['words leave before a yes', 'packages/engine/src/host.ts', "m === 'yes' ? way!(job, input)", "m !== 'no' ? way!(job, input)", 'yes', 'before a yes nothing leaves'],
  ['words leave after a no', 'packages/engine/src/host.ts', "m === 'yes' ? way!(job, input)", "m !== 'ask' ? way!(job, input)", 'yes', 'a no is a no'],
  ['older words go with a later yes', 'packages/engine/src/turns.ts', 'filter((x) => waits(x) && !isHeld(x))) { const h = get(id); if (!h || !waits(h) || isHeld(h)) continue;', 'filter((x) => waits(x))) { const h = get(id); if (!h || !waits(h)) continue;', 'yes', 'with no way to a model'],
  ['what waited for the yes is not read', 'packages/engine/src/host.ts', 'turns.answered(cmd.on); readWaiting(); }', 'turns.answered(cmd.on); }', 'yes', 'is read at once after it'],
  ['a missing way is called a question', 'packages/engine/src/host.ts', "...(m === 'alone' ? {} : { model: m })", "model: m === 'alone' ? 'ask' as const : m", 'yes', 'with no way to a model'],
  ['what was read alone is called a guess', 'packages/assistant/src/turn.ts', "(got.why === 'unasked' || got.why === 'no' || got.why === 'alone')", 'false', 'yes', 'what the device can read alone'],
  ['a new person is not asked how to be addressed', 'packages/engine/src/host.ts', "'say' as const : 'hello' as const", "'say' as const : undefined", 'yes', 'the first minute'],
  ['a no does not end what waited before it', 'packages/engine/src/reply.ts', 'return !after ||', 'return true || !after ||', 'yes', 'a no ends what waited before it'],
  ['a yes that was taken back does not count', 'packages/engine/src/reply.ts', 'open && after === 1 && all.length === 1', 'open && after <= 3 && all.length === 3', 'yes', 'a no ends what waited before it'],
  ['a no that came from another device does not count', 'packages/engine/src/reply.ts', 'after === 1 && all.length === 1', 'after === 1', 'yes', 'a sentence said on one device after a no on another'],
  ['words said before a yes slip through in some order', 'packages/engine/src/reply.ts', 'return !after ||', 'return true || !after ||', 'yes', 'whatever the order'],
  ['a sentence is taken for a name', 'packages/engine/src/answers/first.ts', "return name && name.length <= 30 && !", "return name && name.length <= 30 || !", 'first', 'the answer may be typed'],
  ['the ways are in one order everywhere', 'packages/engine/src/answers/first.ts', 'SOUTH_ASIA.has(c.country) ? [...titles, name]', 'true ? [...titles, name]', 'first', 'Hello greets'],
  ['Hello does not say who it is for', 'packages/engine/src/lines.ts', ', and I am for adults, 18 and over', '', 'first', 'Hello greets'],
  ['an example needs a model', 'packages/engine/src/lines.ts', "'Count my headaches', 'What can you do?'],", "'Where did my money go this month?', 'What can you do?'],", 'first', 'every example works'],
  ['every answer is the first', 'packages/engine/src/answers/first.ts', "&& made(x.id).length) return false; } return true;", '&& !made(x.id)) return false; } return true;', 'first', 'the first sentence says'],
  ['a figure makes a second goal', 'packages/engine/src/deeds.ts', 'g = bare ?? this.thing(', 'g = this.thing(', 'first', 'a goal without a figure'],
  ['a tablet is missed before it was asked for', 'packages/engine/src/deeds.ts', '(late ? addDays(this.c.today, 1) : this.c.today)', 'this.c.today', 'first', 'a tablet has its own answer'],
  ['an offer comes back for ever', 'packages/engine/src/answers/first.ts', 'days.length < 2 && ', '', 'first', 'one offer under an answer'],
  ['two offers a day', 'packages/engine/src/answers/first.ts', " && !KEYS.some((k) => k !== key && daysOf(offered(c, k)).includes(c.today))", '', 'first', 'one offer under an answer'],
  ['an empty icon is offered to someone with a life here', 'packages/engine/src/answers/first.ts', 'if (!full(c)) return', 'if (true) return', 'first', 'the Home Screen is offered once'],
  ['the first evening has no page', 'packages/engine/src/answers/day.ts', "c.now.slice(11) >= '20:00' ?", "c.now.slice(11) >= '25:00' ?", 'first', 'the first evening closes'],
  ['Sunday evening plans the week that is over', 'packages/engine/src/deeds.ts', 'const last = dow(c.today) === 0 &&', 'const last = false &&', 'first', 'on Sunday evening'],
  ['a pattern may be fitted in two ways', 'packages/assistant/src/reader.ts', '(my |the |rest of )*', '(my |the |rest of |the rest of )*', '../assistant/long', 'keeps it busy'],
  ['a page is read as a request', 'packages/assistant/src/door.ts', 'text.length <= LONGEST', 'text.length > 0', '../assistant/long', 'a page is kept'],
  ['a title of an invitation has no end', 'packages/engine/src/inbox.ts', 's.length > 200', 's.length < 0', 'phone', 'somebody else wrote'],
  ['a title is read aloud', 'packages/assistant/src/confirm.ts', "if (kind) return `", "if (!kind) return `", '../assistant/turn', 'a choice with no connection still shows both futures'],
  ['a kept sentence goes on asking for a yes it has', 'packages/engine/src/turns.ts', "line = r.state === 'kept' ? without(", "line = r.state === 'reading' ? without(", 'yes', 'a kept sentence says why'],
  ['a sentence too old to be read is still promised', 'packages/engine/src/reply.ts', 'h.when.day < addDays(today, -WAITS_DAYS)', 'h.when.day < addDays(today, -9999)', 'yes', 'a kept sentence says why'],
  // The first look, while a long life is read
  ['the first look forgets what is still open', 'packages/engine/src/saved.ts', 'take("day = \'\'")', 'take("day = \'x\'")', 'look-first', 'the first look shows the same day'],
  ['the first look forgets what the days name', 'packages/engine/src/saved.ts', 'if (x) missing.add(x);', ';', 'look-first', 'the first look shows the same day'],
  ['a day outside the first look is drawn from half the records', 'packages/engine/src/look-first.ts', '&& d <= addDays(today, 8)', '', 'look-first', 'the first look shows the same day'],
  ['a sentence said while the records are read is lost', 'packages/engine/src/wire.ts', 'if (shut(shown)) refuse(m); else waiting.push(m);', 'if (shut(shown)) refuse(m);', 'look-first', 'while the records are read'],
  ['what was worked out before a change is kept after it', 'packages/core/src/store.ts', "this.note(key, c); this.stale(false);", "this.note(key, c);", '../core/kept', 'worked out again after it'],
  ['a part of the records says it is all of them', 'packages/engine/src/look-first.ts', 'return { status: { moment,', 'return { status: { ready: true, moment,', 'look-first', 'fifty thousand records'],
  ['a part of the records hands over the rings', 'packages/engine/src/wire.ts', "if (h.ask.k !== 'watch' ||", "if (h.ask.k === 'agenda') { tell({ k: 'draw', n: h.ask.n, out: { rings: [] } }); return; } if (h.ask.k !== 'watch' ||", 'look-first', 'fifty thousand records'],
  ['old values leave the history all at once', 'packages/engine/src/host.ts', 'const TIDY = 250;', 'const TIDY = 1e9;', 'look-first', 'after a long absence'],
  ['old values stay after the first piece', 'packages/engine/src/host.ts', 'if (out.length < TIDY) return;', 'return;', 'look-first', 'after a long absence'],
  ['the tidying goes on after the records went elsewhere', 'packages/engine/src/host.ts', 'tidying = false; if (over) return;', 'tidying = false;', 'look-first', 'after a long absence'],
  ['a day when the clocks change is taken for a whole one', 'packages/core/src/time.ts', 'return a === known(zone, day + DAY) ? a :', 'return a !== undefined ? a :', '../core/core', 'an offset that was worked out'],
  ['older records are not brought along', 'packages/engine/src/saved.ts', "WHERE body IS NOT NULL`", "WHERE 0`", 'look-first', 'records from before the day'],
  ['a way that comes with an invite passes no gate', 'packages/engine/src/host.ts', "return m === 'yes' ? way!(job, input)", "return m === 'yes' || (o.joins && !o.relay) ? way!(job, input)", 'keys', 'the way that comes with an invite'],
  ['what nobody reads stays a dead end', 'packages/engine/src/turns.ts', "key === 'task' && r.state === 'kept'", "key === 'task' && r.state === 'done'", 'yes', 'can be made a task'],
  ['an hour nobody said is told as if they had', 'packages/engine/src/answers/first.ts', "at && !hour ? L.first.unless : ''", "at && hour ? L.first.unless : ''", 'first', 'the first answer says what will happen'],
  ['the last day of a thing is taken for its day', 'packages/assistant/src/shapes.ts', 'if (by) return {', 'if (by && !by) return {', 'first', 'the first answer says what will happen'],
  ['something is suggested that the device cannot read', 'packages/engine/src/answers/rows.ts', "if (c.model === 'yes') return named;", 'if (c) return named;', 'first', 'everything Vidura suggests'],
  ['a day that could be two is guessed', 'packages/assistant/src/turn.ts', 'if (weekday &&', 'if (!weekday &&', 'first', 'what the words leave open'],
  ['an hour that could be two is guessed', 'packages/assistant/src/turn.ts', 'if (both &&', 'if (!both &&', 'first', 'what the words leave open'],
  ['the day says "nothing yet" after something was said', 'packages/engine/src/answers/day.ts', "for (const h of c.s.haps()) if (h.act === 'said') yield h.when.day;", '', 'first', 'after two things said'],
  ['what was understood is listed as waiting', 'packages/engine/src/answers/day.ts', 'waits(h) && !replyOf(h)!.provisional', 'waits(h)', 'turns', 'offline: a simple thing is filed as heard'],
  // Notes and You
  ['what is written on Notes goes to a model', 'packages/engine/src/turns.ts', "...(isNoting(here) ? { noting: true as const } : {}),", '', 'you', 'what is written on Notes becomes a note'],
  ['a question on Notes is filed as a note', 'packages/assistant/src/turn.ts', 'if (h.me.noting && !asks(text))', 'if (h.me.noting)', 'you', 'on Notes a question is still a question'],
  ['a note that was cut off is read by a model later', 'packages/engine/src/turns.ts', "...(isNoting(here) ? { here: here as unknown as string } : {})", '', 'you', 'a note is a note wherever'],
  ['what was found is one heap', 'packages/engine/src/answers/said.ts', "rs.filter((r) => kind(r) === k)", "(k === 'record' ? rs : [])", 'you', 'what was found is grouped'],
  ['the sentence behind a line is not found', 'packages/engine/src/look.ts', "found.filter((x) => x.from === 'known').slice(0, 5)", '[]', 'you', 'the sentence a line came from'],
  ['words only are not shown at night', 'packages/engine/src/answers/said.ts', "&& !(r.state === 'done' && !!r.deeds?.length && r.deeds.every((d) => d.do === 'words'))", '', 'you', 'Night shows the words'],
  ['a corrected line takes the old one with it', 'packages/engine/src/commands.ts', 'replaces: t.id', 'replaces: undefined as unknown as string', 'you', 'a corrected line replaces'],
  ['what a forgotten line had replaced stays', 'packages/engine/src/commands.ts', '? [...replacedBy(c, id), ', '? [', 'you', 'forgetting a line takes'],
  ['two calls in thirteen weeks are a habit', 'packages/engine/src/answers/you.ts', 'if (weeks <= WEEKS / 2) continue;', '', 'you', 'about a person'],
  ['a stand-in is shown as a value', 'packages/engine/src/turns.ts', 'text: factIn(c, f)', 'text: f.text', 'you', 'used: the lines stand'],
  ['"not for this" is forgotten', 'packages/engine/src/look.ts', '>= 0.6 * Math.max(ws.length, now.size)', '> 99', 'you', '"right, but not for this"'],
  ['"not for this" holds for every question', 'packages/engine/src/look.ts', '>= 0.6 * Math.max(ws.length, now.size)', '>= 0', 'you', '"right, but not for this"'],
  ['a wrong line is used again', 'packages/engine/src/commands.ts', "[{ ...rest, state: 'dropped', closed: c.now }]), line: L.notUsedAgain", "[{ ...rest }]), line: L.notUsedAgain", 'you', '"this is wrong"'],
  ['mail is offered before its switch', 'packages/engine/src/answers/you.ts', "k !== 'mail' || reads(c, k)", 'true', 'you', 'what cannot be done here'],
  ['a locked copy is claimed when there is none', 'packages/engine/src/lines.ts', "joined ? { id: 'vault' as const", "kind ? { id: 'vault' as const", 'you', 'a locked copy is spoken of only'],
  ['the page does not say that nothing goes', 'packages/engine/src/answers/you.ts', '!!c.joined, c.model)', "!!c.joined, 'yes')", 'you', 'the yes to a model is shown'],
  ['the file for programs leaves the papers out', 'packages/engine/src/book.ts', "for (const t of c.s.things('file')) {", 'for (const t of [] as Thing[]) {', 'you', '"Give me everything"'],
  ['the sum of an entry goes to the model', 'packages/assistant/src/speak.ts', 'const row = `${id} ${s.kind}', 'const row = `${id} ${s.value} ${s.kind}', 'you', 'an entry of a statement'],
  ['the files of a forgotten note stay', 'packages/engine/src/commands.ts', "(c.s.find(id)!.role === 'note' ? ", '(false ? ', 'you', 'a file handed over on a note'],
  ['what was forgotten is taken for never sent', 'packages/engine/src/commands.ts', "if (went && !c.s.find('reads:went'))", 'if (false)', 'you', 'words that went to a model and were forgotten'],
  ['what goes and what stays is not said first', 'packages/engine/src/answers/said.ts', "line: r.leaving === 'forget' ? L.forgetAll(c.place.kind, !!c.joined, sent) :", 'line:', 'you', '"Forget everything"'],
  ['gone is said before it is gone', 'packages/engine/src/host.ts', 'if (await o.wipe() === false)', 'if ((void o.wipe(), true) === false)', 'you', 'is said when it is gone'],
  // Keys, devices and what is sealed
  ['everything is said to be here before it came', 'packages/engine/src/keys.ts', 'return v.copied() !== undefined ? all :', 'return all ? all :', 'keys', 'the records have not come'],
  ['what has not come is called nothing', 'packages/engine/src/answers/you.ts', 'c.place.coming || c.place.behind ? L.keys.sealedNotHere', 'false ? L.keys.sealedNotHere', 'keys', 'the records have not come'],
  ['while the server is asked, the old answer stands', 'packages/engine/src/vault.ts', "heard: () => loop?.status.state === 'synced' ||", "heard: () => loop?.status.state === 'working' || loop?.status.state === 'synced' ||", 'keys', 'the records have not come'],
  ['a device whose records are on their way is greeted as new', 'packages/engine/src/host.ts', 'c.place.coming || !store.haps()', '!store.haps()', 'keys', 'the records have not come'],
  ['a round goes on after everything was forgotten', 'packages/engine/src/vault.ts', 'end() { over = true; hush();', 'end() { hush();', 'keys', 'a round that still waits for the server'],
  ['two steps at once each make their own keeper of keys', 'packages/engine/src/host.ts', 'keys ??= keysOf({', 'keys = keysOf({', 'keys', 'two things at once'],
  ['what was said a moment ago counts as copied', 'packages/engine/src/vault.ts', 'sync?.waiting ?? s.waiting', 's.waiting', 'keys', 'said a moment ago'],
  ['what was just said waits until the app is opened again', 'packages/engine/src/client.ts', "? 'front' : 'away'", "? 'front' : 'front'", 'wire', 'covered'],
  ["an invite without a connection is lost", 'packages/engine/src/keys.ts', "    o.invite.set(code);\n", "    void code;\n", 'keys', "an invite makes a place"],
  ["one touch opens the lock for a minute", 'packages/sync/src/account.ts', "  shut(): void { this.#opener = null; this.#proof = null; }", "  shut(): void {}", 'keys', "a sealed fact"],
  ["the file for programs holds the locked box", 'packages/engine/src/book.ts', "{ ...r, locked: undefined }", "r", 'keys', "a sealed fact"],
  ['what is sealed again after it was forgotten is lost', 'packages/engine/src/sealed.ts', '!s.recs.has(id) && !s.forgotten.has(id)', 'true', 'keys', 'the same kind sealed again'],
  ['a second one takes the place of the first', 'packages/engine/src/host.ts', '?.sealed && !cmd.over)', '?.sealed && false)', 'keys', 'a second one of a kind'],
  ['a second one from the say bar takes its place unasked', 'packages/engine/src/turns.ts', '!held.over && sealedAt(', 'false && sealedAt(', 'keys', 'a second one of a kind'],
  ["a card is kept whole", 'packages/engine/src/host.ts', "digits.slice(-4)", "digits", 'keys', "a card keeps its last four"],
  ["a device that was shut out cannot be emptied", 'packages/engine/src/host.ts', "!OUTSIDE.has((e as Error).message)", "true", 'keys', "a lost device is shut out"],
  ["a lie does not stop the copying", 'packages/engine/src/vault.ts', '...(why ? { stopped: why } : {})', '...{}', 'keys', "a server that hides"],
  ["days without a copy are not said", 'packages/engine/src/host.ts', "o.clock() - last > 3 * 864e5", "false", 'keys', "three days without a copy"],
  ["a yes is asked for before there is anyone to ask", 'packages/engine/src/host.ts', "!!o.relay || hasVault()", "true", 'keys', "before there is a vault"],
  ["a mistyped key is called a wrong one", 'packages/engine/src/keys.ts', "if (s.paper !== undefined && !parseRecovery(s.paper)) return { ok: false, line: L.keys.mistyped };\n        const inside", "const inside", 'keys', "a paper key comes back once"],
  ["a no to the digits still lets it in", 'packages/engine/src/keys.ts', "case 'no': end();", "case 'no':", 'keys', "six digits"],
  ["a locked statement is not offered its key", 'packages/engine/src/papers.ts', "&& o.shut?.() ?", "&& false ?", 'keys', "a locked statement opens"],
  ["a shared paper that is left locked is thrown away", 'packages/engine/src/papers.ts', '.some((k) => k !== FINGER)', '.length > 0', 'keys', 'a locked statement that was shared'],
  ["the vault outlives forgetting", 'packages/engine/src/host.ts', "await (vault ?? await joined()).account.erase();", "await joined();", 'keys', "forget everything: the vault"],
  ["a private window asks for an invite", 'packages/engine/src/host.ts', "o.about?.().forgets ? L.keys.privateWindow : L.keys.noVault", "L.keys.noVault", 'keys', "before anything opens"],
  ["the phone's failing lock is called no key", 'packages/engine/src/wire.ts', "if (m.failed) w?.no(new Error(m.failed === 'cancelled' ? 'cancelled' : 'the phone could not open its lock')); else w?.yes(m.seed);", "w?.yes(m.seed);", 'wire', "on the phone the page fetches"],
  ["the time of the last copy is forgotten", 'packages/engine/src/vault.ts', "copied = at; if", "if", 'keys', "an invite makes a place"],
  // Track
  ['a gap is told by the calendar and not by the line', 'packages/engine/src/answers/drawing.ts', 'usual * 3)', '0)', 'track', 'a gap is told by the line'],
  ['a line is joined across days without data', 'packages/engine/src/answers/drawing.ts', 'const cut = new Set(holes.flatMap(', 'const cut = new Set([].flatMap(', 'track', 'five days that nobody measured'],
  ['a line that stopped runs on to now', 'packages/engine/src/answers/drawing.ts', 'if (end && open) gaps.push(', 'if (false) gaps.push(', 'track', 'a line that stopped'],
  ['marks lie on each other', 'packages/engine/src/answers/drawing.ts', 'x(m.day) - x(g[0].day) < near', 'false', 'track', 'marks that would lie'],
  ['weeks before the first one count as none', 'packages/engine/src/answers/track.ts', 'w < first ? \'before\' as const : ', '', 'track', 'something counted has twelve weeks'],
  ['an irregular cycle is foretold', 'packages/engine/src/answers/track.ts', 'gaps.length >= 3 && gaps.every((g) => Math.abs(g - usual) <= 3)', 'gaps.length >= 3', 'track', 'the cycle ahead'],
  ['one entry is drawn as a line', 'packages/engine/src/answers/track.ts', 'drawing = entries < 3 ? undefined : spendingDrawing(c)', 'drawing = spendingDrawing(c)', 'track', 'the first money entry'],
  ['Track opens on an empty page', 'packages/engine/src/answers/track.ts', 'page ?? pages[0] ?? \'goals\'', 'page ?? \'goals\'', 'track', 'Track opens on the first page'],
  ['a medicine for when it is needed waits every day', 'packages/engine/src/answers/track.ts', 'const loose = today.length ? doses', 'const loose = true ? doses', 'track', 'Body: medicines of today'],
  ['every unsorted payment asks at once', 'packages/engine/src/answers/line.ts', 'if (h.id === ask && options.length)', 'if (loose(h) && options.length)', 'track', 'one payment at a time'],
  ['days between two papers are not named', 'packages/engine/src/answers/covered.ts', 'if (p.from > at && !p.loose) out.push(', 'if (false) out.push(', 'papers', 'which days no statement covers'],
  ['days after the last paper are not named', 'packages/engine/src/answers/covered.ts', 'if (at <= until && !next?.loose) out.push(', 'if (false) out.push(', 'papers', 'which days no statement covers'],
  ['work hours of a past day look like a plan', 'packages/engine/src/answers/week.ts', '|| (hold && span(h.when, c.w.zone)![0] <= c.w.now)', '', 'track', 'work hours that have begun'],
  ['a fund has another figure on Money', 'packages/engine/src/answers/track.ts', 'value, note: k.value', 'value, note: value', 'rules', 'a deposit ticked before its day'],
  ['a goal counts more than its entries', 'packages/engine/src/answers/line.ts', 'c.f.money(all.money.n, unit)}', 'c.f.money(all.money.n + 100, unit)}', 'rules', 'a deposit ticked before its day'],
  ['the page says that it reads mail', 'packages/engine/src/lines.ts', 'From your statements and what you said, read on this device', 'Read on this device from your mail and statements', 'track', 'where its entries come from'],
  ['what is put away climbs like a balance', 'packages/engine/src/answers/track.ts', 'draw(c, t, over, { points, span: 1, marks: dueOn(c, t, over.to) })', 'draw(c, t, over, { marks: dueOn(c, t, over.to) })', 'rules', 'a deposit ticked before its day'],
  ['a weight nobody asked about is spoken of', 'packages/engine/src/answers/track.ts', "t.via === 'said' && t.line!.unit !== 'cycle'", "t.line!.unit !== 'cycle'", 'track', 'about a weight nobody asked'],
  ['a deposit slopes in from the day before', 'packages/engine/src/answers/drawing.ts', '...(steps && moved ? [{ ...p, v: all[i - 1].v }] : [])', '', 'track', 'one straight step'],
  ['a goal years away is cut at six months', 'packages/engine/src/answers/line.ts', 'return d ? { ...k, drawing: d } : k;', 'return k;', 'track', 'years away is drawn whole'],
  ['a payment to come is called paid', 'packages/engine/src/answers/line.ts', "h.state === 'planned' ? L.toPay(n) : L.paidOff(n)", 'L.paidOff(n)', 'track', 'still to come is not called paid'],
  ['a paper key counts before anyone has it on paper', 'packages/crypto/src/rules.ts', "if (m.kind === 'paper') next.unsure.push(m.id)", ';', 'keys', 'a key on paper counts from the moment'],
  ['two devices that differ are not told of', 'packages/engine/src/vault.ts', "sync?.differs ? L.copy.differs : ''", "''", 'keys', 'copying that stopped is tried again'],
  ['a device that stopped on its way in is told that it needs a connection', 'packages/engine/src/keys.ts', 'why ? `${L.keys.inside} ${why}` : L.keys.coming', 'L.keys.coming', 'keys', 'one piece of the copy does not open'],
  ['a stop is forgotten when nobody answers', 'packages/engine/src/vault.ts', "kept ? kept === 'broken' ? 'broken' : 'fault' : undefined", 'undefined', 'keys', 'copying that stopped is tried again'],
  ['trying again changes nothing', 'packages/engine/src/vault.ts', 'sync.retry(); await loop.now();', 'await loop.now();', 'keys', 'copying that stopped is tried again'],
  ['a piece that does not open is passed over in silence', 'packages/engine/src/vault.ts', "s.what === 'broken' ? 'broken' :", "s.what === 'broken' ? 'fault' :", 'keys', 'one piece of the copy does not open'],
  ['what was sealed is given up without a yes', 'packages/engine/src/vault.ts', "if (!anew) return 'lost';", '', 'keys', 'a phone that alone could open'],
  // Who can open the records.
  ["a phone that was refused goes on", "packages/sync/src/account.ts", "if (said === 'yes') return new Leave(); none = said === 'none';", "return new Leave();", "../sync/gate", "the finger is refused, and then the code"],
  ["a refusal passes for a phone without a lock", "packages/sync/src/account.ts", "none = said === 'none';", "none = said !== 'yes';", "../sync/gate", "the first way in needs no lock"],
  ["a closed prompt passes for a key that has gone", "packages/sync/src/account.ts", "    try { seed = await this.#s.seeds.load('sealed'); } catch (e) { if (declined(e)) throw new Shut(); this.#lost", "    try { seed = await this.#s.seeds.load('sealed'); } catch (e) { this.#lost", "../sync/gate", "the lock is good for one opening"],
  ["a change goes out that the gate never saw", "packages/sync/src/account.ts", "await this.#gate(), mine =", "new Leave(), mine =", "../sync/gate", "the finger is refused, and then the code"],
  ["the lock stays open after what it was opened for", "packages/sync/src/account.ts", "shut(): void { this.#opener = null; this.#proof = null; }", "shut(): void { this.#opener = null; }", "../sync/gate", "the lock was open for something else"],
  ["a browser needs no lock", "packages/crypto/src/rules.ts", "which === 'vault' && (isBare(author.id) || prev.guests.has(author.id)) && !lone && !alone(prev, op)", "false", "../sync/server", "a browser changes who can open the vault"],
  ["anybody’s signature is a lock", "packages/crypto/src/rules.ts", "proofs.push({ pub: unb64(lock.sign), msg: lockMsg(op), sig: unb64(op.lock!.sig), why: 'bad lock' })", ";", "../sync/server", "a browser changes who can open the vault"],
  ["the lock’s signature is good for any change", "packages/crypto/src/rules.ts", "...about.map((x) => utf8(x)))", ")", "../sync/server", "a browser changes who can open the vault"],
  ["a key that was asked for does not wait", "packages/crypto/src/rules.ts", "op.at < prev.asked.at + WAIT ||", "", "../sync/server", "three days by the clock of the server"],
  ["a key that was asked for can be made weeks later", "packages/crypto/src/rules.ts", " || op.at >= prev.asked.at + LAPSE) no(", " ) no(", "../sync/server", "three days by the clock of the server"],
  ["a stop stops nothing", "packages/crypto/src/rules.ts", "tell('stop', [prev.members.get(prev.asked!.by) ?? author]); next.asked = null", "tell('stop', [prev.members.get(prev.asked!.by) ?? author])", "../sync/server", "three days by the clock of the server"],
  ["a change says any hour it likes", "packages/sync/src/server.ts", "!onTime(c, now)) return", "false) return", "../sync/server", "says when it was made"],
  ["a new key ends the old one before it is confirmed", "packages/crypto/src/rules.ts", "!isLock(prev, author) &&", "false &&", "../sync/server", "lets a device in and does nothing else"],
  ["a new key is confirmed by whoever came in with it", "packages/crypto/src/rules.ts", "if (which === 'vault' && op.kind === 'sure' && !lone", "if (false && !lone", "../sync/server", "lets a device in and does nothing else"],
  ["a key that nobody confirmed goes on opening", "packages/sync/src/server.ts", "=> lapsed(ring, id, quarter(now));", "=> lapsed(ring, id, -quarter(now));", "../sync/gate", "a new key that nobody confirms"],
  ["the only key on paper ends by itself", "packages/crypto/src/rules.ts", "r.unsure.includes(id) && hasSpare(r) && at", "r.unsure.includes(id) && at", "../sync/gate", "the only key on paper does not end"],
  ["a clock that is wrong is never put right", "packages/sync/src/account.ts", "{ this.#hour(r.now); continue; } if (r.no !== 'behind')", "{ throw new Refused(r.no); } if (r.no !== 'behind')", "../sync/gate", "a clock that was turned forward"],
  ["a key that is not confirmed is on no list", "packages/engine/src/host.ts", "ways = every.filter((h) => h.kind !== 'device');", "ways = all.filter((h) => h.kind !== 'device');", "keys", "a key on paper that nobody has confirmed"],
  ["nobody is told who came", "packages/engine/src/answers/bell.ts", "...(c.place.told ? {", "...(false ? {", "keys", "a key on paper that nobody has confirmed"],
  ["the bell does not count who came", "packages/engine/src/answers/bell.ts", "(c.place.told?.filter((t) => t.fresh).length ?? 0)", "0", "keys", "a key on paper that nobody has confirmed"],
  ["nobody is told that a key was asked for", "packages/engine/src/host.ts", "...(c.place.asked ? { asked: c.place.asked.line } : {}),", "", "keys", "no lock is at hand"],
  ["the days of who came are those of a wrong clock", "packages/engine/src/host.ts", "today = day(vault?.account.now() ?? o.clock())", "today = day(o.clock())", "keys", "whose clock is a day wrong"],
  ["whoever came in with an unconfirmed key decides who else does", "packages/crypto/src/rules.ts", "(isBare(author.id) || prev.guests.has(author.id))", "isBare(author.id)", "../sync/server", "lets a device in and does nothing else"],
  ["the finger of a guest opens the gate", "packages/sync/src/account.ts", "return !!this.#s.seeds.drop || this.#lock.ring.guests.has(this.#me);", "return !!this.#s.seeds.drop;", "../sync/gate", "coming in with a new key confirms nothing"],
  ["a stop that came too late says that it stopped", "packages/sync/src/account.ts", "return !this.#lock.ring.told.some((t) => t.waited && t.n > n);", "return true;", "keys", "a stop that comes after the key was made"],
  ["a copy lets itself in", "packages/sync/src/account.ts", "if (o.quiet) throw new Copied('a copy');", "if (o.quiet) return new Leave();", "../sync/gate", "the key behind the finger has gone"],
];

const testOf = (file) => file.startsWith('../') ? `packages/${file.slice(3).replace('/', '/test/')}.test.ts` : `packages/engine/test/${file}.test.ts`;
/** Where a test's name stands. The questions to the server stand in a file of their own, because the real one is asked them too. */
const words = (file) => [testOf(file), ...(file === '../sync/server' ? ['packages/sync/test/suite.ts'] : [])].map((f) => path.join(root, f)).filter((f) => existsSync(f)).map((f) => readFileSync(f, 'utf8')).join('\n');
/** Runs one test, with one line broken or none. `failed` only when the test itself ran and failed: a fault that does not parse, or a test that never ran, proves nothing. */
const run = (file, guard, broken) => new Promise((done) => {
  const seen = path.join(home, `${count++}`), { NODE_TEST_CONTEXT: _, ...env } = process.env;
  if (broken) env.BREAK_ONE = JSON.stringify({ ...broken, seen });
  const p = spawn('node', [...(broken ? ['--import', import.meta.url] : []), '--test', '--test-reporter=tap', '--test-name-pattern', guard, testOf(file)], { cwd: root, env, timeout: 180_000 });
  let out = ''; p.stdout.on('data', (x) => { out += x; }); p.stderr.on('data', (x) => { out += x; });
  p.on('close', (code, signal) => {
    const mine = out.split('\n').filter((l) => /^\s*(not )?ok \d+ - /.test(l) && new RegExp(guard).test(l) && !/# SKIP/.test(l));
    done(!mine.length ? 'did not run' : code === 0 ? 'passed' : signal ? 'ran out of time' : broken && !existsSync(seen) ? 'never loads that file' : mine.some((l) => /^\s*not ok/.test(l)) ? 'failed' : 'did not finish');
  });
});
const quick = only === '--lines', all = BREAKS.filter((b) => quick || b[0].includes(only)), healthy = new Map();          // --lines: only whether each line to break and its test are still there
let missed = 0, count = 0, next = 0; const no = (word, what, why) => { console.log(`${word} ${what}: ${why}`); missed++; };
async function one([what, name, from, to, file, guard]) {
  const at = path.join(root, name), times = readFileSync(at, 'utf8').split(from).length - 1;
  if (times !== 1) return no('STALE  ', what, `the line to break is there ${times} times`);
  if (!words(file).includes(guard)) return no('STALE  ', what, 'its test is not there');
  if (quick) return;
  // A test that fails by itself would seem to notice everything. Several breaks share a test, and it is asked once.
  const key = `${file} ${guard}`; if (!healthy.has(key)) healthy.set(key, run(file, guard));
  const before = await healthy.get(key); if (before !== 'passed') return no('STALE  ', what, `with nothing broken its test ${before}`);
  const after = await run(file, guard, { url: pathToFileURL(realpathSync(at)).href, from, to });
  if (after === 'failed') console.log(`caught  ${what}`); else if (after === 'passed') no('MISSED ', what, 'its test passes'); else no('CRASHED', what, `its test ${after}, so nothing is proven`);
}
await Promise.all(Array.from({ length: availableParallelism() }, async () => { while (next < all.length) await one(all[next++]); }));
console.log(missed ? `${missed} of ${all.length} went unnoticed` : `All ${all.length} were noticed`);
process.exit(missed ? 1 : 0);
}
