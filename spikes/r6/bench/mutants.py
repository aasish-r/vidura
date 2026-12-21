"""Break the code on purpose, one place at a time. Every line must say 'caught'. Run from spikes/r6 with a clean tree."""
import subprocess
M = [('src/store.ts', "if (MINE.has(o.f) || !r.with)", "if (!r.with)", 'where I filed it is sent to the others'),
 ('src/store.ts', "this.regs.get(id)?.[o.f]?.src !== at);", "false);", 'undoing a creation deletes later work on it'),
 ('src/proof.ts', "if (off && side.length)", "if (false)", 'rounding loses a paisa'),
 ('src/store.ts', "regs[o.f].at >= c.at", "false", 'last arrival wins instead of last writer'),
 ('src/store.ts', "if (this.regs.get(o.id)?.[o.f]?.src !== (o.src ?? at)) { kept.push(o); continue; }", "", 'undo overwrites later work'),
 ('src/schema.ts', "if (s.net !== 0)", "if (false)", 'balance is not checked'),
 ('src/futures.ts', "n: Math.sign(e.n!) * (Math.abs(e.n!) - n)", "n: e.n! > 0 ? e.n! - n : e.n!", 'a deposit is cut on one side only'),
 ('src/futures.ts', "costs.push({ k: 'sleep'", "if (false) costs.push({ k: 'sleep'", 'sleep is taken quietly'),
 ('src/plan.ts', "if (o < e && o + items[j].minutes > s) return true;", "", 'two things at once'),
 ('src/plan.ts', "(i.at === undefined ? 0 : 500)", "0", 'a placed task can be evicted'),
 ('src/lines.ts', "!vs.length ? null", "!vs.length ? 0", 'missing becomes zero'),
 ('src/time.ts', "ok.length ? Math.min(...ok) : m - before", "m - after", 'daylight saving goes the wrong way')]
assert subprocess.run(['npm', 'test'], capture_output=True).returncode == 0, 'the tests must pass before anything is broken'
for f, a, b, what in M:
    s = open(f).read(); assert s.count(a) == 1, (f, a, s.count(a)); open(f, 'w').write(s.replace(a, b))
    try: r = subprocess.run(['npm', 'test'], capture_output=True, text=True).returncode
    finally: open(f, 'w').write(s)
    print('caught ' if r else 'MISSED ', what)
