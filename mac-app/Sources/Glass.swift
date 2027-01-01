import AppKit
import QuartzCore

// Контракт с WebKit содержит только прямоугольники, варианты пиктограмм
// и выбранный раздел. Ни текста полей, ни снимков страницы в нём нет.
struct GlassScene: Decodable {
    struct Box: Decodable {
        let x, y, w, h: CGFloat
        func rect(in bounds:NSRect, scale:CGFloat, backing:CGFloat) -> NSRect? {
            guard w >= 16, h >= 16, x >= -1, y >= -1,
                  (x+w)*scale <= bounds.width+1, (y+h)*scale <= bounds.height+1 else { return nil }
            func align(_ x:CGFloat) -> CGFloat { (x*backing).rounded()/backing }
            let left = align(x*scale), top = align(y*scale)
            return NSRect(x:left, y:bounds.height-align((y+h)*scale),
                          width:align((x+w)*scale)-left, height:align((y+h)*scale)-top)
        }
    }
    struct Dock: Decodable {
        let box: Box
        let kind: DockMode
        let selected: String
        let interactive: Bool
    }
    enum Role: String,Decodable { case menu, compose, collapse, more, lyrics, playback }
    struct Button: Decodable {
        let box: Box
        let role: Role
        let on, covered: Bool
        let shuffle, repeatMode: Int?
        let centers: [CGFloat]?
    }
    let width, height: CGFloat
    let light, english, motion, glass: Bool
    let buttons: [Button]
    let dock: Dock?
    let palette: Palette?
    struct Music: Decodable {
        let box: Box
        let radius: CGFloat
    }
    let music: Music?
    let sidebar: Sidebar?
    let chat: Chat?
}

// Материал и все пиктограммы кнопки рисует AppKit. Исходная кнопка в
// WebKit полностью прозрачна и по-прежнему получает клик, фокус и хоткеи.
@MainActor
final class GlassButton: NSGlassEffectView {
    private let icons = NSView()
    private var images: [NSImageView] = []
    private let role: GlassScene.Role
    private var current = ""
    init(_ role: GlassScene.Role) {
        self.role = role
        super.init(frame:.zero)
        contentView = icons
        style = role == .playback || role == .collapse || role == .more || role == .lyrics ? .clear : .regular
        if role == .compose { tintColor = .systemBlue }
        if #available(macOS 27.0, *) { effectIsInteractive = true }
        for _ in 0..<(role == .playback ? 5 : 1) {
            let image = NSImageView()
            image.imageScaling = .scaleProportionallyDown
            image.setAccessibilityElement(false)
            icons.addSubview(image)
            images.append(image)
        }
        setAccessibilityElement(false)
    }
    required init?(coder: NSCoder) { nil }
    func update(_ data:GlassScene.Button, _ rect:NSRect, scale:CGFloat) {
        frame = rect
        cornerRadius = min(rect.height/2,role == .playback ? 30*scale : rect.width/2)
        let positions = data.centers ?? [data.box.w/2]
        for (index,item) in images.enumerated() {
            item.frame = NSRect(x:positions[index]*scale-rect.height/2,y:0,width:rect.height,height:rect.height)
        }
        let key = "\(data.on)/\(data.shuffle ?? 0)/\(data.repeatMode ?? 0)/\(rect.height)"
        guard key != current else { return }
        current = key
        let symbols:[String]
        switch role {
        case .menu: symbols = ["line.3.horizontal"]
        case .compose: symbols = [data.on ? "xmark" : "plus"]
        case .collapse: symbols = ["chevron.down"]
        case .more: symbols = ["ellipsis"]
        case .lyrics: symbols = [data.on ? "text.justify" : "text.alignleft"]
        case .playback: symbols = ["shuffle","backward.end.fill",data.on ? "pause.fill" : "play.fill",
                                  "forward.end.fill",data.repeatMode == 2 ? "repeat.1" : "repeat"]
        }
        for (i,name) in symbols.enumerated() {
            let selected = role == .playback && (i == 0 && data.shuffle == 1 || i == 4 && (data.repeatMode ?? 0)>0)
            let size: CGFloat = role == .playback ? (i == 2 ? 32 : (i==0 || i==4 ? 17 : 21)) : min(21,rect.height*0.43)
            images[i].image = NSImage(systemSymbolName:name,accessibilityDescription:nil)?
                .withSymbolConfiguration(.init(pointSize:size,weight:.semibold))
            images[i].contentTintColor = role == .menu ? .labelColor : selected ? .systemCyan : .white
        }
    }
}

