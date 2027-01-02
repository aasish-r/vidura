// Tests of the tests of the Worker: breaks one promise of the server at a time and expects a test to fail. `node workers/breaks.mjs [words]`, `--since origin/main` for those near what has changed
// It changes files and puts them back, so it runs in CI and not beside someone's work. What the Worker shares with the vault in memory
// (packages/sync/src/server.ts and @vidura/crypto) is broken by packages/sync/tools/mutate.ts.
import { spawnSync } from 'node:child_process';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pick } from '../tools/safe/changed.ts';
import { noticed } from '../tools/safe/noticed.ts';

const root = path.resolve(import.meta.dirname, '..'), only = process.argv[2] ?? '', VAULT = 'workers/vault/src/vault.ts', GATE = 'workers/vault/src/index.ts', DOOR = 'workers/vault/src/door.ts', FILES = 'workers/vault/src/files.ts';
/** What is broken, in which file, what is replaced by what, a part of the name of the test that must notice, and where it runs. */
const BREAKS = [
  ["a person's own next device gets a link for a day", VAULT, "if (day && !this.opened().includes(SHELF)) throw new Refused('bad');", "", 'a mailbox for a day'],
  ["a link for a day goes after ten minutes", DOOR, "now + (day ? TIMES.dayLink : TIMES.mailbox)", "now + TIMES.mailbox", 'a mailbox for a day'],
  ["ending a link for a day ends one of ten minutes", DOOR, "if (this.isDay(name)) this.sql.exec('DELETE", "if (name) this.sql.exec('DELETE", 'a mailbox for a day'],
  ["the notes of a link for a day may be large", DOOR, "if (this.isDay(name) && !dayNoteFits(slot, body.length)) return 'bad';", "", 'a mailbox for a day'],
  ['something else than a device begins what several people share', GATE, "if (![...vault.members.values()].every((x) => mayHold(opens, x))) throw new Refused('bad');", '', 'held by their devices and by keys on paper'],
  ['something else than a device comes into it', 'packages/sync/src/server.ts', "!s.in.every((m) => mayHold(opens, m)) ||", '', 'held by their devices and by keys on paper'],
  ['a key on paper does more there than let a device in', 'packages/sync/src/server.ts', "kind === 'add' && came.every((m) => m.kind === 'device')", 'true', 'held by their devices and by keys on paper'],
  ['a device goes from there by itself', 'packages/sync/src/server.ts', "['add', 'remove', 'sure', 'sealed', 'ask', 'stop'].includes(kind as string)", 'true', 'held by their devices and by keys on paper'],
  ['a key on paper reads there', VAULT, "|| !mayCall(this.opened(), asks.member, name)", '', 'held by their devices and by keys on paper'],
  ['something else than a device signs in there', VAULT, '!m || !mayHold(this.opened(), m) ||', '!m ||', 'devices and keys on paper sign in'],
  ['a session of something else goes on there', VAULT, '!member || !mayHold(this.opened(), member) ||', '!member ||', 'devices and keys on paper sign in'],
  ['a stolen token writes and deletes', VAULT, 'if (!READS.has(name) && !await requestOk(', 'if (!READS.has(name) && !name && !await requestOk(', 'a token alone reads'],
  ['what people share gets model calls of its own', VAULT, "if (this.opened().includes(SHELF)) throw new Refused('full');", '', 'a person makes eight vaults to share'],
  ['an invite for something shared is counted as a person', VAULT, 'SHELF, [SHELF]); return { code };', "'', [SHELF]); return { code };", 'leaves our own checks out'],
  ['a vault from before anybody decided is told no', VAULT, 'decided: !!kept };', 'decided: true };', 'nobody has decided on'],
  ['a word that nobody knows is open for everybody', 'workers/vault/src/env.ts', "filter((w) => (OPENS as readonly string[]).includes(w));", 'filter(Boolean);', 'nobody has decided on'],
  ['the switch of the door is not asked', GATE, "if (!doorIsOpen(env)) throw new Refused('code');", '', 'only while the door is open'],
  ['a slip in the setting opens the door', 'workers/vault/src/env.ts', "env.JOIN === 'open'", "env.JOIN !== 'invite'", 'only one word opens the door'],
  ['a closed door shuts out whose answer was lost', GATE, 'if (await mine.there()) return { vault: id };', '', 'only while the door is open'],
  ['a made-up invite passes for none', GATE, 'if (!m.code) return beginNew(', "if (!m.code || !await doorOf(env).redeem(inviteCodeHash(m.code), unb64(vault.ring))) return beginNew(", 'only while the door is open'],
  ['no limit on the day', GATE, 'most: howMany(env.NEW_A_DAY)', 'most: 1e9', 'so many come in a day'],
  ['no limit on one address', GATE, 'most: howMany(env.NEW_FROM_ONE)', 'most: 1e9', 'so many come in a day'],
  ['no limit on a whole network', GATE, 'most: howMany(env.NEW_FROM_NET)', 'most: 1e9', 'a whole network has a limit'],
  ['nobody who comes is counted', DOOR, "for (const p of places) this.sql.exec('INSERT INTO", "if (day < 0) for (const p of places) this.sql.exec('INSERT INTO", 'so many come in a day'],
  ['the door keeps where people came from', DOOR, "this.sql.exec('DELETE FROM newcomers WHERE day < ?', today(now));", '', 'the door keeps no address'],
  ['one address is the same number every day', GATE, "'vidura/1/place', day, ", "'vidura/1/place', ", 'the door keeps no address'],
  ['a new vault holds as much as any', 'packages/sync/src/server.ts', ': fresh ? LIMITS.fresh : LIMITS.vault', ': LIMITS.vault', 'holds less and makes fewer groups'],
  ['a new vault makes as many groups as any', 'packages/sync/src/server.ts', '(fresh ? LIMITS.freshShelves : LIMITS.shelves)', 'LIMITS.shelves', 'holds less and makes fewer groups'],
  ['a vault that nobody wrote in stays for ever', VAULT, 'if (await this.neverUsed(now)) return;', '', 'goes after thirty days'],
  ['a vault with records goes after thirty days', VAULT, 'if (this.head() > 0 || ', 'if (', 'stays with one box in it'],
  ['somebody who still comes by loses their vault', VAULT, 'if (last + TIMES.unused > now)', 'if (last < 0)', 'stays with one box in it'],
  ['a share of the day has no end', 'workers/vault/src/share.ts', 'units <= most ? { day, units } : null', '{ day, units }', 'only they wait'],
  ['what is held back is not written down', VAULT, "if (next) kv.put('taken', next); return !next", 'return !next', 'only they wait'],
  ['a share comes back on another day', 'workers/vault/src/share.ts', 'had?.day === day && units > 0', '!!had && units > 0', 'what a call did not cost'],
  ['new vaults together have no limit', 'workers/vault/src/people.ts', 'if (await doorOf(this.env).newTake(', 'if (true || await doorOf(this.env).newTake(', 'many new vaults together'],
  ['the relay does not ask whose share it is', 'workers/relay/src/index.ts', "if (mine !== 'yes') return { no: 'resting' };", '', 'whose share is used up', 'relay'],
  ['a vault that does not answer counts as a yes', 'workers/relay/src/index.ts', "ms: 0, version: 1 }); return { no: 'busy' }; }\n  if (mine", "ms: 0, version: 1 }); mine = 'yes'; }\n  if (mine", 'when the vault does not answer', 'relay'],
  ['an app from before takes in no medicine any more', VAULT, ', ...FOR_OLDER', '', 'an app from before 1 January 2027'],
  ['what is open for everybody is not told', VAULT, '...forAll(this.env)', '', 'nobody has decided on'],
  ['a code opens a part of the app for as many vaults as try it', DOOR, 'return what.length && !what.includes(SHELF) && await this.redeem(code, ring) ? what : null;', 'return what.length ? what : null;', 'what the owner opens'],
  ['an ordinary invite is used up by a vault that exists', DOOR, 'return what.length && !what.includes(SHELF) && await this.redeem(code, ring) ? what', 'return await this.redeem(code, ring) && what.length ? what', 'what the owner opens'],
  ['of two words that an invite opens only the first is kept', DOOR, "opens.join(' ')", 'opens[0]', 'both words of an invite'],
  ['an invite opens whatever is asked for', GATE, ' || !Array.isArray(opens) || !opens.every((w) => (OPENS as readonly unknown[]).includes(w))', '', 'an invite opens only what there is to open'],
  ['whoever was taken out keeps the session', VAULT, "this.sql.exec('DELETE FROM session WHERE member = ?', id);", '', 'a removed device is out'],
  ['a change checked against an older ring is stored', VAULT, "throw new Refused('behind');\n      // Taking a holder", "this.made = true;\n      // Taking a holder", 'two devices change a ring at the same moment'],
  ['a key that nobody confirmed keeps the session it had', VAULT, '|| over(ring, member.id, Date.now())) throw', ') throw', 'ends after a day'],
  ['the first word on a line leaves out who can open the records', VAULT, 'ring: this.ring(0)!.n }));', '}));', 'hears of another device'],
  ['the door asks nothing about a note', VAULT, "if (!mayLeave(this.ring(0)!, was, { id, name, who: me })) throw new Refused('taken');", '', 'a note at the door stays'],
  ['a note on its way is nobody\'s', VAULT, '&& isLeft(now, p, me)', '&& !now.members.has(p.id)', 'a note at the door stays'],
  ['the note of a paper key stays when the key goes', VAULT, "await this.tidy((p) => took.went.includes(p.id) || (took.went.includes(p.who ?? '') && !took.vault.members.has(p.id)));", '', 'whoever is taken out'],
  ['a note that was on its way outlives the vault', VAULT, 'if (!this.made) { await door.drop([name]); throw new Status(401); }', '', 'on its way when everything was forgotten'],
  ['a place that its maker does not know yet is given up', VAULT, "if (how !== 'gone') break;", 'break;', 'so new that its maker does not know it yet'],
  ['a place that is new is given up after half a minute', VAULT, "|| (how === 'gone' && late < NEW)", '', 'only a delay'],
  ['a phone whose place is new is given up after half a minute, and never woken', VAULT, '&& Date.now() < until)', '&& Date.now() < 0)', 'a phone is woken with nothing of anybody in the message'],
  ['without the key for it the vault tries for ten minutes to have a phone woken', 'workers/vault/src/webpush.ts', "as typeof key; } catch { return 'no'; }", "as typeof key; } catch { return 'later'; }", 'without the key for it Google is asked nothing'],
  ['a phone that need not wake is woken from its sleep', 'workers/vault/src/webpush.ts', "soon ? 'HIGH' : 'NORMAL'", "'HIGH'", 'a phone is woken with nothing of anybody in the message'],
  ['an hour for a browser is handed to the address of an app', 'workers/vault/src/webpush.ts', "if (endpoint.startsWith(APP_AT_GOOGLE)) return 'no';", '', 'without the key for it Google is asked nothing'],
  ['what cannot be sent holds up the next hour', VAULT, "again ? Date.now() / 1000 : 0)[0].at", '0)[0].at', 'holds up no other'],
  ['what cannot be sent is tried again at once and without end', VAULT, "...(again ? [again] : []), ", '', 'holds up no other'],
  ['what was dropped meanwhile rings all the same', VAULT, "how = still ? await", 'how = url ? await', 'dropped while a place is asked again'],
  ['the same reminders are written again', VAULT, 'return !old || old.at !== r.at ||', 'return true || !old || old.at !== r.at ||', 'sent again cost nothing'],
  ['a lost device stays in until tomorrow when the day is used up', VAULT, "if (took.counted.changes) {", "this.spend('writes', 1); if (took.counted.changes) {", 'rows are used up'],
  ['changes to a ring cost nothing of the day', VAULT, "this.spend('writes', took.counted.changes);", '', 'rows are used up'],
  ['the changes to the rings have no end', VAULT, "if (!ringsFit(this.sql.databaseSize + this.files.away(), rings, took.counted.bytes)) throw new Refused('full');", 'void ringsFit; void rings;', 'changes to the rings have a limit'],
  ['a full vault takes more changes to a ring', VAULT, 'ringsFit(this.sql.databaseSize + this.files.away(), rings', 'ringsFit(0, rings', 'a vault that is full takes no change'],
  ['who has left is kept with keys and all', VAULT, 'past: new Map([...r.past.keys()].map((id) => [id, []])),', '', 'what is kept of a ring'],
  ['an id is free again when its holder has left', VAULT, 'past: new Map([...r.past.keys()].map((id) => [id, []])),', 'past: new Map(),', 'not even of one who has left'],
  ['folding costs nothing', VAULT, "this.spend('writes', 1);\n      for (const s of", 'for (const s of', 'rows are used up'],
  ['a forgotten vault leaves its invite', DOOR, "this.drop(names); this.sql.exec('DELETE FROM invite WHERE ring = ?', buf(ring));", 'this.drop(names); void ring;', 'forgetting takes everything'],
  ['a made-up token uses up the minute of the owner', GATE, "if (!s) { await notTooFast(env.BY_ADDRESS, addressOf(req)); throw new Status(401); }\n  await notTooFast(env.BY_SESSION, b64(s.keep));", "await notTooFast(env.BY_SESSION, token?.split('.')[0] ?? '');\n  if (!s) { await notTooFast(env.BY_ADDRESS, addressOf(req)); throw new Status(401); }", "nobody uses up another"],
  ['made-up tokens may be tried without end', GATE, "if (!s) { await notTooFast(env.BY_ADDRESS, addressOf(req)); throw", 'if (!s) { throw', 'nobody uses up another'],
  ['and so may those that were good once', GATE, 'if (out.status === 401) await notTooFast(env.BY_ADDRESS, place);', 'void place;', 'nobody uses up another'],
  ['lines that say nothing keep a device from its own', VAULT, "for (const [ws] of silent.slice(0, Math.max(0, silent.length - LINES + 1))) this.shut(ws, 'no token');", 'if (silent.length >= LINES) throw new Status(429, 60);', 'strangers who open lines'],
  ['nothing is noted before a part goes out', FILES, 'if (half) { this.begun(file, parts); await wake(); }', '', 'stopped between the bucket and the list'],
  ['a delete and a part overtake each other', FILES, 'const mine = this.last.then(work);', 'const mine = work();', 'sent again while the old one'],
  ['a forgotten vault leaves its files', VAULT, 'await this.files.forget();', '', 'lie there locked and nowhere else'],
  ['a forgotten vault leaves what lies in itself', VAULT, 'await this.ctx.storage.deleteAll();', '', 'empties both places'],
  ['a file from before the switch is looked for in the bucket', FILES, 'const box = p.box ?? await', 'const box = await', 'empties both places'],
  ['everything is said to be forgotten while files lie in a bucket that is not bound', VAULT, 'this.files.reach();', '', 'no bucket is bound and the list names'],
  ['and so is one file', FILES, 'this.reach(file);', '', 'no bucket is bound and the list names'],
  ['forgetting one vault takes the files of another', FILES, 'prefix: `${this.vault}/`', "prefix: ''", 'one vault never reaches'],
  ['only the first answer of the bucket is taken away', FILES, 'await this.bucket().delete(objects.map((o) => o.key));', 'await this.bucket().delete(objects.map((o) => o.key)); return;', 'more than one answer'],
  ['what never became whole stays', VAULT, 'await this.files.sweep(now) ? 0 : now + 3_600_000', 'now + 3_600_000', 'a file that was never finished'],
  ['each address of a home has an allowance of its own', GATE, 'placeOf(req.headers', '(req.headers', 'a whole home network'],
];
const run = (name, place = 'vault') => spawnSync('npx', ['vitest', 'run', '--root', 'workers', '--project', place, '-t', name], { cwd: root, encoding: 'utf8', timeout: 240_000, env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '' } });        // in Actions its answer is coloured, and could not be read
const say = (s) => process.stdout.write(`${s}\n`), missed = []; let n = 0;
// --lines: only whether each line to break is still there, once, and the test that must notice it. No file is changed and no test runs, so it may run beside someone's work.
if (only === '--lines') {
  const tests = [...globSync('workers/*/test/**/*.ts', { cwd: root }), 'packages/sync/test/suite.ts'].map((f) => readFileSync(path.join(root, f), 'utf8')).join('\n'); let bad = 0;
  for (const [what, file, from, , test] of BREAKS) { const why = readFileSync(path.join(root, file), 'utf8').split(from).length !== 2 ? `its line does not stand once in ${file}` : tests.includes(test) ? '' : `no test says "${test}"`; if (why) { say(`STALE   ${what}: ${why}`); bad++; } }
  say(bad ? `${bad} of ${BREAKS.length} prove nothing` : `All ${BREAKS.length} of the servers are there`); process.exit(bad ? 1 : 0);
}
/** The files in which a test of this name stands. */
const filesOf = (test) => globSync(['workers/*/test/**/*.ts', 'packages/sync/test/suite.ts'], { cwd: root }).filter((f) => readFileSync(path.join(root, f), 'utf8').includes(test));
for (const [what, file, from, to, test, place] of pick(root, BREAKS, (b) => [b[1], ...filesOf(b[4])], (b) => b[2]) ?? BREAKS.filter((b) => b[0].includes(only))) {
  const at = path.join(root, file), whole = readFileSync(at, 'utf8');
  if (whole.split(from).length !== 2) { missed.push(`"${what}": its line does not stand once in ${file}`); continue; }
  let r; try { const before = run(test, place); if (before.status || !/Tests\s+\d+ passed/.test(before.stdout)) { missed.push(`"${what}": its test is missing, or fails before anything is broken`); continue; } writeFileSync(at, whole.replace(from, () => to)); r = run(test, place); } finally { writeFileSync(at, whole); }
  const { is, why } = noticed(r.status === 0, `${r.stdout}${r.stderr}`, /Tests\s+\d+ failed/); n++; say(`${{ noticed: 'noticed', fell: 'CRASHED', passed: 'MISSED ' }[is]}  ${what}${why && `: ${why}`}`); if (is !== 'noticed') missed.push(`"${what}": ${is === 'fell' ? 'its test only fell over' : 'no test failed'}`);
}
if (!n && !missed.length) missed.push(`no fault has "${only}" in its name, so nothing is proven`);
say(`\n${n} promises broken, ${missed.length} not noticed`); if (missed.length) { say(missed.join('\n')); process.exitCode = 1; }
