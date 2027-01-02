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
        // Если рабочий стол занят развёрнутым окном, WebKit останавливает
        // requestAnimationFrame и CSS-переходы полностью перекрытого стенда.
        // Для фонового прогона оставляем видимым только самый край окна.
        let edge=ProcessInfo.processInfo.environment["SLON_TEST_EDGE"]=="1"
        if edge,let screen=app.window.screen {
            app.window.ignoresMouseEvents=true
            // Полноэкранное приложение занимает отдельный рабочий стол.
            // Иначе даже видимый край остаётся на предыдущем рабочем столе.
            app.window.collectionBehavior=[.canJoinAllSpaces,.fullScreenAuxiliary]
            app.window.level = .floating
            app.window.setFrameOrigin(NSPoint(x:screen.frame.maxX-2,y:screen.visibleFrame.minY))
            app.window.orderFrontRegardless()
        }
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
            let background=overlay.backdrop
            @MainActor func checkBars(_ label:String) async {
                let layout=await js("""
                  [$('chatHdr'),$('inpWrap')].flatMap(element=>{
                    const r=element.getBoundingClientRect();
                    return [r.left,r.top,r.width,r.height];
                  }).join(',')
                  """)
                let web=layout.split(separator:",").compactMap { Double($0) }
                let native=[background.header,background.composer].flatMap { view in
                    let box=view.frame
                    return [box.minX,background.bounds.height-box.maxY,box.width,box.height]
                }
                let aligned=web.count==8 && zip(native,web).allSatisfy{abs($0-$1)<=0.55}
                if !aligned || background.isHidden { print("bars",label,native,web,background.isHidden) }
                check(aligned && background.chatVisible && !background.composer.isHidden &&
                      background.header.style == dock.lens.style && background.composer.style == dock.lens.style,
                      "обе панели по границам WebKit — \(label)")
            }
            @MainActor func checkSide(_ label:String) async {
                let layout=await js("""
                    [$('sidebar'),$('sbSearchInp')].flatMap(el=>{
                      const r=el.getBoundingClientRect();
                      return [r.left,r.top,r.width,r.height];
                    }).join(',')
                    """)
                let web=layout.split(separator:",").compactMap { Double($0) }
                let side=background.sidebar
                let native=[side.panel,side.search].flatMap { view in
                    let box=view.convert(view.bounds,to:background)
                    return [box.minX,background.bounds.height-box.maxY,box.width,box.height]
                }
                let aligned=web.count==8 && zip(native,web).allSatisfy{abs($0-$1)<=0.55}
                if !aligned || !background.sidebarVisible || side.search.isHidden {
                    print("side",label,native,web,background.sidebarVisible,side.search.isHidden)
                }
                check(aligned && background.sidebarVisible && !side.search.isHidden &&
                      side.panel.style == dock.lens.style && side.search.style == dock.lens.style &&
                      side.search.cornerRadius == side.search.bounds.height/2 &&
                      side.panel.superview?.layer?.mask != nil,
                      "панель и поиск по границам WebKit — \(label)")
                let controls=await js("""
                    [document.querySelector('.sb-hamburger'),$('fabBtn')].flatMap(el=>{
                      const r=el.getBoundingClientRect();
                      return [r.left,r.top,r.width,r.height];
                    }).join(',')
                    """)
                let expected=controls.split(separator:",").compactMap{Double($0)}
                let rects=[overlay.buttons[.menu],overlay.buttons[.compose]].compactMap{$0}.flatMap{ view in
                    let r=view.convert(view.bounds,to:background)
                    return [r.minX,background.bounds.height-r.maxY,r.width,r.height]
                }
                check(rects.count==8 && expected.count==8 && zip(rects,expected).allSatisfy{abs($0-$1)<=0.55},
                      "меню и плюс над своими областями нажатия — \(label)")
            }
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
            @MainActor func checkShield(_ label:String,open:String,close:String,selector:String="#sideDock",
                                        docked:Bool=false) async {
                let ids=dock.buttons.map { ObjectIdentifier($0) }
                let before=dock.frame,selected=dock.selected
                let point=NSPoint(x:before.midX,y:before.midY)
                await js(open+";void 0")
                await wait(450)
                if docked && open.hasPrefix("showPeerProfile") {
                    await wait(230)
                    shot("profile")
                    check(await js("""
                        ['#peerProfMoreBtn','#peerProfActions button:nth-child(1)',
                         '#peerProfActions button:nth-child(2)','#peerProfActions button:nth-child(3)',
                         '#peerProfActions button:nth-child(4)'].every(query=>{
                           const b=document.querySelector(query),r=b.getBoundingClientRect();
                           return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
                        })
                        """)=="1","кнопки в закреплённом профиле доступны")
                }
                let webHidden=await js("""
                    (()=>{const el=document.querySelector('\(selector)');
                      return !!el && el.dataset.macSlot==='dock' && getComputedStyle(el).opacity==='0';
                    })()
                    """)
                let under=dock.superview===background
                check(webHidden=="1" && (under ? !dock.isHidden : dock.isHidden) &&
                      dock.buttons.map{ObjectIdentifier($0)}==ids && !ids.isEmpty,
                      "веб-кнопки не подменяют док — \(label)")
                check(dock.interactive==docked && (overlay.hitTest(point) != nil)==docked,
                      "маршрутизация нажатий — \(label)")
                if !docked {
                    app.invoke("settings")
                    await wait(100)
                    check(dock.selected==selected && overlay.current?.dock != nil,"сочетание клавиш не обходит окно — \(label)")
                }
                await js(close+";void 0")
                await wait(500)
                check(dock.interactive && !dock.isHidden && dock.buttons.map{ObjectIdentifier($0)}==ids &&
                      dock.frame==before && dock.selected==selected && overlay.hitTest(point) != nil,
                      "те же кнопки после закрытия — \(label)")
            }
            await wait(2350)
            if !edge,let screen=app.window.screen { app.window.setFrameOrigin(screen.visibleFrame.origin) }
            print(await js("[document.readyState,document.querySelectorAll('script').length,typeof _tabGo,typeof window.__slonMacSelect,typeof myUsername,window.fixtureErrors].join('|')"))
            check(await js("typeof firebase==='undefined' && !!window.__slonMacSelect && myUsername==='demo'") == "1","стенд без Firebase")
            await js("showAuthLogin(); $('usernameOverlay').classList.add('show'); void 0")
            await wait(720)
            shot("login")
            checkDock("вход")
            check(!dock.isHidden && dock.mode == .account && overlay.buttons.isEmpty,"на входе только одна системная линза")
            check(background.isHidden,"материал чата не виден при входе")
            await checkShield("окно на входе",open:"showModal('<b>Пример</b>')",close:"closeModal()",selector:"#authTabs")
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
                _mmFamLoad=async()=>{};
                // Встроенные данные и открытое тестовое соединение без сетевого трафика.
                const offlineApi=api;
                api=(uri,...args)=>uri.startsWith('/wall?')?Promise.resolve({who:'me',more:false,posts:[]}):offlineApi(uri,...args);
                _hubUser=_hubStarted=myUsername;_hubWs={readyState:1,send(){}};_hubUp=true;
                _apiToken=()=>true;
                peerAvFrames.peer1='|||souls';updateSbName('peer1');
                $('chatHdr').hidden=true;$('chatHdr').style.display='none';void 0
                """)
            // Ждём завершения анимации входа, меняющей масштаб .main и .sidebar.
            await wait(1180)
            await checkSide("без выбранного диалога")
            check(!background.chatVisible && background.sidebarVisible,"список не зависит от открытого чата")
            await js("""
                $('chatHdr').hidden=false;$('chatHdr').style.display='';
                openChat('peer0'); void 0
                """)
            await wait(650)
            shot("chat")
            checkDock("чаты")
            await checkBars("чат")
            await checkSide("чат")
            check(!dock.isHidden && dock.mode == .main && overlay.buttons.count==2,"чат и док")
            check(await js("""
                !document.querySelector('.look-plate,.look-wall,.look-chat,.np-host,#msgs[data-chat-look]') &&
                !performance.getEntriesByType('resource').some(r=>r.name.includes('/img/styles/souls.webp'))
                """)=="1","старые обои и фон строки не отображаются и не загружаются")
            let single = await js("""
                document.body.hasAttribute('data-mac-chat') &&
                document.querySelectorAll('#chatPane [data-mac-slot]').length===3 &&
                document.querySelector('#sidebar[data-mac-slot=sidebar] .sb-search-wrap[data-mac-slot=search]') &&
                [...document.querySelectorAll('[data-mac-slot]')].every(el=>{
                  const s=getComputedStyle(el);
                  const opacity=el.matches('#chatHdr,.inp-row,#sidebar,.sb-search-wrap')?'1':'0';
                  return s.opacity===opacity && s.backgroundImage==='none' && s.backdropFilter==='none' &&
                    getComputedStyle(el,'::before').content==='none' &&
                    getComputedStyle(el,'::after').content==='none';
                }) && !document.querySelector('[data-mac-rim]')
                """)
            check(single=="1","слои AppKit и WebKit не пересекаются")
            let input = await js("let inputBox=$('msgInp').getBoundingClientRect(); [inputBox.x+15,inputBox.y+8].join(',')")
            let xy = input.split(separator:",").compactMap{Double($0)}
            if xy.count==2 {
                let p = NSPoint(x:xy[0],y:overlay.bounds.height-xy[1])
                check(overlay.hitTest(p)==nil && background.hitTest(p)==nil,"стекло пропускает нажатия в поле")
            }
            let controls=await js("""
                ['chAv','chName','chCallBtn','chMoreBtn','msgInp','emojiBtn','voiceRecBtn'].every(key=>{
                  const button=$(key),r=button.getBoundingClientRect();
                  return button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
                })
                """)
            check(controls=="1","аватар, имя, звонок, меню, ввод и голосовые получают клики")
            // Меню использует на весь экран прозрачную подложку для клика мимо.
            // Она должна забирать ввод, сохраняя в окне тот же нативный док.
            @MainActor func checkHamburger(_ label:String) async {
                let ids=dock.buttons.map {ObjectIdentifier($0)}
                let rect=dock.frame
                let before=overlay.buttons[.menu]
                let compose=overlay.buttons[.compose]
                await js("document.querySelector('.sb-hamburger').click();void 0")
                await wait(410)
                shot("menu-\(label)")
                let info=await js("""
                    (()=>{
                      const nav=$('sideDock'),menu=$('hbMenu'),back=$('hbBackdrop');
                      const button=document.querySelector('.sb-hamburger');
                      const m=menu.getBoundingClientRect(),d=nav.getBoundingClientRect(),b=button.getBoundingClientRect();
                      return [menu.matches('.show'),back.matches('.show'),nav.dataset.macSlot,button.dataset.macSlot,
                        $('fabBtn').dataset.macSlot,getComputedStyle(nav).opacity,
                        document.elementFromPoint(d.x+d.width/2,d.y+d.height/2).id,m.top>=b.bottom+2,m.bottom<=d.top-2,
                        $('hbMenu').scrollHeight<=$('hbMenu').clientHeight+1].join(',');
                    })()
                    """)
                print("hamburger",label,info,"dock",dock.isHidden,"buttons",overlay.buttons.count)
                check(info=="true,true,dock,menu,compose,0,hbBackdrop,true,true,true",
                      "меню между строкой поиска и доком — \(label)")
                check(!dock.isHidden && dock.frame==rect && dock.buttons.map{ObjectIdentifier($0)}==ids &&
                      overlay.buttons[.menu]===before && overlay.buttons[.compose]===compose,
                      "меню не меняет кнопки AppKit — \(label)")
                check(overlay.hitTest(NSPoint(x:rect.midX,y:rect.midY))==nil,
                      "док не перехватывает закрытие меню — \(label)")
                await checkBars("при открытом меню")
                await checkSide("при открытом меню")
                await js("$('hbThemeWrap').click();void 0")
                await wait(270)
                let flyout=await js("""
                    (()=>{const f=$('hbFlyout').getBoundingClientRect(),d=$('sideDock').getBoundingClientRect();
                      return $('hbFlyout').matches('.show') && f.right<=innerWidth && f.top>=0 && f.bottom<=d.top-2 &&
                        $('hbFlyout').contains(document.elementFromPoint(f.left+30,f.top+20))})()
                    """)
                check(flyout=="1" && !dock.interactive,"подменю темы не перекрывает док — \(label)")
                await js("$('hbBackdrop').click();void 0")
                await wait(320)
                check(!dock.isHidden && dock.buttons.map{ObjectIdentifier($0)}==ids &&
                      overlay.hitTest(NSPoint(x:rect.midX,y:rect.midY)) != nil,
                      "возврат управления тому же доку — \(label)")
            }
            await checkHamburger("wide")
            check(app.window.backgroundColor.alphaComponent==1 && background.sidebar.layer?.masksToBounds==true,
                  "под заголовком окна нет прозрачного просвета и выхода цветного слоя за границы")
            await checkShield("темы",open:"openThemeOverlay()",close:"closeThemeOverlay()")
            await checkShield("создание группы",open:"openWizard('group')",close:"closeWizard()")
            await checkShield("закреплённый профиль",open:"showPeerProfile('peer0')",close:"closePeerProfile()",docked:true)
            let tabIds=dock.buttons.map{ObjectIdentifier($0)}
            await js("document.querySelector('.sb-hamburger').click();void 0")
            await wait(320)
            await js("document.querySelector('#hbMenu > button:nth-last-of-type(1)').click();void 0")
            await wait(540)
            check(dock.interactive && dock.selected==3 && dock.buttons.map{ObjectIdentifier($0)}==tabIds &&
                  background.sidebarVisible && !dock.isHidden,"настройки из меню сохраняют системный док")
            tap(0.125)
            await wait(530)
            await checkSide("из настроек обратно в чаты")
            let plus=overlay.buttons[.compose]
            await js("$('fabBtn').click();void 0")
            await wait(340)
            shot("compose")
            check(overlay.buttons[.compose]===plus && overlay.current?.buttons.first(where:{$0.role == .compose})?.on==true,
                  "плюс превращается в крестик без подмены кнопки")
            await js("$('fabBtn').click();void 0")
            await wait(310)
            check(overlay.buttons[.compose]===plus && overlay.current?.buttons.first(where:{$0.role == .compose})?.on==false,
                  "тот же плюс после закрытия")
            let searchFrame=background.sidebar.search.frame
            let center=NSPoint(x:searchFrame.midX,y:searchFrame.midY)
            check(overlay.hitTest(center)==nil && background.hitTest(center)==nil,
                  "поиск получает клики сквозь подложку")
            app.invoke("find")
            await wait(350)
            let selection=await js("""
                (()=>{
                  const el=$('sbSearchInp'),r=el.getBoundingClientRect();
                  el.value='Маша';el.dispatchEvent(new Event('input',{bubbles:true}));el.setSelectionRange(1,3);
                  const list=$('sbList').querySelectorAll('.sb-item:not(.sb-hidden)');
                  return document.activeElement===el && el.selectionEnd===3 && list.length===1 &&
                    list[0].id==='si-peer0' && document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;
                })()
                """)
            await wait(200)
            shot("search")
            check(selection=="1" && overlay.current?.sidebar?.focus==true && background.sidebar.search.frame==searchFrame,
                  "⌘F, русский запрос, выделение и локальная фильтрация без сдвига поля")
            await js("$('sbSearchInp').value='';filterSb('');$('sbSearchInp').blur();$('sbUpd').classList.add('on');void 0")
            await wait(610)
            await checkSide("с индикатором обновления")
            check(background.sidebar.search.frame.maxY<searchFrame.maxY && overlay.current?.sidebar?.focus==false,
                  "при показе статуса поиск смещается вниз")
            await js("$('sbUpd').classList.remove('on');void 0")
            await wait(530)
            await checkSide("без индикатора")
            await js("_arcOpen();void 0")
            await wait(520)
            check(background.sidebar.search.isHidden && background.sidebarVisible,
                  "под архивом нет второй строки поиска")
            await js("_arcClose();void 0")
            await wait(590)
            await checkSide("после архива")
            await js("""
                startReply({id:'test',sender:'inc',name:'Маша',text:'Скинь потом фотографии с прогулки'});
                $('msgInp').value='Конечно, уже выбираю.\\nСейчас пришлю!';resizeInp($('msgInp'));
                $('msgInp').focus();$('msgInp').setSelectionRange(0,7);void 0
                """)
            await wait(550)
            shot("reply")
            await checkBars("ответ с двумя строками")
            check(await js("""
                document.activeElement===$('msgInp') && $('msgInp').selectionEnd===7 &&
                $('msgInp').value.endsWith('пришлю!') && $('inpWrap').classList.contains('has-text') &&
                getComputedStyle($('replyBar')).opacity==='1' &&
                getComputedStyle($('replyBar')).backdropFilter==='none'
                """)=="1","выделение, черновик и ответ сохранены")
            await js("""
                cancelReply(); $('msgInp').value=''; resizeInp($('msgInp')); $('msgInp').blur();
                $('msgs').scrollTop=Math.round($('msgs').scrollHeight*.3);void 0
                """)
            await wait(560)
            await checkBars("после прокрутки")
            shot("color")
            await js("""
                $('msgInp').value='Один\\nДва\\nТри\\nЧетыре\\nПять\\nШесть'; resizeInp($('msgInp'));
                $('msgInp').focus();$('chMoreBtn').click();void 0
                """)
            await wait(360)
            await checkBars("поле максимальной высоты")
            check(await js("""
                $('chDropdown').classList.contains('show') && $('msgInp').scrollHeight>$('msgInp').clientHeight &&
                $('inpWrap').querySelector('.send-btn').contains(document.elementFromPoint(
                   $('voiceRecBtn').getBoundingClientRect().x+22,$('voiceRecBtn').getBoundingClientRect().y+22))
                """)=="1","меню открывается и доступна кнопка отправки")
            await js("""
                closeChatDropdown();$('msgInp').value='';resizeInp($('msgInp'));$('msgInp').blur();
                $('inpWrap').style.display='none';void 0
                """)
            await wait(220)
            check(background.chatVisible && background.composer.isHidden,"в канале без ввода видна только шапка")
            await js("$('inpWrap').style.display='';$('inpWrap').classList.add('recording','rc-locked');void 0")
            await wait(360)
            await checkBars("голосовое без доступа к микрофону")
            check(await js("getComputedStyle($('rcBar')).visibility==='visible'")=="1","элементы записи в поле ввода")
            await js("$('inpWrap').classList.remove('recording','rc-locked');void 0")
            await wait(280)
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
                await checkBars("\(width) пт")
                await checkSide("\(width) пт")
            }
            // При полном перекрытии окна WebKit приостанавливает анимации.
            // Оставляем край тестового окна видимым, не забирая фокус.
            if !edge,!app.window.occlusionState.contains(.visible), let screen=app.window.screen {
                app.window.setFrameOrigin(screen.visibleFrame.origin)
                await wait(260)
            }
            print("WebKit",await js("document.visibilityState"))
            for (x,key) in [(0.375,"contacts"),(0.875,"settings"),(0.125,"chats")] {
                tap(x)
                await wait(600)
                shot(key)
                check(overlay.current?.dock?.selected==key,"выбрана вкладка \(key)")
                checkDock(key)
                if key=="chats" { await checkSide("возврат на список") }
                else {
                    check(background.sidebar.search.isHidden && background.sidebarVisible,
                          "под панелью \(key) нет лишней линзы")
                }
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
            await checkShield("диалог над музыкой",open:"showModal('<b>Пример</b>')",close:"closeModal()",selector:".mx-nav")
            tap(0.85)
            await wait(590)
            shot("library")
            checkDock("медиатека")
            check(overlay.current?.dock?.selected=="lib" && dock.selected==2,"медиатека")
            await js("if($('mxRoot'))_mxToggleFullscreen(true);void 0")
            await wait(600)
            shot("fullscreen")
            checkDock("полный экран")
            check(background.isHidden,"в полноэкранной музыке нет линз чата")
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
            let musicDemo=try! String(contentsOf:Self.root.appendingPathComponent("tests/fixtures/music-page.js"),encoding:.utf8)
            await js(musicDemo)
            await js("""
                _hubUser=_hubStarted=myUsername;_hubWs={readyState:1,send(){}};_hubUp=true;
                _apiToken=()=>true;updateReconBanner();
                $('pinnedBar').classList.remove('show');$('reconBanner').classList.remove('show');
                _fpOpen();void 0
                """)
            await wait(850)
            shot("player")
            check(!background.musicVisible && !background.chatVisible && !background.sidebarVisible,
                  "плеер без линзы под кнопками")
            check(dock.isHidden && overlay.buttons.count==2,"плеер без дока и дублирующих кнопок")
            check(await js("""
                !document.querySelector('.fp-deck[data-mac-slot]') &&
                getComputedStyle($('fpBg')).clipPath==='none' &&
                getComputedStyle(document.querySelector('.fp-deck')).backgroundImage==='none' &&
                getComputedStyle(document.querySelector('.fp-deck')).opacity==='1' &&
                getComputedStyle($('fpPP')).color==='rgb(7, 19, 37)' &&
                $('fpPP').checkVisibility({opacityProperty:true,visibilityProperty:true}) &&
                [...document.querySelectorAll('.fp-deck button,#fpR')].every(b=>{
                    const r=b.getBoundingClientRect();
                    return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
                })
                """)=="1","кнопки и перемотка доступны")
            check(await js("""
                getComputedStyle($('fpPP')).backgroundImage==='none' &&
                getComputedStyle($('fpPP')).boxShadow==='none' &&
                $('mmFp').style.getPropertyValue('--play-fill').startsWith('hsl(')
                """)=="1","однотонная кнопка под цвет обложки")
            await js("$('fpPP').click();void 0")
            await wait(320)
            shot("player-paused")
            check(await js("""
                _pxAudio.paused && $('fpPP').dataset.pl==='false' &&
                $('fpPP').getAttribute('aria-label')==='Играть' && $('fpPP').querySelector('path')!==null
                """)=="1" && !background.musicVisible,"пауза на месте с видимой кнопкой воспроизведения")
            await js("$('fpPP').click();_fpClose();_mxToggleFullscreen(false);_tabGo('chats');void 0")
            await wait(740)
            shot("island")
            check(background.musicVisible && background.chatVisible && background.sidebarVisible &&
                  background.music.frame.minY>=background.header.frame.maxY,"островок над шапкой")
            await js("$('slIsl').click();void 0")
            await wait(510)
            shot("island-open")
            check(background.music.frame.height>150 && background.musicVisible &&
                  background.music.frame.intersects(background.header.frame),"увеличилась линза островка")
            check(await js("""
                (()=>{
                    const bar=$('slIsl'),bb=bar.getBoundingClientRect(),button=bar.querySelector('.isl-pp'),r=$('islR');
                    const color=getComputedStyle(button).color;
                    button.click();
                    return bar.dataset.macSlot==='island' && getComputedStyle(bar).backgroundImage==='none' &&
                      getComputedStyle(document.querySelector('.app')).clipPath.startsWith('path(') &&
                      color==='rgb(255, 255, 255)' && $('islR')===r && button===bar.querySelector('.isl-pp') &&
                      _pxAudio.paused && button.getAttribute('aria-label')==='Играть';
                })()
                """)=="1","белые пиктограммы островка, пауза сохраняет ползунок")
            await wait(320)
            shot("island-paused")
            await js("_islCollapse();$('slIsl').click();_islCollapse();void 0")
            await wait(420)
            check(background.musicVisible && background.music.frame.height<50 && background.header.layer?.mask==nil,
                  "быстрое повторное раскрытие не оставляет вырез в шапке")
            await js("_islClose();_pxAudio=null;_pxAudioId='';_apiToken=()=>'';_hubWs=null;_hubUp=false;void 0")
            await wait(410)
            check(!background.musicVisible && background.chatVisible,"после остановки нет следов островка")
            app.window.setContentSize(NSSize(width:835,height:568))
            await wait(520)
            shot("small")
            checkDock("узкое окно")
            await checkBars("узкое окно")
            await checkSide("узкое окно")
            await checkHamburger("small")
            await checkShield("всплывающий профиль",open:"showPeerProfile('peer0')",close:"closePeerProfile()")
            app.window.setContentSize(NSSize(width:760,height:510))
            await js("$('sbUpd').classList.add('on');void 0")
            await wait(640)
            await checkHamburger("minimum")
            await js("$('sbUpd').classList.remove('on');void 0")
            app.window.setContentSize(NSSize(width:835,height:568))
            await wait(540)
            await js("""
                $('chName').textContent='Длинное имя собеседника для проверки расположения кнопок';
                $('chStatus').innerHTML=_npStatusHtml({t:'Очень длинное название песни',a:'Исполнитель'});
                $('chStatus').className='ch-status is-np';void 0
                """)
            await wait(210)
            shot("long")
            check(await js("""
                (()=>{
                  const info=$('chName').parentElement.getBoundingClientRect(),buttons=$('chActs').getBoundingClientRect();
                  const b=$('chStatus').querySelector('.np-st').getBoundingClientRect();
                  return info.right<=buttons.left && b.right<=buttons.left &&
                    $('chName').scrollWidth>$('chName').clientWidth && b.bottom<=$('chatHdr').getBoundingClientRect().bottom;
                })()
                """)=="1","длинное имя и трек не наезжают на кнопки")
            await js("updateChatHeader(); void 0")
            check(!overlay.isHidden && !dock.isHidden && dock.mode == .main && dock.frame.minY>0,"узкое окно")
            await js("slonConfirm({title:'Оформление',text:'Применить тему?'});void 0")
            await wait(460)
            shot("dialog")
            check(!dock.isHidden && dock.superview===background && !dock.interactive &&
                  overlay.hitTest(NSPoint(x:dock.frame.midX,y:dock.frame.midY))==nil,
                  "над диалогом нет нативных кнопок, док остаётся под затемнением")
            await js("document.querySelector('.slcf-btn')?.click();document.body.dataset.theme='light';void 0")
            await wait(520)
            shot("light")
            checkDock("светлая тема")
            await checkBars("светлая тема")
            await checkSide("светлая тема")
            check(overlay.current?.light == true && !dock.isHidden,"светлая тема")
            await js("document.body.dataset.theme='liketg';void 0")
            await wait(350)
            shot("pattern")
            await checkBars("светлая тема с узором")
            await checkSide("светлая тема с узором")
            await js("""
                document.body.dataset.theme='dark';document.body.dataset.skin='raven';
                _lookStyles(document.body,LOOK_MAP.get('raven'));_glassTintChange(0,false);void 0
                """)
            await wait(360)
            shot("skin")
            await checkBars("пользовательская тема")
            await checkSide("пользовательская тема")
            check(overlay.current?.palette?.density == 0 && (overlay.current?.palette?.base ?? 0)>0,"палитра и прозрачность темы")
            background.available=false
            await js("window.__slonMacRefresh();void 0")
            await wait(240)
            let restored=await js("""
                !document.body.hasAttribute('data-mac-chat') && !document.querySelector('#chatPane [data-mac-slot]') &&
                !document.body.hasAttribute('data-mac-side') && !document.querySelector('[data-mac-slot=search],[data-mac-slot=sidebar]') &&
                getComputedStyle($('sidebar')).backgroundImage!=='none' &&
                getComputedStyle($('chatHdr')).backgroundImage!=='none' && $('sideDock').hasAttribute('data-mac-nav')
                """)
            check(restored=="1" && background.isHidden,"резервный режим WebKit сохраняет док и возвращает обе панели")
            background.available=true
            await js("window.__slonMacRefresh();void 0")
            await wait(190)
            await checkBars("возврат нативного стекла")
            await checkSide("возврат нативного стекла")
            await js("_glassSet('off');void 0")
            await wait(430)
            check(overlay.buttons.isEmpty,"отключение эффекта")
            let webChat=await js("!document.body.hasAttribute('data-mac-chat') && !document.querySelector('#chatPane [data-mac-slot]')")
            let webSide=await js("!document.body.hasAttribute('data-mac-side') && !document.querySelector('[data-mac-slot=search],[data-mac-slot=sidebar]')")
            check(background.isHidden && webChat=="1" && webSide=="1","при отключении стекла поле и шапка вернулись в WebKit")
            let musicURL=MusicPanel.searchURL("Тест + 2 & 3")
            check(musicURL?.host=="music.youtube.com" && musicURL?.path=="/search"
                && musicURL?.absoluteString.contains("%2B") == true && musicURL?.absoluteString.contains("%26") == true
                && MusicPanel.searchURL("") == nil, "адрес поиска музыки и кодирование")
            await js("window.musicSuccess=false;_mxNativeOpen('Тест').then(r=>window.musicSuccess=r);void 0")
            await wait(600)
            let accepted=await js("window.musicSuccess")
            check(accepted=="1" && app.window.attachedSheet != nil, "плеер открывается внутри SLON")
            if let panel=app.window.attachedSheet { app.window.endSheet(panel) }
            await wait(360)
            check(app.window.attachedSheet == nil, "закрытие музыкальной панели")
            let errors=await js("window.fixtureErrors.join('|')")
            if !errors.isEmpty {print("ошибки",errors.prefix(400))}
            check(errors=="","нет ошибок страницы")
            print(failed == 0 ? "SLON OK" : "FAILURES \(failed)")
            exit(failed == 0 ? 0:1)
        }
    }
}
