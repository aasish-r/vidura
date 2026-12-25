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

    func testItRingsWithTheAppClosedAndTheAnswerIsFiled() {
        app.launch(); let madam = app.webViews.buttons["Madam"]; find(madam, "the first question", 180); picture("1-first"); madam.tap()
        // Four minutes ahead, so that a slow machine is not overtaken by the hour.
        let at = Calendar.current.date(byAdding: .minute, value: 4, to: Date())!, f = DateFormatter(); f.locale = Locale(identifier: "en_GB"); f.dateFormat = "HH:mm"; let hour = f.string(from: at)
        say("Remind me to water the plants at \(hour)"); app.webViews.buttons["Send"].tap(); find(app.webViews.buttons["Undo"].firstMatch, "the answer"); picture("2-said")
        let allow = app.webViews.buttons["Allow"].firstMatch; find(allow, "Vidura's own question"); allow.tap()
        let yes = phone.alerts.buttons["Allow"]; find(yes, "the phone's question"); picture("3-leave"); yes.tap(); sleep(3)
        XCUIDevice.shared.press(.home); sleep(2); app.terminate(); XCTAssertEqual(app.state, .notRunning)
        let note = has("water the plants", in: phone.descendants(matching: .any)); find(note, "the ring, with the app closed", 330); picture("4-rings"); XCTAssertEqual(app.state, .notRunning, "nothing of ours ran for it")
        // Its button, and then the app: the plants are done.
        note.press(forDuration: 1.5); let done = phone.buttons["Done"].firstMatch; find(done, "its button", 20); picture("5-button"); done.tap(); sleep(4)
        app.launch(); let gone = has("water the plants", in: app.webViews.staticTexts); _ = gone.waitForExistence(timeout: 60); picture("6-after")
        XCTAssertFalse(app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'mark' AND label CONTAINS[c] 'plants' AND label CONTAINS[c] 'not done'")).firstMatch.exists)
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