@MainActor
final class GlassOverlay: NSView {
    private(set) var buttons = [GlassScene.Role:GlassButton]()
    let dock = GlassDock()
    let backdrop = ChatBackdrop(frame:.zero)
    private(set) var current: GlassScene?
    private var waitingForResize = false

    override init(frame:NSRect) {
        super.init(frame:frame)
        addSubview(dock)
        dock.isHidden = true
    }
    required init?(coder:NSCoder) { nil }
    override func hitTest(_ point:NSPoint) -> NSView? {
        guard !isHidden,!dock.isHidden,dock.interactive,let parent=dock.superview else {return nil}
        let p=parent.convert(point,from:superview)
        guard dock.frame.contains(p) else {return nil}
        return dock.hitTest(p)
    }
    func clear() {
        current = nil
        isHidden = true
        backdrop.isHidden = true
        for button in buttons.values { button.removeFromSuperview() }
        buttons.removeAll()
        dock.dismiss()
    }
    override func setFrameSize(_ newSize:NSSize) {
        let changed = frame.size != newSize
        super.setFrameSize(newSize)
        if changed, current != nil {
            waitingForResize = true
            isHidden = true
        }
    }
    override func viewDidChangeBackingProperties() {
        super.viewDidChangeBackingProperties()
        if let scene = current { _ = present(scene) }
    }

    // Принимаем макет целиком. Если размеры окна успели поменяться,
    // интерфейс страницы остаётся доступным до следующего кадра.
    @discardableResult func present(_ scene:GlassScene) -> Bool {
        guard bounds.width>0, scene.width>0, scene.height>0, scene.buttons.count<=6 else { return false }
        let scale = bounds.width/scene.width
        guard (0.5...3).contains(scale), abs(bounds.height-scene.height*scale)<2 else { return false }
        let backing = window?.backingScaleFactor ?? 2
        var dockRect: NSRect?
        var layout = [GlassScene.Role:NSRect]()
        if let row = scene.dock {
            guard let rect = row.box.rect(in:bounds,scale:scale,backing:backing),
                  (30...100).contains(rect.height), (172...680).contains(rect.width),
                  row.kind.items.contains(where:{$0.action == row.selected}) else { return false }
            dockRect = rect
        }
        for button in scene.buttons {
            guard let rect = button.box.rect(in:bounds,scale:scale,backing:backing),
                  rect.height<=132, !layout.values.contains(where:{$0.intersects(rect)}),
                  dockRect?.intersects(rect) != true, layout[button.role] == nil else { return false }
            if button.role == .playback {
                guard let centers = button.centers, centers.count==5,
                      centers.allSatisfy({(0...button.box.w).contains($0)}) else { return false }
            } else if button.centers != nil || rect.width>120 { return false }
            layout[button.role] = rect
        }
        current = scene
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        defer { CATransaction.commit() }
        let name: NSAppearance.Name = scene.light ? .aqua : .darkAqua
        if appearance?.name != name { appearance = NSAppearance(named:name) }
        backdrop.frame = bounds
        backdrop.update(scene,scale:scale,backing:backing,buttons:layout,dock:dockRect)
        // Меню, диалоги и их подложки лежат в WebKit. Основной док и
        // кнопки остаются под ними даже когда перекрыт только один значок.
        let behind=backdrop.sidebarVisible
        let dockHost:NSView = behind && scene.dock?.kind == .main ? backdrop : self
        if dock.superview !== dockHost { dockHost.addSubview(dock) }
        for id in buttons.keys where layout[id] == nil { buttons.removeValue(forKey:id)?.removeFromSuperview() }
        for button in scene.buttons {
            if buttons[button.role] == nil {
                let view = GlassButton(button.role)
                buttons[button.role] = view
            }
            let host:NSView = behind && (button.role == .menu || button.role == .compose) ? backdrop : self
            if let view=buttons[button.role],let frame=layout[button.role] {
                if view.superview !== host { host.addSubview(view) }
                view.update(button,frame,scale:scale)
                view.isHidden=host === self && button.covered
            }
        }
        if let row = scene.dock, let rect = dockRect {
            dock.configure(frame:rect,row:row,english:scene.english,glass:scene.glass,
                           motion:scene.motion && !NSWorkspace.shared.accessibilityDisplayShouldReduceMotion,
                           resize:waitingForResize)
            // Если за панелью нет прозрачного окна в WebKit (вход,
            // плеер), её нельзя показывать поверх системного диалога.
            // Сохраняем и экземпляры кнопок, и их места в разметке.
            dock.isHidden=dockHost === self && !row.interactive
        } else { dock.dismiss() }
        waitingForResize = false
        isHidden = false
        return true
    }
}
