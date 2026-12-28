"""Presses a button of Chrome itself, by the way that a screen reader takes: `press.py Allow 20` looks for it for twenty seconds. A page cannot be reached this way by mistake: what lies inside a document is passed over."""
import sys, time
import gi
gi.require_version('Atspi', '2.0')
from gi.repository import Atspi

want, end = sys.argv[1], time.time() + float(sys.argv[2])
Atspi.init()


def walk(x, deep=0):
    if x is None or deep > 40:
        return
    yield x
    try:
        if x.get_role() in (Atspi.Role.DOCUMENT_WEB, Atspi.Role.DOCUMENT_FRAME):
            return
        n = x.get_child_count()
    except Exception:
        return
    for i in range(n):
        try:
            c = x.get_child_at_index(i)
        except Exception:
            continue
        yield from walk(c, deep + 1)


seen = []
while time.time() < end:
    seen = []
    for d in range(Atspi.get_desktop_count()):
        for x in walk(Atspi.get_desktop(d)):
            try:
                name, role = x.get_name() or '', x.get_role_name()
            except Exception:
                continue
            if name:
                seen.append(f'{role}: {name}')
            if name == want and 'button' in role:
                a = x.get_action_iface()
                if a and a.get_n_actions() and a.do_action(0):
                    print(f'pressed {want}')
                    sys.exit(0)
    time.sleep(0.5)
print('not found among:', '; '.join(seen)[:4000])
sys.exit(1)
