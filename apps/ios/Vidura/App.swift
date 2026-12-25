import UIKit
import UserNotifications

@main
final class App: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Before anything that could tell us of a button: iOS may have started the app for that alone, with no screen.
        Files.begin(); UNUserNotificationCenter.current().delegate = Bell.one
        return true
    }
    func application(_ application: UIApplication, configurationForConnecting session: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let c = UISceneConfiguration(name: nil, sessionRole: session.role); c.delegateClass = Front.self; return c
    }
}

final class Front: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        open(options.urlContexts); for a in options.userActivities { follow(a) }
        let w = UIWindow(windowScene: scene); w.rootViewController = Screen(); w.makeKeyAndVisible(); window = w
    }
    func scene(_ scene: UIScene, openURLContexts contexts: Set<UIOpenURLContext>) { open(contexts) }
    func scene(_ scene: UIScene, continue activity: NSUserActivity) { follow(activity) }
    private func open(_ contexts: Set<UIOpenURLContext>) { for c in contexts { Opening.file(c.url) } }
    private func follow(_ a: NSUserActivity) { if a.activityType == NSUserActivityTypeBrowsingWeb, let url = a.webpageURL { Opening.link(url) } }

    func sceneDidEnterBackground(_ scene: UIScene) { Screen.now?.hide() }
    func sceneWillEnterForeground(_ scene: UIScene) { Screen.now?.show(); Task { await Bell.one.again() } }
}
