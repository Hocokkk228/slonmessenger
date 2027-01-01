import AppKit
import QuartzCore

enum DockMode: String, Decodable {
    case account, main, music
    struct Item {
        let action, ru, en, symbol: String
        init(_ action: String, _ ru: String, _ en: String, _ symbol: String = "") {
            self.action = action
            self.ru = ru
            self.en = en
            self.symbol = symbol
        }
    }
    var items: [Item] {
        switch self {
        case .account:
            return [Item("login","Вход","Sign in"), Item("reg","Регистрация","Sign up")]
        case .main:
            return [Item("chats","Чаты","Chats","bubble.left.and.bubble.right.fill"),
                    Item("contacts","Контакты","Contacts","person.2.fill"),
                    Item("music","Музыка","Music","music.note"),
                    Item("settings","Настройки","Settings","gearshape.fill")]
        case .music:
            return [Item("home","Главная","Home","house.fill"),
                    Item("search","Поиск","Search","magnifyingglass"),
                    Item("lib","Медиатека","Library","music.note.list")]
        }
    }
}

@MainActor
private final class DockButton: NSButton {
    weak var dock: GlassDock?
    override func mouseDown(with event:NSEvent) { dock?.begin(event) }
    override func mouseDragged(with event:NSEvent) { dock?.drag(event) }
    override func mouseUp(with event:NSEvent) { dock?.finish(event) }
    override func cancelOperation(_ sender:Any?) { dock?.cancel() }
    override var acceptsFirstResponder: Bool { true }
}

// Настоящие NSButton и одна системная линза. Индикатор следует за
// курсором во время жеста. Навигация срабатывает ровно один раз при отпускании.
@MainActor
final class GlassDock: NSView {
    let lens = NSGlassEffectView()
    private let still = NSView()
    private let controls = NSView()
    private let tint = NSView()
    private var buttons: [DockButton] = []
    private(set) var mode: DockMode?
    private(set) var selected = 0
    private var english = false
    private var motion = true
    private var dragging = false
    private var tick: CADisplayLink?
    private var last: CFTimeInterval = 0
    private var position: CGFloat = 0
    private var velocity: CGFloat = 0
    private var lift: CGFloat = 0
    private var destination: CGFloat = 0
    private var gap: CGFloat { mode == .account ? 4 : 5 }
    private var step: CGFloat { (bounds.width-2*gap)/CGFloat(max(1,buttons.count)) }
    var performAction: ((String) -> Void)?

