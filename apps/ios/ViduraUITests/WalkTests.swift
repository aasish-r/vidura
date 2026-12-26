import XCTest

/// A person's way through the built app in the simulator, by what stands on the screen: a first start, a sentence, leave to ring, the app closed, the ring, its button.
final class WalkTests: XCTestCase {
    private let app = XCUIApplication(), phone = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    override func setUp() { continueAfterFailure = false }
    override func tearDown() { if (testRun?.failureCount ?? 0) > 0 { picture("red") } }

    private func picture(_ name: String) { let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot()); a.name = name; a.lifetime = .keepAlways; add(a) }
    private func find(_ e: XCUIElement, _ what: String, _ seconds: TimeInterval = 60) { if !e.waitForExistence(timeout: seconds) { picture("missing"); let t = XCTAttachment(string: app.debugDescription + "\n----\n" + phone.debugDescription); t.name = "missing.txt"; t.lifetime = .keepAlways; add(t); XCTFail("not there: \(what)") } }
    private func has(_ words: String, in e: XCUIElementQuery) -> XCUIElement { e.matching(NSPredicate(format: "label CONTAINS %@", words)).firstMatch }
    private func say(_ words: String) {
        let bar = app.webViews.textViews.firstMatch; find(bar, "the bar"); bar.tap(); bar.typeText(words)
        let there = XCTNSPredicateExpectation(predicate: NSPredicate(format: "value CONTAINS %@", words), object: bar); XCTAssertEqual(XCTWaiter.wait(for: [there], timeout: 60), .completed, "the words stand in the bar"); picture("typed")
        find(app.webViews.buttons["Send"], "the round button, as a button for whoever listens")
    }

    /// What the phone's own settings say about notices. "When Unlocked" is how an iPhone with a face or a finger comes; the simulator comes with "Always". The page is there once leave was given.
    private func notices(_ how: String) {
        let set = XCUIApplication(bundleIdentifier: "com.apple.Preferences"); set.terminate(); set.launch()
        for (n, name) in ["Apps", "Vidura", "Notifications", "Show Previews", how].enumerated() {
            let row = set.descendants(matching: .any).matching(NSPredicate(format: "(label == %@ OR label BEGINSWITH %@ OR label BEGINSWITH %@) AND (elementType == %d OR elementType == %d)", name, name + ",", name + " (", XCUIElement.ElementType.cell.rawValue, XCUIElement.ElementType.button.rawValue)).firstMatch
            for _ in 0..<4 where !row.waitForExistence(timeout: 8) || !row.isHittable { set.swipeUp() }
            if !row.exists { picture("missing"); let t = XCTAttachment(string: set.debugDescription); t.name = "missing.txt"; t.lifetime = .keepAlways; add(t); XCTFail("not in the settings: \(name)") }
            for _ in 0..<10 where !row.isHittable { sleep(2) }
            row.tap(); sleep(3); picture("settings-\(n)")
        }
        set.terminate()
    }
    /// Says it, gives leave where it is asked, closes the app and waits. Three minutes ahead, so that a slow machine is not overtaken by the hour.
    private func ring(_ what: String, seen: (String) -> String) -> XCUIElement {
        app.launch(); let madam = app.webViews.buttons["Madam"]; if madam.waitForExistence(timeout: 90) { picture("1-first"); madam.tap() }
        let at = Calendar.current.date(byAdding: .minute, value: 3, to: Date())!, f = DateFormatter(); f.locale = Locale(identifier: "en_GB"); f.dateFormat = "HH:mm"; let hour = f.string(from: at)
        say("Remind me to \(what) at \(hour)"); app.webViews.buttons["Send"].tap(); find(app.webViews.buttons["Undo"].firstMatch, "the answer"); picture("2-said")
        let allow = app.webViews.buttons["Allow"].firstMatch
        if allow.waitForExistence(timeout: 10) { allow.tap(); let yes = phone.alerts.buttons["Allow"]; find(yes, "the phone's question"); picture("3-leave"); yes.tap(); find(has("I will ring you", in: app.webViews.staticTexts), "its word that it will ring, which comes when the phone has it") }
        else { sleep(5) }
        XCUIDevice.shared.press(.home); sleep(2); app.terminate(); XCTAssertEqual(app.state, .notRunning)
        let note = has(seen(hour), in: phone.descendants(matching: .any)); find(note, "the ring, with the app closed", 260); return note
    }
    /// The first by name, because it gives the leave. Where notices are always shown, as the simulator comes, a locked phone would show them too: the hour, and neither the name nor a button that ends something nobody can see.
    func testAlwaysShownNoticesDoNotNameTheThing() {
        _ = ring("call Asha") { "A reminder, \($0)" }; picture("8-short")
        XCTAssertFalse(has("Asha", in: phone.descendants(matching: .any)).exists); app.launch(); find(has("Call Asha", in: app.webViews.links), "its row in the day"); sleep(3); picture("9-open"); XCTAssertFalse(has("Call Asha done", in: app.webViews.links).exists, "and nobody answered it")
    }

    func testItRingsWithTheAppClosedAndTheAnswerIsFiled() {
        notices("When Unlocked"); let note = ring("water the plants") { _ in "Water the plants" }
        // A notice goes away after some seconds and then waits in the list, which comes down from the top.
        if !note.isHittable { phone.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0)).press(forDuration: 0.1, thenDragTo: phone.coordinate(withNormalizedOffset: CGVector(dx: 0.2, dy: 0.8))); sleep(2) }
        note.press(forDuration: 1.5); picture("4-rings"); XCTAssertEqual(app.state, .notRunning, "nothing of ours ran for it")
        let done = phone.buttons["Done"].firstMatch; find(done, "its button", 20); picture("5-button"); done.tap()
        // iOS starts the app behind the screen to hand it the answer. Nobody ends it in that moment, so neither do we: it is brought to the front.
        XCTAssertTrue(app.wait(for: .runningBackground, timeout: 90), "the app was started for the answer"); sleep(10); XCTAssertNotEqual(app.state, .notRunning, "and it did not fall over"); app.activate()
        let filed = has("Water the plants done", in: app.webViews.links); find(filed, "the answer, filed in the day"); picture("6-after")
    }

    /// The key that says "Send" sends. It made a new line once, and no browser on another machine showed that.
    func testTheKeyboardsOwnSendSends() {
        app.launch(); let madam = app.webViews.buttons["Madam"]; if madam.waitForExistence(timeout: 60) { madam.tap() }
        say("Buy a ladder"); let send = app.keyboards.buttons["Send"]; find(send, "the keyboard's own key")
        // The bar stands on the keyboard and not under it.
        XCTAssertLessThanOrEqual(app.webViews.textViews.firstMatch.frame.maxY, app.keyboards.firstMatch.frame.minY); send.tap()
        find(app.webViews.buttons["Undo"].firstMatch, "the answer to the keyboard's own key", 30); picture("7-key")
    }
}
