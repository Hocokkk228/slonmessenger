import AppKit
import WebKit

#if SELF_TEST
let home = URL(string:"slon-check://local/")!
#else
let home = URL(string:"https://hocokkk228.github.io/slonmessenger/")!
#endif

func isSLON(_ url: URL?) -> Bool {
    guard let url, url.scheme == home.scheme, url.host == home.host, url.port == nil,
          url.user == nil, url.password == nil else { return false }
    return url.path == home.path || url.path == home.appendingPathComponent("index.html").path
}

@MainActor
final class SLONApp: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandlerWithReply {
    var window: NSWindow!
    var web: WKWebView!
    let overlay = GlassOverlay()
    private var errorPanel: NSView?
    private var latest: GlassScene?
    private var musicPanel: MusicPanel?
    private var showingError = false

    func applicationDidFinishLaunching(_ notification:Notification) {
        let config = WKWebViewConfiguration()
        if let version = Bundle.main.object(forInfoDictionaryKey:"CFBundleShortVersionString") as? String {
            config.applicationNameForUserAgent = "SLONMac/" + version
        }
        config.preferences.isElementFullscreenEnabled = true
        let ctl = config.userContentController
        #if SELF_TEST
        OfflineTest.configure(config)
        #endif
        do {
            func read(_ name:String, _ ext:String) throws -> String {
                guard let url = Bundle.main.url(forResource:name,withExtension:ext) else { throw CocoaError(.fileNoSuchFile) }
                return try String(contentsOf:url,encoding:.utf8)
            }
            let css = String(decoding:try JSONEncoder().encode(read("mac","css")),as:UTF8.self)
            let bridge = try read("bridge","js").replacingOccurrences(of:"__MAC_CSS__",with:css)
            ctl.addUserScript(WKUserScript(source:bridge,injectionTime:.atDocumentEnd,forMainFrameOnly:true))
            ctl.addScriptMessageHandler(self,contentWorld:.page,name:"slonGlass")
            ctl.addScriptMessageHandler(self,contentWorld:.page,name:"slonMusic")
        } catch {
            NSLog("SLON: не удалось загрузить ресурсы системного интерфейса")
        }
        let available = NSScreen.main?.visibleFrame.size ?? CGSize(width:1220,height:820)
        let rect = NSRect(x:0,y:0,width:min(1240,available.width-72),height:min(822,available.height-78))
        window = NSWindow(contentRect:rect,styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.isReleasedWhenClosed = false
        window.contentMinSize = NSSize(width:760,height:510)
        window.title = "SLON"
        window.delegate = self
        window.backgroundColor = NSColor(srgbRed:0.051,green:0.08,blue:0.125,alpha:1)
        window.appearance = NSAppearance(named:.darkAqua)
        let root = NSView(frame:rect)
        window.contentView = root
        let page = SLONWebView(frame:root.bounds,configuration:config)
        web = page
        web.autoresizingMask = [.width,.height]
        overlay.backdrop.available = page.allowUnderlay()
        if !overlay.backdrop.available { web.underPageBackgroundColor = window.backgroundColor }
        overlay.backdrop.frame=root.bounds
        overlay.backdrop.autoresizingMask=[.width,.height]
        root.addSubview(overlay.backdrop)
        web.allowsBackForwardNavigationGestures = false
        web.uiDelegate = self
        web.navigationDelegate = self
        root.addSubview(web)
        overlay.frame = root.bounds
        overlay.autoresizingMask = [.width,.height]
        overlay.dock.performAction = { [weak self] action in self?.invoke(action) }
        root.addSubview(overlay)
        window.center()
        #if SELF_TEST
        if ProcessInfo.processInfo.environment["SLON_TEST_ACTIVE"] == "1" {
            window.makeKeyAndOrderFront(nil)
            NSApp.activate()
        } else { window.orderBack(nil) }
        OfflineTest.run(self)
        #else
        installMenus()
        window.setFrameAutosaveName("SLON.Main")
        window.makeKeyAndOrderFront(nil)
        NSApp.activate()
        #endif
        loadSite()
    }

    func userContentController(_ userContentController:WKUserContentController, didReceive message:WKScriptMessage) async -> (Any?, String?) {
        guard message.webView === web, message.frameInfo.isMainFrame,
              isSLON(message.frameInfo.request.url), isSLON(web.url), !showingError else { return (false,nil) }
        if message.name == "slonMusic" {
            guard musicPanel == nil, window.attachedSheet == nil, let q = message.body as? String,
                  let url = MusicPanel.searchURL(q) else { return (false,nil) }
            let panel = MusicPanel(parent:window,url:url)
            musicPanel = panel
            panel.present(in:window) { [weak self] in self?.musicPanel = nil }
            return (true,nil)
        }
        guard message.name == "slonGlass",
              let data = try? JSONSerialization.data(withJSONObject:message.body,options:.fragmentsAllowed),
              data.count < 8192, let scene = try? JSONDecoder().decode(GlassScene.self,from:data) else { return (false,nil) }
        latest = scene
        let theme: NSAppearance.Name = scene.light ? .aqua : .darkAqua
        if window.appearance?.name != theme { window.appearance = NSAppearance(named:theme) }
        guard overlay.present(scene) else { overlay.clear(); return (false,nil) }
        let backdrop=overlay.backdrop
        let paint=NSColor(rgb:backdrop.isHidden ? 0x0d1420 : (scene.palette?.base ?? 0x0d1420))
        if window.backgroundColor != paint { window.backgroundColor=paint }
        return (["chat": backdrop.chatVisible, "sidebar": backdrop.sidebarVisible, "music": backdrop.musicVisible],nil)
    }

    func invoke(_ action:String) {
        guard !showingError, isSLON(web.url) else { return }
        web.callAsyncJavaScript("window.__slonMacSelect?.(key)",arguments:["key":action],in:nil,in:.page) { _ in }
    }
    func windowDidResize(_ notification:Notification) {
        guard let latest else { return }
        if !overlay.present(latest), !window.inLiveResize { refreshLayout() }
    }
    func windowDidEndLiveResize(_ notification:Notification) { refreshLayout() }
    private func refreshLayout() {
        guard !showingError, isSLON(web.url) else { return }
        web.evaluateJavaScript("window.__slonMacRefresh?.()")
    }
    func windowDidResignKey(_ notification:Notification) { overlay.dock.cancel() }
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows flag:Bool) -> Bool {
        if !flag { window.makeKeyAndOrderFront(nil) }
        return true
    }
    func applicationWillTerminate(_ notification:Notification) {
        overlay.clear()
        musicPanel?.dismiss()
        web.configuration.userContentController.removeScriptMessageHandler(forName:"slonMusic")
        web.configuration.userContentController.removeScriptMessageHandler(forName:"slonGlass")
    }
    @objc func loadSite() {
        latest = nil
        window.backgroundColor=NSColor(rgb:0x0d1420)
        overlay.clear()
        showingError = false
        errorPanel?.removeFromSuperview()
        web.isHidden = false
        window.makeFirstResponder(web)
        web.load(URLRequest(url:home,cachePolicy:.reloadRevalidatingCacheData,timeoutInterval:22))
    }
    func loadFailed() {
        overlay.clear()
        window.backgroundColor=NSColor(rgb:0x0d1420)
        web.isHidden = true
        showingError = true
        guard let root = window.contentView else { return }
        if let panel = errorPanel { root.addSubview(panel); return }
        let panel = NSGlassEffectView()
        panel.cornerRadius = 32
        let title = NSTextField(labelWithString:"Не удалось открыть SLON")
        title.font = .systemFont(ofSize:20,weight:.semibold)
        let note = NSTextField(labelWithString:"Проверь подключение к интернету.")
        note.textColor = .secondaryLabelColor
        let button = NSButton(title:"Попробовать ещё раз",target:self,action:#selector(loadSite))
        button.keyEquivalent = "\r"
        button.bezelStyle = .rounded
        let stack = NSStackView(views:[title,note,button])
        stack.orientation = .vertical
        stack.alignment = .centerX
        stack.spacing = 16
        stack.edgeInsets = .init(top:30,left:38,bottom:30,right:38)
        panel.contentView = stack
        panel.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(panel)
        NSLayoutConstraint.activate([panel.centerXAnchor.constraint(equalTo:root.centerXAnchor),
                                     panel.centerYAnchor.constraint(equalTo:root.centerYAnchor)])
        errorPanel = panel
    }
    private func installMenus() {
        let bar = NSMenu()
        func menu(_ title:String) -> NSMenu {
            let m = NSMenu(title:title)
            bar.addItem(withTitle:title, action:nil, keyEquivalent:"").submenu = m
            return m
        }
        let app = menu("SLON")
        app.addItem(withTitle:"Об SLON",action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)),keyEquivalent:"")
        app.addItem(.separator())
        app.addItem(withTitle:"Скрыть SLON",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        app.addItem(withTitle:"Завершить SLON",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let edit = menu("Правка")
        for (name,selector,key) in [("Отменить","undo:","z"),("Повторить","redo:","Z"),
                                   ("Вырезать","cut:","x"),("Копировать","copy:","c"),
                                   ("Вставить","paste:","v"),("Выбрать всё","selectAll:","a")] {
            edit.addItem(withTitle:name,action:NSSelectorFromString(selector),keyEquivalent:key)
        }
        let sections = menu("Переход")
        for (n,item) in DockMode.main.items.enumerated() {
            let entry = sections.addItem(withTitle:item.ru,action:#selector(go(_:)),keyEquivalent:String(n+1))
            entry.target = self
            entry.representedObject = item.action
        }
        sections.addItem(.separator())
        let find = sections.addItem(withTitle:"Поиск чатов",action:#selector(go(_:)),keyEquivalent:"f")
        find.representedObject = "find"
        find.target = self
        sections.addItem(withTitle:"Обновить SLON",action:#selector(loadSite),keyEquivalent:"r").target = self
        let win = menu("Окно")
        win.addItem(withTitle:"Свернуть",action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        win.addItem(withTitle:"Закрыть",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        win.addItem(withTitle:"Во весь экран",action:#selector(NSWindow.toggleFullScreen(_:)),keyEquivalent:"f").keyEquivalentModifierMask = [.control,.command]
        NSApp.mainMenu = bar
        NSApp.windowsMenu = win
    }
    @objc private func go(_ item:NSMenuItem) {
        if let action = item.representedObject as? String { invoke(action) }
    }
}

let app = NSApplication.shared
let delegate = SLONApp()
app.delegate = delegate
#if SELF_TEST
app.setActivationPolicy(.accessory)
#else
app.setActivationPolicy(.regular)
#endif
app.run()
