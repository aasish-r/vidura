#!/usr/bin/env python3
"""jobs-at-once.py [owner/repo]: how many GitHub jobs really ran at once, how long they waited, and what waits now. Reads only.

Count jobs, not runs: a run that GitHub calls "queued" can have jobs that are running."""
import collections, datetime as d, json, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

def get(path): return json.loads(subprocess.run(['gh', 'api', path], capture_output=True, text=True).stdout or '{}')
repo = sys.argv[1] if len(sys.argv) > 1 else '/'.join(re.split('[:/]', subprocess.run(['git', 'remote', 'get-url', 'origin'], capture_output=True, text=True).stdout.strip().removesuffix('.git'))[-2:])
at = lambda s: d.datetime.fromisoformat(s.replace('Z', '+00:00'))
now = d.datetime.now(d.timezone.utc)
runs = [r for p in (1, 2) for r in get(f'repos/{repo}/actions/runs?per_page=100&page={p}').get('workflow_runs', [])]
with ThreadPoolExecutor(8) as pool: jobs = list(pool.map(lambda r: (r, get(f"repos/{repo}/actions/runs/{r['id']}/jobs?per_page=100").get('jobs', [])), runs))
events, waits, queued, running = [], collections.defaultdict(list), [], 0
for run, js in jobs:
    for j in js:
        if j['status'] == 'queued': queued.append((int((now - at(j['created_at'])).total_seconds() / 60), run['head_branch'], run['name'], j['name'])); continue
        if not j.get('started_at') or (j['conclusion'] in ('skipped', 'cancelled') and not j.get('runner_name')): continue
        start = at(j['started_at']); running += j['status'] == 'in_progress'
        events += [(start, 1), (at(j['completed_at']) if j.get('completed_at') else now, -1)]
        waits[start.strftime('%H:%M')[:4] + '0'].append((start - at(j['created_at'])).total_seconds() / 60)
peak, n = collections.defaultdict(int), 0
for when, step in sorted(events): n += step; slot = when.strftime('%H:%M')[:4] + '0'; peak[slot] = max(peak[slot], n)
for slot in sorted(waits): w = sorted(waits[slot]); print(f'{slot}  most at once {peak[slot]:3}  started {len(w):3}  median wait {w[len(w) // 2]:.0f} min')
print(f'running now {running}, waiting now {len(queued)}')
for row in collections.Counter((b, w) for _, b, w, _ in queued).most_common(12): print(row)
