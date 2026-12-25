import Capacitor
import UIKit
import WebKit

/// Holds the page and makes room for the keyboard under it. Left alone, iOS pushes the whole page up instead, and what is fixed to its top goes out of sight: the rows then run under the clock.
final class Frame: UIViewController {
    private let screen = Screen()
    override func viewDidLoad() {
        super.viewDidLoad(); view.backgroundColor = UIColor(named: "Canvas"); addChild(screen)
        let page = screen.view!; page.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(page); view.keyboardLayoutGuide.usesBottomSafeArea = false
        NSLayoutConstraint.activate([page.topAnchor.constraint(equalTo: view.topAnchor), page.leadingAnchor.constraint(equalTo: view.leadingAnchor), page.trailingAnchor.constraint(equalTo: view.trailingAnchor), page.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor)])
        screen.didMove(toParent: self)
    }
    override var childForStatusBarStyle: UIViewController? { screen }
}

/// The one screen: the web app, packed in the app, in a web view.
final class Screen: CAPBridgeViewController {
    private(set) static weak var now: Screen?
    /// Vidura's own address. The build writes it beside the page.
    static let host = own("host.txt"), rules = own("rules.txt")
    private static func own(_ name: String) -> String { (try? String(contentsOf: Bundle.main.bundleURL.appending(path: name), encoding: .utf8))?.trimmingCharacters(in: .whitespacesAndNewlines) ?? "" }
    private let files = PageFiles()

    /// Capacitor's own handler hands the page any file that the app can read, and requests past the page's rules. Ours knows the page's files and nothing else. It cannot
    /// be put in its place, because a kind of address takes one handler; so the web view is made with a configuration of our own, with Capacitor's messages in it.
    override func webView(with frame: CGRect, configuration: WKWebViewConfiguration) -> WKWebView {
        let c = WKWebViewConfiguration()
        c.userContentController = configuration.userContentController
        c.setURLSchemeHandler(files, forURLScheme: "capacitor")
        c.preferences.javaScriptCanOpenWindowsAutomatically = false; c.allowsAirPlayForMediaPlayback = false; c.dataDetectorTypes = []
        let web = WKWebView(frame: frame, configuration: c)
        web.allowsBackForwardNavigationGestures = true
        return web
    }

    override func capacitorDidLoad() {
        Self.now = self
        for p in [NoWebView(), ShellPlugin(), InboxPlugin(), RemindersPlugin(), KeysPlugin(), PasskeysPlugin(), SavePlugin()] as [CAPPlugin] { bridge?.registerPluginInstance(p) }
        let canvas = UIColor(named: "Canvas"); view.backgroundColor = canvas; webView?.backgroundColor = canvas; webView?.scrollView.backgroundColor = canvas
        // `loggingBehavior` is off and so is the inspector, also in a build for trying: what stands here is somebody's life.
        webView?.isInspectable = false
    }

    func say(_ words: String) {
        let a = UIAlertController(title: nil, message: words, preferredStyle: .alert); a.addAction(UIAlertAction(title: "OK", style: .default)); present(a, animated: true)
    }

    /// The list of open apps shows a picture of each. Ours would show somebody's day to whoever holds the phone for a moment.
    private var cover: UIView?
    func hide() { if cover == nil { let v = UIView(frame: view.bounds); v.autoresizingMask = [.flexibleWidth, .flexibleHeight]; v.backgroundColor = UIColor(named: "Canvas"); v.accessibilityIdentifier = "cover"; view.addSubview(v); cover = v } }
    func show() { cover?.removeFromSuperview(); cover = nil }
}

/// The page's own files, from the app and from nowhere else, each script with the rules of the page: a worker has no others.
final class PageFiles: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.bundleURL.appending(path: "public", directoryHint: .isDirectory).standardizedFileURL
    static let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "json": "application/json", "wasm": "application/wasm", "svg": "image/svg+xml", "png": "image/png", "woff2": "font/woff2", "txt": "text/plain; charset=utf-8"]

    /// nil: there is no such file of ours.
    static func find(_ path: String, in root: URL) -> URL? {
        let wanted = path.isEmpty || path == "/" ? "index.html" : String(path.drop { $0 == "/" }), parts = wanted.split(separator: "/", omittingEmptySubsequences: false)
        guard !parts.contains(where: { $0.isEmpty || $0.hasPrefix(".") }), !wanted.contains("\\"), !wanted.contains("\0") else { return nil }
        let file = root.appending(path: wanted); var dir: ObjCBool = false
        return FileManager.default.fileExists(atPath: file.path, isDirectory: &dir) && !dir.boolValue ? file : nil
    }

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        let url = task.request.url!
        guard task.request.httpMethod == "GET", let file = Self.find(url.path(percentEncoded: false), in: root), let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            task.didReceive(HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: ["Content-Length": "0"])!); task.didFinish(); return
        }
        let head = ["Content-Type": Self.types[file.pathExtension] ?? "application/octet-stream", "Content-Length": "\(data.count)", "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": Screen.rules]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: head)!); task.didReceive(data); task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}   // each answer is whole before this could be called
}
