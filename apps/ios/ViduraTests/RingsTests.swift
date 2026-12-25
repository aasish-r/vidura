import XCTest
@testable import Vidura

/// The same table that Android is held to, and what only an iPhone needs.
final class RingsTests: XCTestCase {
    struct Table: Decodable {
        struct Entry: Decodable { var at: Int64; var until: Int64; var about: String?; var after: String? }
        struct Step: Decodable { var set: [String]?; var press: String?; var button: String?; var closes: Bool?; var file: Bool?; var pass: Int64?; var at: Int64? }
        struct Case: Decodable { var name: String; var `do`: [Step]; var from: Int64; var rings: [String] }
        var rings: [String: Entry]; var cases: [Case]
    }
    static let evening: Int64 = 1_798_000_000_000
    static func at(_ m: Int64) -> Int64 { evening + m * 60_000 }
    static func ring(_ id: String, _ at: Int64, until: Int64? = nil, about: String? = nil, after: String? = nil, buttons: [Ring.Button] = [], go: String? = nil) -> Ring {
        Ring(id: id, at: Self.at(at), until: Self.at(until ?? at + 180), exact: true, about: about, title: "Water the plants", body: "18:00", locked: "A reminder, 18:00", buttons: buttons, go: go, after: after)
    }

    func testBothPhonesAgree() throws {
        let t = try JSONDecoder().decode(Table.self, from: Data(contentsOf: Bundle(for: Self.self).url(forResource: "rings", withExtension: "json")!)); XCTAssertGreaterThan(t.cases.count, 10)
        for c in t.cases {
            var r = Rings(), facts: Set<String> = []
            // After each step the phone is given what it is to have, as Bell does it.
            for s in c.do {
                let now = Self.at(s.at ?? s.pass ?? 0)
                if let names = s.set { r.replace(names.map { let e = t.rings[$0]!; return Self.ring($0, e.at, until: e.until, about: e.about, after: e.after) }) }
                if let key = s.press { let f = "f\(facts.count)"; facts.insert(f); r.pressed(f, key: key, button: s.button!, closes: s.closes == true, now: now) }
                if s.file == true { r.filed(facts); continue }
                if c.do.last?.set == s.set, s.set != nil, s.at == c.from { continue }
                r.gave(r.next(now), now: now)
            }
            XCTAssertEqual(r.next(Self.at(c.from)).map(\.id), c.rings, c.name)
        }
    }

    func testOnlyTheNextSixtyFourAndTheSoonest() {
        var r = Rings(); r.replace((0..<200).map { Self.ring("r\(String(format: "%03d", $0))", Int64(400 - $0)) })
        let next = r.next(Self.at(0)); XCTAssertEqual(next.count, 64); XCTAssertEqual(next.first?.id, "r199"); XCTAssertEqual(next.last?.id, "r136")
    }
    func testWhatWasTakenBackBeforeItsHourHasNotRung() {
        var r = Rings(); r.replace([Self.ring("a", 60)]); r.gave(r.next(Self.at(0)), now: Self.at(0)); r.gave([], now: Self.at(10))
        XCTAssertEqual(r.next(Self.at(61)).map(\.id), ["a"], "leave was taken away and given again")
    }
    func testWhatWasUndoneOrMovedGoesOffTheScreen() {
        let a = Agenda(entries: [Self.ring("task/9", 90)], over: [], rang: .init(open: ["eight"], since: Self.at(0)))
        XCTAssertTrue(a.withdraws("task/7", Self.at(10))); XCTAssertFalse(a.withdraws("task/7", Self.at(-1)), "rang before it knew"); XCTAssertFalse(a.withdraws("eight/60", Self.at(10)), "still open"); XCTAssertFalse(a.withdraws("task/9", Self.at(10)))
        XCTAssertFalse(Agenda(entries: [], over: [], rang: nil).withdraws("x", Self.at(10)), "an older core says nothing about it")
    }
    func testItComesBackFromTheDisk() throws {
        var r = Rings(); r.replace([Self.ring("a", 60, about: "x", buttons: [.init(key: "done", label: "Done", whileLocked: true)], go: "{}")]); r.gave(r.next(Self.at(0)), now: Self.at(0)); r.pressed("f", key: "y", button: "done", closes: false, now: Self.at(1))
        XCTAssertEqual(try JSONDecoder().decode(Rings.self, from: JSONEncoder().encode(r)), r)
    }
}
