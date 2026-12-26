import Foundation
import UserNotifications

/// Hands the phone what the core wrote. iOS rings by itself: nothing of ours runs at that minute, so the words go along beforehand, and only the next 64 can wait.
/// The list is given anew when the page writes it, when a button was pressed and when the app comes to the front.
final class Bell: NSObject, UNUserNotificationCenterDelegate {
    static let one = Bell()
    private let center = UNUserNotificationCenter.current()
    let turn = Turn()
    private static let file = Files.home.appending(path: "agenda")

    /// One after another. Two that write the list at the same time would each undo what the other did.
    actor Turn {
        private var last: Task<Void, Never>?
        func after(_ work: @escaping @Sendable () async -> Void) async { let before = last; let t = Task { await before?.value; await work() }; last = t; await t.value }
    }

    // ---- what is kept

    /// An agenda that cannot be read is an empty one. The core writes it anew each time the app opens.
    static func read() -> Rings { (try? JSONDecoder().decode(Rings.self, from: Data(contentsOf: file))) ?? Rings() }
    static func write(_ r: Rings) throws { try JSONEncoder().encode(r).write(to: file, options: Files.agenda) }

    // ---- what is asked of it

    /// The core's agenda, whole.
    func set(_ agenda: Agenda) async {
        await turn.after { [self] in
            var r = Self.read(); r.replace(agenda.entries); try? Self.write(r)
            await clear { agenda.over.contains($0) || agenda.withdraws($1, $2) }; await give()
        }
    }
    /// The core has these answers. Noted and taken out of the inbox in one turn.
    func filed(_ facts: Set<String>) async { await turn.after { var r = Self.read(); let was = r; r.filed(facts); if r != was { try? Self.write(r) }; Inbox.done(facts) } }
    /// Leave was just given, or the person may have changed in the settings what a locked screen shows.
    func again() async { await turn.after { [self] in await give() } }
    func forget() async { await turn.after { [self] in center.removeAllPendingNotificationRequests(); center.removeAllDeliveredNotifications(); center.setNotificationCategories([]) } }

