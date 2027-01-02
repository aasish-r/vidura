// offer.sh: what a release of the phone app asks GitHub, and what it writes there. GitHub and the site are played, git is real.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const root = join(import.meta.dirname, '..'), sha = (t: string) => createHash('sha256').update(t).digest('hex'), FILE = 'the app 730', SUM = sha(FILE), CERT = 'AB:CD';
interface Release { id: number; tag_name: string; draft: boolean; prerelease?: boolean; name?: string; assets: { digest: string }[] }
interface Hub { approvals: { state: string; environments: { name: string }[] }[]; run: object; jobs: { name: string; conclusion: string }[]; releases: Release[]; line: string; /** What the website offers. */ online: number; asks: number; others: { id: number; file: string; job: string; status: string; run?: string }[]; /** What fails once. */ fails: string[]; did: string[] }
const release = (n: number, more: Partial<Release> = {}): Release => ({ id: n, tag_name: `app-0.1.${n}`, draft: false, assets: [{ digest: `sha256:${SUM}` }], ...more });
/** `gh` and `curl`, with GitHub in a file. It knows the calls that offer.sh makes and no other. */
const PLAYED = `#!/usr/bin/env node
const fs = require('node:fs'), { spawnSync } = require('node:child_process'), file = process.env.HUB, hub = JSON.parse(fs.readFileSync(file, 'utf8')), all = process.argv.slice(2), curl = process.argv[1].endsWith('curl');
const end = (code, out) => { fs.writeFileSync(file, JSON.stringify(hub)); if (out !== undefined) process.stdout.write(out); process.exit(code); };
const fail = (what) => { const i = hub.fails.indexOf(what); if (i >= 0) { hub.fails.splice(i, 1); end(1, ''); } };
if (curl) { const to = all.find((x) => x.startsWith('https://'));
  if (to.includes('pushKey')) end(0, process.env.SITE ? 'HTTP/2 200\\r\\nx-vidura-version: ' + process.env.SITE + '\\r\\n' : 'HTTP/2 200\\r\\n');
  if (to.endsWith('/phone-app.json')) { fail('site'); end(0, JSON.stringify({ number: hub.online })); }
  fail('upload'); const r = hub.releases.find((x) => String(x.id) === /releases\\/(\\d+)\\/assets/.exec(to)[1]); r.assets.push({ digest: 'sha256:' + require('node:crypto').createHash('sha256').update(fs.readFileSync(all[all.indexOf('--data-binary') + 1].slice(1))).digest('hex') }); hub.did.push('upload'); end(0); }
let at, method = 'GET', jq; const f = {}; for (let i = 1; i < all.length; i++) { if (all[i] === '-X') method = all[++i]; else if (all[i] === '--jq') jq = all[++i]; else if (all[i] === '-f' || all[i] === '-F') { const [k, ...v] = all[++i].split('='); const t = v.join('='); f[k] = all[i - 1] === '-F' ? t === 'true' : t; } else at = all[i]; }
if (method === 'GET' && Object.keys(f).length) method = 'POST'; at = at.replace('repos/a/b/', ''); const hash = (t) => require('node:crypto').createHash('sha1').update(t).digest('hex');
const give = (v) => { if (!jq) end(0, JSON.stringify(v)); const r = spawnSync('jq', ['-r', jq], { input: JSON.stringify(v), encoding: 'utf8' }); if (r.status) { process.stderr.write(r.stderr); end(1); } end(0, r.stdout); };
if (method !== 'GET') hub.did.push(method + ' ' + at);
const one = hub.releases.find((x) => at === 'releases/' + x.id);
if (/^actions\\/runs\\/\\d+\\/approvals$/.test(at)) { fail('approvals'); give(hub.approvals); }
if (/^actions\\/runs\\/\\d+$/.test(at)) give(hub.run);
if (/^environments\\//.test(at)) give({ protection_rules: [{ type: 'branch_policy' }, ...(hub.asks ? [{ type: 'required_reviewers', reviewers: Array(hub.asks).fill({}) }] : [])] });
const w = /^actions\\/workflows\\/(.*)\\/runs\\?status=(\\w+)/.exec(at); if (w) { fail('runs'); give({ workflow_runs: hub.others.filter((x) => x.file === w[1] && (x.run ?? 'in_progress') === w[2]) }); }
const other = hub.others.find((x) => at.startsWith('actions/runs/' + x.id + '/jobs')); if (other) give({ jobs: [{ name: other.job, status: other.status }] });
if (/^actions\\/runs\\/\\d+\\/jobs/.test(at)) give({ jobs: hub.jobs });
if (at === 'releases' && method === 'POST') { const r = { id: 9000 + hub.did.length, tag_name: f.tag_name, draft: f.draft, name: f.name, to: f.target_commitish, assets: [] }; hub.releases.push(r); give(r); }
if (at.startsWith('releases?')) { fail('releases'); give(hub.releases); }
if (one && method === 'DELETE') { if (!one.draft) end(1, 'this one is public'); hub.releases.splice(hub.releases.indexOf(one), 1); end(0); }
if (one && method === 'PATCH') { Object.assign(one, f); end(0, '{}'); }
if (at.startsWith('contents/apps/front/android.json') && method === 'GET') { fail('read'); give({ sha: hash(hub.line), content: Buffer.from(hub.line).toString('base64').replace(/(.{60})/g, '$1\\n') }); }
if (at === 'contents/apps/front/android.json' && method === 'PUT') { fail('line'); if (f.sha !== hash(hub.line) || f.branch !== 'main') end(1, '409'); hub.line = Buffer.from(f.content, 'base64').toString(); hub.message = f.message; end(0, '{}'); }
process.stderr.write('nobody taught me ' + method + ' ' + at); end(2);
`;
const LINE = (app: object | null) => `${JSON.stringify({ package: 'day.vidura.app', certs: [CERT], app })}\n`;
function inside(play: (p: { home: string; hub(change?: (h: Hub) => void): Hub; run(args: string[], env?: Record<string, string>): { code: number | null; said: string; out: string } }) => void): void {
  const home = mkdtempSync(join(tmpdir(), 'offer-')), file = join(home, 'hub.json'), bin = join(home, 'bin'); mkdirSync(bin); for (const n of ['gh', 'curl']) writeFileSync(join(bin, n), PLAYED, { mode: 0o755 });
  const hub = (change?: (h: Hub) => void): Hub => { const h = JSON.parse(readFileSync(file, 'utf8')) as Hub; if (change) { change(h); writeFileSync(file, JSON.stringify(h)); } return h; };
  writeFileSync(file, JSON.stringify({ approvals: [], run: { path: '.github/workflows/android.yml', head_branch: 'main', head_repository: { full_name: 'a/b' }, event: 'workflow_dispatch', run_number: 730, head_sha: 'c0ffee' }, jobs: [{ name: 'Sign the app (first click)', conclusion: 'success' }], releases: [release(408, { tag_name: 'early-0.1.408' }), { ...release(1), tag_name: 'something' }], line: LINE(null), online: 730, asks: 1, others: [], fails: [], did: [] } satisfies Hub));
  writeFileSync(join(home, 'the.apk'), FILE);
  const script = existsSync(join(home, 'repo')) ? '' : join(root, 'offer.sh');
  const run = (args: string[], env: Record<string, string> = {}) => { const out = join(home, 'out.txt'); writeFileSync(out, ''); const { AT: cwd = home, ...more } = env, r = spawnSync(more.SCRIPT ?? script, args, { cwd, encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, HUB: file, REPO: 'a/b', GH_TOKEN: 'x', GITHUB_RUN_ID: '77', GITHUB_OUTPUT: out, REST: '0', ...more } }); return { code: r.status, said: r.stdout + r.stderr, out: readFileSync(out, 'utf8') }; };
  try { play({ home, hub, run }); } finally { rmSync(home, { recursive: true, force: true }); }
}
const APP = `730:${SUM}`, offered = { number: 730, sha256: SUM };

