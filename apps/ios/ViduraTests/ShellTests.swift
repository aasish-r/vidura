import UserNotifications
import XCTest
@testable import Vidura

final class ShellTests: XCTestCase {
    private let ring = RingsTests.ring("task/1", 60, about: "task", buttons: [.init(key: "done", label: "Done", whileLocked: nil), .init(key: "later", label: "Later", whileLocked: true, closes: true)], go: "{\"to\":\"day\"}")

    func testWhereWordsShowOnALockedScreenOnlyTheLockedOnesAreHandedOver() {
        let r = Bell.request(ring, open: false, now: 0), all = [r.content.title, r.content.subtitle, r.content.body, "\(r.content.userInfo)"].joined(separator: " ")
        XCTAssertEqual(r.content.body, "A reminder, 18:00"); XCTAssertFalse(all.contains("plants"), all)
        XCTAssertEqual(Bell.kind(ring, open: false).actions.map(\.identifier), ["later"], "and only the buttons that may be pressed there")
    }
    func testWhereTheyAreHiddenThePlaceholderStandsThere() {
        let r = Bell.request(ring, open: true, now: 0), k = Bell.kind(ring, open: true)
        XCTAssertEqual(r.content.title, "Water the plants"); XCTAssertEqual(k.hiddenPreviewsBodyPlaceholder, "A reminder, 18:00"); XCTAssertTrue(k.options.isEmpty, "the title is hidden as well"); XCTAssertEqual(r.content.categoryIdentifier, k.identifier)
        XCTAssertEqual(k.actions.map { $0.options.contains(.authenticationRequired) }, [true, false])
    }
    /// Two tablets at one minute: an open phone tells them apart by the text, and the button never names one, because a locked phone could show it.
    func testAMedicineIsNamedInTheTextOnlyAndNeverWhereALockedPhoneShowsIt() throws {
        let json = #"{"id":"d/0","at":1798003600000,"until":1798007200000,"exact":true,"about":"d","title":"Tablet, 08:00","body":"Metformin","locked":"Tablet, 08:00","buttons":[{"key":"taken","label":"Taken","open":"Taken: Metformin"},{"key":"later","label":"Later","whileLocked":true,"closes":true}]}"#
        let two = try JSONDecoder().decode(Ring.self, from: Data(json.utf8)), shown = Bell.request(two, open: false, now: 0), hidden = Bell.request(two, open: true, now: 0), k = Bell.kind(two, open: true)
        XCTAssertFalse("\(shown.content.title)\(shown.content.body)\(shown.content.userInfo)\(Bell.kind(two, open: false).actions.map(\.title))".contains("Metformin")); XCTAssertEqual(hidden.content.body, "Metformin")
        XCTAssertEqual(k.actions.map(\.title), ["Taken", "Later"]); XCTAssertEqual(k.hiddenPreviewsBodyPlaceholder, "Tablet, 08:00")
    }
    func testAnHourIsAMomentWhereverThePhoneIs() {
        let t = Bell.request(ring, open: true, now: 0).trigger as? UNCalendarNotificationTrigger
        XCTAssertEqual(t?.dateComponents.date.map(millis), ring.at); XCTAssertEqual(t?.dateComponents.timeZone?.secondsFromGMT(), 0)
    }

    func testThePageGetsItsOwnFilesAndNoOthers() throws {
        let root = FileManager.default.temporaryDirectory.appending(path: "page-\(UUID().uuidString)/public"), beside = root.deletingLastPathComponent().appending(path: "secret.txt")
        try FileManager.default.createDirectory(at: root.appending(path: "assets"), withIntermediateDirectories: true); try Data("x".utf8).write(to: beside)
        for f in ["index.html", "assets/a.js", ".hidden"] { try Data("x".utf8).write(to: root.appending(path: f)) }
        for ok in ["", "/", "/index.html", "/assets/a.js"] { XCTAssertNotNil(PageFiles.find(ok, in: root), ok) }
        for no in ["/../secret.txt", "/assets/../../secret.txt", "//secret.txt", "/.hidden", "/assets", "/assets/", "/_capacitor_file_\(beside.path)", "/_capacitor_http_interceptor_?u=https://example.com", "/no.js", "/..", "/assets\\..\\..\\secret.txt"] { XCTAssertNil(PageFiles.find(no, in: root), no) }
    }
    func testOnlyOurOwnLinksAreFollowed() {
        for ok in ["https://vidura.day/i#ABC", "https://vidura.day/link#x"] { XCTAssertTrue(Opening.ours(URL(string: ok)!, host: "vidura.day"), ok) }
        for no in ["http://vidura.day/i#ABC", "https://vidura.day.example.com/i", "https://evil@vidura.day/i", "https://vidura.day:8443/i", "https://vidura.day/other", "https://vidura.day/i/../x", "https://example.com/i", "vidura://i"] { XCTAssertFalse(Opening.ours(URL(string: no)!, host: "vidura.day"), no) }
    }