    /// The answer is on the disk before anything is waited for: iOS may end the app at any moment, and the list of rings may be in other hands just then.
    /// If it cannot be written the ring comes back, to be pressed again.
    func press(_ request: UNNotificationRequest, _ button: String) async {
        let what = request.content.userInfo; guard let entry = what["entry"] as? String, let key = what["key"] as? String else { return }
        let closes = (what["closes"] as? [String])?.contains(button) == true, now = millis(), fact = "reminder:\(key)@\(now)"
        var body: [String: Any] = ["entry": entry, "button": button]; if !key.hasPrefix("#") { body["about"] = key }
        if !closes {
            do { try Inbox.add(Inbox.fact("reminder", "answered", body, id: fact)) } catch {
                try? await center.add(UNNotificationRequest(identifier: request.identifier, content: request.content, trigger: UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false))); return
            }
        }
        await turn.after { [self] in
            if !closes { var r = Self.read(); r.pressed(fact, key: key, button: button, closes: closes, now: now); if !Inbox.waits(fact) { r.filed([fact]) }; try? Self.write(r) }
            await clear { k, _, _ in k == key }; await give()
        }
    }

    // ---- what the phone is given

    /// Takes notices off the screen, by what they are about, their id and their hour.
    private func clear(_ gone: (String, String, Int64) -> Bool) async {
        center.removeDeliveredNotifications(withIdentifiers: await center.deliveredNotifications().map(\.request).filter { gone($0.content.userInfo["key"] as? String ?? "", $0.identifier, ($0.content.userInfo["at"] as? NSNumber)?.int64Value ?? 0) }.map(\.identifier))
    }

    private func give() async {
        let s = await center.notificationSettings(), now = millis(); var r = Self.read()
        guard s.authorizationStatus == .authorized || s.authorizationStatus == .provisional else { center.removeAllPendingNotificationRequests(); r.gave([], now: now); try? Self.write(r); return }
        let next = r.next(now), open = s.showPreviewsSetting != .always
        // Buttons belong to a kind that is named beforehand. Those of what already stands on the screen stay as well.
        let standing = Set(await center.deliveredNotifications().map(\.request.content.categoryIdentifier)), were = await center.notificationCategories().filter { standing.contains($0.identifier) }
        var kinds = Dictionary(uniqueKeysWithValues: were.map { ($0.identifier, $0) }); for ring in next { let k = Self.kind(ring, open: open); kinds[k.identifier] = k }
        center.setNotificationCategories(Set(kinds.values))

        let wanted = Set(next.map(\.id)); center.removePendingNotificationRequests(withIdentifiers: await center.pendingNotificationRequests().map(\.identifier).filter { !wanted.contains($0) })
        var took: [Ring] = []
        for ring in next where (try? await center.add(Self.request(ring, open: open, now: now))) != nil { took.append(ring) }
        r.gave(took, now: now); try? Self.write(r)
    }

    /// `open`: this phone hides the words while it is locked, so they may go along, and the placeholder stands there instead. Where it shows everything, also
    /// when locked, only the words for a locked screen are given: there would be nothing else to hide the rest.
    /// Nothing is said twice: a tablet's title is already the words for a locked screen.
    static func words(_ r: Ring, open: Bool) -> (title: String, body: String, buttons: [Ring.Button]) {
        open ? (r.title, r.body ?? (r.locked == r.title ? "" : r.locked), r.buttons) : ("", r.locked, r.buttons.filter { $0.whileLocked == true })
    }
    static func kind(_ r: Ring, open: Bool) -> UNNotificationCategory {
        let buttons = words(r, open: open).buttons, name = ([r.locked] + buttons.map { "\($0.key)=\($0.label)=\($0.whileLocked == true)" }).joined(separator: "\u{1f}")
        return UNNotificationCategory(identifier: name, actions: buttons.map { UNNotificationAction(identifier: $0.key, title: $0.label, options: $0.whileLocked == true ? [] : [.authenticationRequired]) }, intentIdentifiers: [], hiddenPreviewsBodyPlaceholder: r.locked, options: [])
    }
    static func request(_ r: Ring, open: Bool, now: Int64) -> UNNotificationRequest {
        let c = UNMutableNotificationContent(), w = words(r, open: open)
        c.title = w.title; c.body = w.body; c.sound = .default; c.threadIdentifier = r.key; c.categoryIdentifier = kind(r, open: open).identifier; if r.loud { c.interruptionLevel = .timeSensitive }
        c.userInfo = ["entry": r.id, "key": r.key, "at": r.at, "closes": r.buttons.filter { $0.closes == true }.map(\.key)].merging(r.go.map { ["go": $0] } ?? [:]) { a, _ in a }
        // An hour is a moment and not a time of day: it stays the same moment when the phone is carried to another time zone.
        var cal = Calendar(identifier: .gregorian); cal.timeZone = TimeZone(secondsFromGMT: 0)!
        var when = cal.dateComponents([.year, .month, .day, .hour, .minute, .second], from: Date(timeIntervalSince1970: Double(r.at) / 1000)); when.timeZone = cal.timeZone; when.calendar = cal
        return UNNotificationRequest(identifier: r.id, content: c, trigger: r.at > now + 1000 ? UNCalendarNotificationTrigger(dateMatching: when, repeats: false) : UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false))
    }

    // ---- what the phone tells us

    /// It rings also while Vidura is in front.
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler show: @escaping (UNNotificationPresentationOptions) -> Void) { show([.banner, .list, .sound]) }
    /// iOS has to be told on the main thread that we have done with it. Written as `async` this method says so from another one, and iOS ends the app at every button.
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler done: @escaping () -> Void) { Task { @MainActor in await heard(response); done() } }
    private func heard(_ response: UNNotificationResponse) async {
        switch response.actionIdentifier {
        case UNNotificationDismissActionIdentifier: return
        case UNNotificationDefaultActionIdentifier:
            let what = response.notification.request.content.userInfo; guard let entry = what["entry"] as? String else { return }
            let go = what["go"] as? String; await MainActor.run { Opening.tell(["by": "reminder", "entry": entry].merging(go.map { ["go": $0] } ?? [:]) { a, _ in a }) }
        case let button: await press(response.notification.request, button)
        }
    }
}
