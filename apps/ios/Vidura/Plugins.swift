import Capacitor
import LocalAuthentication
import UIKit
import UniformTypeIdentifiers
import UserNotifications
import WebKit

// The bridge to the page. Each method here is one line of `shell.ts`, with the same name.

/// Each answers once.
func offers(_ names: String...) -> [CAPPluginMethod] { names.compactMap { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) } }
extension Data {
    /// Reads both alphabets, with or without padding.
    init?(page text: String) { let t = text.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/"); self.init(base64Encoded: t + String(repeating: "=", count: (4 - t.count % 4) % 4)) }
}
extension CAPPluginCall {
    /// The kind of the failure and nothing else. Its text may hold private things and stays here.
    func failed(_ e: any Error) { let kind = e is Cancelled ? "cancelled" : String(describing: type(of: e)); reject(kind, kind) }
    func answer(_ make: () throws -> [String: Any]?) { do { if let o = try make() { resolve(o) } else { resolve() } } catch { failed(error) } }
}

/// Stands in the place of Capacitor's own plugin of this name, which can point the page at other files. Ours can do nothing, and it comes later, so it wins.
@objc(NoWebView) final class NoWebView: CAPPlugin, CAPBridgedPlugin { let identifier = "NoWebView", jsName = "WebView", pluginMethods: [CAPPluginMethod] = [] }

@objc(ShellPlugin) final class ShellPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "ShellPlugin", jsName = "Shell", pluginMethods = offers("start", "copy", "settings", "forget")
    override func load() {
        DispatchQueue.main.async { MainActor.assumeIsolated { Opening.again = { [weak self] in self?.notifyListeners("nudge", data: ["is": "opened", "opened": $0]) } } }
        Inbox.added = { [weak self] in self?.notifyListeners("nudge", data: ["is": "facts"]) }
    }
    @objc func start(_ call: CAPPluginCall) {
        DispatchQueue.main.async { MainActor.assumeIsolated { call.answer { ["opened": Opening.take(), "facts": Inbox.count(), "database": try Keychain.database().base64EncodedString()] } } }
    }
    /// A secret goes on the clipboard for a minute, and not to the person's other devices.
    @objc func copy(_ call: CAPPluginCall) {
        guard let secret = call.getString("secret") else { return call.reject("nothing", "nothing") }
        DispatchQueue.main.async { UIPasteboard.general.setItems([[UTType.utf8PlainText.identifier: secret]], options: [.localOnly: true, .expirationDate: Date(timeIntervalSinceNow: 60)]); call.resolve() }
    }
    @objc func settings(_ call: CAPPluginCall) {
        let page = call.getString("of") == "reminders" ? UIApplication.openNotificationSettingsURLString : UIApplication.openSettingsURLString
        DispatchQueue.main.async { UIApplication.shared.open(URL(string: page)!) { _ in call.resolve() } }
    }
    /// As if the app had just been installed. iOS has no call for that, so each thing is named: what rings, the keys, the page's store, our files, the clipboard. The keys go
    /// early: whatever were missed after them is a file that nobody can open. Then the page begins anew, so this never answers.
    @objc func forget(_ call: CAPPluginCall) {
        Task { @MainActor in
            await Bell.one.forget(); Keychain.removeAll()
            let store = webView?.configuration.websiteDataStore ?? .default()
            webView?.stopLoading(); webView?.loadHTMLString("", baseURL: nil)
            await store.removeData(ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(), modifiedSince: .distantPast)
            Files.forget(); UIPasteboard.general.items = []
            exit(0)
        }
    }
}

@objc(InboxPlugin) final class InboxPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "InboxPlugin", jsName = "Inbox", pluginMethods = offers("take", "done", "bytes")
    @objc func take(_ call: CAPPluginCall) { call.resolve(["facts": Inbox.take().map(\.text)]) }
    @objc func done(_ call: CAPPluginCall) { let ids = Set((call.getArray("ids") ?? []).compactMap { $0 as? String }); Task { await Bell.one.filed(ids); Inbox.done(ids); call.resolve() } }
    @objc func bytes(_ call: CAPPluginCall) { let (d, more) = Inbox.bytes(call.getString("id") ?? "", part: call.getInt("part") ?? 0); call.resolve(d.map { ["data": $0.base64EncodedString(), "more": more] } ?? ["more": false]) }
}

@objc(RemindersPlugin) final class RemindersPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "RemindersPlugin", jsName = "Reminders", pluginMethods = offers("leave", "ask", "set")
    /// To the minute, always: iOS knows no other kind.
    private func say(_ call: CAPPluginCall) async {
        let ring = switch await UNUserNotificationCenter.current().notificationSettings().authorizationStatus { case .authorized, .provisional, .ephemeral: "yes"; case .notDetermined: "ask"; default: "no" }
        call.resolve(["ring": ring, "exact": true])
    }
    @objc func leave(_ call: CAPPluginCall) { Task { await say(call) } }
    @objc func ask(_ call: CAPPluginCall) { Task { _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]); await Bell.one.again(); await say(call) } }
    @objc func set(_ call: CAPPluginCall) {
        guard let d = call.getString("agenda")?.data(using: .utf8), let a = try? JSONDecoder().decode(Agenda.self, from: d) else { return call.reject("agenda", "agenda") }
        Task { await Bell.one.set(a); call.resolve() }
    }
}

