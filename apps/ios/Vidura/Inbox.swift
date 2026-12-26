import CryptoKit
import Foundation

/// Facts on their way to the records. Swift only adds; the core empties it. Each fact is a file that can be written on a locked phone and read only on an open one.
enum Inbox {
    /// Told when something was added, while the app is open.
    static var added: (() -> Void)?
    static let part = 1 << 20, most = 25 << 20
    private static let lock = NSLock()

    /// What stands before the last @ is the fact's place, and a newer one for the same place replaces the older. The last: a tablet has an @ in its own key.
    /// A hash, because a key may be longer than the name of a file.
    private static func name(_ id: String) -> String { let place = id.lastIndex(of: "@").map { String(id[..<$0]) } ?? id; return SHA256.hash(data: Data(place.utf8)).map { String(format: "%02x", $0) }.joined() }
    private static func at(_ id: String, _ kind: String) -> URL { Files.inbox.appending(path: "\(name(id)).\(kind)") }

    static func fact(_ source: String, _ kind: String, _ body: [String: Any], id: String? = nil) -> [String: Any] {
        ["id": id ?? "\(source):\(UUID().uuidString.lowercased())", "at": millis(), "source": source, "kind": kind, "body": body]
    }
    /// On the disk when this returns.
    static func add(_ fact: [String: Any]) throws {
        let id = fact["id"] as! String
        try lock.withLock { try JSONSerialization.data(withJSONObject: fact).write(to: at(id, "fact"), options: Files.incoming) }
        added?()
    }
    /// A file from another app. Its fact comes last: without it the bytes are nothing. false: it is larger than allowed.
    static func add(file: URL, name: String, type: String) throws -> Bool {
        let size = try file.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0; guard size > 0, size <= most else { return false }
        let id = "share:\(UUID().uuidString.lowercased())"
        // Not while the inbox is held: a "Taken" that is pressed meanwhile is put away at once. Nobody knows of these bytes yet.
        try Data(contentsOf: file, options: .mappedIfSafe).write(to: at(id, "bytes"), options: Files.incoming)
        try add(fact("share", "file", ["name": name, "type": type, "size": size], id: id)); return true
    }

    /// Oldest first, as the core reads them. One that cannot be read stays where it is and does not hold up the others.
    static func take() -> [(id: String, text: String)] {
        lock.withLock {
            let files = (try? FileManager.default.contentsOfDirectory(at: Files.inbox, includingPropertiesForKeys: nil)) ?? []
            return files.filter { $0.pathExtension == "fact" }.compactMap { f -> (String, Int64, String)? in
                guard let d = try? Data(contentsOf: f), let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let id = o["id"] as? String, let when = o["at"] as? NSNumber, let text = String(data: d, encoding: .utf8) else { return nil }
                return (id, when.int64Value, text)
            }.sorted { $0.1 < $1.1 }.map { ($0.0, $0.2) }
        }
    }
    /// Is something still here for this fact's place? It can be asked on a locked phone too.
    static func waits(_ id: String) -> Bool { FileManager.default.fileExists(atPath: at(id, "fact").path) }
    static func count() -> Int { ((try? FileManager.default.contentsOfDirectory(atPath: Files.inbox.path)) ?? []).filter { $0.hasSuffix(".fact") }.count }

    /// One part of a shared file, and whether there are more.
    static func bytes(_ id: String, part n: Int) -> (Data?, Bool) {
        lock.withLock {
            guard n >= 0, let h = try? FileHandle(forReadingFrom: at(id, "bytes")) else { return (nil, false) }
            defer { try? h.close() }
            let size = (try? h.seekToEnd()) ?? 0, from = UInt64(n) * UInt64(part); guard from < size, (try? h.seek(toOffset: from)) != nil, let d = try? h.read(upToCount: part) else { return (nil, false) }
            return (d, from + UInt64(d.count) < size)
        }
    }
    /// The core has these on disk. A fact that was replaced meanwhile has another id and stays.
    static func done(_ ids: Set<String>) {
        let gone = take().map(\.id).filter(ids.contains); for id in gone { lock.withLock { for kind in ["fact", "bytes"] { try? FileManager.default.removeItem(at: at(id, kind)) } } }
    }
}
