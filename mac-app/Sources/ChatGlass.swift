import AppKit
import QuartzCore
import WebKit

// underPageBackgroundColor сам по себе оставляет белый холст под DOM.
// На macOS проверяем поддержку ключа WebKit до активации стекла. На
// системах без него оставляем обе панели целиком в WebKit.
final class SLONWebView: WKWebView {
    private static let backgroundKey = "drawsBackground"
    override nonisolated func value(forUndefinedKey key: String) -> Any? {
        if key == "drawsBackground" { return nil }
        return super.value(forUndefinedKey:key)
    }
    override nonisolated func setValue(_ value:Any?, forUndefinedKey key:String) {
        if key != "drawsBackground" { super.setValue(value,forUndefinedKey:key) }
    }
    func allowUnderlay() -> Bool {
        let key = Self.backgroundKey
        guard value(forKey:key) is Bool else { return false }
        setValue(false,forKey:key)
        guard value(forKey:key) as? Bool == false else { return false }
        underPageBackgroundColor = .clear
        return true
    }
}

extension GlassScene {
    struct Palette: Decodable {
        let base, accent: Int
        let density: CGFloat
        var adjustment:CGFloat { (min(100,max(0,density))-42)/300 }
    }
    struct Chat: Decodable {
        let area, head: Box
        let field: Box?
        let focus: Bool
    }
}

extension NSColor {
    convenience init(rgb:Int) {
        self.init(srgbRed:CGFloat((rgb>>16)&255)/255,green:CGFloat((rgb>>8)&255)/255,
                  blue:CGFloat(rgb&255)/255,alpha:1)
    }
}

// Линза находится за настоящими контролами сайта. Поддерживаем контраст
// лёгкой тонировкой в contentView, не перекрывая системную кромку.
@MainActor
final class GlassLens: NSGlassEffectView {
    private let shade=NSView()
    private let rim=CAGradientLayer()
    private let line=CAShapeLayer()
    private var rimRadius:CGFloat=0
    override init(frame:NSRect) {
        super.init(frame:frame)
        style = .clear
        if #available(macOS 27.0,*) { effectIsInteractive=true }
        shade.wantsLayer=true
        contentView=shade
        // WKWebView закрывает внешний блик по границе выреза. Оставляем
        // тонкую внутреннюю кромку на самом материале, без второго фильтра.
        rim.startPoint=CGPoint(x:0.18,y:1.04)
        rim.endPoint=CGPoint(x:0.84,y:-0.04)
        rim.locations=[0,0.22,0.50,0.78,1]
        rim.colors=[0.58,0.17,0.055,0.105,0.43].map { NSColor.white.withAlphaComponent($0).cgColor }
        line.strokeColor=NSColor.white.cgColor
        line.fillColor=nil
        line.lineWidth=1
        rim.mask=line
        shade.layer?.addSublayer(rim)
        setAccessibilityElement(false)
    }
    required init?(coder:NSCoder) { nil }
    func apply(_ rect:NSRect, radius:CGFloat, tint:NSColor, focusRing:NSColor?=nil, shine:Float=0.56) {
        frame=rect
        cornerRadius=min(rect.height/2,radius)
        shade.layer?.cornerRadius=cornerRadius
        shade.layer?.backgroundColor=tint.cgColor
        shade.layer?.borderColor=focusRing?.cgColor
        shade.layer?.borderWidth=focusRing == nil ? 0 : 1.5
        rim.opacity=focusRing == nil ? shine : 0
        let box=CGRect(origin:.zero,size:rect.size)
        let scale=window?.backingScaleFactor ?? 2
        if rim.frame != box || cornerRadius != rimRadius || line.contentsScale != scale {
            rim.frame=box
            line.frame=box
            line.contentsScale=scale
            rimRadius=cornerRadius
            let r=max(0,cornerRadius-0.5)
            line.path=CGPath(roundedRect:box.insetBy(dx:0.5,dy:0.5),cornerWidth:r,cornerHeight:r,transform:nil)
        }
        isHidden=false
    }
}

@MainActor
final class ChatBackdrop:NSView {
    private let material=WindowGlass(frame:.zero)
    let header=GlassLens(frame:.zero)
    let composer=GlassLens(frame:.zero)
    let sidebar=SidebarGlass(frame:.zero)
    let music=GlassLens(frame:.zero)
    var musicVisible:Bool { !isHidden && !music.isHidden }
    var chatVisible:Bool { !isHidden && !header.isHidden }
    var sidebarVisible:Bool { !isHidden && !sidebar.isHidden }
    var available=false

