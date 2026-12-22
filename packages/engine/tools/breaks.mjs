// Tests of the tests: breaks one promise of the engine at a time and expects the test that guards it to fail. `node packages/engine/tools/breaks.mjs [words]`
// It changes files and puts them back, so it runs in CI and not beside someone's work.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../../..'), only = process.argv[2] ?? '';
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
  ['a title is read aloud', 'packages/assistant/src/confirm.ts', "if (kind) return `", "if (!kind) return `", '../assistant/turn', 'a choice with no connection still shows both futures'],
  ['a kept sentence goes on asking for a yes it has', 'packages/engine/src/turns.ts', "line = r.state === 'kept' ? without(", "line = r.state === 'reading' ? without(", 'yes', 'a kept sentence says why'],
  ['a sentence too old to be read is still promised', 'packages/engine/src/reply.ts', 'h.when.day < addDays(today, -WAITS_DAYS)', 'h.when.day < addDays(today, -9999)', 'yes', 'a kept sentence says why'],
  // Medicines
  ['a film moves a dose', 'packages/core/src/futures.ts', '&& !isDose(s, h) && !p.drop', '&& !p.drop', 'medicine', 'a film over a medicine'],
  ['a proposal leaves a dose out', 'packages/core/src/futures.ts', 'drop: asked.drop.filter(own)', 'drop: asked.drop', 'medicine', 'a second door'],
  ['a proposal moves a dose', 'packages/core/src/futures.ts', 'move: asked.move.filter((m) => own(m.id))', 'move: asked.move', 'medicine', 'a second door'],
  ['a dose is found and weighed', 'packages/engine/src/turns.ts', ".find((x) => !isDoseId(c.s, x.id))", '[0]', 'medicine', 'a second door'],
  ['the question about a dose is weighed', 'packages/assistant/src/limits.ts', "if (asksDose(text, medicines, names)) return 'take';", '', 'medicine', 'to skip, move or double'],
  ['the assistant is not told what is a medicine: a dose has any name', 'packages/engine/src/turns.ts', 'medicines: medicinesOf(c),', '', 'medicine', 'to skip, move or double'],
  ['"it" is no dose', 'packages/assistant/src/turn.ts', 'near: nearDose(me) });', 'near: false });', 'medicine', 'is the medicine when the last sentence'],
  ['an unknown dose is filed and nobody asks', 'packages/assistant/src/turn.ts', 'if (!drug.sure && !p.question)', 'if (false)', 'medicine', 'by its brand alone'],
  ['a no leaves the dose and adds a plan', 'packages/assistant/src/turn.ts', 'o.instead ? before : undefined', 'undefined', 'medicine', 'no to'],
  ['a cleared day silences a dose', 'packages/engine/src/commands.ts', '&& !isDose(c.s, h) && (t?.holder', '&& (t?.holder', 'medicine', 'by its brand alone'],
  ['twenty tablets are one dose', 'packages/assistant/src/care.ts', ' || overdose(text);', ';', '../assistant/medicine', 'ten or more at once'],
  ['twenty tablets are one dose when only the records know the name', 'packages/assistant/src/turn.ts', 'danger(text) || overdose(text, me.medicines)', 'danger(text)', 'medicine', 'twenty tablets are caught'],
  ['a reading marks a dose', 'packages/engine/src/deeds.ts', '&& h.thing && !isDose(c.s, h))', '&& h.thing)', 'medicine', 'a reading, a test or an illness'],
  ['a loose search marks a dose', 'packages/assistant/src/turn.ts', 'near.filter((n) => !meds.some((m) => m.id === n.id))', 'near', 'medicine', 'a reading, a test or an illness'],
  ['a run from the phone marks a dose', 'packages/engine/src/inbox.ts', '&& !isDose(c.s, h) && (h.state', '&& (h.state', 'medicine', 'a reading, a test or an illness'],
  ['a dose that was left out counts as taken', 'packages/engine/src/deeds.ts', "x.left ? [{ ...h, state: 'skipped' }] :", '', 'medicine', 'taken and left out'],
  ['a dose skipped today ends the medicine', 'packages/assistant/src/turn.ts', 'ended(said, m) && !when.day ? when :', '!when.day ? when :', 'medicine', 'taken and left out'],
  ['"it" marks a dose that is not due', 'packages/engine/src/deeds.ts', "x.what === 'it' || names(all) > 1", 'names(all) > 1', 'medicine', 'taken and left out'],
  ['a dose put on a day that has one', 'packages/engine/src/commands.ts', 'if (from?.slot && day !== from.when.day &&', 'if (false && from?.slot && day !== from.when.day &&', 'medicine', 'what the person orders'],
  ['tomorrow takes the dose of today', 'packages/assistant/src/turn.ts', 'if (m!.daily && (', 'if (false && (', 'medicine', 'what the person orders'],
  ['two devices make two doses of one', 'packages/engine/src/agenda.ts', 'names.findIndex((y) => sameDose(x, y)) === i', 'true', 'medicine', 'said twice'],
  ['a dose said twice is two', 'packages/engine/src/deeds.ts', 'facts(t.rule!) === facts(rule) &&', 'false &&', 'medicine', 'said twice'],
  ['a new name leaves the old one on the dose', 'packages/engine/src/commands.ts', 'next.name !== t.name ? renamed(c, next, t) : [next]', 'false ? [] : [next]', 'medicine', 'a medicine renamed'],
  ['a forgotten medicine goes on ringing: a dose of nothing', 'packages/engine/src/commands.ts', '[...hours, ...[id, ...hours]', '[...[id]', 'medicine', 'a medicine renamed'],
  ['a dose without an hour', 'packages/assistant/src/turn.ts', 'when: { ...when, at: t } });', 'when });', 'medicine', 'always gets an hour'],
  ['a second dose beside the one of that day', 'packages/engine/src/deeds.ts', 'const due = x.repeat ? undefined :', 'const due = true ? undefined :', 'medicine', 'always gets an hour'],
  ['in many lives, a dose is moved by a plan', 'packages/core/src/futures.ts', '&& !isDose(s, h) && !p.drop', '&& !p.drop', 'medicine-life', 'whatever else is said'],
  // The first look, while a long life is read
  ['the first look forgets what is still open', 'packages/engine/src/saved.ts', "WHERE day = ''", "WHERE day = 'x'", 'look-first', 'the first look shows the same day'],
  ['the first look forgets what the days name', 'packages/engine/src/saved.ts', 'if (x) missing.add(x);', '', 'look-first', 'the first look shows the same day'],
  ['a day outside the first look is drawn from half the records', 'packages/engine/src/look-first.ts', '&& d <= addDays(today, 8)', '', 'look-first', 'the first look shows the same day'],
  ['a sentence said while the records are read is lost', 'packages/engine/src/wire.ts', 'if (shut(shown)) refuse(m); else waiting.push(m);', 'if (shut(shown)) refuse(m);', 'look-first', 'while the records are read'],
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
  ['the files of a forgotten note stay', 'packages/engine/src/commands.ts', "(c.s.find(id)!.role === 'note' ? ", '(false ? ', 'you', 'a file handed over on a note'],
  ['what was forgotten is taken for never sent', 'packages/engine/src/commands.ts', "if (went && !c.s.find('reads:went'))", 'if (false)', 'you', 'words that went to a model and were forgotten'],
  ['what goes and what stays is not said first', 'packages/engine/src/answers/said.ts', "line: r.leaving === 'forget' ? L.forgetAll(c.place.kind, !!c.joined, sent) :", 'line:', 'you', '"Forget everything"'],
  // Keys, devices and what is sealed
  ['two steps at once each make their own keeper of keys', 'packages/engine/src/host.ts', 'keys ??= keysOf({', 'keys = keysOf({', 'keys', 'two things at once'],
  ['what was said a moment ago counts as copied', 'packages/engine/src/vault.ts', 'sync?.waiting ?? s.waiting', 's.waiting', 'keys', 'said a moment ago'],
  ['what was just said waits until the app is opened again', 'packages/engine/src/client.ts', "? 'front' : 'away'", "? 'front' : 'front'", 'wire', 'covered'],
  ["an invite without a connection is lost", 'packages/engine/src/keys.ts', "    o.invite.set(code);\n", "    void code;\n", 'keys', "an invite makes a place"],
  ["one touch opens the lock for a minute", 'packages/sync/src/account.ts', "  shut(): void { this.#opener = null; }", "  shut(): void {}", 'keys', "a sealed fact"],
  ["the file for programs holds the locked box", 'packages/engine/src/book.ts', "{ ...r, locked: undefined }", "r", 'keys', "a sealed fact"],
  ['what is sealed again after it was forgotten is lost', 'packages/engine/src/sealed.ts', '!s.recs.has(id) && !s.forgotten.has(id)', 'true', 'keys', 'the same kind sealed again'],
  ['a second one takes the place of the first', 'packages/engine/src/host.ts', '?.sealed && !cmd.over)', '?.sealed && false)', 'keys', 'a second one of a kind'],
  ['a second one from the say bar takes its place unasked', 'packages/engine/src/turns.ts', '!held.over && sealedAt(', 'false && sealedAt(', 'keys', 'a second one of a kind'],
  ["a card is kept whole", 'packages/engine/src/host.ts', "digits.slice(-4)", "digits", 'keys', "a card keeps its last four"],
  ["a device that was shut out cannot be emptied", 'packages/engine/src/host.ts', "!OUTSIDE.has((e as Error).message)", "true", 'keys', "a lost device is shut out"],
  ["a lie does not stop the copying", 'packages/engine/src/vault.ts', "      const last = copied === undefined", "      delete (stopped as { stopped?: string }).stopped; const last = copied === undefined", 'keys', "a server that hides"],
  ["days without a copy are not said", 'packages/engine/src/host.ts', "o.clock() - last > 3 * 864e5", "false", 'keys', "three days without a copy"],
  ["a yes is asked for before there is anyone to ask", 'packages/engine/src/host.ts', "!!o.relay || hasVault()", "true", 'keys', "before there is a vault"],
  ["a mistyped key is called a wrong one", 'packages/engine/src/keys.ts', "if (s.paper !== undefined && !parseRecovery(s.paper)) return { ok: false, line: L.keys.mistyped };\n        const inside", "const inside", 'keys', "a paper key comes back once"],
  ["a no to the digits still lets it in", 'packages/engine/src/keys.ts', "case 'no': end();", "case 'no':", 'keys', "six digits"],
  ["a locked statement is not offered its key", 'packages/engine/src/papers.ts', "&& o.shut?.())", "&& false)", 'keys', "a locked statement opens"],
  ["the vault outlives forgetting", 'packages/engine/src/host.ts', "await (vault ?? await joined()).account.erase();", "await joined();", 'keys', "forget everything: the vault"],
  ["a private window asks for an invite", 'packages/engine/src/host.ts', "o.about?.().forgets ? L.keys.privateWindow : L.keys.noVault", "L.keys.noVault", 'keys', "before anything opens"],
  ["the phone's failing lock is called no key", 'packages/engine/src/wire.ts', "if (m.failed) w?.no(new Error('the phone could not open its lock')); else w?.yes(m.seed);", "w?.yes(m.seed);", 'wire', "on the phone the page fetches"],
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
  ['what is put away climbs like a balance', 'packages/engine/src/answers/track.ts', 'draw(c, t, over, { points, span: 1, marks: dueOn(c, t, over.to) })', 'draw(c, t, over, { marks: dueOn(c, t, over.to) })', 'rules', 'a deposit ticked before its day'],
  ['a weight nobody asked about is spoken of', 'packages/engine/src/answers/track.ts', "t.via === 'said' && t.line!.unit !== 'cycle'", "t.line!.unit !== 'cycle'", 'track', 'about a weight nobody asked'],
  ['a deposit slopes in from the day before', 'packages/engine/src/answers/drawing.ts', '...(steps && moved ? [{ ...p, v: all[i - 1].v }] : [])', '', 'track', 'one straight step'],
  ['a goal years away is cut at six months', 'packages/engine/src/answers/line.ts', 'return d ? { ...k, drawing: d } : k;', 'return k;', 'track', 'years away is drawn whole'],
  ['a payment to come is called paid', 'packages/engine/src/answers/line.ts', "h.state === 'planned' ? L.toPay(n) : L.paidOff(n)", 'L.paidOff(n)', 'track', 'still to come is not called paid'],
];