    func testTheInboxGivesBackWhatItWasGivenOldestFirstAndForgetsWhatIsDone() throws {
        for f in Inbox.take() { Inbox.done([f.id]) }
        try Inbox.add(Inbox.fact("reminder", "answered", ["button": "done"], id: "reminder:a@1")); try Inbox.add(Inbox.fact("reminder", "answered", ["button": "later"], id: "reminder:a@2"))
        XCTAssertEqual(Inbox.take().map(\.id), ["reminder:a@2"], "a newer one for the same place")
        let file = FileManager.default.temporaryDirectory.appending(path: "bill.pdf"), data = Data((0..<(Inbox.part + 5)).map { UInt8(truncatingIfNeeded: $0) }); try data.write(to: file)
        XCTAssertTrue(try Inbox.add(file: file, name: "bill.pdf", type: "application/pdf")); let share = Inbox.take().map(\.id).first { $0.hasPrefix("share") }!
        let (a, more) = Inbox.bytes(share, part: 0), (b, end) = Inbox.bytes(share, part: 1); XCTAssertTrue(more); XCTAssertFalse(end); XCTAssertEqual(a! + b!, data); XCTAssertNil(Inbox.bytes(share, part: 2).0)
        Inbox.done(["reminder:a@1"]); XCTAssertEqual(Inbox.count(), 2, "the answer that was replaced meanwhile stays"); Inbox.done(["reminder:a@2", share]); XCTAssertEqual(Inbox.count(), 0); XCTAssertNil(Inbox.bytes(share, part: 0).0)
    }
    func testEveryTabletHasAPlaceOfItsOwnAndTheSameOneAgainIsOneAnswer() throws {
        for f in Inbox.take() { Inbox.done([f.id]) }
        func answer(_ key: String, _ ms: Int) throws { try Inbox.add(Inbox.fact("reminder", "answered", ["about": key, "button": "taken"], id: "reminder:\(key)@\(ms)")) }
        try answer("dose@2026-12-25T08:00#a", 1); try answer("dose@2026-12-25T20:00#a", 2); XCTAssertEqual(Inbox.count(), 2, "two hours")
        try answer("dose@2026-12-25T08:00#b", 3); XCTAssertEqual(Inbox.count(), 3, "two people at one hour"); try answer("dose@2026-12-25T08:00#a", 4); XCTAssertEqual(Inbox.count(), 3, "the same again")
        try answer("dose@2026-12-25T08:00#" + String(repeating: "a", count: 400), 5); XCTAssertEqual(Inbox.count(), 4, "a very long key")
        Inbox.done(Set(Inbox.take().map(\.id))); XCTAssertEqual(Inbox.count(), 0)
    }
    /// iOS may end the app at any moment after a button was pressed, and the list of rings may be in other hands just then.
    func testAnAnswerIsOnTheDiskBeforeAnythingIsWaitedFor() async throws {
        for f in Inbox.take() { Inbox.done([f.id]) }
        let held = Task { await Bell.one.turn.after { try? await Task.sleep(for: .seconds(4)) } }; try await Task.sleep(for: .milliseconds(300))
        let pressed = Task { await Bell.one.press(Bell.request(ring, open: true, now: 0), "done") }; try await Task.sleep(for: .seconds(1))
        XCTAssertEqual(Inbox.count(), 1, "while the list is still held"); await held.value; await pressed.value
        XCTAssertEqual(Bell.read().answers.values.map(\.filed), [false]); await Bell.one.filed(Set(Inbox.take().map(\.id))); XCTAssertEqual(Inbox.count(), 0); XCTAssertEqual(Bell.read().answers.values.map(\.filed), [true]); await Bell.one.set(Agenda(entries: [], over: [], rang: nil))
    }
    func testNothingIsSaidTwice() {
        let r = Ring(id: "d/0", at: 1, until: 2, exact: true, about: "d", title: "Tablet, 08:00", body: nil, locked: "Tablet, 08:00", buttons: [])
        XCTAssertEqual(Bell.words(r, open: true).title, "Tablet, 08:00"); XCTAssertEqual(Bell.words(r, open: true).body, ""); XCTAssertEqual(Bell.words(r, open: false).body, "Tablet, 08:00")
    }
    func testAFileThatIsTooLargeIsNotKept() throws {
        let file = FileManager.default.temporaryDirectory.appending(path: "large.pdf"); try Data(count: Inbox.most + 1).write(to: file); let before = Inbox.count()
        XCTAssertFalse(try Inbox.add(file: file, name: "large.pdf", type: "application/pdf")); XCTAssertEqual(Inbox.count(), before)
    }

