import Foundation

/// The app's own folder, and how each file in it is locked. iOS locks files by itself, by the class that is asked for, so there is no cipher of ours here:
/// - the agenda opens from the first unlock after a restart on, because a button may be pressed on a locked phone;
/// - what comes in can be written while the phone is locked, and read only when it is not.
/// None of it goes into a backup.
enum Files {
    static let home: URL = {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appending(path: "vidura", directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: base, withIntermediateDirectories: true)
        leaveOut(base); return base
    }()
    static let inbox: URL = {
        let dir = home.appending(path: "inbox", directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true); return dir
    }()
    static func leaveOut(_ url: URL) { var u = url, v = URLResourceValues(); v.isExcludedFromBackup = true; try? u.setResourceValues(v) }

    static let agenda: Data.WritingOptions = [.atomic, .completeFileProtectionUntilFirstUserAuthentication]
    static let incoming: Data.WritingOptions = [.atomic, .completeFileProtectionUnlessOpen]

    /// The web view keeps the encrypted records here.
    private static let web = FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask)[0].appending(path: "WebKit", directoryHint: .isDirectory)
    private static let mark = home.appending(path: "begun")

    /// Before anything else. Keys may outlive an app that was deleted, and whoever installs it anew has to find an empty one. Only where there is neither
    /// our mark nor a store of the web view: with either of them the keys belong to records that are there.
    static func begin() {
        let fm = FileManager.default
        if !fm.fileExists(atPath: mark.path) {
            if !fm.fileExists(atPath: web.path) { Keychain.removeAll() }
            try? Data().write(to: mark, options: agenda)
        }
        try? fm.createDirectory(at: web, withIntermediateDirectories: true); leaveOut(web)
    }
    static func forget() { try? FileManager.default.removeItem(at: home) }
}
