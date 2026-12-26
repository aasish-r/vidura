// Tests of the Swift tests: breaks one rule at a time and expects them to fail. On a Mac only. `node apps/ios/breaks.mjs`, and `--lines` anywhere: is each line still there?
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const here = import.meta.dirname, code = join(here, 'Vidura');
const BREAKS = [
  ['an answer does not end the second ring', 'Rings.swift', '!settled.contains(r.key) && ', ''],
  ['what rang rings again', 'Rings.swift', ' && (r.at > now || given[r.id] != r.at)', ''],
  ['a new agenda forgets an answer nobody has filed', 'Rings.swift', 'answers = answers.filter { a in !a.value.filed }', 'answers = [:]'],
  ['a ring that is over still comes', 'Rings.swift', 'now < r.until && ', ''],
  ['"Later" settles the tablet', 'Rings.swift', 'if !closes { answers[fact]', 'if true { answers[fact]'],
  ['the rings of an answer that nobody gave come', 'Rings.swift', 'r.after == nil || answers', 'true || answers'],
  ['iOS chooses which sixty-four stay', 'Rings.swift', 'static let most = 64', 'static let most = 500'],
  ['the last ones are handed over and not the next', 'Rings.swift', '($0.at, $0.id) < ($1.at, $1.id)', '($0.at, $0.id) > ($1.at, $1.id)'],
  ['a ring that was taken back counts as rung', 'Rings.swift', '$0.value <= now && $0.value > now - Self.keep', '$0.value > now - Self.keep'],
  ['what was undone stays on the screen', 'Rings.swift', 'at >= r.since && !', 'at >= r.since && false && !'],
  ['a locked screen that shows everything is given the words', 'Bell.swift', 'open ? (r.title, r.body', 'true ? (r.title, r.body'],
  ['the placeholder is not ours', 'Bell.swift', 'hiddenPreviewsBodyPlaceholder: r.locked, options: []', 'hiddenPreviewsBodyPlaceholder: r.title, options: [.hiddenPreviewsShowTitle]'],
  ['a button needs no unlocked phone', 'Bell.swift', '$0.whileLocked == true ? [] : [.authenticationRequired]', '[]'],
  ['the hour goes along to another time zone', 'Bell.swift', 'cal.timeZone = TimeZone(secondsFromGMT: 0)!', 'cal.timeZone = TimeZone(identifier: "Asia/Kolkata")!'],
  ['the page can reach a file beside its own', 'Screen.swift', '!parts.contains(where: { $0.isEmpty || $0.hasPrefix(".") }), ', ''],
  ['a link of another address is followed', 'Opening.swift', 'url.host() == host && ', ''],
  ['a link with a name in it is followed', 'Opening.swift', 'url.user() == nil && ', ''],
  ['an answer waits for the list of rings', 'Bell.swift', 'let what = request.content.userInfo; guard', 'await turn.after {}; let what = request.content.userInfo; guard'],
  ['an open phone says the same twice', 'Bell.swift', 'r.body ?? (r.locked == r.title ? "" : r.locked)', 'r.body ?? r.locked'],
  ['two tablets have one place in the inbox', 'Inbox.swift', 'id.lastIndex(of: "@")', 'id.firstIndex(of: "@")'],
  ['a long key is longer than the name of a file', 'Inbox.swift', 'SHA256.hash(data: Data(place.utf8))', 'Array(place.utf8)'],
  ['a file of any size is kept', 'Inbox.swift', 'size > 0, size <= most', 'size > 0'],
  ['a newer answer goes with the older one', 'Inbox.swift', 'let gone = take().map(\\.id).filter(ids.contains)', 'let gone = Array(ids)'],
  ['a key that is gone is called none', 'Keychain.swift', 'if there(name) { throw Unreadable() }; return nil', 'return nil'],
  ['a key goes to the next phone', 'Keychain.swift', 'add[kSecAttrAccessible] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly', 'add[kSecAttrAccessible] = kSecAttrAccessibleWhenUnlocked'],
  ['our folder goes into a backup', 'Files.swift', 'v.isExcludedFromBackup = true', 'v.isExcludedFromBackup = false'],
];
const only = process.argv.slice(2).filter((a) => !a.startsWith('-')).join(' ');
if (process.argv.includes('--lines')) {
  const gone = BREAKS.filter(([, file, from]) => readFileSync(join(code, file), 'utf8').split(from).length !== 2);
  for (const [name] of gone) console.log(`STALE  ${name}`); console.log(gone.length ? `${gone.length} of ${BREAKS.length} are not there` : `All ${BREAKS.length} of the iPhone app are there`); process.exit(gone.length ? 1 : 0);
}
const phone = process.env.PHONE; if (!phone) throw new Error('PHONE: the id of a simulator that has started');
const run = () => spawnSync('xcodebuild', ['test', '-project', 'Vidura.xcodeproj', '-scheme', 'Vidura', '-destination', `id=${phone}`, '-derivedDataPath', 'build', '-only-testing:ViduraTests', 'CODE_SIGN_IDENTITY=-', `ARCHS=${process.arch === 'arm64' ? 'arm64' : 'x86_64'}`], { cwd: here, encoding: 'utf8', maxBuffer: 1 << 28 });
if (!BREAKS.some(([n]) => n.includes(only))) { console.log(`No fault here has "${only}" in its name, so nothing is proven`); process.exit(1); }
let missed = 0; const first = run(); if (first.status) { console.log(`STALE  with nothing broken the tests fail\n${first.stdout.slice(-3000)}`); process.exit(1); }
for (const [name, file, from, to] of BREAKS.filter(([n]) => n.includes(only))) {
  const at = join(code, file), whole = readFileSync(at, 'utf8'); writeFileSync(at, whole.replace(from, () => to));
  // Red because a test failed, and not because the broken line cannot be built.
  try { const r = run(), out = r.stdout + r.stderr, caught = r.status !== 0 && /error: -\[ViduraTests|Test Case .* failed|failed - |XCTAssert/.test(out), built = !/\.swift:\d+:\d+: error: (?!-\[)/.test(out); if (!caught || !built) missed++; console.log(`${caught && built ? 'caught' : built ? 'MISSED' : 'BROKEN'}  ${name}`);
    // What Xcode said, the first two times: when every fault goes unnoticed it is this script that does not judge.
    if ((!caught || !built) && missed <= 2) console.log(`  it ended with ${r.status ?? r.signal ?? r.error}\n${out.split('\n').filter((l) => /error|fail|\*\* |Executed|Compil/i.test(l)).slice(-25).join('\n').slice(-4000)}`); } finally { writeFileSync(at, whole); }
}
console.log(missed ? `${missed} went unnoticed` : 'All were noticed'); process.exit(missed ? 1 : 0);
