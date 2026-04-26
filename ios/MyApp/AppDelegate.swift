import UIKit
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
  var window: UIWindow?

  var reactNativeDelegate: ReactNativeDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let delegate = ReactNativeDelegate()
    let factory = RCTReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    window = UIWindow(frame: UIScreen.main.bounds)

    factory.startReactNative(
      withModuleName: "MyApp",
      in: window,
      launchOptions: launchOptions
    )

    return true
  }
}

class ReactNativeDelegate: RCTDefaultReactNativeFactoryDelegate {
  override func sourceURL(for bridge: RCTBridge) -> URL? {
    self.bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    return Self.devBundleURL()
#else
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
      ?? RCTBundleURLProvider.sharedSettings().jsBundleURL(
        forBundleRoot: "index",
        fallbackExtension: nil
      )
#endif
  }

  /// `RCTBundleURLProvider` can return `nil` when the `/status` probe fails (timing, new iOS) even
  /// with Metro up. The offline `main` bundle fallback also does not exist in dev, so the app shows
  /// “No script URL”. This builds Metro’s `index.bundle` URL without the probe.
  private static func devBundleURL() -> URL? {
    let settings = RCTBundleURLProvider.sharedSettings()
    if let url = settings.jsBundleURL(forBundleRoot: "index", fallbackExtension: nil) {
      return url
    }

    let defaultPort = ProcessInfo.processInfo.environment["RCT_METRO_PORT"].flatMap { Int($0) } ?? 8081

    #if targetEnvironment(simulator)
    return explicitMetroDevURL(host: "127.0.0.1", port: defaultPort)
    #else
    if let path = Bundle.main.path(forResource: "ip", ofType: "txt"),
       let s = try? String(contentsOfFile: path)
         .trimmingCharacters(in: .whitespacesAndNewlines), !s.isEmpty
    {
      if let colon = s.lastIndex(of: ":"), colon > s.startIndex {
        let h = String(s[..<colon])
        let portStr = String(s[s.index(after: colon)...])
        if let pnum = Int(portStr) {
          return explicitMetroDevURL(host: h, port: pnum)
        }
      }
      return explicitMetroDevURL(host: s, port: defaultPort)
    }
    // Physical device: add `ip.txt` (LAN IP) under the app target or set the packager in the dev menu.
    return nil
    #endif
  }

  private static func explicitMetroDevURL(host: String, port: Int) -> URL? {
    var c = URLComponents()
    c.scheme = "http"
    c.host = host
    c.port = port
    c.path = "/index.bundle"
    c.queryItems = [
      URLQueryItem(name: "platform", value: "ios"),
      URLQueryItem(name: "dev", value: "true"),
      URLQueryItem(name: "lazy", value: "true"),
      URLQueryItem(name: "minify", value: "false"),
      URLQueryItem(name: "inlineSourceMap", value: "false"),
      URLQueryItem(name: "modulesOnly", value: "false"),
      URLQueryItem(name: "runModule", value: "true"),
    ]
    if let id = Bundle.main.bundleIdentifier {
      c.queryItems?.append(URLQueryItem(name: "app", value: id))
    }
    return c.url
  }
}
