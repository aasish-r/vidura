import Foundation
import UniformTypeIdentifiers

/// How the app came to be open: by hand, from a reminder, from another app or from a link. The page asks for it once.
@MainActor
enum Opening {
    private static var last: [String: Any]?
    /// Told when the app is opened again while its page is there.
    static var again: (([String: Any]) -> Void)?

    static func take() -> [String: Any] { defer { last = nil }; return last ?? ["by": "person"] }
    static func tell(_ how: [String: Any]) { if let again { again(how) } else { last = how } }

    /// A copy of a file that another app handed over. iOS puts it in our folder, and it is ours to take away again.
    static func file(_ url: URL) {
        guard url.isFileURL else { return }
        defer { try? FileManager.default.removeItem(at: url) }
        let type = UTType(filenameExtension: url.pathExtension)
        guard let type, type.conforms(to: .pdf) || type.conforms(to: .image), let kept = try? Inbox.add(file: url, name: url.lastPathComponent, type: type.preferredMIMEType ?? "application/octet-stream"), kept else { Screen.now?.say("Vidura takes PDFs and pictures up to 25 MB. This was not kept."); return }
        tell(["by": "share"])
    }

    /// Only an invitation and the link of a second device, at our own address.
    nonisolated static func ours(_ url: URL, host: String) -> Bool {
        url.scheme == "https" && url.host() == host && url.port == nil && url.user() == nil && url.password() == nil && ["/i", "/link"].contains(url.path(percentEncoded: true))
    }
    static func link(_ url: URL) { if ours(url, host: Screen.host) { tell(["by": "link", "url": url.absoluteString]) } }
}
