import Foundation

/// One entry of the agenda, exactly as the core wrote it. See `Entry` in packages/phone/src/index.ts.
struct Ring: Codable, Equatable {
    struct Button: Codable, Equatable { var key: String; var label: String; var whileLocked: Bool?; var closes: Bool? }
    var id: String; var at: Int64; var until: Int64; var exact: Bool; var about: String?
    var title: String; var body: String?; var locked: String; var buttons: [Button]; var go: String?; var after: String?; var soft: Bool?

    /// What an answer settles: everything about the same thing, or this ring alone.
    var key: String { about ?? "#\(id)" }
    /// How loud it is, and nothing about when.
    var loud: Bool { exact && soft != true }
}

/// What the page hands over: everything that is to ring, and what needs no answer any more. Places are not watched here.
struct Agenda: Codable {
    /// Of what rang since then only these still stand. The rest was undone, deleted, done or moved, and is taken off the screen.
    struct Rang: Codable { var open: [String]; var since: Int64 }
    var entries: [Ring]; var over: [String]; var rang: Rang?
    /// Does the ring with this id, that rang at `at`, have to go?
    func withdraws(_ id: String, _ at: Int64) -> Bool { rang.map { r in at >= r.since && !(entries.map(\.id) + r.open).contains { id == $0 || id.hasPrefix("\($0)/") } } ?? false }
}

/// An answer that was given on a notification: which button, and when. `filed` once the core has it.
struct Answer: Codable, Equatable { var key: String; var filed: Bool; var button: String; var at: Int64 }

/// What is to ring, what the phone was given, and what was answered. Pure: a time goes in and a new state comes out. The same rules as `Rings.kt`,
/// held to the same cases (packages/phone/test/rings.json). One thing differs: on an iPhone no code of ours runs when something rings, so the phone
/// is given the next ones beforehand, and what it was given for a time that has passed has rung.
struct Rings: Codable, Equatable {
    var entries: [Ring] = []
    /// Ring and hour. The same ring at another hour was not given yet.
    var given: [String: Int64] = [:]
    var answers: [String: Answer] = [:]

    /// iOS keeps the soonest 64 and throws the rest away without a word. So we choose them ourselves.
    static let most = 64
    private static let keep: Int64 = 3 * 86_400_000

    private func awake(_ r: Ring) -> Bool { r.after == nil || answers.values.contains { r.after == "\($0.key)/\($0.button)" && r.at > $0.at } }

    /// What the phone is to have now, the soonest first. One whose hour has passed is among them only when it could not be given in time. Late is better than never, until `until`.
    func next(_ now: Int64) -> [Ring] {
        let settled = Set(answers.values.map(\.key))
        return Array(entries.filter { r in now < r.until && !settled.contains(r.key) && awake(r) && (r.at > now || given[r.id] != r.at) }.sorted { ($0.at, $0.id) < ($1.at, $1.id) }.prefix(Self.most))
    }

    mutating func gave(_ rings: [Ring], now: Int64) {
        // One that was taken back before its hour has not rung.
        given = given.filter { $0.value <= now && $0.value > now - Self.keep }
        for r in rings { given[r.id] = r.at }
    }
    /// `fact` is the id under which the answer waits in the inbox. A button that only closes the notice answers nothing, so the next ring still comes.
    mutating func pressed(_ fact: String, key: String, button: String, closes: Bool, now: Int64) { if !closes { answers[fact] = Answer(key: key, filed: false, button: button, at: now) } }
    /// The core has these answers on disk. They go on holding until it has written an agenda that knows of them.
    mutating func filed(_ facts: Set<String>) { for f in facts { answers[f]?.filed = true } }
    /// The core's new agenda. An answer it has not filed yet still holds, or a tablet that was taken would ring again.
    mutating func replace(_ by: [Ring]) { entries = by; answers = answers.filter { a in !a.value.filed } }
}

func millis(_ d: Date = Date()) -> Int64 { Int64((d.timeIntervalSince1970 * 1000).rounded()) }