const testOf = (file) => file.startsWith('../') ? `packages/${file.slice(3).replace('/', '/test/')}.test.ts` : `packages/engine/test/${file}.test.ts`;
const passes = (file, guard) => { try { execFileSync('node', ['--test', '--test-name-pattern', guard, testOf(file)], { cwd: root, stdio: 'pipe', encoding: 'utf8', timeout: 180_000 }); return true; } catch { return false; } };
let missed = 0;
const quick = only === '--lines', all = BREAKS.filter((b) => quick || b[0].includes(only));          // --lines: only whether each line to break and its test are still there
for (const [what, name, from, to, file, guard] of all) {
  const at = path.join(root, name), was = readFileSync(at, 'utf8');
  if (was.split(from).length !== 2) { console.log(`STALE   ${what}: the line to break is there ${was.split(from).length - 1} times`); missed++; continue; }
  if (quick) { if (!readFileSync(path.join(root, testOf(file)), 'utf8').includes(guard)) { console.log(`STALE   ${what}: its test is not there`); missed++; } continue; }
  // A test that fails by itself would seem to notice everything.
  if (!readFileSync(path.join(root, testOf(file)), 'utf8').includes(guard) || !passes(file, guard)) { console.log(`STALE   ${what}: its test is not there, or fails with nothing broken`); missed++; continue; }
  writeFileSync(at, was.replace(from, () => to));
  try { const noticed = !passes(file, guard); console.log(`${noticed ? 'caught ' : 'MISSED '} ${what}`); if (!noticed) missed++; } finally { writeFileSync(at, was); }
}
console.log(missed ? `${missed} of ${all.length} went unnoticed` : `All ${all.length} were noticed`);
process.exit(missed ? 1 : 0);
