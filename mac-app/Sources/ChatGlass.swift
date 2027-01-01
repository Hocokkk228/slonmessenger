import AppKit
import QuartzCore
import WebKit
import ImageIO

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
    struct Chat: Decodable {
        let area, head: Box
        let field: Box?
        let paper: String
        let base, accent: Int
        let density: CGFloat
        let focus: Bool
    }
}

private extension NSColor {
    convenience init(rgb:Int) {
        self.init(srgbRed:CGFloat((rgb>>16)&255)/255,green:CGFloat((rgb>>8)&255)/255,
                  blue:CGFloat(rgb&255)/255,alpha:1)
    }
}

// Линза находится за настоящими контролами сайта. Поддерживаем контраст
// лёгкой тонировкой в contentView, не перекрывая системную кромку.
@MainActor
final class ChatLens: NSGlassEffectView {
    private let shade=NSView()
    override init(frame:NSRect) {
        super.init(frame:frame)
        style = .clear
        if #available(macOS 27.0,*) { effectIsInteractive=true }
        shade.wantsLayer=true
        contentView=shade
        setAccessibilityElement(false)
    }
    required init?(coder:NSCoder) { nil }
    func apply(_ rect:NSRect, radius:CGFloat, tint:NSColor) {
        frame=rect
        cornerRadius=min(rect.height/2,radius)
        shade.layer?.cornerRadius=cornerRadius
        shade.layer?.backgroundColor=tint.cgColor
        isHidden=false
    }
}

@MainActor
final class ChatBackdrop:NSView {
    let header=ChatLens(frame:.zero)
    let composer=ChatLens(frame:.zero)
    var available=false
    private let paper=NSView()
    private let art=CALayer()
    private let veil=CAGradientLayer()
    private(set) var paperID=""
    private var bitmap:CGImage?

    override init(frame:NSRect) {
        super.init(frame:frame)
        wantsLayer=true
        paper.wantsLayer=true
        paper.layer?.masksToBounds=true
        paper.layer?.cornerCurve = .continuous
        paper.layer?.addSublayer(art)
        paper.layer?.addSublayer(veil)
        veil.startPoint=CGPoint(x:0,y:0.58)
        veil.endPoint=CGPoint(x:1,y:0.42)
        veil.colors=[NSColor(rgb:0x030710).withAlphaComponent(0.40).cgColor,
                     NSColor(rgb:0x040813).withAlphaComponent(0.25).cgColor,
                     NSColor(rgb:0x060814).withAlphaComponent(0.41).cgColor]
        veil.locations=[0,0.7,1]
        addSubview(paper)
        addSubview(header)
        addSubview(composer)
        setAccessibilityElement(false)
        isHidden=true
    }
    required init?(coder:NSCoder) { nil }
    override func hitTest(_ point:NSPoint) -> NSView? { nil }

    // Декодируется только выбранный локальный фон из комплекта приложения.
    // Так AppKit может преломлять изображение без снимков окна и ленты чата.
    private func wallpaper(_ id:String, _ rect:NSRect) -> Bool {
        if id != paperID {
            var next:CGImage?
            if !id.isEmpty {
                guard id.range(of:"^[a-z0-9_]{1,48}$",options:.regularExpression) != nil,
                      let url=Bundle.main.url(forResource:id,withExtension:"webp",subdirectory:"Wallpapers"),
                      let src=CGImageSourceCreateWithURL(url as CFURL,nil),
                      let image=CGImageSourceCreateImageAtIndex(src,0,nil) else {return false}
                next=image
            }
            bitmap=next
            art.contents=next
            paperID=id
        }
        paper.isHidden = bitmap == nil
        if let bitmap {
            paper.frame=rect
            paper.layer?.cornerRadius=22
            let size=CGSize(width:bitmap.width,height:bitmap.height)
            let factor=max(rect.width/size.width,rect.height/size.height)
            let w=size.width*factor, h=size.height*factor
            // Тот же cover и смещение, что у #msgs.look-chat на сайте.
            art.frame=CGRect(x:(rect.width-w)*0.78,y:(rect.height-h)/2,width:w,height:h)
            veil.frame=paper.bounds
        }
        return true
    }
    func update(_ scene:GlassScene,scale:CGFloat,backing:CGFloat) {
        guard available,scene.glass,let chat=scene.chat,
              let area=chat.area.rect(in:bounds,scale:scale,backing:backing),
              let head=chat.head.rect(in:bounds,scale:scale,backing:backing),
              (34...110).contains(head.height),head.width>=174,
              area.insetBy(dx:-1,dy:-1).contains(head),
              (0...0xffffff).contains(chat.base),(0...0xffffff).contains(chat.accent)
        else {isHidden=true;return}
        let field=chat.field?.rect(in:bounds,scale:scale,backing:backing)
        if chat.field != nil {
            guard let field,field.maxY<head.minY,(34...260).contains(field.height),
                  abs(field.midX-head.midX)<1.5,abs(field.width-head.width)<2
            else {isHidden=true;return}
        }
        guard wallpaper(chat.paper,area) else {isHidden=true;return}
        let base=NSColor(rgb:chat.base), accent=NSColor(rgb:chat.accent)
        layer?.backgroundColor=base.cgColor
        let adjustment=(min(100,max(0,chat.density))-42)/300
        let dark=NSColor(rgb:0x182334)
        let color=scene.light ? NSColor.white : (base.blended(withFraction:0.68,of:dark) ?? dark)
        let opacity:CGFloat=scene.light ? 0.72 : bitmap==nil ? 0.35 : 0.61
        let floor:CGFloat=bitmap==nil ? 0.24 : scene.light ? 0.72 : 0.62
        let alpha=min(0.90,max(floor,opacity+adjustment))
        let tint=color.withAlphaComponent(alpha)
        header.apply(head,radius:head.height/2,tint:tint)
        if let field {
            let focus=color.blended(withFraction:scene.light ? 0.055 : 0.10,of:accent) ?? color
            composer.apply(field,radius:head.height*26/48,
                           tint:chat.focus ? focus.withAlphaComponent(alpha) : tint)
        } else { composer.isHidden=true }
        isHidden=false
    }
}
