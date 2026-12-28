"""The desktop, as far as Chrome knows it: whoever shows notifications (org.freedesktop.Notifications). What it is asked to show is written down, one line of JSON each,
and a tap or the end of one comes from a line on the way in: `tap 3`, `close 3`. The rest of the line that Chrome writes is taken as it is and never read as an order."""
import json, sys, time
import dbus, dbus.service
from dbus.mainloop.glib import DBusGMainLoop
from gi.repository import GLib

NAME, PATH = 'org.freedesktop.Notifications', '/org/freedesktop/Notifications'
DBusGMainLoop(set_as_default=True)


def say(**what):
    print(json.dumps({'when': int(time.time() * 1000), **what}), flush=True)


class Desktop(dbus.service.Object):
    last = 0

    @dbus.service.method(NAME, in_signature='', out_signature='as')
    def GetCapabilities(self):
        return ['body', 'body-markup', 'body-hyperlinks', 'body-images', 'actions', 'persistence', 'icon-static', 'inhibitions']

    @dbus.service.method(NAME, in_signature='', out_signature='ssss')
    def GetServerInformation(self):
        return ('A desktop for a test', 'Vidura', '1.0', '1.2')

    @dbus.service.method(NAME, in_signature='susssasa{sv}i', out_signature='u')
    def Notify(self, app, replaces, icon, title, body, actions, hints, timeout):
        n = int(replaces)
        if not n:
            Desktop.last += 1
            n = Desktop.last
        say(is_='shown', id=n, replaces=int(replaces), app=str(app), title=str(title), body=str(body), actions=[str(a) for a in actions], silent=bool(hints.get('suppress-sound', False)))
        return dbus.UInt32(n)

    @dbus.service.method(NAME, in_signature='u', out_signature='')
    def CloseNotification(self, n):
        say(is_='taken away', id=int(n))
        self.NotificationClosed(n, dbus.UInt32(3))

    @dbus.service.signal(NAME, signature='uu')
    def NotificationClosed(self, n, why):
        pass

    @dbus.service.signal(NAME, signature='us')
    def ActionInvoked(self, n, action):
        pass


bus = dbus.SessionBus()
held = dbus.service.BusName(NAME, bus, do_not_queue=True)
desktop = Desktop(bus, PATH)


def told(source, _):
    line = source.readline()
    if not line:
        loop.quit()
        return False
    what, n = line.split()
    if what == 'tap':
        desktop.ActionInvoked(dbus.UInt32(int(n)), 'default')
    desktop.NotificationClosed(dbus.UInt32(int(n)), dbus.UInt32(2))
    return True


GLib.io_add_watch(sys.stdin, GLib.IO_IN | GLib.IO_HUP, told)
loop = GLib.MainLoop()
say(is_='ready')
loop.run()
