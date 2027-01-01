import AppKit
import WebKit

// Этот файл не компилируется в обычную сборку. Ресурсы только локальные,
// данные одноразовые, сетевые SDK отсутствуют даже в HTML.
@MainActor
final class OfflineTest: NSObject, WKURLSchemeHandler {
    static let root = URL(fileURLWithPath:CommandLine.arguments[1],isDirectory:true)
    static let out = URL(fileURLWithPath:CommandLine.arguments[2],isDirectory:true)
    static func configure(_ config:WKWebViewConfiguration) {
        config.websiteDataStore = .nonPersistent()
        config.preferences.inactiveSchedulingPolicy = .none
        config.setURLSchemeHandler(OfflineTest(),forURLScheme:"slon-check")
        let script = try! String(contentsOf:Bundle.main.url(forResource:"offline",withExtension:"js")!,encoding:.utf8)
        config.userContentController.addUserScript(.init(source:script,injectionTime:.atDocumentStart,forMainFrameOnly:true))
    }
    func webView(_ webView:WKWebView,start task:WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "local" else { task.didFailWithError(URLError(.unsupportedURL));return }
        do {
            var data: Data
            let mime: String
            if isSLON(url) {
                let csp = #"default-src 'self' slon-check: data: blob: 'unsafe-inline' 'unsafe-eval'; connect-src 'none'; frame-src 'none'; worker-src 'none'; form-action 'none'; object-src 'none'"#
                let page = try String(contentsOf:Self.root.appendingPathComponent("index.html"),encoding:.utf8)
                    .replacingOccurrences(of:#"<script src="(?:https:|js/vendor/|js/ai\.js)[^"]*"></script>"#,with:"",options:.regularExpression)
                    .replacingOccurrences(of:#"<link [^>]*https:[^>]*>"#,with:"",options:.regularExpression)
                    .replacingOccurrences(of:"<head>",with:"<head><meta http-equiv=\"Content-Security-Policy\" content=\"\(csp)\">")
                data = Data(page.utf8)
                mime = "text/html"
            } else {
                guard url.path.range(of:#"^/(?:js/[\w-]+\.js|style\.css|(?:icons|img)/[\w/-]+\.(?:png|svg|webp))$"#,options:.regularExpression) != nil else {
                    throw URLError(.unsupportedURL)
                }
                mime = ["js":"text/javascript","css":"text/css","png":"image/png","svg":"image/svg+xml","webp":"image/webp"][url.pathExtension]!
                data = try Data(contentsOf:Self.root.appendingPathComponent(url.path))
            }
            task.didReceive(URLResponse(url:url,mimeType:mime,expectedContentLength:data.count,textEncodingName:"utf-8"))
            task.didReceive(data)
            task.didFinish()
        } catch { task.didFailWithError(error) }
    }
    func webView(_ webView:WKWebView,stop task:WKURLSchemeTask) {}

    static func run(_ app:SLONApp) {
        Task { @MainActor in
            var failed = 0
            @MainActor func check(_ condition:Bool,_ name:String) {
                if !condition { print("FAIL",name);failed += 1 }
                else { print("PASS",name) }
            }
            @MainActor func wait(_ ms:Int) async { try? await Task.sleep(for:.milliseconds(ms)) }
            @MainActor @discardableResult func js(_ source:String) async -> String {
                do { return String(describing:(try await app.web.evaluateJavaScript(source)) ?? "") }
                catch { print("JS",error.localizedDescription,source.prefix(55));failed += 1;return "" }
            }
            let overlay = app.overlay, dock = app.overlay.dock
            @MainActor func checkDock(_ label:String) {
                dock.layoutSubtreeIfNeeded()
                let tolerance:CGFloat = 1 / (dock.window?.backingScaleFactor ?? 1)
                let aligned = dock.buttons.enumerated().allSatisfy { i, button in
                    let cell = button.convert(button.bounds,to:dock)
                    let text = button.caption.convert(button.caption.bounds,to:dock)
                    let icon = button.glyph.convert(button.glyph.bounds,to:dock)
                    let hasIcon = dock.mode != .account
                    let group = hasIcon ? icon.union(text) : text
                    return button.glyph.isHidden == !hasIcon &&
                        (!hasIcon || (icon.minY >= text.maxY && abs(icon.midX-text.midX) <= tolerance)) &&
                        abs(text.midX-cell.midX) <= tolerance && abs(group.midY-cell.midY) <= 1+tolerance &&
                        group.minY >= cell.minY+2 && group.maxY <= cell.maxY-2 &&
                        button.caption.fittingSize.width <= cell.width+tolerance &&
                        (i != dock.selected || abs(dock.lens.frame.midX-cell.midX) <= tolerance)
                }
                check(!overlay.isHidden && !dock.isHidden && !dock.buttons.isEmpty && aligned,"центры значков, подписей и капли — \(label)")
            }
            @MainActor func shot(_ name:String) {
                print(name,overlay.buttons.count,overlay.current?.dock?.selected ?? "-",dock.frame)
                if ProcessInfo.processInfo.environment["SHOTS"] == nil { return }
                let capture = Process()
                capture.executableURL = URL(fileURLWithPath:"/usr/sbin/screencapture")
                capture.arguments = ["-x","-o","-l",String(app.window.windowNumber),out.appendingPathComponent(name+".png").path]
                try? capture.run()
                capture.waitUntilExit()
            }
            @MainActor func event(_ type:NSEvent.EventType,_ portion:CGFloat) -> NSEvent {
                let local = NSPoint(x:dock.bounds.width*portion,y:dock.bounds.midY)
                return NSEvent.mouseEvent(with:type,location:dock.convert(local,to:nil),modifierFlags:[],
                   timestamp:ProcessInfo.processInfo.systemUptime,windowNumber:app.window.windowNumber,
                   context:nil,eventNumber:1,clickCount:1,pressure:1)!
            }
            @MainActor func tap(_ portion:CGFloat) {
                app.window.sendEvent(event(.leftMouseDown,portion))
                app.window.sendEvent(event(.leftMouseUp,portion))
            }
            await wait(2350)
            print(await js("[document.readyState,document.querySelectorAll('script').length,typeof _tabGo,typeof window.__slonMacSelect,typeof myUsername,window.fixtureErrors].join('|')"))
            check(await js("typeof firebase==='undefined' && !!window.__slonMacSelect && myUsername==='demo'") == "1","стенд без Firebase")
            await js("showAuthLogin(); $('usernameOverlay').classList.add('show'); void 0")
            await wait(720)
            shot("login")
            checkDock("вход")
            check(!dock.isHidden && dock.mode == .account && overlay.buttons.isEmpty,"на входе только одна системная линза")
            let authFrame=dock.frame
            check(await js("document.querySelectorAll('#authLogin [data-lens-src=sky]').length") == "2","WebKit преломляет фон двух полей")
            tap(0.76)
            await wait(770)
            shot("register")
            check(overlay.current?.dock?.selected=="reg" && dock.selected==1,"регистрация через NSButton")
            check(abs(authFrame.midY-dock.frame.midY) <= 0.5,"панель при регистрации остаётся на месте")
            tap(0.24)
            await wait(680)
            await js("""
                $('usernameOverlay').classList.remove('show');
                _mmUserLoaded=myUsername; _mm.loaded=true; _mmCloudAt=Date.now();
                _apiToken=()=>'';
                _mmFamLoad=async()=>{};
                openChat('peer0'); void 0
                """)
            await wait(650)
            shot("chat")
            checkDock("чаты")
            check(!dock.isHidden && dock.mode == .main && overlay.buttons.count==2,"чат и док")
            let single = await js("""
                [...document.querySelectorAll('[data-mac-slot]')].every(el=>{
                  const s=getComputedStyle(el);
                  return s.opacity==='0' && s.backgroundImage==='none' && s.backdropFilter==='none' &&
                    getComputedStyle(el,'::after').content==='none';
                }) && !document.querySelector('[data-mac-rim],#chatHdr[data-mac-slot],.inp-row[data-mac-slot]')
                """)
            check(single=="1","слои AppKit и WebKit не пересекаются")
            let input = await js("let inputBox=$('msgInp').getBoundingClientRect(); [inputBox.x+15,inputBox.y+8].join(',')")
            let xy = input.split(separator:",").compactMap{Double($0)}
            if xy.count==2 {
                let p = NSPoint(x:xy[0],y:overlay.bounds.height-xy[1])
                check(overlay.hitTest(p)==nil,"стекло пропускает нажатия в поле")
            }
            await js("_lookPaintChat($('msgs'),'souls');void 0")
            await wait(580)
            shot("wallpaper")
            check(await js("document.querySelectorAll('#chatPane [data-lens-src=photo]').length>=2")=="1","линзы на установленных обоях")
            await js("_lookPaintChat($('msgs'),'none');void 0")
            await wait(280)
            check(await js("document.querySelectorAll('[data-lens-src=photo]').length")=="0","очистка фона без следов")
            for width in [1034,970,914,760,1186] {
                app.window.setContentSize(NSSize(width:width,height:672))
                await wait(180)
                let delta = await js("(()=>{const r=$('sideDock').getBoundingClientRect();return [r.x,r.y,r.width,r.height].join(',')})()")
                let xywh=delta.split(separator:",").compactMap{Double($0)}
                let frame=dock.frame
                let native=[frame.minX,overlay.bounds.height-frame.maxY,frame.width,frame.height]
                let aligned=xywh.count==4 && zip(xywh,native).allSatisfy{abs($0-$1)<=0.55}
                if !aligned || overlay.isHidden {
                    print("resize",xywh,native,await js("[innerWidth,innerHeight,document.visibilityState,$('sideDock').dataset.current,fixtureErrors].join('|')"))
                }
                check(aligned && !overlay.isHidden && !dock.isHidden, "границы дока при ширине \(width)")
                checkDock("\(width) пт")
            }
            // При полном перекрытии окна WebKit приостанавливает анимации.
            // Оставляем край тестового окна видимым, не забирая фокус.
            if !app.window.occlusionState.contains(.visible), let screen=app.window.screen {
                app.window.setFrameOrigin(screen.visibleFrame.origin)
                await wait(260)
            }
            print("WebKit",await js("document.visibilityState"))
            for (x,key) in [(0.375,"contacts"),(0.875,"settings"),(0.125,"chats")] {
                tap(x)
                await wait(600)
                check(overlay.current?.dock?.selected==key,"выбрана вкладка \(key)")
                checkDock(key)
            }
            app.window.sendEvent(event(.leftMouseDown,0.12))
            app.window.sendEvent(event(.leftMouseDragged,0.62))
            await wait(170)
            shot("drag")
            check(dock.lens.frame.midX>dock.bounds.midX && dock.mode == .main,"капля следует за мышью до отпускания")
            app.window.sendEvent(event(.leftMouseUp,0.62))
            await wait(720)
            shot("music")
            checkDock("музыка")
            check(dock.mode == .music && !dock.isHidden,"переход на музыку")
            tap(0.85)
            await wait(590)
            shot("library")
            checkDock("медиатека")
            check(overlay.current?.dock?.selected=="lib" && dock.selected==2,"медиатека")
            await js("if($('mxRoot'))_mxToggleFullscreen(true);void 0")
            await wait(600)
            shot("fullscreen")
            checkDock("полный экран")
            check(dock.mode == .music && abs(dock.frame.midX-overlay.bounds.midX)<3,"полноэкранная музыка")
            check(await js("""
                (()=>{
                  const list=$('mxBody'),nav=document.querySelector('.mx-nav');
                  const button=list?.querySelector('.mx-empty button');
                  if(!button||!nav)return false;
                  list.scrollTop=list.scrollHeight;
                  return getComputedStyle(list).maskImage.includes('linear-gradient') &&
                    button.getBoundingClientRect().bottom<=nav.getBoundingClientRect().top;
                })()
                """)=="1","кнопку добавления треков можно прокрутить выше дока")
            await js("""
                _mm.list=[{id:'demo',local:true,artist:'SLON',title:'Стекло'}];
                _islTr={..._mm.list[0],mm:'demo',cover:'icons/icon-192.png'};
                _fpOpen(); void 0
                """)
            await wait(800)
            shot("player")
            check(dock.isHidden && overlay.buttons.count>=2,"плеер без дока")
            await js("_fpClose();_mxToggleFullscreen(false);_tabGo('chats');void 0")
            await wait(670)
            app.window.setContentSize(NSSize(width:835,height:568))
            await wait(520)
            shot("small")
            checkDock("узкое окно")
            check(!overlay.isHidden && !dock.isHidden && dock.mode == .main && dock.frame.minY>0,"узкое окно")
            await js("slonConfirm({title:'Оформление',text:'Применить тему?'});void 0")
            await wait(460)
            shot("dialog")
            check(dock.isHidden,"под диалогом нет нативных кнопок")
            await js("document.querySelector('.slcf-btn')?.click();document.body.dataset.theme='light';void 0")
            await wait(520)
            shot("light")
            checkDock("светлая тема")
            check(overlay.current?.light == true && !dock.isHidden,"светлая тема")
            await js("_glassSet('off');void 0")
            await wait(430)
            check(overlay.buttons.isEmpty,"отключение эффекта")
            let errors=await js("window.fixtureErrors.join('|')")
            if !errors.isEmpty {print("ошибки",errors.prefix(400))}
            check(errors=="","нет ошибок страницы")
            print(failed == 0 ? "SLON OK" : "FAILURES \(failed)")
            exit(failed == 0 ? 0:1)
        }
    }
}