@objc(KeysPlugin) final class KeysPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "KeysPlugin", jsName = "Keys", pluginMethods = offers("load", "save", "canSeal", "prove")
    /// The keychain waits for the face or the finger itself, so it is asked away from the screen's thread.
    private func work(_ call: CAPPluginCall, _ make: @escaping () throws -> [String: Any]?) { DispatchQueue.global(qos: .userInitiated).async { call.answer(make) } }
    private func name(_ call: CAPPluginCall) throws -> String { guard let n = call.getString("which"), ["vault", Keychain.sealed].contains(n) else { throw Refused(status: errSecParam) }; return n }

    @objc func load(_ call: CAPPluginCall) {
        work(call) { [self] in
            let n = try name(call), asking = LAContext(); asking.localizedReason = "Open what you sealed"
            return try Keychain.load(n, asking: n == Keychain.sealed ? asking : nil).map { ["seed": $0.base64EncodedString()] } ?? [:]
        }
    }
    @objc func save(_ call: CAPPluginCall) {
        work(call) { [self] in
            let n = try name(call); guard let seed = Data(page: call.getString("seed") ?? ""), !seed.isEmpty else { throw Refused(status: errSecParam) }
            // iOS asks for the face only when something is taken out. So it is asked here, as on Android, before something is put in.
            if n == Keychain.sealed { try Self.face("Open what you sealed", .deviceOwnerAuthenticationWithBiometrics) }
            try Keychain.save(n, seed, face: n == Keychain.sealed); return nil
        }
    }
    @objc func canSeal(_ call: CAPPluginCall) {
        let c = LAContext(); var e: NSError?; let can = c.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &e)
        let why = e.flatMap { LAError.Code(rawValue: $0.code) }, leave = switch why { case _ where can: "yes"; case .biometryNotEnrolled, .passcodeNotSet: "ask"; case .biometryNotAvailable where c.biometryType != .none: "no"; default: "cannot" }
        call.resolve(["leave": leave])
    }
    /// The phone's own lock, asked now: a face, a finger or its code. "none" is said only when the phone itself knows no lock at all. Closed, refused, timed out or broken is "no".
    @objc func prove(_ call: CAPPluginCall) {
        work(call) { do { try Self.face("Change who can open your records", .deviceOwnerAuthentication); return ["lock": "yes"] } catch { return ["lock": (error as? LAError)?.code == .passcodeNotSet ? "none" : "no"] } }
    }
    private static func face(_ why: String, _ policy: LAPolicy) throws {
        let wait = DispatchSemaphore(value: 0), c = LAContext(); var end: (any Error)?; if policy == .deviceOwnerAuthenticationWithBiometrics { c.localizedFallbackTitle = "" }
        c.evaluatePolicy(policy, localizedReason: why) { ok, e in if !ok { end = e ?? Cancelled() }; wait.signal() }
        wait.wait(); if let end { throw [.userCancel, .systemCancel, .appCancel].contains((end as? LAError)?.code) && policy != .deviceOwnerAuthentication ? Cancelled() : end }
    }
}

/// A file goes where the person says, through iOS's own sheet. That sheet takes a finished file, so it lies in our folder for as long as the sheet is open, locked whenever the phone is.
@objc(SavePlugin) final class SavePlugin: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate {
    let identifier = "SavePlugin", jsName = "Save", pluginMethods = offers("open", "write", "close", "drop")
    private var file: URL?, waiting: CAPPluginCall?
    private static let dir = FileManager.default.temporaryDirectory.appending(path: "save", directoryHint: .isDirectory)
    struct Closed: Error {}

    @objc func open(_ call: CAPPluginCall) {
        call.answer {
            clear(); let name = (call.getString("name") ?? "").replacingOccurrences(of: "/", with: "-"), f = Self.dir.appending(path: name.isEmpty || name.hasPrefix(".") ? "vidura" : name)
            try FileManager.default.createDirectory(at: Self.dir, withIntermediateDirectories: true); try Data().write(to: f, options: .completeFileProtection); file = f; return ["open": true]
        }
    }
    @objc func write(_ call: CAPPluginCall) {
        do {
            guard let file, let d = Data(page: call.getString("data") ?? "") else { throw Unreadable() }
            let h = try FileHandle(forWritingTo: file); defer { try? h.close() }; try h.seekToEnd(); try h.write(contentsOf: d); call.resolve()
        } catch { let full = (error as? CocoaError)?.code == .fileWriteOutOfSpace; full ? call.reject("full", "full") : call.failed(error) }
    }
    @objc func close(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [self] in
            guard let file, waiting == nil else { return call.reject("nothing", "nothing") }
            waiting = call; let p = UIDocumentPickerViewController(forExporting: [file], asCopy: true); p.delegate = self; Screen.now?.present(p, animated: true)
        }
    }
    @objc func drop(_ call: CAPPluginCall) { clear(); call.resolve(["gone": true]) }
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) { waiting?.resolve(); waiting = nil; clear() }
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { waiting?.reject("closed", "closed"); waiting = nil; clear() }
    private func clear() { try? FileManager.default.removeItem(at: Self.dir); file = nil }
}