    func testAKeyThatIsGoneIsNeverTakenForNoneAndNeverMadeAnew() throws {
        let was = try Keychain.database(); XCTAssertEqual(was.count, 32); XCTAssertEqual(try Keychain.database(), was, "the same one each time")
        XCTAssertNil(try Keychain.load("vault"), "none was kept"); try Keychain.save("vault", Data([1, 2])); try Keychain.save("vault", Data([3])); XCTAssertEqual(try Keychain.load("vault"), Data([3]))
        // It vanishes from under us. That is said, and no new one is made over a store that is there.
        SecItemDelete([kSecClass: kSecClassGenericPassword, kSecAttrService: "day.vidura.app", kSecAttrAccount: "vault", kSecUseDataProtectionKeychain: true] as [CFString: Any] as CFDictionary)
        XCTAssertThrowsError(try Keychain.load("vault")) { XCTAssertTrue($0 is Unreadable) }; UserDefaults.standard.removeObject(forKey: "kept:vault")
    }
    func testKeysStayOnThisPhoneAndOpenOnlyWhenItIsOpen() throws {
        // One that is written now. The key of an earlier start would still have the lock it got then.
        func one(_ more: [CFString: Any]) -> CFDictionary { ([kSecClass: kSecClassGenericPassword, kSecAttrService: "day.vidura.app", kSecAttrAccount: "vault", kSecUseDataProtectionKeychain: true] as [CFString: Any]).merging(more) { _, b in b } as CFDictionary }
        SecItemDelete(one([:])); try Keychain.save("vault", Data([1])); defer { SecItemDelete(one([:])); UserDefaults.standard.removeObject(forKey: "kept:vault") }; var got: CFTypeRef?
        XCTAssertEqual(SecItemCopyMatching(one([kSecReturnAttributes: true]), &got), errSecSuccess)
        let a = got as! [String: Any]; XCTAssertEqual(a[kSecAttrAccessible as String] as? String, kSecAttrAccessibleWhenUnlockedThisDeviceOnly as String); XCTAssertNotEqual(a[kSecAttrSynchronizable as String] as? Bool, true)
        // And whatever else the app has stored, also what would go along to the person's other devices.
        _ = try Keychain.database(); var every: CFTypeRef?
        XCTAssertEqual(SecItemCopyMatching([kSecClass: kSecClassGenericPassword, kSecAttrService: "day.vidura.app", kSecAttrSynchronizable: kSecAttrSynchronizableAny, kSecMatchLimit: kSecMatchLimitAll, kSecReturnAttributes: true, kSecUseDataProtectionKeychain: true] as [CFString: Any] as CFDictionary, &every), errSecSuccess)
        let all = every as! [[String: Any]]; XCTAssertTrue(Set(["database", "vault"]).isSubset(of: all.compactMap { k in k[kSecAttrAccount as String] as? String }))
        for k in all { let lock = k[kSecAttrAccessible as String] as? String; XCTAssertTrue([kSecAttrAccessibleWhenUnlockedThisDeviceOnly as String, kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly as String].contains(lock ?? ""), "\(k[kSecAttrAccount as String] ?? ""): \(lock ?? "no lock")"); XCTAssertNotEqual(k[kSecAttrSynchronizable as String] as? Bool, true) }
    }
    func testNothingOfOursGoesIntoABackup() throws {
        for dir in [Files.home, FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask)[0].appending(path: "WebKit")] { XCTAssertEqual(try dir.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup, true, dir.lastPathComponent) }
    }
}