    override init(frame:NSRect) {
        super.init(frame:frame)
        wantsLayer = true
        lens.style = .clear
        if #available(macOS 27.0, *) {
            lens.effectIsInteractive = true
        }
        tint.wantsLayer = true
        lens.contentView = tint
        addSubview(lens)
        still.wantsLayer = true
        addSubview(still)
        addSubview(controls)
        controls.autoresizingMask = [.width, .height]
        setAccessibilityRole(.tabGroup)
    }
    required init?(coder:NSCoder) { nil }
    private func makeButtons(_ kind: DockMode) {
        buttons.forEach { $0.removeFromSuperview() }
        buttons = kind.items.enumerated().map { i, spec in
            let label = english ? spec.en : spec.ru
            let b = DockButton(title:label, target:self, action:#selector(choose(_:)))
            b.tag = i
            b.dock = self
            b.isBordered = false
            b.focusRingType = .exterior
            b.setAccessibilityLabel(label)
            if !spec.symbol.isEmpty {
                b.image = NSImage(systemSymbolName:spec.symbol, accessibilityDescription:nil)?
                    .withSymbolConfiguration(.init(pointSize:17,weight:.medium))
                b.imagePosition = .imageAbove
            }
            controls.addSubview(b)
            return b
        }
    }
    func configure(frame rect:NSRect, row:GlassScene.Dock, english:Bool, glass:Bool, motion:Bool, resize:Bool) {
        let rebuild = mode != row.kind || self.english != english
        let snap = rebuild || resize || isHidden || frame.size != rect.size
        if snap { dragging = false }
        self.motion = motion
        self.english = english
        mode = row.kind
        frame = rect
        controls.frame = bounds
        lens.isHidden = !glass
        still.isHidden = glass
        still.layer?.backgroundColor = NSColor.controlAccentColor.withAlphaComponent(0.21).cgColor
        layer?.cornerRadius = bounds.height/2
        // Рейка плоская. Второй материал под движущейся линзой даёт
        // отражение на отражении и размывает собственную границу.
        let light = effectiveAppearance.bestMatch(from:[.aqua,.darkAqua]) == .aqua
        let color = light ? NSColor(srgbRed:0.96,green:0.97,blue:0.99,alpha:1)
                          : NSColor(srgbRed:0.12,green:0.14,blue:0.18,alpha:1)
        layer?.backgroundColor = color.withAlphaComponent(glass ? 0.86 : 1).cgColor
        layer?.borderColor = NSColor.labelColor.withAlphaComponent(0.09).cgColor
        layer?.borderWidth = 0.5
        layer?.shadowRadius = 8
        layer?.shadowOpacity = 0.13
        layer?.shadowOffset = .init(width:0,height:-3)
        layer?.shadowPath = CGPath(roundedRect:bounds,cornerWidth:bounds.height/2,cornerHeight:bounds.height/2,transform:nil)
        if rebuild { makeButtons(row.kind) }
        for (i,b) in buttons.enumerated() {
            b.frame = NSRect(x:gap + CGFloat(i)*step,y:gap,width:step,height:bounds.height-2*gap)
            b.font = .systemFont(ofSize:row.kind == .account ? 14 : step < 77 ? 10 : 11, weight:.medium)
        }
        if let i = row.kind.items.firstIndex(where:{$0.action==row.selected}) { selected = i }
        isHidden = false
        guard !dragging else { return }
        destination = CGFloat(selected)
        highlight(selected)
        if snap || !motion { settle() } else { animate() }
    }
    func dismiss() {
        guard !isHidden else { return }
        isHidden = true
        dragging = false
        settle()
    }
    private func highlight(_ index:Int) {
        let light = effectiveAppearance.bestMatch(from:[.aqua,.darkAqua]) == .aqua
        let accent = light ? NSColor(srgbRed:0.02,green:0.25,blue:0.59,alpha:1)
                           : NSColor(srgbRed:0.74,green:0.89,blue:1,alpha:1)
        for (i,b) in buttons.enumerated() {
            let active = i == index
            let ink = active ? accent : NSColor.labelColor
            let font = NSFont.systemFont(ofSize:b.font?.pointSize ?? 11, weight:active ? .semibold : .medium)
            b.attributedTitle = NSAttributedString(string:b.title,attributes:[.foregroundColor:ink,.font:font])
            b.contentTintColor = ink
            b.setAccessibilitySelected(active)
            b.setAccessibilityValue(active ? 1 : 0)
        }
    }
    private func local(_ e:NSEvent) -> NSPoint { convert(e.locationInWindow,from:nil) }
    private func nearest(_ x:CGFloat) -> Int { max(0,min(buttons.count-1,Int(((x-gap)/step).rounded(.down)))) }
    func begin(_ event:NSEvent) {
        guard !isHidden, !buttons.isEmpty else { return }
        dragging = true
        let i = nearest(local(event).x)
        destination = CGFloat(i)
        highlight(i)
        animate()
    }
    func drag(_ event:NSEvent) {
        guard dragging else { return }
        let x = local(event).x
        destination = max(-0.045,min(CGFloat(buttons.count-1)+0.045,(x-gap)/step-0.5))
        highlight(nearest(x))
        animate()
    }
    func finish(_ event:NSEvent) {
        guard dragging else { return }
        let point = local(event)
        if bounds.insetBy(dx:-16,dy:-16).contains(point) { commit(nearest(point.x)) }
        else { cancel() }
    }
    func cancel() {
        dragging = false
        destination = CGFloat(selected)
        highlight(selected)
        animate()
    }
    @objc private func choose(_ sender:NSButton) { commit(sender.tag) }
    private func commit(_ i:Int) {
        guard !isHidden, let mode, buttons.indices.contains(i) else { return }
        selected = i
        cancel()
        performAction?(mode.items[i].action)
    }
    private func animate() {
        if !motion { settle(); return }
        if tick != nil || (position == destination && lift == (dragging ? 1 : 0)) { return }
        last = CACurrentMediaTime()
        let link = displayLink(target:self,selector:#selector(frameTick(_:)))
        link.add(to:.main,forMode:.common)
        tick = link
    }
    private func settle() {
        tick?.invalidate()
        tick = nil
        position = destination
        velocity = 0
        lift = dragging && motion ? 1 : 0
        drawLens()
    }
    @objc private func frameTick(_ sender:CADisplayLink) {
        let now = CACurrentMediaTime()
        let dt = CGFloat(max(0.001,min(0.05,now-last)))
        last = now
        // Точное решение затухающей пружины, одинаковое на 60 и 120 Гц.
        let k: CGFloat = dragging ? 37 : 21
        let w: CGFloat = dragging ? 17 : 20
        let a = position-destination
        let b = (velocity+k*a)/w
        let x = exp(-k*dt)*cos(w*dt), y = exp(-k*dt)*sin(w*dt)
        position = destination+a*x+b*y
        velocity = velocity*x-(w*a+k*b)*y
        let target: CGFloat = dragging ? 1 : 0
        lift += (target-lift)*(1-exp(-24*dt))
        if abs(position-destination)<0.001 && abs(velocity)<0.02 && abs(lift-target)<0.005 { settle() }
        else { drawLens() }
    }
    private func drawLens() {
        guard !buttons.isEmpty else { return }
        let h = bounds.height-2*gap+lift*8
        let width = step*(1+min(0.22,abs(velocity)*0.008)+lift*0.045)
        let x = gap+(position+0.5)*step
        CATransaction.begin()
        CATransaction.setDisableActions(true)
        lens.frame = NSRect(x:x-width/2,y:(bounds.height-h)/2,width:width,height:h)
        lens.cornerRadius = h/2
        still.frame = lens.frame
        still.layer?.cornerRadius = h/2
        tint.layer?.cornerRadius = h/2
        tint.layer?.backgroundColor = NSColor.systemBlue.withAlphaComponent(0.095+0.04*lift).cgColor
        CATransaction.commit()
    }
}
