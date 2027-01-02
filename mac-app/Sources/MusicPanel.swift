import AppKit
import WebKit

// Сайт сервиса открывается только по нажатию. Отдельный WebKit без мостов,
// истории и скриптов мессенджера. Плеером управляет сам сервис.
@MainActor
final class MusicPanel: NSObject, WKNavigationDelegate {
    private let sheet: NSPanel
    private let page: WKWebView
    private let back = NSButton()
    private let status = NSTextField(labelWithString: "Загрузка…")
    private let source: URL

    static func searchURL(_ value: String) -> URL? {
        let q = value.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !q.isEmpty, q.utf8.count <= 1200 else { return nil }
        var u = URLComponents()
        u.scheme = "https"
        u.host = "music.youtube.com"
        u.path = "/search"
        u.queryItems = [URLQueryItem(name: "q", value: q)]
        u.percentEncodedQuery = u.percentEncodedQuery?.replacingOccurrences(of: "+", with: "%2B")
        return u.url
    }

    init(parent: NSWindow, url: URL) {
        source = url
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.preferences.isElementFullscreenEnabled = true
        page = WKWebView(frame: .zero, configuration: config)
        let size = NSSize(width: min(parent.frame.width - 30, 1060), height: min(parent.frame.height - 70, 760))
        sheet = NSPanel(contentRect: NSRect(origin: .zero, size: size),
                        styleMask: [.titled, .fullSizeContentView], backing: .buffered, defer: false)
        super.init()
        sheet.isReleasedWhenClosed = false
        sheet.titleVisibility = .hidden
        sheet.titlebarAppearsTransparent = true
        sheet.appearance = NSAppearance(named: .darkAqua)
        page.navigationDelegate = self
        page.allowsBackForwardNavigationGestures = true
        let header = NSStackView()
        header.orientation = .horizontal
        header.spacing = 12
        func button(_ view: NSButton, _ name: String, _ label: String, _ action: Selector) {
            view.image = NSImage(systemSymbolName: name, accessibilityDescription: label)
            view.title = ""
            view.toolTip = label
            view.target = self
            view.action = action
            view.bezelStyle = .circular
        }
        button(back, "chevron.left", "Назад", #selector(goBack))
        back.isEnabled = false
        let close = NSButton()
        button(close, "xmark", "Закрыть", #selector(dismiss))
        close.keyEquivalent = "\u{1b}"
        let reload = NSButton()
        button(reload, "arrow.clockwise", "Обновить", #selector(retry))
        let title = NSTextField(labelWithString: url.host ?? "")
        title.font = .systemFont(ofSize: 13, weight: .semibold)
        status.textColor = .secondaryLabelColor
        status.lineBreakMode = .byTruncatingTail
        status.setContentHuggingPriority(.defaultLow, for: .horizontal)
        for v in [back, reload, title, status, close] { header.addArrangedSubview(v) }
        guard let root = sheet.contentView else { return }
        for v in [header as NSView, page] {
            v.translatesAutoresizingMaskIntoConstraints = false
            root.addSubview(v)
        }
        NSLayoutConstraint.activate([
            header.topAnchor.constraint(equalTo: root.topAnchor, constant: 5),
            header.leadingAnchor.constraint(equalTo: root.leadingAnchor, constant: 14),
            header.trailingAnchor.constraint(equalTo: root.trailingAnchor, constant: -14),
            header.heightAnchor.constraint(equalToConstant: 42),
            page.topAnchor.constraint(equalTo: header.bottomAnchor, constant: 5),
            page.leadingAnchor.constraint(equalTo: root.leadingAnchor),
            page.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            page.bottomAnchor.constraint(equalTo: root.bottomAnchor)
        ])
    }

    func present(in parent: NSWindow, onEnd: @escaping @MainActor () -> Void) {
        parent.beginSheet(sheet) { [weak self] _ in
            self?.page.stopLoading()
            self?.page.removeFromSuperview()
            onEnd()
        }
        retry()
    }

    @objc func dismiss() { sheet.sheetParent?.endSheet(sheet) }
    @objc private func goBack() { if page.canGoBack { page.goBack() } }
    @objc private func retry() {
        status.stringValue = "Загрузка…"
        #if SELF_TEST
        status.stringValue = "Локальная проверка"
        #else
        page.load(URLRequest(url: source))
        #endif
    }

    func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) {
        if action.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
        guard let u = action.request.url, u.scheme == "https",
              let h = u.host, ["music.youtube.com", "www.youtube.com", "consent.youtube.com", "consent.google.com"].contains(h),
              u.user == nil, u.password == nil, u.port == nil, !action.shouldPerformDownload else {
            status.stringValue = "Страница недоступна во встроенном окне"
            decisionHandler(.cancel); return
        }
        decisionHandler(.allow)
    }
    func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) {
        back.isEnabled = view.canGoBack
        status.stringValue = ""
    }
    func webView(_ view: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { status.stringValue = "Сервис недоступен. Попробуй обновить." }
    }
}