    override init(frame:NSRect) {
        super.init(frame:frame)
        wantsLayer=true
        addSubview(material)
        addSubview(sidebar)
        addSubview(header)
        addSubview(composer)
        addSubview(music)
        setAccessibilityElement(false)
        isHidden=true
    }
    required init?(coder:NSCoder) { nil }
    override func hitTest(_ point:NSPoint) -> NSView? { nil }

    func update(_ scene:GlassScene,scale:CGFloat,backing:CGFloat,
                buttons:[GlassScene.Role:NSRect],dock:NSRect?) {
        guard available,scene.glass,let palette=scene.palette,
              (0...0xffffff).contains(palette.base),(0...0xffffff).contains(palette.accent)
        else {isHidden=true;return}
        let base=NSColor(rgb:palette.base),accent=NSColor(rgb:palette.accent)
        material.frame=bounds
        sidebar.frame=bounds
        let controls=[buttons[.menu],buttons[.compose],scene.dock?.kind == .main ? dock : nil].compactMap{$0}
        sidebar.isHidden = !sidebar.apply(scene.sidebar,scale:scale,backing:backing,
                                          light:scene.light,base:base,accent:accent,adjustment:palette.adjustment,
                                          controls:controls)
        let shown=applyChat(scene.chat,scale:scale,backing:backing,light:scene.light,
                            base:base,accent:accent,adjustment:palette.adjustment)
        if !shown { header.isHidden=true;composer.isHidden=true }
        music.isHidden=true
        if let m=scene.music,let frame=m.box.rect(in:bounds,scale:scale,backing:backing),
           (108...850).contains(frame.width),(28...460).contains(frame.height),
           (8...64).contains(m.radius) {
            let color=NSColor(rgb:0x010205)
            let tone=color.blended(withFraction:0.012,of:accent) ?? color
            music.apply(frame,radius:m.radius*scale,
                        tint:tone.withAlphaComponent(frame.height>66 ? 0.89 : 0.96),shine:0.30)
        }
        let panel = music.isHidden ? nil : music.frame
        // Под раскрытым островком прячем пересечение с верхней линзой.
        // Вырез в DOM убирает текст чата, эта маска — только материал.
        if shown,let panel,panel.intersects(header.frame) {
            let mask=CAShapeLayer()
            mask.fillRule = .evenOdd
            mask.frame=header.bounds
            let path=CGMutablePath()
            path.addRect(header.bounds)
            path.addRoundedRect(in:convert(panel,to:header),cornerWidth:music.cornerRadius,cornerHeight:music.cornerRadius)
            mask.path=path
            header.layer?.mask=mask
        } else if header.layer?.mask != nil { header.layer?.mask=nil }
        material.update(side:sidebar.isHidden ? nil : sidebar.panel.convert(sidebar.panel.bounds,to:self),
                        corner:sidebar.panel.cornerRadius,header:shown ? header.frame : nil,
                        composer:composer.isHidden ? nil : composer.frame,
                        music:panel,musicCorner:music.cornerRadius,palette:palette,
                        light:scene.light,backing:backing)
        isHidden = !shown && sidebar.isHidden && music.isHidden
    }

    private func applyChat(_ data:GlassScene.Chat?,scale:CGFloat,backing:CGFloat,light:Bool,
                           base:NSColor,accent:NSColor,adjustment:CGFloat) -> Bool {
        guard let chat=data,
              let area=chat.area.rect(in:bounds,scale:scale,backing:backing),
              let head=chat.head.rect(in:bounds,scale:scale,backing:backing),
              (34...110).contains(head.height),head.width>=174,
              area.insetBy(dx:-1,dy:-1).contains(head)
        else {return false}
        let field=chat.field?.rect(in:bounds,scale:scale,backing:backing)
        if chat.field != nil {
            guard let field,field.maxY<head.minY,(34...260).contains(field.height),
                  abs(field.midX-head.midX)<1.5,abs(field.width-head.width)<2
            else {return false}
        }
        let dark=NSColor(rgb:0x182334)
        let color=light ? NSColor.white : (base.blended(withFraction:0.68,of:dark) ?? dark)
        let alpha=min(0.84,max(0.10,(light ? 0.40 : 0.19)+adjustment))
        let tint=color.withAlphaComponent(alpha)
        header.apply(head,radius:head.height/2,tint:color.withAlphaComponent(max(0.08,alpha-0.055)),shine:0.92)
        if let field {
            let focus=color.blended(withFraction:light ? 0.055 : 0.10,of:accent) ?? color
            composer.apply(field,radius:head.height*26/48,
                           tint:chat.focus ? focus.withAlphaComponent(alpha) : tint)
        } else { composer.isHidden=true }
        return true
    }
}
