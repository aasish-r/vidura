// Tests of the Kotlin tests: breaks one rule at a time and expects them to fail. In CI. `node apps/android/breaks.mjs`
import { spawnSync } from 'node:child_process';
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { careful, pick } from '../../tools/safe/changed.ts';

const here = import.meta.dirname, code = join(here, 'app/src/main/java/day/vidura/app');
const BREAKS = [
  ['swiped away right after another one, a reminder comes back', 'Bell.kt', 'if (stilled.remove(key)) notes(ctx).cancel(key, TAG_ID); hush', 'hush'],
  ['a tablet that rings anew goes with an old swipe', 'Bell.kt', 'stilled -= r.key; ', ''],
  ['a reminder cannot be swiped away', 'Bell.kt', '.setAutoCancel(true).setOnlyAlertOnce(quiet)', '.setAutoCancel(true).setOngoing(true).setOnlyAlertOnce(quiet)'],
  ['a tablet that was swiped away counts as taken', 'Bell.kt', 'return Bell.swiped(ctx, intent.getStringExtra("key") ?: return, intent.getLongExtra("at", 0).takeIf { it > 0 })', 'return Bell.answer(ctx, "", intent.getStringExtra("key") ?: return, "taken", false)'],
  ['a note of a ring holds its words', 'Notes.kt', 'n.with(at, "rang", r.about)', 'n.with(at, "rang", r.about, r.title)'],
  ['a ring that could not be shown is noted each time', 'Notes.kt', 'it.kind == "shut" && it.id == r.about', 'false'],
  ['what the bell did is kept for ever', 'Notes.kt', '.filter { it.at >= at / MINUTE - KEPT }', ''],
  ['a reminder that another app cut off stays silent', 'Rings.kt', '!heard && may && !lit', 'false && may && !lit'],
  ['a late swipe silences the next reminder', 'Rings.kt', 'mine > theirs + 1000 && age < 3000', 'false'],
  ['what rings beside it goes on after an answer', 'Rings.kt', 'mine > theirs + 1000 && age < 3000', 'age < 3000'],
  ['it begins again under the eyes of whoever reads it', 'Rings.kt', ' && !lit &&', ' &&'],
  ['it rings for minutes', 'Rings.kt', 'first < 50_000', 'true'],
  ['an answer does not end the second ring', 'Rings.kt', 'it.id !in shown && it.key !in done', 'it.id !in shown'],
  ['a ring is shown again', 'Rings.kt', 'it.id !in shown && it.key !in done', 'it.key !in done'],
  ['a new agenda forgets an answer nobody has filed', 'Rings.kt', 'answers.filterValues { !it.filed }', 'emptyMap()'],
  ['a ring that is too late still comes', 'Rings.kt', 'it.at <= now && now < it.until', 'it.at <= now'],
  ['a missing word becomes "null"', 'Rings.kt', 'if (isNull(name)) null else getString(name)', 'opt(name).toString()'],
  ['"Later" settles the tablet', 'Rings.kt', 'if (closes) this else answered(fact, key, button, now)', 'answered(fact, key, button, now)'],
  ['the rings of an answer that nobody gave come', 'Rings.kt', ' && awake(it) &&', ' &&'],
  ['an answer on a locked phone wakes no ring', 'Rings.kt', 'r.after == "${it.key}/${it.button}"', 'r.after == ""'],
  ['put off, the second ring of a tablet comes all the same', 'Rings.kt', ' && it.key !in later }', ' }'],
  ['opened, the notice says the words of an older ring', 'Rings.kt', '.maxByOrNull { it.value.at }?.let { s ->', '.minByOrNull { it.value.at }?.let { s ->'],
  ['what was put off never rings', 'Rings.kt', ' + later.values.filter { it.id !in shown }', ''],
  ['put off, it rings again and again', 'Rings.kt', 'later.values.filter { it.id !in shown }', 'later.values'],
  ['what was put off is lost when the phone restarts', 'Rings.kt', 'o.optJSONObject("later")?.map(Ring::of).orEmpty()', 'emptyMap<String, Ring>()'],
  ['a new list loses what was put off', 'Rings.kt', 'seen, stays)', 'seen)'],
  ['taken, and the ring that was put off comes', 'Rings.kt', ', later = later - key)', ')'],
  ['done elsewhere, and the ring that was put off comes', 'Rings.kt', 'key !in over && (', '('],
  ['put off past the next dose', 'Rings.kt', 'if (r.at > end) r.copy(at = maxOf(end, now)) else r', 'r'],
  ['it may be put off as far as anybody likes', 'Rings.kt', '(last == null || it <= last)', 'true'],
  ['rung under one name, it rings under the other', 'Rings.kt', ' + same, waits', ', waits'],
  ['past midnight, tomorrow is the day after', 'Rings.kt', '.minusHours(4)', ''],
  ['put off, it says the minute that has gone by', 'Rings.kt', 'locked = b.again?.locked ?: locked', 'locked = locked'],
  ['put off twice, and only the last minute is told', 'Rings.kt', 'rang = rang + at,', 'rang = listOf(at),'],
  ['a locked phone is told the title', 'Rings.kt', 'if (toLocked) Words(locked)', 'if (toLocked) Words(title, locked)'],
  ['a locked phone is told the rest of it', 'Rings.kt', 'if (toLocked) Words(locked)', 'if (toLocked) Words(locked, body)'],
  ['a thing on the list has only the short sound', 'Rings.kt', 'if (soft) Channel.TASKS', 'if (soft) Channel.REST'],
  ['what Vidura thought of by itself rings like an alarm', 'Rings.kt', 'if (!exact || quiet) Channel.REST', 'if (quiet) Channel.REST'],
  ['a question that waits rings like an alarm', 'Rings.kt', 'if (!exact || quiet) Channel.REST', 'if (!exact) Channel.REST'],
  ['whoever had silenced the old sound is rung at', 'Rings.kt', 'if (old == null || old >= was) LOUD else old', 'LOUD'],
  ['a note of the same minute makes a tablet silent', 'Rings.kt', 'due.sortedBy { it.channel == Channel.REST }', 'due'],
  ['the old channel stays', 'Rings.kt', 'there.filter { it == OLD && it !in stands }', 'emptyList<String>()'],
  ['the old channel takes a notice along that nobody has answered', 'Rings.kt', 'it == OLD && it !in stands', 'it == OLD'],
  ['it vibrates on after the tone', 'Rings.kt', 'LongArray(58)', 'LongArray(580)'],
  ['a new sound under an old name, and Android keeps the old sound', 'Rings.kt', 'TABLETS("ring-tablets"', 'TABLETS("exact"'],
  ['what was undone stays on the screen', 'Rings.kt', 's.at >= since && stands.none', 'false && stands.none'],
  ['a tablet that is still to be taken leaves the screen', 'Rings.kt', '.map { rings -> rings.maxBy { it.value.at } }', '.map { rings -> rings.minBy { it.value.at } }'],
  ['the notice of an answered hour goes when the answer is filed', 'Rings.kt', 'id == it || id.startsWith("$it/")', 'id == it'],
  ['a locked phone shows whose tablet it is, on the button', 'Rings.kt', '.map { it to it.label }', '.map { it to (it.open ?: it.label) }'],
  ['an open phone does not say whose tablet it marks', 'Rings.kt', 'it to (it.open ?: it.label)', 'it to it.label'],
  ['passing by is coming home', 'Near.kt', 'const val STAY = 2 * 60_000L', 'const val STAY = 0L'],
  ['a position that jumps is leaving', 'Near.kt', 'const val AWAY = 5 * 60_000L', 'const val AWAY = 0L'],
  ['being there already counts as coming', 'Near.kt', 'return if (crossed) step', 'return if (true) step'],
  ['back from an errand is back from dinner', 'Near.kt', 'it.on == on && now >= it.from &&', 'it.on == on &&'],
  ['a circle stays after its reminder is done', 'Near.kt', 'return circles.filter { c -> early.any { it.circle == c.id && it.entry in open } }', 'return circles'],
  ['what was known of a place outlives its circle', 'Near.kt', 'copy(seen = seen.filterKeys(on::contains), handles', 'copy(seen = seen, handles'],
  ['who was out is forgotten when no circle is taken', 'Near.kt', 'restarted().copy(handles = emptyMap())', 'blind()'],
  ['whoever is out is not known as out', 'Near.kt', 'needed(rings, now).filter { seen[it.id]?.inside == null }', 'emptyList()'],
  ['an old word of Google\'s service beats a fresh look', 'Near.kt', 'copy(seen = seen + of.associate { it.id to Seen(false) })', 'copy(seen = of.associate { it.id to Seen(false) } + seen)'],
  ['at the edge of a place counts as out', 'Near.kt', 'away > circle.metres + wrongBy', 'away > circle.metres'],
  ['a place that moved keeps who was seen there', 'Near.kt', 'circles.filterTo(HashSet()) { it in this.circles }', 'circles'],
  ['a place rings what has rung already', 'Rings.kt', 'fun open(now: Long) = waiting().filter', 'fun open(now: Long) = entries.filter'],
  ['a ring by the place asks to be told by the place again', 'Rings.kt', 'buttons = r.buttons.filter { b -> entries.none { it.after == "${r.key}/${b.key}" } }', 'buttons = r.buttons'],
  ['a ring that came early is remembered by the minute it rang', 'Rings.kt', 'r.copy(title = c.title', 'r.copy(at = now, title = c.title'],
  ['two tablets have one place in the inbox', 'Inbox.kt', "id.substringBeforeLast('@')", "id.substringBefore('@')"],
  ['a newer answer lies beside the older one', 'Inbox.kt', "id.substringBeforeLast('@')", 'id'],
  ['a long key is longer than the name of a file', 'Inbox.kt', `MessageDigest.getInstance("SHA-256").digest(id.substringBeforeLast('@').toByteArray()).hex()`, "id.substringBeforeLast('@').toByteArray().hex()"],
  ['an answer waits for the file of another app', 'Inbox.kt', '    fun addFile(', '    @Synchronized fun addFile('],
  ['what comes too late is written all the same', 'Inbox.kt', 'if (share.over) return', ''],
  ['half a file stays behind', 'Inbox.kt', 'share.over = true; clear(ctx, name(share.id))', 'share.over = true'],
  ['two files at a time', 'Inbox.kt', 'if (!sharing.compareAndSet(false, true)) return false', 'sharing.set(true)'],
  ['another app is waited for without end', 'Inbox.kt', '.join(wait)', '.join()'],
  ['the microphone goes quiet without a word', 'Speech.kt', 'if (asked) "" else "failed"', '""'],
  ['a chosen language is lost when the app is closed at once', 'Speech.kt', 'return kept.commit()', 'kept.apply(); return true'],
  ['nonsense that looks right: the second language is listened for in the place of the first', 'Speech.kt', 'among(wanted.take(1), all).isEmpty() -> "other"', 'false -> "other"'],
  ['another language is listened for in the place of a missing one', 'Speech.kt', '}.distinct()', '}.distinct().ifEmpty { has.take(1) }'],
  ['a link of another host opens the app', 'Guard.kt', ' && l.host == BuildConfig.HOST', ''],
  ['a link to any place opens the app', 'Guard.kt', ' && l.path in setOf("/i", "/link", "/with")', ''],
  ['the leave for mail goes with any address the rules name', 'Mail.kt', '""").matches(path)', '""").containsMatchIn(path)'],
  ['an answer to another question lets somebody in', 'Way.kt', 'if (!MessageDigest.isEqual(s.toByteArray(), one("state").toByteArray())) return null', ''],
  ['an answer is good twice', 'Way.kt', '        state = null\n        if (clock()', '        if (clock()'],
  ['an old answer lets somebody in', 'Way.kt', 'if (clock() - since !in 0..LASTS) return null', ''],
  ['a question that was given up still waits', 'Way.kt', '@Synchronized fun end() { state = null }', '@Synchronized fun end() { }'],
  ['the answer may come to any address', 'Way.kt', ' || l.host != host', ''],
  ['the answer may come to a browser\'s own place', 'Way.kt', ' || l.path != PATH', ''],
  ['the state can be guessed', 'Way.kt', 'ByteArray(32).also { SecureRandom().nextBytes(it) }', 'ByteArray(32)'],
  ['a leave without the box for the folder is taken', 'Way.kt', 'if (Drawer.LEAVE !in one("scope").split(\' \')) return Said(null, "no")', ''],
  ['Google takes the account of the first time without a word', 'Way.kt', ', "prompt" to "select_account"', ''],
  ['never given is called ended', 'MailSays.kt', 'if (had) "ended" else "none"', '"ended"'],
  ['without a line Google does not know the app', 'MailSays.kt', 'code != null && soon(code) -> "failed"', 'code != null && soon(code) -> "cannot"'],
  ['stopping mail ends the way in', 'MailLeave.kt', 'Whose.OTHER -> null; Whose.GONE', 'Whose.OTHER -> send("/revoke", "token", leave).first == 200; Whose.GONE'],
  ['any project is the one for mail', 'MailLeave.kt', 'project.isNotEmpty() && client.substringBefore(\'-\') == project', 'client.startsWith(project)'],
  ['what Google did not say counts as a yes', 'MailLeave.kt', 'if (client.isEmpty()) throw IOException("no answer")', 'if (client.isEmpty()) return Whose.MAIL'],
  ['a detour takes the leave to another address', 'Drawer.kt', 'c.instanceFollowRedirects = false', 'c.instanceFollowRedirects = true'],
  ['a strange answer from Google is an empty folder', 'Drawer.kt', 'page.optJSONArray("files") ?: throw Refused("failed")', 'page.optJSONArray("files") ?: JSONArray()'],
  ['a list without an end counts as a whole one', 'Drawer.kt', "        throw Refused(\"failed\")\n    }\n\n    fun read", "        return ids\n    }\n\n    fun read"],
  ['an id leads to another place', 'Drawer.kt', 'if (Regex("[A-Za-z0-9_-]{1,200}").matches(s)) s else throw Refused("failed")', 's'],
  ['the file of another is taken for ours', 'Drawer.kt', "name = '$NAME' and trashed", "name = 'other.json' and trashed"],
  ['a leave that is over is an empty folder', 'Drawer.kt', '401, 403 -> throw Refused("leave")', '401, 403 -> "{\\"files\\":[]}"'],
  ['no connection is told as a refusal', 'Drawer.kt', 'is IOException -> "offline"', 'is IOException -> "leave"'],
  ['a huge answer is taken in', 'Drawer.kt', 'if (all.size() > MOST) throw Refused("failed")', ''],
  ['an app nobody marked is asked about', 'Pull.kt', 'focus.apps.firstOrNull { it.id == front && now', 'focus.apps.firstOrNull { front != null && now'],
  ['asked again within the five minutes', 'Pull.kt', 'went == OPEN -> now + OPENS', 'went == OPEN -> now'],
  ['what is needed for this is asked about again', 'Pull.kt', 'went == OPEN && needs -> focus.last', 'false -> focus.last'],
  ['with a new end, what was needed is asked about', 'Pull.kt', 'if (until == focus.last) by.last else until', 'until'],
  ['a new focus keeps the answers of the last one', 'Pull.kt', 'if (by.id != focus.id) Pull(by, front = front) else ', ''],
  ['asked after the focus is over', 'Pull.kt', 'if (over(now)) null else focus.apps', 'focus.apps'],
  ['asked while the app goes away', 'Pull.kt', 'went == BACK -> now + LEAVES', 'went == BACK -> now'],
  ['an old sign counts for the newest', 'Pull.kt', 'signs.maxByOrNull', 'signs.minByOrNull'],
  ['minutes are shown that nobody knows', 'Pull.kt', 'if (until == null || until <= now) about', 'if (until == null) left else if (until <= now) about'],
  ['what was needed for this counts as time away', 'Pull.kt', 'quiet[it] != focus.last }', 'true }'],
  ['time after the end counts as time away', 'Pull.kt', 'minOf(now, focus.last)', 'now'],
  ['own words lose their end', 'Pull.kt', 'const val MOST = 200', 'const val MOST = 10'],
  ['asked once is rung at every look', 'Look.kt', 'now.any { it !in was }', 'now.isNotEmpty()'],
  ['a look that failed counts as looked', 'Look.kt', 'catch (_: Exception) { return same }\n        fun upTo', 'catch (_: Exception) { return Seen(JSONObject(g.toString()).put("after", 999), false) }\n        fun upTo'],
  ['a group one was taken out of is asked for ever', 'Look.kt', 'if (c.responseCode == 401) throw Shut()', ''],
  ['the engine is started for nothing', 'Look.kt', 'if (rows.isEmpty()) return same', ''],
  ['the token goes wherever an answer points', 'Look.kt', 'c.instanceFollowRedirects = false', 'c.instanceFollowRedirects = true'],
  ['what refuses for a moment is given up at once', 'Look.kt', 'for (i in 1..2) try { return work() }', 'for (i in 1..0) try { return work() }'],
  ['a box may unpack without end', 'Look.kt', 'if (out.size() > most) return null', ''],
  ['a list as long as somebody says is made', 'Look.kt', '4 -> { if (n > left) throw Bad(); ', '4 -> { '],
  ['a locked fact opens under another name', 'Envelope.kt', '; updateAAD(name.toByteArray())', ''],
  ['a picture that can carry a script is taken from another app', 'Opening.kt', 'it in PICTURES }', 'it?.startsWith("image/") == true }'],
];
// --lines: only whether each line to break is still there. No file is changed and nothing is built (npm run lines).
if (process.argv[2] === '--lines') {
  const gone = BREAKS.filter(([, file, from]) => !readFileSync(join(code, file), 'utf8').includes(from)); for (const [what, file] of gone) process.stdout.write(`STALE   ${what}: ${file} no longer holds what it breaks\n`);
  process.stdout.write(gone.length ? `${gone.length} of ${BREAKS.length} prove nothing\n` : `All ${BREAKS.length} of the Android app are there\n`); process.exit(gone.length ? 1 : 0);
}
// --since origin/main: only those near what has changed. Any change to the Kotlin tests is near to all of them.
// SHARE=0/2: a half of them, for two machines.
const [nth, of] = (process.env.SHARE ?? '0/1').split('/').map(Number); if (!(nth >= 0 && nth < of)) { process.stdout.write(`"${process.env.SHARE}" is no share. It is said like this: 0/2\n`); process.exit(1); }
const TESTS = globSync('apps/android/app/src/test/**/*.kt', { cwd: join(here, '../..') }), mine = (pick(join(here, '../..'), BREAKS, (b) => [`apps/android/app/src/main/java/day/vidura/app/${b[1]}`, ...TESTS], (b) => b[2], undefined, (b) => careful(b[1])) ?? BREAKS).filter((_, i) => i % of === nth);
const run = () => spawnSync('./gradlew', ['testDebugUnitTest', '--console=plain', '-q'], { cwd: here, encoding: 'utf8' });
const say = (s) => process.stdout.write(`${s}\n`);
// Cut off in the middle, it first puts back the file it has just broken: while Gradle runs nothing else is heard here, and the line after it restores.
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => process.exit(1));
const first = run();
if (first.status) { say(`The tests fail before anything is broken.\n${(first.stdout + first.stderr).slice(-3000)}`); process.exit(1); }
let missed = 0;
for (const [what, file, from, to] of mine) {
  const path = join(code, file), whole = readFileSync(path, 'utf8');
  if (!whole.includes(from)) { missed++; say(`STALE    ${what}: ${file} no longer holds what it breaks`); continue; }     // red at the end, and the ones after it are tried all the same
  if (!whole.includes(from)) { missed++; say(`STALE    ${what}: ${file} no longer holds that line`); continue; }   // the others are tried all the same
  writeFileSync(path, whole.replaceAll(from, to)); const r = run(); writeFileSync(path, whole);
  const caught = r.status !== 0 && /tests? completed, \d+ failed/.test(r.stdout + r.stderr);   // it must be a test that fails, and not the build
  if (!caught) { missed++; say((r.stdout + r.stderr).slice(0, 800)); }
  say(`${caught ? 'noticed' : 'MISSED '}  ${what}`);
}
process.exit(missed ? 1 : 0);
