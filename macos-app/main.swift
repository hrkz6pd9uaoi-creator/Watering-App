import Cocoa
import WebKit

// Custom URL scheme handler to serve local files (fixes ES module loading)
class AppSchemeHandler: NSObject, WKURLSchemeHandler {
    let basePath: String
    
    init(basePath: String) {
        self.basePath = basePath
        super.init()
    }
    
    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else {
            urlSchemeTask.didFailWithError(NSError(domain: "AppScheme", code: -1))
            return
        }
        
        // Map app:// URL to local file
        var filePath = url.path
        if filePath == "/" || filePath.isEmpty {
            filePath = "/index.html"
        }
        
        let fullPath = basePath + filePath
        
        guard FileManager.default.fileExists(atPath: fullPath),
              let data = FileManager.default.contents(atPath: fullPath) else {
            urlSchemeTask.didFailWithError(NSError(domain: "AppScheme", code: 404))
            return
        }
        
        // Determine MIME type
        let mimeType = Self.mimeType(for: fullPath)
        
        let response = HTTPURLResponse(
            url: url,
            statusCode: 200,
            httpVersion: "HTTP/1.1",
            headerFields: [
                "Content-Type": mimeType,
                "Content-Length": "\(data.count)",
                "Access-Control-Allow-Origin": "*"
            ]
        )!
        
        urlSchemeTask.didReceive(response)
        urlSchemeTask.didReceive(data)
        urlSchemeTask.didFinish()
    }
    
    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        // Nothing to clean up
    }
    
    static func mimeType(for path: String) -> String {
        let ext = (path as NSString).pathExtension.lowercased()
        switch ext {
        case "html": return "text/html; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "js": return "application/javascript; charset=utf-8"
        case "json": return "application/json; charset=utf-8"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "svg": return "image/svg+xml"
        case "ico": return "image/x-icon"
        case "webp": return "image/webp"
        case "woff": return "font/woff"
        case "woff2": return "font/woff2"
        default: return "application/octet-stream"
        }
    }
}

class AppDelegate: NSObject, NSApplicationDelegate {
    var window: NSWindow!
    var webView: WKWebView!
    
    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let resourcePath = Bundle.main.resourcePath else { return }
        let webPath = resourcePath + "/web"
        
        // Configure WKWebView with custom URL scheme handler
        let config = WKWebViewConfiguration()
        config.preferences.setValue(true, forKey: "developerExtrasEnabled")
        
        // Register custom scheme handler for ES module support
        let schemeHandler = AppSchemeHandler(basePath: webPath)
        config.setURLSchemeHandler(schemeHandler, forURLScheme: "app")
        
        let prefs = WKWebpagePreferences()
        prefs.allowsContentJavaScript = true
        config.defaultWebpagePreferences = prefs
        
        // Create webview
        webView = WKWebView(frame: .zero, configuration: config)
        webView.translatesAutoresizingMaskIntoConstraints = false
        
        // Window setup
        let screenSize = NSScreen.main?.frame.size ?? NSSize(width: 1200, height: 800)
        let windowWidth: CGFloat = min(1100, screenSize.width * 0.8)
        let windowHeight: CGFloat = min(750, screenSize.height * 0.8)
        let windowRect = NSRect(
            x: (screenSize.width - windowWidth) / 2,
            y: (screenSize.height - windowHeight) / 2,
            width: windowWidth,
            height: windowHeight
        )
        
        window = NSWindow(
            contentRect: windowRect,
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        
        window.title = "水やりカレンダー"
        window.minSize = NSSize(width: 500, height: 400)
        window.contentView = webView
        window.titlebarAppearsTransparent = true
        window.backgroundColor = NSColor(red: 15/255, green: 17/255, blue: 23/255, alpha: 1)
        window.isReleasedWhenClosed = false
        
        // Load via custom scheme (enables ES modules)
        let appURL = URL(string: "app://localhost/index.html")!
        webView.load(URLRequest(url: appURL))
        
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
    }
    
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        return true
    }
    
    func applicationSupportsSecureRestorableState(_ app: NSApplication) -> Bool {
        return true
    }
}

// App entry point
let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.run()
