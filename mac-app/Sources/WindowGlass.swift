import AppKit
import QuartzCore

// Один системный источник цвета для всего окна. AppKit сам смешивает
// фон за окном. Приложение не читает экран или файлы рабочего стола.
@MainActor
final class WindowGlass:NSView {
    private let air=NSVisualEffectView()
    private let canvas=CAShapeLayer()
    private let shade=CALayer()
    private let reflection=CAGradientLayer()
    private let headerLight=CAGradientLayer()
    private var openings:[CGRect]=[]
    private var radius:CGFloat=0, musicRadius:CGFloat=0
    private var lastTint:[Int]=[]

    override init(frame:NSRect) {
        super.init(frame:frame)
        wantsLayer=true
        air.blendingMode = .behindWindow
        air.material = .underWindowBackground
        air.state = .active
        air.autoresizingMask=[.width,.height]
        air.frame=bounds
        addSubview(air)
        let surface=NSView(frame:bounds)
        surface.wantsLayer=true
        surface.autoresizingMask=[.width,.height]
        surface.layer?.addSublayer(shade)
        reflection.startPoint=CGPoint(x:0.04,y:0.03)
        reflection.endPoint=CGPoint(x:0.93,y:0.81)
        reflection.locations=[0,0.077,0.17,0.32,0.48,0.57,0.75,0.87,0.95,1]
        surface.layer?.addSublayer(reflection)
        surface.layer?.addSublayer(headerLight)
        headerLight.startPoint=CGPoint(x:0.01,y:0.96)
        headerLight.endPoint=CGPoint(x:1,y:0.03)
        headerLight.locations=[0,0.09,0.28,0.58,0.81,0.96,1]
        surface.layer?.addSublayer(canvas)
        canvas.fillRule = .evenOdd
        addSubview(surface)
        setAccessibilityElement(false)
    }
    required init?(coder:NSCoder) { nil }
    override func hitTest(_ point:NSPoint) -> NSView? { nil }

    func update(side:NSRect?,corner:CGFloat,header:NSRect?,composer:NSRect?,
                music:NSRect?,musicCorner:CGFloat,palette:GlassScene.Palette,
                light:Bool,backing:CGFloat) {
        let rects=[side,header,composer,music].map { $0 ?? .null }
        let dense=NSWorkspace.shared.accessibilityDisplayShouldReduceTransparency
        air.isHidden=dense
        headerLight.isHidden=dense || header == nil
        if let header { headerLight.frame=header.insetBy(dx:-18,dy:-12) }
        let base=NSColor(rgb:palette.base)
        let mix = min(0.68,max(0.06,(light ? 0.32 : 0.24)+palette.adjustment))
        shade.frame=bounds
        shade.backgroundColor=base.withAlphaComponent(dense ? 1 : mix).cgColor
        // На ровном фоне тоже нужен перепад света, который может
        // преломить линза. Один неподвижный слой цвета темы под всеми
        // вырезами. Поверх текста нет фильтров, бликов или градиентов.
        reflection.isHidden=dense
        reflection.frame=bounds
        let key=[palette.base,palette.accent,light ? 1 : 0]
        if lastTint != key {
            lastTint=key
            let accent=NSColor(rgb:palette.accent)
            let deep=base.withAlphaComponent(light ? 0.40 : 0.62).cgColor
            let tint=accent.withAlphaComponent(light ? 0.22 : 0.34).cgColor
            let clear=base.withAlphaComponent(0.04).cgColor
            let soft=(accent.blended(withFraction:0.55,of:base) ?? base).withAlphaComponent(0.48).cgColor
            reflection.colors=[deep,tint,deep,soft,clear,tint,deep,clear,soft,deep]
            let glow=accent.withAlphaComponent(light ? 0.24 : 0.33).cgColor
            let shine=NSColor.white.withAlphaComponent(light ? 0.35 : 0.13).cgColor
            headerLight.colors=[shine,glow,clear,clear,shine,glow,clear]
        }
        canvas.fillColor=base.cgColor
        guard bounds != canvas.frame || rects != openings || corner != radius || musicCorner != musicRadius || canvas.contentsScale != backing else {return}
        canvas.frame=bounds
        canvas.contentsScale=backing
        openings=rects
        radius=corner
        musicRadius=musicCorner
        let path=CGMutablePath()
        path.addRect(bounds)
        let holes=CGMutablePath()
        if let side { holes.addRoundedRect(in:side,cornerWidth:corner,cornerHeight:corner) }
        if let header {
            let r=header.height/2
            holes.addRoundedRect(in:header,cornerWidth:r,cornerHeight:r)
        }
        if let composer {
            let r=min(composer.height/2,(header?.height ?? 48)*26/48)
            holes.addRoundedRect(in:composer,cornerWidth:r,cornerHeight:r)
        }
        if let music {
            let panel=CGPath(roundedRect:music,cornerWidth:musicCorner,cornerHeight:musicCorner,transform:nil)
            // Пересекающиеся окна не должны закрашиваться по правилу evenOdd.
            if [header,side,composer].contains(where:{$0?.intersects(music)==true}) {
                path.addPath(holes.union(panel))
            } else { path.addPath(holes);path.addPath(panel) }
        } else { path.addPath(holes) }
        canvas.path=path
    }
}