test('nobody was asked, somebody said no, or GitHub does not say: nothing is signed and nothing is offered', () => inside(({ hub, run }) => {
  const yes = (name: string, state = 'approved') => ({ state, environments: [{ name }] });
  for (const e of ['signing', 'production']) {
    for (const approvals of [[], [yes(e, 'rejected')], [yes(e === 'signing' ? 'production' : 'signing')]]) { hub((h) => { h.approvals = approvals; }); const r = run(['asked', e]); assert.equal(r.code, 1, JSON.stringify(approvals)); assert.match(r.said, /Nobody has said yes/); }
    hub((h) => { h.approvals = [yes('signing'), yes('production')]; }); assert.equal(run(['asked', e]).code, 0); hub((h) => { h.fails = ['approvals']; }); assert.equal(run(['asked', e]).code, 1);
    // A yes from an earlier start of the same run stays in GitHub's list. The environment has to ask today as well.
    hub((h) => { h.asks = 0; }); for (const how of ['asked', 'reviewers']) assert.match(run([how, e]).said, /asks nobody/); hub((h) => { h.asks = 1; }); assert.equal(run(['reviewers', e]).code, 0);
  }
}));
test('two that put something online at once: each sees the other and stops, and whoever only waits for a click is in nobody’s way', () => inside(({ hub, run }) => {
  const OFFER = 'Offer it to people (second click)'; for (const [id, file, job, status, free] of [[5, 'deploy.yml', 'deploy', 'in_progress', false], [5, 'android.yml', OFFER, 'in_progress', false], [5, 'deploy.yml', 'deploy', 'waiting', true], [5, 'deploy.yml', 'build', 'in_progress', true], [5, 'android.yml', OFFER, 'waiting', true], [77, 'android.yml', OFFER, 'in_progress', true]] as const) { hub((h) => { h.others = [{ id, file, job, status }]; }); const r = run(['alone']); assert.equal(r.code, free ? 0 : 1, `${file} ${job} ${status}: ${r.said}`); if (!free) assert.match(r.said, /right now: 5/); }
  for (const late of ['queued', 'waiting', 'pending']) { hub((h) => { h.others = [{ id: 5, file: 'deploy.yml', job: 'deploy', status: 'in_progress', run: late }]; }); assert.equal(run(['alone']).code, 1, `GitHub still calls the run ${late}`); }
  hub((h) => { h.others = []; h.fails = ['runs']; }); assert.equal(run(['alone']).code, 1, 'GitHub gives no answer'); assert.equal(run(['alone']).code, 0);
}));
test('only an app that Android on main has signed is taken', () => inside(({ hub, run }) => {
  assert.deepEqual(run(['signed', '55']), { code: 0, said: '', out: 'number=730\ncommit=c0ffee\n' });
  const was = hub(); for (const [what, change] of [['a branch', (h: Hub) => { Object.assign(h.run, { head_branch: 'mine' }); }], ['a fork', (h: Hub) => { Object.assign(h.run, { head_repository: { full_name: 'x/b' } }); }], ['another workflow', (h: Hub) => { Object.assign(h.run, { path: '.github/workflows/web.yml' }); }], ['a push', (h: Hub) => { Object.assign(h.run, { event: 'pull_request' }); }], ['not signed', (h: Hub) => { h.jobs[0].conclusion = 'failure'; }], ['another job', (h: Hub) => { h.jobs[0].name = 'sign'; }]] as const) { hub(change); const r = run(['signed', '55']); assert.equal(r.code, 1, what); assert.equal(r.out, '', what); hub((h) => { Object.assign(h, was); }); }
  for (const x of ['', '5 5', '../1', 'none']) assert.equal(run(['signed', x]).code, 1, x);
}));
test('what is built is the version that is online, with this app in its settings and nothing else changed', () => inside(({ home, hub, run }) => {
  const repo = join(home, 'repo'), at = join(repo, 'apps/android'), json = join(repo, 'apps/front/android.json'), git = (...a: string[]) => { const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.invalid', ...a], { cwd: repo, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  mkdirSync(at, { recursive: true }); mkdirSync(join(repo, 'apps/front')); cpSync(join(root, 'offer.sh'), join(at, 'offer.sh')); writeFileSync(json, LINE(null)); writeFileSync(join(repo, 'page'), 'old');
  // It stands in for final.sh, which has tests of its own, and says what that one says.
  writeFileSync(join(at, 'final.sh'), '#!/bin/sh\n[ "$2" = "$(cat "$1" | tr -dc 0-9)" ] || { echo "::error::Its number is another"; exit 1; }\necho "$2 $(sha256sum "$1" | cut -d" " -f1)"\n', { mode: 0o755 });
  git('init', '-q', '-b', 'main'); git('add', '.'); git('commit', '-qm', 'one'); const online = git('rev-parse', 'HEAD'); writeFileSync(join(repo, 'page'), 'new'); git('commit', '-qam', 'two'); git('update-ref', 'refs/remotes/origin/main', 'HEAD'); git('checkout', '-q', '-b', 'mine'); git('commit', '-q', '--allow-empty', '-m', 'three'); const mine = git('rev-parse', 'HEAD');
  const site = (args: string[], SITE = online.slice(0, 7)) => { spawnSync('git', ['worktree', 'remove', '--force', 'online'], { cwd: repo }); return run(['site', ...args], { AT: repo, SCRIPT: join(at, 'offer.sh'), SITE }); }, apk = join(home, 'the.apk'), made = () => JSON.parse(readFileSync(join(repo, 'online/apps/front/android.json'), 'utf8')) as object;
  const good = site(['730', apk]); assert.equal(good.code, 0, good.said); assert.equal(good.out, `site=${online}\napp=${APP}\n`); assert.equal(readFileSync(join(repo, 'online/page'), 'utf8'), 'old', 'and not the newest main'); assert.deepEqual(made(), { package: 'day.vidura.app', certs: [CERT], app: offered }); assert.equal(readFileSync(join(repo, 'online/apps/front/app/vidura.apk'), 'utf8'), FILE);
  const none = site(['none']); assert.equal(none.code, 0, none.said); assert.equal(none.out, `site=${online}\napp=none\n`); assert.deepEqual(made(), { package: 'day.vidura.app', certs: [CERT], app: null }); assert.ok(!existsSync(join(repo, 'online/apps/front/app')));
  assert.match(site(['731', apk]).said, /Its number is another/); for (const [s, says] of [['', /does not say which version/], ['1234567', /no commit of main/], [mine.slice(0, 7), /no commit of main/]] as const) { const r = site(['730', apk], s); assert.equal(r.code, 1, s); assert.match(r.said, says); }
  for (const r of [release(730), release(731, { prerelease: true }), release(800, { tag_name: 'early-0.1.800' })]) { hub((h) => { h.releases = [r, release(5)]; }); assert.match(site(['730', apk]).said, /no lower number over a higher one/, r.tag_name); }
  // The website went back to a version without the app that main names: that very file may come again, and no other.
  const named = (sum: string) => { const now = git('rev-parse', '--abbrev-ref', 'HEAD'); git('checkout', '-q', '-B', 'named', 'origin/main'); writeFileSync(json, LINE({ number: 730, sha256: sum })); git('commit', '-qam', 'named'); git('update-ref', 'refs/remotes/origin/main', 'HEAD'); git('checkout', '-q', now); }; hub((h) => { h.releases = [release(730)]; }); named(SUM); assert.equal(site(['730', apk]).code, 0); hub((h) => { h.releases[0].prerelease = true; }); assert.match(site(['730', apk]).said, /no lower number/, 'it was taken back'); hub((h) => { h.releases[0].prerelease = false; }); named(sha('another')); assert.match(site(['730', apk]).said, /no lower number/);
  hub((h) => { h.releases = []; h.fails = ['releases']; }); assert.equal(site(['730', apk]).code, 1, 'GitHub gives no answer'); assert.equal(site(['730', apk]).code, 0, 'the first one there ever was');
  writeFileSync(json, LINE(null).replace(CERT, 'EE:FF')); assert.match(site(['730', apk]).said, /names another certificate/);
}));
test('once it is online the file is published and the line stands on main, and both hold when it is started again after a stop', () => {
  for (const fails of [[], ['upload'], ['line'], ['read'], ['site'], ['line', 'line', 'line', 'line', 'line'], ['upload', 'line']]) inside(({ home, hub, run }) => {
    hub((h) => { h.fails = [...fails]; }); const keep = () => run(['keep', APP, 'c0ffee', join(home, 'the.apk')]); let r = keep(), times = 1; while (r.code && times++ < 4) { assert.ok(!hub().releases.some((x) => !x.draft && !x.assets.length), 'never one without its file'); r = keep(); }
    assert.equal(r.code, 0, r.said); const h = hub(), ours = h.releases.filter((x) => x.tag_name === 'app-0.1.730'); assert.equal(ours.length, 1); assert.equal(ours[0].draft, false); assert.equal((ours[0] as unknown as { to: string }).to, 'c0ffee'); assert.deepEqual(ours[0].assets, [{ digest: `sha256:${SUM}` }]); assert.equal(h.line, LINE(offered)); assert.equal(h.releases.length, 3, 'the others stay');
    const did = h.did.length; assert.equal(keep().code, 0); assert.equal(hub().did.length, did, 'once more changes nothing');
  });
});
test('what is written down is never another file, an older app or one over a newer', () => inside(({ home, hub, run }) => {
  const keep = (apk = 'the.apk') => run(['keep', APP, 'c0ffee', join(home, apk)]), was = hub(); writeFileSync(join(home, 'other.apk'), 'other');
  for (const [says, change, apk] of [[/not the file that is online/, () => {}, 'other.apk'], [/There is one with 731 already/, (h: Hub) => { h.releases.push(release(731)); }], [/Another file with this number/, (h: Hub) => { h.releases.push(release(730, { assets: [{ digest: 'sha256:0' }] })); }], [/was taken back/, (h: Hub) => { h.releases.push(release(730, { prerelease: true })); }], [/The website offers the app 0 by now/, (h: Hub) => { h.online = 0; }], [/main offers 731 already/, (h: Hub) => { h.releases.push(release(730)); h.line = LINE({ number: 731, sha256: SUM }); }]] as [RegExp, (h: Hub) => void, string?][]) { hub(change); const r = keep(apk); assert.equal(r.code, 1, r.said); assert.match(r.said, says); assert.deepEqual(hub().did, [], `${says}`); hub((h) => { Object.assign(h, was); }); }
}));
/** A run that takes an app away: its own commit names `then`, and main names `now`. */
const taking = (p: { home: string; hub(change?: (h: Hub) => void): Hub; run(args: string[], env?: Record<string, string>): { code: number | null; said: string } }, then: object | null, now: object | null) => {
  const repo = join(p.home, 'taking'), at = join(repo, 'apps/android'), json = join(repo, 'apps/front/android.json'), git = (...a: string[]) => assert.equal(spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t.invalid', ...a], { cwd: repo }).status, 0);
  rmSync(repo, { recursive: true, force: true }); mkdirSync(at, { recursive: true }); mkdirSync(join(repo, 'apps/front')); cpSync(join(root, 'offer.sh'), join(at, 'offer.sh')); writeFileSync(json, LINE(now)); git('init', '-q', '-b', 'main'); git('add', '.'); git('commit', '-qm', 'now'); git('update-ref', 'refs/remotes/origin/main', 'HEAD'); writeFileSync(json, LINE(then)); p.hub((h) => { h.line = LINE(now); });
  return () => p.run(['unsay'], { AT: repo, SCRIPT: join(at, 'offer.sh') });
};
test('an app that is taken away goes from main, its file says so, its number stays used, and a stop half-way is made good', () => inside((p) => {
  p.hub((h) => { h.releases.unshift(release(730)); h.fails = ['read', 'line']; }); const go = taking(p, offered, offered), r = go(); assert.equal(r.code, 0, r.said); const h = p.hub(); assert.equal(h.line, LINE(null)); assert.equal(h.releases[0].prerelease, true); assert.match(h.releases[0].name!, /taken back/); assert.equal(h.releases[0].draft, false); assert.equal(go().code, 0, 'once more');
  // The line was never written, because the last job of the offer had stopped: there is nothing to take out.
  p.hub((x) => { x.did = []; }); assert.equal(taking(p, null, null)().code, 0); assert.deepEqual(p.hub().did, []);
}));
test('a run that took an app away and is started again days later leaves the app that came after it', () => inside((p) => {
  const next = { number: 731, sha256: SUM }; p.hub((h) => { h.releases.unshift(release(731), release(730)); }); for (const then of [offered, null]) { const r = taking(p, then, next)(); assert.equal(r.code, 1); assert.match(r.said, /names the app 731 by now.*Nothing was written/); assert.deepEqual(p.hub().did, []); assert.equal(p.hub().line, LINE(next)); }
}));
test('when main cannot be read at all, taking an app away is not called done', () => inside((p) => { const go = taking(p, offered, offered); p.hub((h) => { h.fails = Array(5).fill('read'); }); const r = go(); assert.equal(r.code, 1); assert.match(r.said, /could not be written/); assert.equal(p.hub().line, LINE(offered)); }));
