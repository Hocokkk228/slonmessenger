import AppKit
import WebKit

extension SLONApp: WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    func webView(_ view:WKWebView,decidePolicyFor action:WKNavigationAction,
                 decisionHandler:@escaping @MainActor @Sendable (WKNavigationActionPolicy)->Void) {
        let url = action.request.url
        if action.targetFrame?.isMainFrame == false {
            decisionHandler(.allow)
        } else if action.shouldPerformDownload && isSLON(action.sourceFrame.request.url) {
            decisionHandler(.download)
        } else if isSLON(url), action.targetFrame != nil {
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
            #if !SELF_TEST
            if action.navigationType == .linkActivated, action.sourceFrame.isMainFrame,
               let url, ["https","http","mailto","tel"].contains(url.scheme?.lowercased() ?? "") {
                NSWorkspace.shared.open(url)
            }
            #endif
        }
    }
    func webView(_ view:WKWebView,decidePolicyFor response:WKNavigationResponse,
                 decisionHandler:@escaping @MainActor @Sendable (WKNavigationResponsePolicy)->Void) {
        if response.isForMainFrame, let http = response.response as? HTTPURLResponse,
           !(200..<400).contains(http.statusCode) {
            decisionHandler(.cancel)
            loadFailed()
        } else {
            decisionHandler(response.canShowMIMEType ? .allow : .download)
        }
    }
    func webView(_ view:WKWebView,didFailProvisionalNavigation nav:WKNavigation!,withError error:Error) {
        if (error as NSError).code != NSURLErrorCancelled { loadFailed() }
    }
    func webView(_ view:WKWebView,didFail nav:WKNavigation!,withError error:Error) {
        if (error as NSError).code != NSURLErrorCancelled { loadFailed() }
    }
    func webViewWebContentProcessDidTerminate(_ view:WKWebView) { loadSite() }

    func webView(_ view:WKWebView,requestMediaCapturePermissionFor origin:WKSecurityOrigin,
                 initiatedByFrame frame:WKFrameInfo,type:WKMediaCaptureType,
                 decisionHandler:@escaping @MainActor @Sendable (WKPermissionDecision)->Void) {
        decisionHandler(frame.isMainFrame && isSLON(frame.request.url) && isSLON(view.url) ? .prompt : .deny)
    }
    func webView(_ view:WKWebView,runOpenPanelWith parameters:WKOpenPanelParameters,
                 initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping @MainActor @Sendable ([URL]?)->Void) {
        guard frame.isMainFrame, isSLON(frame.request.url) else { completionHandler(nil);return }
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.beginSheetModal(for:window) { answer in completionHandler(answer == .OK ? panel.urls : nil) }
    }
    func webView(_ view:WKWebView,navigationAction:WKNavigationAction,didBecome download:WKDownload) {
        download.delegate = self
    }
    func webView(_ view:WKWebView,navigationResponse:WKNavigationResponse,didBecome download:WKDownload) {
        download.delegate = self
    }
    func download(_ download:WKDownload,decideDestinationUsing response:URLResponse,
                  suggestedFilename:String,completionHandler:@escaping @MainActor @Sendable (URL?)->Void) {
        let panel = NSSavePanel()
        panel.nameFieldStringValue = (suggestedFilename as NSString).lastPathComponent
        panel.beginSheetModal(for:window) { answer in completionHandler(answer == .OK ? panel.url : nil) }
    }
    private func dialog(_ message:String, cancel:Bool) -> NSAlert {
        let alert = NSAlert()
        alert.messageText = "SLON"
        alert.informativeText = message
        alert.addButton(withTitle:"ОК")
        if cancel { alert.addButton(withTitle:"Отмена") }
        return alert
    }
    func webView(_ view:WKWebView,runJavaScriptAlertPanelWithMessage message:String,
                 initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping @MainActor @Sendable ()->Void) {
        guard frame.isMainFrame else { completionHandler();return }
        dialog(message,cancel:false).beginSheetModal(for:window){ _ in completionHandler() }
    }
    func webView(_ view:WKWebView,runJavaScriptConfirmPanelWithMessage message:String,
                 initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping @MainActor @Sendable (Bool)->Void) {
        guard frame.isMainFrame else { completionHandler(false);return }
        dialog(message,cancel:true).beginSheetModal(for:window){ completionHandler($0 == .alertFirstButtonReturn) }
    }
    func webView(_ view:WKWebView,runJavaScriptTextInputPanelWithPrompt prompt:String,defaultText:String?,
                 initiatedByFrame frame:WKFrameInfo,completionHandler:@escaping @MainActor @Sendable (String?)->Void) {
        guard frame.isMainFrame else { completionHandler(nil);return }
        let alert = dialog(prompt,cancel:true)
        let field = NSTextField(frame:NSRect(x:0,y:0,width:320,height:26))
        field.stringValue = defaultText ?? ""
        alert.accessoryView = field
        alert.window.initialFirstResponder = field
        alert.beginSheetModal(for:window){ completionHandler($0 == .alertFirstButtonReturn ? field.stringValue : nil) }
    }
}
