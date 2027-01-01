import AppKit
import QuartzCore

extension GlassScene {
    struct Sidebar: Decodable {
        let box: Box
        let radius: CGFloat
        let search: Box?
        let focus: Bool
    }
}

// Две соседние линзы под WebKit. В месте поиска вырезаем капсулу в
// материале панели. Его кромка и тень остаются за пределами выреза.
@MainActor
final class SidebarGlass: NSView {
    let panel=GlassLens(frame:.zero)
    let search=GlassLens(frame:.zero)
    private let carrier=NSView()
    private let cutout=CAShapeLayer()
    private var windowInPanel=CGRect.null
    private let topGlow=CAGradientLayer(), bottomGlow=CAGradientLayer()

    override init(frame:NSRect) {
        super.init(frame:frame)
        wantsLayer=true
        for glow in [topGlow,bottomGlow] {
            glow.type = .radial
            glow.startPoint=CGPoint(x:0.5,y:0.5)
            glow.endPoint=CGPoint(x:1,y:1)
            layer?.addSublayer(glow)
        }
        carrier.wantsLayer=true
        cutout.fillRule = .evenOdd
        carrier.addSubview(panel)
        addSubview(carrier)
        addSubview(search)
        setAccessibilityElement(false)
    }
    required init?(coder:NSCoder) { nil }
    override func hitTest(_ point:NSPoint) -> NSView? { nil }

    // Только при изменении размеров или позиции поля. Нет перерисовки
    // при вводе символов, работе со списком или изменении фокуса.
    private func setOpening(_ rect:NSRect?,backing:CGFloat) {
        guard let rect else {
            carrier.layer?.mask=nil
            windowInPanel = .null
            return
        }
        let local=rect.offsetBy(dx:-carrier.frame.minX,dy:-carrier.frame.minY)
        let region=carrier.bounds.insetBy(dx:-24,dy:-24)
        guard local != windowInPanel || cutout.frame != region || cutout.contentsScale != backing else {return}
        windowInPanel=local
        cutout.frame=region
        cutout.contentsScale=backing
        let path=CGMutablePath()
        path.addRect(cutout.bounds)
        let hole=local.offsetBy(dx:-region.minX,dy:-region.minY)
        path.addRoundedRect(in:hole,cornerWidth:hole.height/2,cornerHeight:hole.height/2)
        cutout.path=path
        carrier.layer?.mask=cutout
    }

    func apply(_ data:GlassScene.Sidebar?,scale:CGFloat,backing:CGFloat,
               light:Bool,base:NSColor,accent:NSColor,adjustment:CGFloat) -> Bool {
        guard let data,let rect=data.box.rect(in:bounds,scale:scale,backing:backing),
              rect.width>=180,rect.width<bounds.width*0.68,rect.height>=180,
              (0...64).contains(data.radius) else {return false}
        let field=data.search?.rect(in:bounds,scale:scale,backing:backing)
        if data.search != nil {
            guard let field,rect.contains(field),field.width>=56,(28...84).contains(field.height)
            else {return false}
        }

        // Цветовые пятна темы переносим под линзы, на те же позиции,
        // что у радиальных градиентов .main на сайте.
        let w=bounds.width,h=bounds.height
        func glow(_ layer:CAGradientLayer,_ x:CGFloat,_ y:CGFloat,_ rx:CGFloat,_ ry:CGFloat,_ alpha:CGFloat) {
            layer.frame=CGRect(x:(x-rx)*w,y:(1-y-ry)*h,width:2*rx*w,height:2*ry*h)
            layer.colors=[accent.withAlphaComponent(alpha).cgColor,accent.withAlphaComponent(0).cgColor]
        }
        glow(topGlow,0.01,0.03,0.36*0.85,0.80*0.85,light ? 0.22 : 0.34)
        glow(bottomGlow,0.07,0.97,0.39*0.78,0.48*0.78,light ? 0.12 : 0.18)
        let ink=NSColor(rgb:0x182334)
        let material=light ? NSColor.white : (base.blended(withFraction:0.60,of:ink) ?? ink)
        let density=max(0.16,min(0.86,(light ? 0.48 : 0.27)+adjustment))
        carrier.frame=rect
        panel.apply(carrier.bounds,radius:data.radius*scale,tint:material.withAlphaComponent(density))
        setOpening(field,backing:backing)
        if let field {
            let fill=light ? NSColor.white : NSColor(rgb:0x0b1727)
            let focus=fill.blended(withFraction:light ? 0.07 : 0.18,of:accent) ?? fill
            let edge=accent.blended(withFraction:0.28,of:light ? .black : .white) ?? accent
            let alpha=max(0.32,min(0.90,(light ? 0.71 : 0.48)+adjustment))
            search.apply(field,radius:field.height/2,tint:(data.focus ? focus : fill).withAlphaComponent(alpha),
                         focusRing:data.focus ? edge : nil)
        } else { search.isHidden=true }
        return true
    }
}
